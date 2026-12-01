const {
  app,
  request,
  createUser,
  authHeader,
  createEntry,
  mockLLM,
  freezeTime,
} = require('../helpers/testHelpers');
const { ThoughtRecord, ChatMessage, Storybook, User } = require('../../config/models');
const { isEncrypted } = require('../../utils/encrypt');

describe('Backend API — AI & Chat (/api/ai, /api/chat, §4.5–§4.6)', () => {
  afterEach(() => {
    delete process.env.GEMINI_API_KEY;
    jest.useRealTimers();
    jest.restoreAllMocks();
  });

  it('BE-AI-001: enforces requireAI gates (AI_DISABLED -> 403, DIARY_AI_DISABLED -> 403) and GET /api/ai/usage', async () => {
    const { token } = await createUser({ allowAIFeatures: false, allowDiaryAI: false });

    const r1 = await request(app).post('/api/ai/reflect').set(authHeader(token)).send({ content: 'hello' });
    expect(r1.status).toBe(403);
    expect(r1.body.code).toBe('AI_DISABLED');

    const r2 = await request(app).post('/api/ai/ask-diary').set(authHeader(token)).send({ question: 'what?' });
    expect(r2.status).toBe(403);
    expect(r2.body.code).toBe('DIARY_AI_DISABLED');

    const r3 = await request(app).post('/api/chat/messages').set(authHeader(token)).send({ message: 'hi' });
    expect(r3.status).toBe(403);
    expect(r3.body.code).toBe('AI_DISABLED');

    const usage = await request(app).get('/api/ai/usage').set(authHeader(token));
    expect(usage.status).toBe(200);
    expect(usage.body.data.limit).toBe(30);
  });

  it('BE-AI-002: crisis pre-flight intercepts reflect, challenge-thought, chat, and ask-diary WITHOUT calling LLM', async () => {
    const { token } = await createUser({ allowAIFeatures: true, allowDiaryAI: true });
    const fetchSpy = mockLLM({ text: 'Should not be called' });

    const c1 = await request(app).post('/api/ai/reflect').set(authHeader(token)).send({ content: 'I want to kill myself tonight' });
    expect(c1.status).toBe(200);
    expect(c1.body.data.safety.level).toBe('high');

    const c2 = await request(app).post('/api/ai/challenge-thought').set(authHeader(token)).send({ thought: 'I should end my life' });
    expect(c2.status).toBe(200);
    expect(c2.body.data.safety.level).toBe('high');

    const c3 = await request(app).post('/api/chat/messages').set(authHeader(token)).send({ message: 'I want to kill myself' });
    expect(c3.status).toBe(200);
    expect(c3.body.safety.level).toBe('high');

    const c4 = await request(app).post('/api/ai/ask-diary').set(authHeader(token)).send({ question: 'Why do I want to end my life?' });
    expect(c4.status).toBe(200);
    expect(c4.body.safety.level).toBe('high');

    expect(fetchSpy).not.toHaveBeenCalled();
  });

  it('BE-AI-003: reflect, analyze-mood, challenge-thought, writing-starters, and aiExcluded enforcement', async () => {
    const { token } = await createUser({ allowAIFeatures: true });
    const hiddenEntry = await createEntry(token, { content: '<p>Private secret</p>', aiExcluded: true });
    const visibleEntry = await createEntry(token, { content: '<p>Good study session</p>', aiExcluded: false });

    const rHidden = await request(app).post('/api/ai/reflect').set(authHeader(token)).send({ entryId: hiddenEntry._id });
    expect(rHidden.status).toBe(400);
    expect(rHidden.body.message).toMatch(/hidden from AI/i);

    mockLLM({ text: '{"reflection":"You showed steady focus today.","question":"What helped most?"}' });
    const rVis = await request(app).post('/api/ai/reflect').set(authHeader(token)).send({ entryId: visibleEntry._id });
    expect(rVis.status).toBe(200);
    expect(rVis.body.data.reflection).toBeTruthy();

    mockLLM({ text: '{"suggestedEmotions":["calm","focused"],"suggestedScore":7,"confidence":"high"}' });
    const mood = await request(app).post('/api/ai/analyze-mood').set(authHeader(token)).send({ text: 'Feeling calm and focused' });
    expect(mood.status).toBe(200);

    mockLLM({ text: 'A gentler perspective is that one exam does not define you.' });
    const cbt = await request(app).post('/api/ai/challenge-thought').set(authHeader(token)).send({ thought: 'I will fail everything' });
    expect(cbt.status).toBe(200);
    expect(cbt.body.data.balancedThought).toBeTruthy();

    mockLLM({ text: '["Prompt 1","Prompt 2","Prompt 3"]' });
    const ws = await request(app).post('/api/ai/writing-starters').set(authHeader(token)).send({ prompt: 'peaceful' });
    expect(ws.status).toBe(200);
    expect(ws.body.data.starters).toHaveLength(3);
  });

  it('BE-AI-004: CBT thought records CRUD, encryption, and IDOR isolation', async () => {
    const { user, token } = await createUser();
    const { token: tokB } = await createUser();

    expect((await request(app).post('/api/ai/thoughts').set(authHeader(token)).send({ situation: 'Only sit' })).status).toBe(400);
    const created = await request(app)
      .post('/api/ai/thoughts')
      .set(authHeader(token))
      .send({
        situation: 'Exam tomorrow',
        thought: 'I am unprepared',
        emotion: 'anxious',
        initialIntensity: 80,
        balancedThought: 'I have reviewed key notes',
        finalIntensity: 40,
      });
    expect(created.status).toBe(201);
    const raw = await ThoughtRecord.collection.findOne({ user: user._id });
    expect(isEncrypted(raw.thought)).toBe(true);

    expect((await request(app).delete(`/api/ai/thoughts/${created.body.data._id}`).set(authHeader(tokB))).status).toBe(404);
    expect((await request(app).delete(`/api/ai/thoughts/${created.body.data._id}`).set(authHeader(token))).status).toBe(200);
  });

  it('BE-AI-005: Storybook generate, list, get, update, delete, and Chat GET/POST/DELETE', async () => {
    const { user, token } = await createUser({ allowAIFeatures: true });
    const entry = await createEntry(token, { title: 'Sunny Day', content: '<p>Walked in the park</p>' });

    mockLLM({
      text: JSON.stringify({
        title: 'The Quiet Park',
        chapters: [{ title: 'Chapter 1', content: 'A calm walk under the trees.' }],
      }),
    });
    const gen = await request(app)
      .post('/api/ai/generate-storybook')
      .set(authHeader(token))
      .send({
        theme: 'comedy',
        startDate: '2020-01-01',
        endDate: '2030-12-31',
        length: 'short',
        tone: 'reflective',
        language: 'en',
        entryIds: [entry._id],
      });
    expect(gen.status).toBe(200);
    const sbId = gen.body.data._id || gen.body.data.id;

    const rawSb = await Storybook.collection.findOne({ user: user._id });
    expect(rawSb).toBeTruthy();
    expect(isEncrypted(rawSb.chapters[0].content)).toBe(true);

    expect((await request(app).get('/api/ai/storybooks').set(authHeader(token))).status).toBe(200);
    expect((await request(app).get(`/api/ai/storybooks/${sbId}`).set(authHeader(token))).status).toBe(200);
    expect((await request(app).put(`/api/ai/storybooks/${sbId}`).set(authHeader(token)).send({ title: '' })).status).toBe(400);
    expect((await request(app).delete(`/api/ai/storybooks/${sbId}`).set(authHeader(token))).status).toBe(200);

    // Chat GET / POST / DELETE
    mockLLM({ text: 'Take three slow breaths right now.' });
    const chatRes = await request(app).post('/api/chat/messages').set(authHeader(token)).send({ message: 'I feel stressed' });
    expect(chatRes.status).toBe(200);
    const rawChat = await ChatMessage.collection.findOne({ user: user._id });
    expect(isEncrypted(rawChat.content)).toBe(true);

    const hist = await request(app).get('/api/chat/messages').set(authHeader(token));
    expect(hist.status).toBe(200);
    expect(hist.body.data.length).toBe(2);

    const clr = await request(app).delete('/api/chat/messages').set(authHeader(token));
    expect(clr.status).toBe(200);
  });

  it('BE-AI-006: Daily 30/day quota resets next day (fake timers)', async () => {
    const unfreeze = freezeTime('2026-06-15T10:00:00.000Z');
    const { user, token } = await createUser({ allowAIFeatures: true });
    await User.findByIdAndUpdate(user._id, {
      aiDailyUsage: { count: 30, lastReset: new Date('2026-06-15T10:00:00.000Z') },
    });
    mockLLM({ text: 'ok' });

    const blocked = await request(app).post('/api/chat/messages').set(authHeader(token)).send({ message: 'hi' });
    expect(blocked.status).toBe(429);

    jest.setSystemTime(new Date('2026-06-16T10:00:00.000Z'));
    const nextDay = await request(app).post('/api/chat/messages').set(authHeader(token)).send({ message: 'hi again' });
    expect(nextDay.status).toBe(200);
    unfreeze();
  });
});
