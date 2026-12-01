const fs = require('fs');
const path = require('path');
const mongoose = require('mongoose');
const {
  app,
  request,
  createUser,
  authHeader,
  makeExpiredToken,
  makeTamperedToken,
} = require('../helpers/testHelpers');

describe('Backend API — System, Middleware, Security & Error Handling (§4.1)', () => {
  it('BE-SYS-001: GET /api/health and /health return 200 with required fields and Cache-Control: no-store', async () => {
    const r1 = await request(app).get('/api/health');
    expect(r1.status).toBe(200);
    expect(r1.headers['cache-control']).toBe('no-store');
    expect(r1.body).toEqual(
      expect.objectContaining({
        status: 'ok',
        success: true,
        version: '1.0.0',
        database: 'connected',
        aiModel: expect.any(String),
        aiConfigured: expect.any(Boolean),
        aiStatus: expect.any(String),
        geminiTier: expect.any(String),
        demoAiBanner: expect.any(Boolean),
        uptime: expect.any(Number),
      })
    );

    const r2 = await request(app).get('/health');
    expect(r2.status).toBe(200);
    expect(r2.body.database).toBe('connected');
  });

  it('BE-SYS-002: GET /api/health returns 503 when DB readyState !== 1', async () => {
    const origDesc = Object.getOwnPropertyDescriptor(mongoose.connection, 'readyState');
    Object.defineProperty(mongoose.connection, 'readyState', { value: 0, configurable: true });
    try {
      const res = await request(app).get('/api/health');
      expect(res.status).toBe(503);
      expect(res.body.database).toBe('disconnected');
    } finally {
      if (origDesc) Object.defineProperty(mongoose.connection, 'readyState', origDesc);
    }
  });

  it('BE-SYS-003: GET /api returns root payload and unknown /api/* returns 404 JSON', async () => {
    const root = await request(app).get('/api');
    expect(root.status).toBe(200);
    expect(root.body.success).toBe(true);
    expect(root.body.endpoints).toBeDefined();

    const notFound = await request(app).get('/api/does-not-exist');
    expect(notFound.status).toBe(404);
    expect(notFound.body).toEqual(
      expect.objectContaining({
        success: false,
        message: 'API endpoint not found',
        path: '/api/does-not-exist',
        method: 'GET',
      })
    );
  });

  it('BE-SYS-004: CORS allows configured origin & no-origin, blocks disallowed origin with 403, and exposes headers', async () => {
    const allowed = await request(app).get('/api').set('Origin', 'http://localhost:5173');
    expect(allowed.status).toBe(200);
    expect(allowed.headers['access-control-allow-origin']).toBe('http://localhost:5173');

    const preflight = await request(app)
      .options('/api/diary/entries')
      .set('Origin', 'http://localhost:5173')
      .set('Access-Control-Request-Method', 'POST');
    expect([200, 204]).toContain(preflight.status);
    expect(preflight.headers['access-control-allow-methods']).not.toContain('PATCH');

    const blocked = await request(app).get('/api').set('Origin', 'https://evil-site.example.com');
    expect(blocked.status).toBe(403);
    expect(blocked.body.message).toBe('Not allowed by CORS');
  });

  it('BE-SYS-005: Helmet headers present; invalid JSON -> 400 and >100kb payload -> 413', async () => {
    const badJson = await request(app)
      .post('/api/auth/login')
      .set('Content-Type', 'application/json')
      .send('{"broken":');
    expect(badJson.status).toBe(400);
    expect(badJson.headers['x-content-type-options']).toBe('nosniff');
    expect(badJson.body.message).toMatch(/Invalid JSON/i);

    const huge = await request(app)
      .post('/api/auth/login')
      .send({ email: 'a@b.com', password: 'x'.repeat(110 * 1024) });
    expect(huge.status).toBe(413);
    expect(huge.body.message).toMatch(/too large/i);
  });

  it('BE-SYS-006: Auth middleware rejects missing, malformed, expired, tampered, deleted-user, and stale-tokenVersion JWTs', async () => {
    const noTok = await request(app).get('/api/auth/me');
    expect(noTok.status).toBe(401);
    expect(noTok.body.code).toBe('TOKEN_INVALID');

    const badTok = await request(app).get('/api/auth/me').set('Authorization', 'Bearer not-a-jwt');
    expect(badTok.status).toBe(401);
    expect(badTok.body.code).toBe('TOKEN_INVALID');

    const { user, token } = await createUser();
    const expired = await request(app)
      .get('/api/auth/me')
      .set(authHeader(makeExpiredToken(user._id)));
    expect(expired.status).toBe(401);
    expect(expired.body.code).toBe('TOKEN_EXPIRED');

    const tampered = await request(app)
      .get('/api/auth/me')
      .set(authHeader(makeTamperedToken(user._id)));
    expect(tampered.status).toBe(401);
    expect(tampered.body.code).toBe('TOKEN_INVALID');

    // Stale tokenVersion after logout-all
    await request(app).post('/api/auth/logout-all').set(authHeader(token));
    const stale = await request(app).get('/api/auth/me').set(authHeader(token));
    expect(stale.status).toBe(401);
    expect(stale.body.code).toBe('TOKEN_EXPIRED');
  });

  it('BE-SYS-007: Global IP limiter (x-test-rate-limit) and per-user limiter (x-test-user-limit) enforce 429', async () => {
    const r1 = await request(app).get('/api').set('x-test-rate-limit', '1');
    const r2 = await request(app).get('/api').set('x-test-rate-limit', '1');
    const r3 = await request(app).get('/api').set('x-test-rate-limit', '1');
    expect([r1.status, r2.status]).toEqual([200, 200]);
    expect(r3.status).toBe(429);
    expect(r3.body.retryAfter).toBe(900);

    const { token } = await createUser();
    await request(app).get('/api/auth/me').set(authHeader(token)).set('x-test-user-limit', '1');
    await request(app).get('/api/auth/me').set(authHeader(token)).set('x-test-user-limit', '1');
    const u3 = await request(app).get('/api/auth/me').set(authHeader(token)).set('x-test-user-limit', '1');
    expect(u3.status).toBe(429);
  });

  it('BE-SYS-008: /uploads serves with Cross-Origin-Resource-Policy: cross-origin and blocks path traversal', async () => {
    const uploadsDir = path.join(__dirname, '..', '..', 'uploads', 'test_sys');
    fs.mkdirSync(uploadsDir, { recursive: true });
    fs.writeFileSync(path.join(uploadsDir, 'ok.txt'), 'hello');
    try {
      const ok = await request(app).get('/uploads/test_sys/ok.txt');
      expect(ok.status).toBe(200);
      expect(ok.headers['cross-origin-resource-policy']).toBe('cross-origin');

      const trav = await request(app).get('/uploads/..%2f.env');
      expect([400, 403, 404]).toContain(trav.status);
    } finally {
      fs.rmSync(uploadsDir, { recursive: true, force: true });
    }
  });
});
