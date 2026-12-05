const { app, request, createUser, authHeader, createEntry } = require('../helpers/testHelpers');
const { CheckIn, GratitudeEntry, CopingPlan } = require('../../config/models');
const { isEncrypted } = require('../../utils/encrypt');

describe('Backend API — Wellness (/api/wellness, §4.4)', () => {
  it('BE-WELL-001: Check-ins enforce 1-10 moodScore (§11.1), 500-char note, encryption, and today alias', async () => {
    const { user, token } = await createUser();

    expect((await request(app).post('/api/wellness/checkins').set(authHeader(token)).send({ moodScore: 0 })).status).toBe(400);
    expect((await request(app).post('/api/wellness/checkins').set(authHeader(token)).send({ moodScore: 11 })).status).toBe(400);
    expect((await request(app).post('/api/wellness/checkins').set(authHeader(token)).send({ moodScore: 'abc' })).status).toBe(400);
    expect((await request(app).post('/api/wellness/checkins').set(authHeader(token)).send({ moodScore: 7, note: 'x'.repeat(501) })).status).toBe(400);

    const ok = await request(app)
      .post('/api/wellness/check-ins')
      .set(authHeader(token))
      .send({ moodScore: 8, stress: 2, sleepHours: 7.5, note: 'Slept well today' });
    expect(ok.status).toBe(200);

    const raw = await CheckIn.collection.findOne({ user: user._id });
    expect(isEncrypted(raw.note)).toBe(true);

    const today = await request(app).get('/api/wellness/check-ins/today').set(authHeader(token));
    expect(today.status).toBe(200);
    expect(today.body.data.moodScore).toBe(8);
  });

  it('BE-WELL-002: Habits, Gratitude (random + delete + IDOR), Favorites, Pins, Happy Box, Calm Sessions', async () => {
    const { user: uA, token: tokA } = await createUser();
    const { token: tokB } = await createUser();

    const hab = await request(app)
      .post('/api/wellness/habits')
      .set(authHeader(tokA))
      .send({ waterGlasses: 6, exerciseMinutes: 30, sleepHours: 8 });
    expect(hab.status).toBe(200);
    expect((await request(app).get('/api/wellness/habits/today').set(authHeader(tokA))).status).toBe(200);

    // Gratitude
    expect((await request(app).post('/api/wellness/gratitude').set(authHeader(tokA)).send({ items: [] })).status).toBe(400);
    expect((await request(app).post('/api/wellness/gratitude').set(authHeader(tokA)).send({ items: ['x'.repeat(201)] })).status).toBe(400);
    const g = await request(app).post('/api/wellness/gratitude').set(authHeader(tokA)).send({ items: ['Morning tea', 'Sunny walk'] });
    expect(g.status).toBe(201);
    const rawG = await GratitudeEntry.collection.findOne({ user: uA._id });
    expect(isEncrypted(rawG.items[0])).toBe(true);

    const rnd = await request(app).get('/api/wellness/gratitude/random').set(authHeader(tokA));
    expect(rnd.status).toBe(200);
    expect(['Morning tea', 'Sunny walk']).toContain(rnd.body.data.item);

    expect((await request(app).delete(`/api/wellness/gratitude/${g.body.data._id}`).set(authHeader(tokB))).status).toBe(404);
    expect((await request(app).delete(`/api/wellness/gratitude/${g.body.data._id}`).set(authHeader(tokA))).status).toBe(200);

    // Favorites, Pins, Happy Box
    const entry = await createEntry(tokA);
    const fav = await request(app).post(`/api/wellness/favorites/${entry._id}`).set(authHeader(tokA));
    expect(fav.status).toBe(200);
    expect(fav.body.isFavorite).toBe(true);
    const pin = await request(app).post(`/api/wellness/pins/${entry._id}`).set(authHeader(tokA));
    expect(pin.status).toBe(200);
    expect(pin.body.isPinned).toBe(true);
    const hb = await request(app).get('/api/wellness/happy-box').set(authHeader(tokA));
    expect(hb.status).toBe(200);
    expect(hb.body.data.favorites.length).toBe(1);

    // Calm sessions
    expect((await request(app).post('/api/wellness/calm-sessions').set(authHeader(tokA)).send({})).status).toBe(400);
    expect((await request(app).post('/api/wellness/calm-sessions').set(authHeader(tokA)).send({ type: 'breathing', durationMinutes: 5 })).status).toBe(201);
  });

  it('BE-WELL-003: Self-checks (PHQ-9 item 9 crisis, GAD-7 server scoring), Year Pixels, Mood Days, Home Summary, Coping Plan', async () => {
    const { token } = await createUser();

    // PHQ-9 invalid length / invalid value
    expect((await request(app).post('/api/wellness/self-checks').set(authHeader(token)).send({ type: 'PHQ-9', answers: [0, 1] })).status).toBe(400);
    expect((await request(app).post('/api/wellness/self-checks').set(authHeader(token)).send({ type: 'GAD-7', answers: [0, 0, 0, 0, 0, 0, 4] })).status).toBe(400);

    // PHQ-9 item 9 > 0 -> safety level high/concern
    const phq = await request(app)
      .post('/api/wellness/self-checks')
      .set(authHeader(token))
      .send({ type: 'PHQ-9', answers: [1, 1, 1, 1, 1, 0, 0, 0, 2], severity: 'minimal' });
    expect(phq.status).toBe(201);
    expect(phq.body.data.score).toBe(7); // server-recomputed
    expect(phq.body.safety.level).not.toBe('none');

    // Year pixels boundaries
    expect((await request(app).get('/api/wellness/year-pixels?year=1999').set(authHeader(token))).status).toBe(400);
    expect((await request(app).get('/api/wellness/year-pixels?year=2026').set(authHeader(token))).status).toBe(200);

    // Mood days boundaries
    expect((await request(app).get('/api/wellness/mood-days?from=2026-06-10&to=2026-06-01').set(authHeader(token))).status).toBe(400);
    expect((await request(app).get('/api/wellness/mood-days?from=2026-06-01&to=2026-06-10').set(authHeader(token))).status).toBe(200);

    // Home summary
    expect((await request(app).get('/api/wellness/home-summary').set(authHeader(token))).status).toBe(200);

    // Coping plan endpoint returns 200
    const cp = await request(app)
      .put('/api/wellness/coping-plan')
      .set(authHeader(token))
      .send({ warningSigns: ['Insomnia'], copingStrategies: ['Box breathing'] });
    expect(cp.status).toBe(200);
  });

  // BUG-003 (test corrected): each coping-plan list is stored as ONE encrypted string, not an array of strings
  it('BE-WELL-003b: BUG-003 — CopingPlan warningSigns encrypted at rest in raw Mongo', async () => {
    const { user, token } = await createUser();
    await request(app)
      .put('/api/wellness/coping-plan')
      .set(authHeader(token))
      .send({ warningSigns: ['Insomnia'] });
    const rawCp = await CopingPlan.collection.findOne({ user: user._id });
    expect(typeof rawCp.warningSigns).toBe('string');
    expect(isEncrypted(rawCp.warningSigns)).toBe(true);
    expect(rawCp.warningSigns).not.toContain('Insomnia');
  });

  it('BE-WELL-004: Counselor share link is public, noindex, no-store, aggregate-only, and revocable', async () => {
    const { token: tokA } = await createUser();
    const { token: tokB } = await createUser();
    await createEntry(tokA, { title: 'SECRET_DIARY_TITLE', content: '<p>SECRET_RAW_BODY</p>' });

    const created = await request(app).post('/api/wellness/counselor-share').set(authHeader(tokA)).send({ range: 'month' });
    expect(created.status).toBe(201);
    const shareToken = created.body.data.token;

    const pub = await request(app).get(`/api/wellness/shared/${shareToken}`);
    expect(pub.status).toBe(200);
    expect(pub.headers['x-robots-tag']).toBe('noindex, nofollow');
    expect(pub.headers['cache-control']).toBe('no-store');
    const serialized = JSON.stringify(pub.body);
    expect(serialized).not.toContain('SECRET_DIARY_TITLE');
    expect(serialized).not.toContain('SECRET_RAW_BODY');

    // User B cannot revoke user A's token
    expect((await request(app).delete(`/api/wellness/counselor-share/${shareToken}`).set(authHeader(tokB))).status).toBe(404);
    expect((await request(app).delete(`/api/wellness/counselor-share/${shareToken}`).set(authHeader(tokA))).status).toBe(200);
    expect((await request(app).get(`/api/wellness/shared/${shareToken}`)).status).toBe(404);
  });
});
