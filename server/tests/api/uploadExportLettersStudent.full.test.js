const {
  app,
  request,
  createUser,
  authHeader,
  createEntry,
  freezeTime,
} = require('../helpers/testHelpers');
const { FutureLetter, Exam, SmallWin, Storybook } = require('../../config/models');
const { isEncrypted } = require('../../utils/encrypt');

describe('Backend API — Upload, Export, Letters & Student (§4.7–§4.10)', () => {
  afterEach(() => {
    delete process.env.GEMINI_API_KEY;
    jest.useRealTimers();
    jest.restoreAllMocks();
  });

  describe('Export (/api/export, §4.8)', () => {
    it('BE-EXP-001: exports JSON entries, rejects unsupported format 400, and tracks POST storybook download (§11.3)', async () => {
      const { user, token } = await createUser({ allowAIFeatures: true });
      const { token: tokB } = await createUser();
      await createEntry(token, { title: 'Exportable' });

      const badFmt = await request(app).get('/api/export/entries?format=xml').set(authHeader(token));
      expect(badFmt.status).toBe(400);
      expect(badFmt.body.message).toMatch(/Unsupported export format/i);

      const jsonExp = await request(app).get('/api/export/entries?format=json').set(authHeader(token));
      expect(jsonExp.status).toBe(200);
      expect(jsonExp.body.totalEntries).toBe(1);
      expect(jsonExp.body.data[0].title).toBe('Exportable');

      const sb = await Storybook.create({
        user: user._id,
        title: 'Story',
        theme: 'romantic',
        startDate: new Date(),
        endDate: new Date(),
        chapters: [{ title: 'Ch1', content: 'Text' }],
        generatedContent: 'Text',
      });
      const sbId = sb._id.toString();

      // POST (not GET per §11.3)
      const dl = await request(app).post(`/api/export/storybook/${sbId}/download`).set(authHeader(token));
      expect(dl.status).toBe(200);
      expect(dl.body.downloadCount).toBe(1);

      expect((await request(app).post(`/api/export/storybook/${sbId}/download`).set(authHeader(tokB))).status).toBe(404);
    });
  });

  describe('Letters to Future Self (/api/letters, §4.9)', () => {
    it('BE-LET-001: enforces >= 1 day future, hides locked content, unlocks after deliverOn (fake timers), and isolates ownership', async () => {
      const unfreeze = freezeTime('2026-06-15T10:00:00.000Z');
      const { user, token } = await createUser();
      const { user: uB } = await createUser();

      // Same calendar day -> 400
      const tooSoon = await request(app).post('/api/letters').set(authHeader(token)).send({
        title: 'Soon',
        content: 'Too soon',
        deliverOn: '2026-06-15T23:59:00.000Z',
      });
      expect(tooSoon.status).toBe(400);

      // 24h01m in the future -> 201
      const ok = await request(app).post('/api/letters').set(authHeader(token)).send({
        title: 'Future Me',
        content: 'Keep going, you are doing great.',
        deliverOn: '2026-06-16T10:01:00.000Z',
      });
      expect(ok.status).toBe(201);
      const letterId = ok.body.data.id;

      const raw = await FutureLetter.collection.findOne({ user: user._id });
      expect(isEncrypted(raw.content)).toBe(true);

      // List omits locked content
      const list = await request(app).get('/api/letters').set(authHeader(token));
      expect(list.status).toBe(200);
      expect(list.body.data[0].content).toBeUndefined();

      // GET /:id while locked -> 403
      const locked = await request(app).get(`/api/letters/${letterId}`).set(authHeader(token));
      expect(locked.status).toBe(403);

      // Advance clock past deliverOn -> due + unlockable (refresh JWT after >24h jump)
      jest.setSystemTime(new Date('2026-06-16T12:00:00.000Z'));
      const freshToken = require('../../utils/generateToken')(user._id, 0);
      const due = await request(app).get('/api/letters/due').set(authHeader(freshToken));
      expect(due.status).toBe(200);
      expect(due.body.data.length).toBe(1);

      const opened = await request(app).get(`/api/letters/${letterId}`).set(authHeader(freshToken));
      expect(opened.status).toBe(200);
      expect(opened.body.data.content).toBe('Keep going, you are doing great.');
      expect(opened.body.data.openedAt).toBeTruthy();

      const freshTokB = require('../../utils/generateToken')(uB._id, 0);
      expect((await request(app).delete(`/api/letters/${letterId}`).set(authHeader(freshTokB))).status).toBe(404);
      expect((await request(app).delete(`/api/letters/${letterId}`).set(authHeader(freshToken))).status).toBe(200);
      unfreeze();
    });
  });

  describe('Student Mode (/api/student, §4.10)', () => {
    it('BE-STU-001: Exams CRUD, Study Sessions/Stats, Burnout Status, and Small Wins (encrypted + date validation)', async () => {
      const { user, token } = await createUser({ isStudent: true });
      const { token: tokB } = await createUser();

      // Exams
      expect((await request(app).post('/api/student/exams').set(authHeader(token)).send({ subject: 'Math' })).status).toBe(400);
      expect((await request(app).post('/api/student/exams').set(authHeader(token)).send({ subject: 'Math', date: '2026-07-01', notes: 'x'.repeat(1001) })).status).toBe(400);

      const ex = await request(app).post('/api/student/exams').set(authHeader(token)).send({
        subject: 'Algorithms',
        date: '2026-07-01T09:00:00.000Z',
        notes: 'Revise DP and graphs',
      });
      expect(ex.status).toBe(201);
      const rawEx = await Exam.collection.findOne({ user: user._id });
      expect(isEncrypted(rawEx.notes)).toBe(true);
      expect((await request(app).get('/api/student/exams').set(authHeader(token))).body.data.length).toBe(1);
      expect((await request(app).delete(`/api/student/exams/${ex.body.data._id}`).set(authHeader(tokB))).status).toBe(404);
      expect((await request(app).delete(`/api/student/exams/${ex.body.data._id}`).set(authHeader(token))).status).toBe(200);

      // Study session + stats
      const ss = await request(app).post('/api/student/study-session').set(authHeader(token)).send({ durationMinutes: 25, technique: 'pomodoro' });
      expect(ss.status).toBe(201);
      const stats = await request(app).get('/api/student/study-stats').set(authHeader(token));
      expect(stats.status).toBe(200);
      expect(stats.body.data.minutesToday).toBeGreaterThanOrEqual(25);

      // Burnout status
      const burnout = await request(app).get('/api/student/burnout-status').set(authHeader(token));
      expect(burnout.status).toBe(200);

      // Small wins
      expect((await request(app).get('/api/student/small-wins?date=bad-date').set(authHeader(token))).status).toBe(400);
      expect((await request(app).post('/api/student/small-wins').set(authHeader(token)).send({ dateKey: '2026-06-15', tasks: [{ text: 'x'.repeat(501), completed: false }] })).status).toBe(400);

      const sw = await request(app)
        .post('/api/student/small-wins')
        .set(authHeader(token))
        .send({ dateKey: '2026-06-15', tasks: [{ text: 'Read 1 chapter', completed: true }] });
      expect(sw.status).toBe(200);
      const rawSw = await SmallWin.collection.findOne({ user: user._id });
      expect(isEncrypted(rawSw.tasks[0].text)).toBe(true);
    });
  });
});
