/**
 * Regression tests for the Talk tab "My diary" mode (December 2026).
 * Root cause: broad questions with no keyword overlap were answered
 * "I could not find that in your diary" without ever asking the AI.
 */
const request = require('supertest');
const app = require('../app');
const { DiaryEntry, ChatMessage } = require('../config/models');
const llmClient = require('../services/llmClient');
const { toPlainText } = require('../services/diaryRetriever');

async function setup() {
  const res = await request(app)
    .post('/api/auth/register')
    .send({ name: 'Talk Tab', email: `talk-${Date.now()}-${Math.random()}@test.com`, password: 'Password123', ageConfirmed: true });
  return { user: res.body.user, token: res.body.token };
}

describe('Ask My Diary (Talk tab)', () => {
  afterEach(() => jest.restoreAllMocks());

  it.each([
    'How have I been feeling lately?',
    'Summarize my diary',
    'मैं कैसा महसूस कर रहा हूँ?'
  ])('broad question "%s" is answered from recent entries via the AI', async (question) => {
    const { user, token } = await setup();
    const entry = await DiaryEntry.create({
      user: user.id,
      title: 'Garden walk',
      content: '<p>Walked in the garden with my sister &amp; felt light.</p>',
      mood: 'happy',
      entryDate: new Date()
    });
    let prompt = '';
    jest.spyOn(llmClient, 'callLLM').mockImplementation(async ({ messages }) => {
      prompt = messages[0].content;
      return { text: JSON.stringify({ answer: 'You have felt light lately.', usedEntryIds: [entry._id.toString()] }) };
    });

    const res = await request(app)
      .post('/api/ai/ask-diary')
      .set('Authorization', `Bearer ${token}`)
      .send({ question });

    expect(res.status).toBe(200);
    expect(res.body.data.answer).toBe('You have felt light lately.');
    expect(prompt).toContain(entry._id.toString());
    expect(prompt).toContain('most recent relevant entries');
    expect(res.body.data.usedEntries[0].snippet).toContain('sister & felt light');
    expect(res.body.data.usedEntries[0].snippet).not.toContain('&amp;');
  });

  it('with no entries at all it does not call the AI and refunds the quota', async () => {
    const { token } = await setup();
    const spy = jest.spyOn(llmClient, 'callLLM');
    const res = await request(app)
      .post('/api/ai/ask-diary')
      .set('Authorization', `Bearer ${token}`)
      .send({ question: 'How have I been feeling?' });
    expect(res.status).toBe(200);
    expect(res.body.data.answer).toMatch(/couldn't find any diary entries/);
    expect(spy).not.toHaveBeenCalled();
  });

  it('history returns each message role so the conversation can be shown', async () => {
    const { user, token } = await setup();
    await DiaryEntry.create({ user: user.id, title: 'Calm', content: 'calm day', mood: 'peaceful', entryDate: new Date() });
    jest.spyOn(llmClient, 'callLLM').mockResolvedValue({ text: JSON.stringify({ answer: 'A calm day.', usedEntryIds: [] }) });
    await request(app).post('/api/ai/ask-diary').set('Authorization', `Bearer ${token}`).send({ question: 'Was it calm?' });

    const res = await request(app).get('/api/ai/ask-diary/history').set('Authorization', `Bearer ${token}`);
    expect(res.status).toBe(200);
    expect(res.body.data.map((m) => m.role)).toEqual(['user', 'assistant']);
  });

  it('saved answers that used a now-hidden entry are not replayed to the AI', async () => {
    const { user, token } = await setup();
    const secret = await DiaryEntry.create({ user: user.id, title: 'Secret', content: 'my secret garden plan', mood: 'peaceful', entryDate: new Date() });
    await DiaryEntry.create({ user: user.id, title: 'Other', content: 'ordinary day', mood: 'neutral', entryDate: new Date() });
    jest.spyOn(llmClient, 'callLLM').mockResolvedValueOnce({
      text: JSON.stringify({ answer: 'ANSWER_QUOTING_SECRET_GARDEN', usedEntryIds: [secret._id.toString()] })
    });
    await request(app).post('/api/ai/ask-diary').set('Authorization', `Bearer ${token}`).send({ question: 'Summarize my diary' });

    await DiaryEntry.updateOne({ _id: secret._id }, { aiExcluded: true });
    let prompt = '';
    llmClient.callLLM.mockImplementation(async ({ messages }) => {
      prompt = messages[0].content;
      return { text: JSON.stringify({ answer: 'ok', usedEntryIds: [] }) };
    });
    await request(app).post('/api/ai/ask-diary').set('Authorization', `Bearer ${token}`).send({ question: 'How was my day?' });

    expect(prompt).not.toBe('');
    expect(prompt).not.toContain('ANSWER_QUOTING_SECRET_GARDEN');
    expect(prompt).not.toContain('secret garden plan');
  });

  it('a crisis answer is saved as high safety and never replayed as history', async () => {
    const { user, token } = await setup();
    await DiaryEntry.create({ user: user.id, title: 'Heavy', content: 'a heavy week', mood: 'sad', entryDate: new Date() });
    const prompts = [];
    jest.spyOn(llmClient, 'callLLM').mockImplementation(async ({ messages }) => {
      prompts.push(messages[0].content);
      const answer = prompts.length === 1
        ? '[CRISIS_SIGNAL_DETECTED] CRISIS-REPLY-TOKEN please reach out for support.'
        : 'An ordinary answer.';
      return { text: JSON.stringify({ answer, usedEntryIds: [] }) };
    });

    const first = await request(app).post('/api/ai/ask-diary').set('Authorization', `Bearer ${token}`).send({ question: 'How was my week?' });
    expect(first.status).toBe(200);
    expect(first.body.safety.level).toBe('high');
    const saved = await ChatMessage.find({ user: user.id, mode: 'diary' });
    expect(saved).toHaveLength(2);
    expect(saved.every((m) => m.safetyLevel === 'high')).toBe(true);

    await request(app).post('/api/ai/ask-diary').set('Authorization', `Bearer ${token}`).send({ question: 'And today?' });
    expect(prompts[1]).not.toContain('CRISIS-REPLY-TOKEN');
    expect(prompts[1]).not.toContain('How was my week?');
  });

  it('toPlainText strips tags and decodes common entities', () => {
    expect(toPlainText('<p>A &amp; B</p><p>&lt;tag&gt;</p>')).toBe('A & B <tag>');
  });
});
