/**
 * Regression tests for the production-readiness audit fixes (December 2026).
 */
const fs = require('fs');
const crypto = require('crypto');
const path = require('path');
const request = require('supertest');
const app = require('../app');
const { User } = require('../config/models');
const errorHandler = require('../middleware/errorHandler');

const PASSWORD = 'AuditPassword123';

async function registerUser() {
  const res = await request(app)
    .post('/api/auth/register')
    .send({
      name: 'Audit Tester',
      email: `audit-${Date.now()}-${Math.random().toString(36).slice(2)}@example.com`,
      password: PASSWORD,
      ageConfirmed: true
    });
  return { token: res.body.token, user: res.body.user };
}

describe('Audit fixes', () => {
  describe('Invalid client input returns 4xx, never 500', () => {
    let token;
    beforeEach(async () => {
      ({ token } = await registerUser());
    });

    it.each([
      '/api/diary/entries?startDate=garbage',
      '/api/wellness/checkins?endDate=not-a-date',
      '/api/export/entries?startDate=bad'
    ])('GET %s -> 400', async (url) => {
      const res = await request(app).get(url).set('Authorization', `Bearer ${token}`);
      expect(res.status).toBe(400);
      expect(res.body.success).toBe(false);
      expect(res.body.message).toMatch(/Invalid date input/);
    });

    it('non-numeric ?limit falls back to a sane default instead of NaN', async () => {
      const res = await request(app)
        .get('/api/wellness/checkins?limit=abc')
        .set('Authorization', `Bearer ${token}`);
      expect(res.status).toBe(200);
      expect(Array.isArray(res.body.data)).toBe(true);
    });

    it('habit log with an unparseable date -> 400', async () => {
      const res = await request(app)
        .post('/api/wellness/habits')
        .set('Authorization', `Bearer ${token}`)
        .send({ date: 'bad' });
      expect(res.status).toBe(400);
    });

    it('non-string password on delete-account / app-lock disable is a 401, not a bcrypt 500', async () => {
      const del = await request(app)
        .post('/api/auth/delete-account')
        .set('Authorization', `Bearer ${token}`)
        .send({ password: ['x'] });
      expect(del.status).toBe(401);

      const dis = await request(app)
        .post('/api/auth/app-lock/disable')
        .set('Authorization', `Bearer ${token}`)
        .send({ password: ['x'], pin: { a: 1 } });
      expect(dis.status).toBe(401);
    });

    it('reflect with non-string content -> 400', async () => {
      const res = await request(app)
        .post('/api/ai/reflect')
        .set('Authorization', `Bearer ${token}`)
        .send({ content: ['x'], mood: { $ne: 1 } });
      expect(res.status).toBe(400);
    });
  });

  describe('App Lock PIN cannot be brute-forced through /app-lock/disable', () => {
    it('locks out after 5 wrong PINs and keeps the lock enabled', async () => {
      const { token, user } = await registerUser();
      const auth = { Authorization: `Bearer ${token}` };

      const setup = await request(app)
        .post('/api/auth/app-lock/setup')
        .set(auth)
        .send({ pin: '1234', password: PASSWORD, timeoutMinutes: 'abc' });
      expect(setup.status).toBe(200);

      // Invalid timeout input is clamped, not stored as NaN
      const afterSetup = await User.findById(user.id);
      expect(afterSetup.appLockTimeoutMinutes).toBe(5);

      for (let i = 0; i < 5; i++) {
        const res = await request(app).post('/api/auth/app-lock/disable').set(auth).send({ pin: '0000' });
        expect(res.status).toBe(401);
      }

      // Now frozen: even the correct PIN is refused until the cooldown ends
      const frozen = await request(app).post('/api/auth/app-lock/disable').set(auth).send({ pin: '1234' });
      expect(frozen.status).toBe(429);

      const dbUser = await User.findById(user.id);
      expect(dbUser.appLockEnabled).toBe(true);
      expect(dbUser.appLockLockedUntil).toBeTruthy();

      // The account password still works as the recovery path
      const byPassword = await request(app).post('/api/auth/app-lock/disable').set(auth).send({ password: PASSWORD });
      expect(byPassword.status).toBe(200);
    });

    it('correct PIN still disables the lock', async () => {
      const { token } = await registerUser();
      const auth = { Authorization: `Bearer ${token}` };
      await request(app).post('/api/auth/app-lock/setup').set(auth).send({ pin: '4321', password: PASSWORD });
      const res = await request(app).post('/api/auth/app-lock/disable').set(auth).send({ pin: '4321' });
      expect(res.status).toBe(200);
    });
  });

  describe('Ask My Diary respects the production free-tier privacy guard', () => {
    const saved = {};
    beforeEach(() => {
      for (const k of ['NODE_ENV', 'GEMINI_TIER', 'ALLOW_FREE_TIER_DIARY_AI']) saved[k] = process.env[k];
    });
    afterEach(() => {
      for (const [k, v] of Object.entries(saved)) {
        if (v === undefined) delete process.env[k];
        else process.env[k] = v;
      }
    });

    it('returns 403 FREE_TIER_DIARY_AI_DISABLED in production on the free tier', async () => {
      const { token } = await registerUser();
      process.env.NODE_ENV = 'production';
      process.env.GEMINI_TIER = 'free';
      delete process.env.ALLOW_FREE_TIER_DIARY_AI;

      const res = await request(app)
        .post('/api/ai/ask-diary')
        .set('Authorization', `Bearer ${token}`)
        .send({ question: 'What made me happy this week?' });
      expect(res.status).toBe(403);
      expect(res.body.code).toBe('FREE_TIER_DIARY_AI_DISABLED');
    });
  });

  describe('Forgot-password is rate limited even though it always "succeeds"', () => {
    it('blocks the third request for the same email in a window (test limit = 2)', async () => {
      const email = `flood-${Date.now()}@example.com`;
      const call = () =>
        request(app).post('/api/auth/forgot-password').set('x-test-reset-limit', '1').send({ email });
      expect((await call()).status).toBe(200);
      expect((await call()).status).toBe(200);
      const blocked = await call();
      expect(blocked.status).toBe(429);
      expect(blocked.body.message).toMatch(/password reset/i);
    });
  });

  describe('Password reset accepts the field the frontend sends', () => {
    it.each(['password', 'newPassword'])('resets with body field "%s"', async (field) => {
      const { user } = await registerUser();
      const raw = crypto.randomBytes(32).toString('hex');
      await User.findByIdAndUpdate(user.id, {
        resetPasswordToken: crypto.createHash('sha256').update(raw).digest('hex'),
        resetPasswordExpires: Date.now() + 10 * 60 * 1000
      });

      const res = await request(app)
        .post('/api/auth/reset-password')
        .send({ token: raw, [field]: 'BrandNew789' });
      expect(res.status).toBe(200);

      const dbUser = await User.findById(user.id).select('+password');
      expect(await dbUser.matchPassword('BrandNew789')).toBe(true);
    });
  });

  describe('Account deletion removes locally stored uploads', () => {
    it('deletes server/uploads/user_<id>', async () => {
      const { token, user } = await registerUser();
      const dir = path.join(__dirname, '..', 'uploads', `user_${user.id}`);
      fs.mkdirSync(dir, { recursive: true });
      fs.writeFileSync(path.join(dir, 'photo.png'), 'x');

      const res = await request(app)
        .post('/api/auth/delete-account')
        .set('Authorization', `Bearer ${token}`)
        .send({ password: PASSWORD });
      expect(res.status).toBe(200);
      expect(fs.existsSync(dir)).toBe(false);
    });
  });

  describe('errorHandler hides internal 500 messages in production', () => {
    const mockRes = () => {
      const res = {};
      res.status = jest.fn(() => res);
      res.json = jest.fn(() => res);
      return res;
    };
    const savedEnv = process.env.NODE_ENV;
    afterEach(() => {
      process.env.NODE_ENV = savedEnv;
    });

    it('masks the message of an unexpected error', () => {
      process.env.NODE_ENV = 'production';
      const res = mockRes();
      const spy = jest.spyOn(console, 'error').mockImplementation(() => {});
      errorHandler(new Error('connection to 10.0.0.5:27017 refused'), {}, res, () => {});
      spy.mockRestore();
      expect(res.status).toHaveBeenCalledWith(500);
      expect(res.json.mock.calls[0][0].message).toBe('Server Error');
    });

    it('keeps the message of a 4xx error', () => {
      process.env.NODE_ENV = 'production';
      const res = mockRes();
      const err = new Error('Invalid date input');
      err.statusCode = 400;
      errorHandler(err, {}, res, () => {});
      expect(res.status).toHaveBeenCalledWith(400);
      expect(res.json.mock.calls[0][0].message).toBe('Invalid date input');
    });
  });
});
