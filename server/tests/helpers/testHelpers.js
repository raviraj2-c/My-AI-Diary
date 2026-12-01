const jwt = require('jsonwebtoken');
const request = require('supertest');
const app = require('../../app');
const { User, DiaryEntry } = require('../../config/models');
const cloudinaryConfig = require('../../config/cloudinary');

/**
 * Registers a user via /api/auth/register (or creates directly if options.direct)
 * and returns { user, token, email, password }.
 */
async function createUser(overrides = {}) {
  const unique = `${Date.now()}_${Math.random().toString(36).slice(2, 8)}`;
  const email = overrides.email || `user_${unique}@example.com`;
  const password = overrides.password || 'StrongPass123';
  const name = overrides.name || 'Test User';
  const timezone = overrides.timezone || 'UTC';

  const res = await request(app)
    .post('/api/auth/register')
    .send({
      name,
      email,
      password,
      timezone,
      ageConfirmed: overrides.ageConfirmed !== undefined ? overrides.ageConfirmed : true,
    });

  if (res.status !== 201) {
    throw new Error(`createUser failed (${res.status}): ${JSON.stringify(res.body)}`);
  }

  if (
    overrides.allowAIFeatures !== undefined ||
    overrides.allowDiaryAI !== undefined ||
    overrides.isStudent !== undefined
  ) {
    await User.findByIdAndUpdate(res.body.user.id || res.body.user._id, {
      ...(overrides.allowAIFeatures !== undefined ? { allowAIFeatures: overrides.allowAIFeatures } : {}),
      ...(overrides.allowDiaryAI !== undefined ? { allowDiaryAI: overrides.allowDiaryAI } : {}),
      ...(overrides.isStudent !== undefined ? { isStudent: overrides.isStudent } : {}),
    });
  }

  const user = await User.findById(res.body.user.id || res.body.user._id);
  return { user, token: res.body.token, email, password };
}

function authHeader(token) {
  return { Authorization: `Bearer ${token}` };
}

function makeExpiredToken(userId, tokenVersion = 0) {
  return jwt.sign({ id: userId, tokenVersion }, process.env.JWT_SECRET, { expiresIn: '-10s' });
}

function makeTamperedToken(userId, secret = 'wrong-secret-key-000000000000000000') {
  return jwt.sign({ id: userId, tokenVersion: 0 }, secret, { expiresIn: '1h' });
}

async function createEntry(token, overrides = {}) {
  const res = await request(app)
    .post('/api/diary/entries')
    .set(authHeader(token))
    .send({
      title: overrides.title || 'Sample Entry',
      content: overrides.content || '<p>Sample reflection content for testing.</p>',
      mood: overrides.mood || 'peaceful',
      tags: overrides.tags || ['test'],
      ...(overrides.entryDate ? { entryDate: overrides.entryDate } : {}),
      ...(overrides.aiExcluded !== undefined ? { aiExcluded: overrides.aiExcluded } : {}),
      ...(overrides.media ? { media: overrides.media } : {}),
    });
  if (res.status !== 201) {
    throw new Error(`createEntry failed (${res.status}): ${JSON.stringify(res.body)}`);
  }
  return res.body.data;
}

/**
 * Mocks global.fetch for Gemini API calls without hitting the network.
 */
function mockLLM({ text = '{"ok":true}', status = 200, ok = true, blockReason = null, finishReason = 'STOP', rejectWith = null } = {}) {
  process.env.GEMINI_API_KEY = 'AIzaSyFakeKeyForUnitTestsOnly1234567890';
  return jest.spyOn(global, 'fetch').mockImplementation(async () => {
    if (rejectWith) throw rejectWith;
    return {
      ok,
      status,
      json: async () => {
        if (!ok) {
          return { error: { message: typeof text === 'string' ? text : 'Gemini error' } };
        }
        if (blockReason) {
          return { promptFeedback: { blockReason }, candidates: [] };
        }
        if (text === null) {
          return { candidates: [] };
        }
        return {
          candidates: [
            {
              finishReason,
              content: { parts: [{ text }] },
            },
          ],
        };
      },
      text: async () => (typeof text === 'string' ? text : JSON.stringify(text)),
    };
  });
}

function mockCloudinary() {
  jest.spyOn(cloudinaryConfig, 'isCloudinaryConfigured').mockReturnValue(true);
  jest.spyOn(cloudinaryConfig, 'deleteCloudinaryMedia').mockResolvedValue({ result: 'ok' });
  jest.spyOn(cloudinaryConfig, 'deleteCloudinaryFolder').mockResolvedValue();
  jest.spyOn(cloudinaryConfig, 'generateThumbnailUrl').mockImplementation((id) => `https://res.cloudinary.com/mydiary_dev/image/upload/w_300/${id}.jpg`);
  jest.spyOn(cloudinaryConfig.cloudinary.uploader, 'upload_stream').mockImplementation((opts, cb) => {
    const { Writable } = require('stream');
    const w = new Writable({
      write(_c, _e, next) {
        next();
      },
    });
    w.on('finish', () => {
      cb(null, {
        secure_url: `https://res.cloudinary.com/${process.env.CLOUDINARY_CLOUD_NAME}/image/upload/v1/${opts.folder}/mock_asset.png`,
        public_id: `${opts.folder}/mock_asset`,
        bytes: 128,
        format: 'png',
      });
    });
    return w;
  });
}

function freezeTime(isoString = '2026-06-15T10:00:00.000Z') {
  jest.useFakeTimers({ doNotFake: ['nextTick', 'setImmediate'] });
  jest.setSystemTime(new Date(isoString));
  return () => jest.useRealTimers();
}

module.exports = {
  app,
  request,
  User,
  DiaryEntry,
  createUser,
  authHeader,
  makeExpiredToken,
  makeTamperedToken,
  createEntry,
  mockLLM,
  mockCloudinary,
  freezeTime,
};
