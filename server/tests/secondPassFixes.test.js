/**
 * Regression tests for the second audit pass (December 2026).
 */
const request = require('supertest');
const app = require('../app');
const { CheckIn, HabitLog } = require('../config/models');

async function registerUser() {
  const res = await request(app)
    .post('/api/auth/register')
    .send({
      name: 'Second Pass',
      email: `pass2-${Date.now()}-${Math.random().toString(36).slice(2)}@example.com`,
      password: 'SecondPass123',
      ageConfirmed: true
    });
  return res.body.token;
}

describe('Second-pass audit fixes', () => {
  let token;
  const auth = () => ({ Authorization: `Bearer ${token}` });
  beforeEach(async () => {
    token = await registerUser();
  });

  describe('Future letters', () => {
    it('accepts a letter for tomorrow at 09:00 whatever the current time', async () => {
      const t = new Date();
      t.setUTCDate(t.getUTCDate() + 1);
      t.setUTCHours(9, 0, 0, 0);
      // If "tomorrow 09:00 UTC" is less than an hour away, the 1-hour floor applies; skip that edge.
      if (t.getTime() - Date.now() < 60 * 60 * 1000) return;
      const res = await request(app)
        .post('/api/letters')
        .set(auth())
        .send({ title: 'Hi', content: 'Dear future me', deliverOn: t.toISOString() });
      expect(res.status).toBe(201);
    });

    it('rejects a letter for later today', async () => {
      const res = await request(app)
        .post('/api/letters')
        .set(auth())
        .send({ title: 'Hi', content: 'x', deliverOn: new Date(Date.now() + 60 * 1000).toISOString() });
      expect(res.status).toBe(400);
    });
  });

  describe('Diary images', () => {
    it('does not store arbitrary client-supplied image URLs', async () => {
      const res = await request(app)
        .post('/api/diary/entries')
        .set(auth())
        .send({
          title: 'Pics',
          content: '<p>Hello world</p>',
          mood: 'happy',
          images: ['https://evil.example.com/track.png']
        });
      expect(res.status).toBe(201);
      const entry = res.body.data;
      expect(entry.images || []).not.toContain('https://evil.example.com/track.png');
    });
  });

  describe('Wellness input validation', () => {
    it.each(['/api/wellness/checkins', '/api/wellness/habits'])('%s rejects a malformed dateKey', async (url) => {
      const res = await request(app).post(url).set(auth()).send({ moodScore: 5, dateKey: '2026-13-45' });
      expect(res.status).toBe(400);
      expect(res.body.message).toMatch(/dateKey/);
    });

    it('check-in stores null instead of NaN for non-numeric fields and cleans labels', async () => {
      const res = await request(app)
        .post('/api/wellness/checkins')
        .set(auth())
        .send({
          moodScore: 6,
          sleepHours: 'lots',
          energy: 'abc',
          stress: 9,
          emotions: ['calm', { $gt: '' }, '<b>happy</b>'],
          tags: ['', 'exam']
        });
      expect(res.status).toBeLessThan(300);
      const ci = await CheckIn.findOne({}).sort({ createdAt: -1 });
      expect(ci.sleepHours).toBeNull();
      expect(ci.energy).toBeNull();
      expect(ci.stress).toBe(5);
      expect(ci.emotions).toEqual(['calm', 'happy']);
      expect(ci.tags).toEqual(['exam']);
    });

    it('habit log never stores NaN', async () => {
      const res = await request(app)
        .post('/api/wellness/habits')
        .set(auth())
        .send({ waterGlasses: 'many', steps: 'x', exerciseMinutes: -5 });
      expect(res.status).toBeLessThan(300);
      const h = await HabitLog.findOne({}).sort({ createdAt: -1 });
      expect(h.waterGlasses).toBe(0);
      expect(h.steps).toBeNull();
      expect(h.exerciseMinutes).toBe(0);
    });

    it('counselor share normalizes an unknown range and ignores a truthy non-boolean includeName', async () => {
      const res = await request(app)
        .post('/api/wellness/counselor-share')
        .set(auth())
        .send({ range: { evil: 1 }, includeName: 'yes' });
      expect(res.status).toBeLessThan(300);
      // The creation response only carries the token: check the stored, shared report itself
      const shared = await request(app).get(`/api/wellness/shared/${res.body.data.token}`);
      expect(shared.status).toBe(200);
      expect(shared.body.data.userName).toBeUndefined();
      expect(shared.body.data.range).toBe('month');
    });
  });

  describe('App Lock PIN limit', () => {
    it('five concurrent wrong PINs still freeze the lock', async () => {
      const setup = await request(app)
        .post('/api/auth/app-lock/setup')
        .set(auth())
        .send({ pin: '2468', password: 'SecondPass123' });
      expect(setup.status).toBe(200);

      const results = await Promise.all(
        Array.from({ length: 5 }, () =>
          request(app).post('/api/auth/app-lock/verify').set(auth()).send({ pin: '0000' })
        )
      );
      expect(results.map((r) => r.status)).toContain(429);

      const after = await request(app).post('/api/auth/app-lock/verify').set(auth()).send({ pin: '2468' });
      expect(after.status).toBe(429);
    });
  });

  describe('Student and thought tools', () => {
    it('non-string exam subject is a 400, not a 500', async () => {
      const res = await request(app)
        .post('/api/student/exams')
        .set(auth())
        .send({ subject: { a: 1 }, date: '2027-01-01' });
      expect(res.status).toBe(400);
    });

    it('non-string thought record fields are a 400', async () => {
      const res = await request(app)
        .post('/api/ai/thoughts')
        .set(auth())
        .send({ situation: ['x'], thought: 'y' });
      expect(res.status).toBe(400);
    });
  });
});
