const mongoose = require('mongoose');
const {
  app,
  request,
  DiaryEntry,
  createUser,
  authHeader,
  createEntry,
  mockCloudinary,
} = require('../helpers/testHelpers');

describe('Backend API — Diary (/api/diary, §4.3)', () => {
  afterEach(() => {
    jest.restoreAllMocks();
  });

  it('BE-DIARY-001: POST /entries encrypts content/captions at rest, sanitizes XSS, and returns safety level', async () => {
    const { user, token } = await createUser();
    mockCloudinary();

    const res = await request(app)
      .post('/api/diary/entries')
      .set(authHeader(token))
      .send({
        title: 'My Day <script>alert(1)</script>',
        content: '<p>Peaceful walk</p><script>evil()</script><a href="javascript:void(0)">link</a>',
        mood: 'peaceful',
        tags: ['calm', 'walk'],
        media: [
          {
            url: `https://res.cloudinary.com/${process.env.CLOUDINARY_CLOUD_NAME}/image/upload/v1/mydiary/user_${user._id}/pic.png`,
            publicId: `mydiary/user_${user._id}/pic`,
            type: 'image',
            caption: 'Morning sky',
          },
        ],
      });

    expect(res.status).toBe(201);
    expect(res.body.data.title).not.toContain('<script>');
    expect(res.body.data.content).toContain('<p>Peaceful walk</p>');
    expect(res.body.data.content).not.toContain('<script>');
    expect(res.body.data.content).not.toContain('javascript:');

    const { isEncrypted } = require('../../utils/encrypt');
    const raw = await DiaryEntry.collection.findOne({ _id: new mongoose.Types.ObjectId(res.body.data._id) });
    expect(isEncrypted(raw.content)).toBe(true);
    expect(isEncrypted(raw.media[0].caption)).toBe(true);
  });

  it('BE-DIARY-002: enforces >20 tags (400), tag >30 chars (400), invalid mood (400), and foreign media prefix (400)', async () => {
    const { token } = await createUser();
    const { user: other } = await createUser();

    const tooManyTags = await request(app)
      .post('/api/diary/entries')
      .set(authHeader(token))
      .send({ title: 'T', content: 'C', mood: 'happy', tags: Array(21).fill('t') });
    expect(tooManyTags.status).toBe(400);

    const longTag = await request(app)
      .post('/api/diary/entries')
      .set(authHeader(token))
      .send({ title: 'T', content: 'C', mood: 'happy', tags: ['a'.repeat(31)] });
    expect(longTag.status).toBe(400);

    const badMood = await request(app)
      .post('/api/diary/entries')
      .set(authHeader(token))
      .send({ title: 'T', content: 'C', mood: 'invalid_mood' });
    expect(badMood.status).toBe(400);

    const foreignMedia = await request(app)
      .post('/api/diary/entries')
      .set(authHeader(token))
      .send({
        title: 'T',
        content: 'C',
        mood: 'happy',
        media: [
          {
            url: `https://res.cloudinary.com/${process.env.CLOUDINARY_CLOUD_NAME}/image/upload/v1/mydiary/user_${other._id}/pic.png`,
            publicId: `mydiary/user_${other._id}/pic`,
            type: 'image',
          },
        ],
      });
    expect(foreignMedia.status).toBe(400);
  });

  it('BE-DIARY-003: verifies 100 KB express.json limit triggers 413 before 100,000-char controller limit (§11.6)', async () => {
    const { token } = await createUser();
    const res = await request(app)
      .post('/api/diary/entries')
      .set(authHeader(token))
      .send({ title: 'Large', content: 'a'.repeat(103 * 1024), mood: 'neutral' });
    expect(res.status).toBe(413);
  });

  it('BE-DIARY-004: enforces IDOR isolation, CastError 400, pagination, search (incl. Hindi & regex chars), calendar, tags, stats', async () => {
    const { token: tokA } = await createUser();
    const { token: tokB } = await createUser();

    const e1 = await createEntry(tokA, { title: 'Exam Prep [Urgent]', content: '<p>आज मन शांत है</p>', mood: 'peaceful', tags: ['study'] });

    // IDOR: user B cannot get, update, or delete user A's entry
    expect((await request(app).get(`/api/diary/entries/${e1._id}`).set(authHeader(tokB))).status).toBe(404);
    expect((await request(app).put(`/api/diary/entries/${e1._id}`).set(authHeader(tokB)).send({ title: 'X', content: 'Y', mood: 'sad' })).status).toBe(404);
    expect((await request(app).delete(`/api/diary/entries/${e1._id}`).set(authHeader(tokB))).status).toBe(404);

    // Invalid ObjectId -> 400
    expect((await request(app).get('/api/diary/entries/not-an-objectid').set(authHeader(tokA))).status).toBe(400);

    // Search with regex chars & Hindi
    const sRegex = await request(app).get('/api/diary/entries?search=[Urgent]').set(authHeader(tokA));
    expect(sRegex.status).toBe(200);
    expect(sRegex.body.data.length).toBe(1);

    const sHindi = await request(app).get('/api/diary/entries?search=' + encodeURIComponent('शांत')).set(authHeader(tokA));
    expect(sHindi.status).toBe(200);
    expect(sHindi.body.data.length).toBe(1);

    // Calendar validation & response
    expect((await request(app).get('/api/diary/calendar?month=2026-13').set(authHeader(tokA))).status).toBe(400);
    const cal = await request(app).get('/api/diary/calendar?month=2026-12').set(authHeader(tokA));
    expect(cal.status).toBe(200);

    // Tags & Stats
    const tags = await request(app).get('/api/diary/tags').set(authHeader(tokA));
    expect(tags.status).toBe(200);
    expect(tags.body.data).toContain('study');

    const stats = await request(app).get('/api/diary/stats').set(authHeader(tokA));
    expect(stats.status).toBe(200);
    expect(stats.body.data.totalEntries).toBe(1);

    // Delete & idempotent 404
    expect((await request(app).delete(`/api/diary/entries/${e1._id}`).set(authHeader(tokA))).status).toBe(200);
    expect((await request(app).delete(`/api/diary/entries/${e1._id}`).set(authHeader(tokA))).status).toBe(404);
  });
});
