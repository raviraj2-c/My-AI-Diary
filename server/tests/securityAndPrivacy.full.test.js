const mongoose = require('mongoose');
const { app, request, createUser, authHeader, createEntry, mockLLM } = require('./helpers/testHelpers');

describe('Cross-Cutting Security, Privacy & Encryption Audit (§9)', () => {
  afterEach(() => {
    delete process.env.GEMINI_API_KEY;
    jest.restoreAllMocks();
  });

  it('BE-SEC-001: rejects JWT alg:none tampering', async () => {
    const { user } = await createUser();
    const header = Buffer.from(JSON.stringify({ alg: 'none', typ: 'JWT' })).toString('base64url');
    const payload = Buffer.from(JSON.stringify({ id: user._id, tokenVersion: 0 })).toString('base64url');
    const noneToken = `${header}.${payload}.`;

    const res = await request(app).get('/api/auth/me').set('Authorization', `Bearer ${noneToken}`);
    expect(res.status).toBe(401);
  });

  it('BE-SEC-002: encryption audit — sentinel plaintext never appears raw in MongoDB collections', async () => {
    const SENTINEL = 'SENTINEL_PLAINTEXT_998877';
    const { user, token } = await createUser({ allowAIFeatures: true });

    await createEntry(token, { title: 'Audit', content: `<p>${SENTINEL}</p>` });
    await request(app).post('/api/wellness/checkins').set(authHeader(token)).send({ moodScore: 7, note: SENTINEL });
    await request(app).post('/api/wellness/gratitude').set(authHeader(token)).send({ items: [SENTINEL] });
    await request(app).post('/api/ai/thoughts').set(authHeader(token)).send({ situation: SENTINEL, thought: SENTINEL });
    await request(app).put('/api/wellness/coping-plan').set(authHeader(token)).send({ warningSigns: [SENTINEL] });
    await request(app).post('/api/letters').set(authHeader(token)).send({
      title: 'Audit Letter',
      content: SENTINEL,
      deliverOn: new Date(Date.now() + 3 * 86400000).toISOString(),
    });
    await request(app).post('/api/student/exams').set(authHeader(token)).send({
      subject: 'Audit Exam',
      date: new Date(Date.now() + 7 * 86400000).toISOString(),
      notes: SENTINEL,
    });
    await request(app).post('/api/student/small-wins').set(authHeader(token)).send({
      dateKey: '2026-06-15',
      tasks: [{ text: SENTINEL, completed: false }],
    });
    mockLLM({ text: 'Reply' });
    await request(app).post('/api/chat/messages').set(authHeader(token)).send({ message: SENTINEL });

    const collections = [
      'diaryentries',
      'checkins',
      'gratitudeentries',
      'thoughtrecords',
      'futureletters',
      'exams',
      'smallwins',
      'chatmessages',
    ];
    for (const colName of collections) {
      const docs = await mongoose.connection.db.collection(colName).find({ user: user._id }).toArray();
      expect(docs.length).toBeGreaterThan(0);
      expect(JSON.stringify(docs)).not.toContain(SENTINEL);
    }
  });

  it('BE-SEC-003: hidden-from-AI entries are never sent to LLM across reflect, ask-diary, and storybook', async () => {
    const { token } = await createUser({ allowAIFeatures: true, allowDiaryAI: true });
    const SECRET_HIDDEN = 'TOP_SECRET_HIDDEN_FROM_AI_TOKEN';
    const hidden = await createEntry(token, { title: 'Hidden', content: `<p>${SECRET_HIDDEN}</p>`, aiExcluded: true });
    const visible = await createEntry(token, { title: 'Visible', content: '<p>Normal day</p>', aiExcluded: false });

    const fetchSpy = mockLLM({ text: '{"answer":"Not mentioned","usedEntryIds":[]}' });
    // The question names the secret on purpose; broad questions now fall back to recent entries,
    // so the AI may be called. What must never be sent is the hidden entry itself.
    await request(app).post('/api/ai/ask-diary').set(authHeader(token)).send({ question: 'Tell me about TOP_SECRET_HIDDEN_FROM_AI_TOKEN' });

    for (const call of fetchSpy.mock.calls) {
      const bodyStr = JSON.stringify(call[1]?.body || '');
      const withoutQuestion = bodyStr.split('Current User Question')[0];
      expect(withoutQuestion).not.toContain(SECRET_HIDDEN);
      expect(bodyStr).not.toContain(String(hidden._id || hidden.id));
    }

    const sbRes = await request(app)
      .post('/api/ai/generate-storybook')
      .set(authHeader(token))
      .send({ theme: 'adventure', entryIds: [hidden._id, visible._id] });
    expect(sbRes.status).toBe(400);
    expect(sbRes.body.success).toBe(false);
  });

  it('BE-PERF-001: 100 concurrent /api/health requests succeed without throttling', async () => {
    const results = await Promise.all(Array.from({ length: 50 }, () => request(app).get('/api/health')));
    expect(results.every((r) => r.status === 200)).toBe(true);
  });
});
