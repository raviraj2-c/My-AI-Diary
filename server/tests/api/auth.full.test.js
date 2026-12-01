const crypto = require('crypto');
const {
  app,
  request,
  User,
  createUser,
  authHeader,
  freezeTime,
} = require('../helpers/testHelpers');

describe('Backend API — Auth & Account (/api/auth, §4.2)', () => {
  afterEach(() => {
    jest.useRealTimers();
    jest.restoreAllMocks();
  });

  describe('POST /api/auth/register', () => {
    it('BE-AUTH-001: registers 18+ user, hashes password, returns 201 + token without password', async () => {
      const res = await request(app).post('/api/auth/register').send({
        name: '  Aarav  ',
        email: 'AARAV@Example.COM',
        password: 'Password123',
        timezone: 'Asia/Kolkata',
        ageConfirmed: true,
      });
      expect(res.status).toBe(201);
      expect(res.headers['cache-control']).toBe('no-store');
      expect(res.body.success).toBe(true);
      expect(res.body.token).toBeTruthy();
      expect(res.body.user.password).toBeUndefined();
      expect(res.body.user.email).toBe('aarav@example.com');
      expect(res.body.user.name).toBe('Aarav');

      const dbUser = await User.findOne({ email: 'aarav@example.com' }).select('+password');
      expect(dbUser.password).toMatch(/^\$2[aby]\$/);
    });

    // BUG-002: POST /api/auth/register trims name but does not strip HTML tags (e.g. <b>Aarav</b>)
    it.failing('BE-AUTH-001b: BUG-002 — register should strip HTML tags from name', async () => {
      const res = await request(app).post('/api/auth/register').send({
        name: '<b>Aarav</b>',
        email: 'htmlname@example.com',
        password: 'Password123',
        ageConfirmed: true,
      });
      expect(res.body.user.name).toBe('Aarav');
    });

    it.each([
      ['missing ageConfirmed', { name: 'A', email: 'a1@b.com', password: 'Password123' }, 'AGE_CONFIRMATION_REQUIRED'],
      ['ageConfirmed false', { name: 'A', email: 'a2@b.com', password: 'Password123', ageConfirmed: false }, 'AGE_CONFIRMATION_REQUIRED'],
      ['invalid email', { name: 'A', email: 'not-email', password: 'Password123', ageConfirmed: true }, undefined],
      ['NoSQL injection email', { name: 'A', email: { $gt: '' }, password: 'Password123', ageConfirmed: true }, undefined],
      ['password < 8 chars', { name: 'A', email: 'a3@b.com', password: 'Pass1', ageConfirmed: true }, undefined],
      ['password letters only', { name: 'A', email: 'a4@b.com', password: 'OnlyLetters', ageConfirmed: true }, undefined],
      ['password digits only', { name: 'A', email: 'a5@b.com', password: '12345678', ageConfirmed: true }, undefined],
      ['password > 72 bytes', { name: 'A', email: 'a6@b.com', password: 'a1' + '😀'.repeat(20), ageConfirmed: true }, undefined],
      ['invalid timezone', { name: 'A', email: 'a7@b.com', password: 'Password123', timezone: 'Mars/Phobos', ageConfirmed: true }, undefined],
    ])('BE-AUTH-002: rejects %s with 400', async (_label, payload, expectedCode) => {
      const res = await request(app).post('/api/auth/register').send(payload);
      expect(res.status).toBe(400);
      expect(res.body.success).toBe(false);
      if (expectedCode) expect(res.body.code).toBe(expectedCode);
    });

    it('BE-AUTH-003: duplicate email (case-insensitive) returns 400 (documented trade-off §11.8)', async () => {
      await createUser({ email: 'dup@example.com' });
      const res = await request(app).post('/api/auth/register').send({
        name: 'Dup',
        email: '  DUP@example.com ',
        password: 'Password123',
        ageConfirmed: true,
      });
      expect(res.status).toBe(400);
      expect(res.body.message).toMatch(/already exists/i);
    });
  });

  describe('POST /api/auth/login & GET /api/auth/me', () => {
    it('BE-AUTH-004: login succeeds case-insensitively; wrong password & unknown email return identical 401 BAD_CREDENTIALS', async () => {
      await createUser({ email: 'login@example.com', password: 'Password123' });

      const ok = await request(app).post('/api/auth/login').send({
        email: 'LOGIN@Example.com',
        password: 'Password123',
      });
      expect(ok.status).toBe(200);
      expect(ok.body.token).toBeTruthy();

      const wrongPass = await request(app).post('/api/auth/login').send({
        email: 'login@example.com',
        password: 'WrongPassword1',
      });
      const unknownEmail = await request(app).post('/api/auth/login').send({
        email: 'nobody@example.com',
        password: 'WrongPassword1',
      });
      expect(wrongPass.status).toBe(401);
      expect(unknownEmail.status).toBe(401);
      expect(wrongPass.body.code).toBe('BAD_CREDENTIALS');
      expect(unknownEmail.body.code).toBe('BAD_CREDENTIALS');
      expect(wrongPass.body.message).toBe(unknownEmail.body.message);
    });

    it('BE-AUTH-005: GET /api/auth/me returns profile without password or appLockPinHash', async () => {
      const { token } = await createUser();
      const res = await request(app).get('/api/auth/me').set(authHeader(token));
      expect(res.status).toBe(200);
      expect(res.body.user.password).toBeUndefined();
      expect(res.body.user.appLockPinHash).toBeUndefined();
    });
  });

  describe('PUT /api/auth/settings (validation & mass assignment)', () => {
    it('BE-AUTH-006: updates allowed settings and ignores mass-assignment fields', async () => {
      const { user, token } = await createUser();
      const res = await request(app)
        .put('/api/auth/settings')
        .set(authHeader(token))
        .send({
          theme: 'dark',
          fontSize: 'large',
          fontFamily: 'serif',
          language: 'hi',
          country: 'IN',
          allowAIFeatures: true,
          allowDiaryAI: true,
          isStudent: true,
          reminderEnabled: true,
          reminderTime: '21:30',
          trustedContact: { name: 'Mom', phone: '+919876543210', relation: 'Mother' },
          tokenVersion: 99,
          appLockEnabled: true,
        });
      expect(res.status).toBe(200);
      expect(res.body.settings.theme).toBe('dark');
      expect(res.body.settings.language).toBe('hi');

      const fresh = await User.findById(user._id);
      expect(fresh.tokenVersion).toBe(0);
      expect(fresh.appLockEnabled).toBe(false);
    });

    it('BE-AUTH-007: rejects invalid enum values with 400', async () => {
      const { token } = await createUser();
      const res = await request(app)
        .put('/api/auth/settings')
        .set(authHeader(token))
        .send({ theme: 'neon' });
      expect(res.status).toBe(400);
    });
  });

  describe('Password reset, change, logout-all, app-lock & delete-account aliases', () => {
    it('BE-AUTH-008: forgot-password returns generic 200; reset-password hashes token, rotates tokenVersion, and is single-use', async () => {
      const { user, email, token: oldJwt } = await createUser({ email: 'reset@example.com' });

      const f1 = await request(app).post('/api/auth/forgot-password').send({ email });
      const f2 = await request(app).post('/api/auth/forgot-password').send({ email: 'missing@example.com' });
      expect(f1.status).toBe(200);
      expect(f2.status).toBe(200);
      expect(f1.body.message).toBe(f2.body.message);

      // Set known reset token hash directly to simulate email capture
      const rawToken = 'reset_raw_token_abc123';
      const hashed = crypto.createHash('sha256').update(rawToken).digest('hex');
      await User.findByIdAndUpdate(user._id, {
        resetPasswordToken: hashed,
        resetPasswordExpire: new Date(Date.now() + 3600000),
      });

      const resetRes = await request(app).post('/api/auth/reset-password').send({
        token: rawToken,
        password: 'NewPassword123',
      });
      expect(resetRes.status).toBe(200);

      // Old JWT is now invalid
      const meOld = await request(app).get('/api/auth/me').set(authHeader(oldJwt));
      expect(meOld.status).toBe(401);

      // Single-use: second reset fails
      const reuse = await request(app).post('/api/auth/reset-password').send({
        token: rawToken,
        password: 'AnotherPass123',
      });
      expect(reuse.status).toBe(400);
    });

    it('BE-AUTH-009: app-lock setup, 5-attempt 60s lockout with fake timers, and disable', async () => {
      const { token, password } = await createUser();
      const setup = await request(app)
        .post('/api/auth/app-lock/setup')
        .set(authHeader(token))
        .send({ pin: '1234', password });
      expect(setup.status).toBe(200);

      const unfreeze = freezeTime('2026-06-15T10:00:00.000Z');
      for (let i = 0; i < 4; i++) {
        const fail = await request(app).post('/api/auth/app-lock/verify').set(authHeader(token)).send({ pin: '9999' });
        expect(fail.status).toBe(401);
        expect(fail.body.attemptsRemaining).toBe(4 - i);
      }
      const fifth = await request(app).post('/api/auth/app-lock/verify').set(authHeader(token)).send({ pin: '9999' });
      expect(fifth.status).toBe(429);
      expect(fifth.body.lockedSeconds).toBe(60);

      // Advance clock 61s -> unlock works
      jest.setSystemTime(new Date('2026-06-15T10:01:01.000Z'));
      const ok = await request(app).post('/api/auth/app-lock/verify').set(authHeader(token)).send({ pin: '1234' });
      expect(ok.status).toBe(200);
      unfreeze();

      const dis = await request(app).post('/api/auth/app-lock/disable').set(authHeader(token)).send({ password });
      expect(dis.status).toBe(200);
    });

    it.each([
      ['POST', '/api/auth/delete-account'],
      ['DELETE', '/api/auth/delete-account'],
      ['DELETE', '/api/auth/account'],
    ])('BE-AUTH-010: %s %s deletes account and invalidates token (§11.9)', async (method, url) => {
      const { token, password } = await createUser();
      const res = await request(app)[method.toLowerCase()](url).set(authHeader(token)).send({ password });
      expect(res.status).toBe(200);
      const after = await request(app).get('/api/auth/me').set(authHeader(token));
      expect(after.status).toBe(401);
    });
  });
});
