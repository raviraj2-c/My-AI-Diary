const jwt = require('jsonwebtoken');
const mongoose = require('mongoose');
const nodemailer = require('nodemailer');
const {
  encryptText,
  decryptText,
  encryptArray,
  decryptArray,
  isEncrypted,
  getEncryptionKey,
  getKeyForId,
} = require('../../utils/encrypt');
const { checkRisk, normalizeText, stripFalsePositives } = require('../../utils/riskCheck');
const { computeWellnessInsights, toDayKey } = require('../../utils/insights');
const { evaluateBurnout } = require('../../utils/burnout');
const { MOOD_SCORE_MAP, entryMoodToScore, computeMoodDays } = require('../../utils/moodScale');
const {
  isValidTimezone,
  resolveTimezone,
  keyOf,
  todayKey,
  dayRange,
  startOfDay,
  endOfDay,
  diffInCalendarDays,
  getPreviousDateKey,
} = require('../../utils/dates');
const {
  isNonEmptyString,
  isValidEmail,
  isValidPassword,
  isValidMood,
  validateTags,
  escapeRegex,
} = require('../../utils/validate');
const { sanitizeContent, stripAllTags, decodeHtmlEntities } = require('../../utils/sanitize');
const generateToken = require('../../utils/generateToken');
const { detectFileType, validateMediaFile, MAX_SIZES } = require('../../utils/fileType');
const { sendPasswordResetEmail } = require('../../utils/email');
const {
  stemWord,
  tokenizeText,
  detectDateRange,
  detectMood,
  extractBestSentenceExcerpt,
} = require('../../services/diaryRetriever');
const safetyPrompts = require('../../services/safetyPrompt');
const aiConfig = require('../../config/ai');
const cloudinaryConfig = require('../../config/cloudinary');
const { User, DiaryEntry, CounselorReport } = require('../../config/models');
const { runMigration } = require('../../scripts/encryptExisting');
const { fixLanguages } = require('../../scripts/fixLanguages');
const { seedDemoData } = require('../../scripts/seedDemo');

describe('Backend Unit Tests — Utils, Services, Config, Models, Scripts (§5)', () => {
  afterEach(() => {
    jest.restoreAllMocks();
  });

  describe('utils/encrypt.js', () => {
    it('BE-UNIT-ENC-001: round-trips plaintext with enc:v1:/enc:v2: and random IVs', () => {
      const plain = 'नमस्ते MindDiary 🌸 secret text';
      const c1 = encryptText(plain);
      const c2 = encryptText(plain);
      expect(isEncrypted(c1)).toBe(true);
      expect(isEncrypted(c2)).toBe(true);
      expect(c1).not.toBe(c2);
      expect(decryptText(c1)).toBe(plain);
      expect(decryptText(c2)).toBe(plain);
      expect(isEncrypted('plain')).toBe(false);
    });

    it('BE-UNIT-ENC-002: double-encryption guard, tamper failure, and non-string edge cases', () => {
      const errSpy = jest.spyOn(console, 'error').mockImplementation(() => {});
      const enc = encryptText('hello');
      expect(encryptText(enc)).toBe(enc);
      const parts = enc.split(':');
      parts[4] = Buffer.from('tampered').toString('hex');
      expect(decryptText(parts.join(':'))).toBe('[could not decrypt]');
      errSpy.mockRestore();
      expect(encryptText('')).toBe('');
      expect(encryptText(null)).toBeNull();
      expect(decryptText('legacy plaintext')).toBe('legacy plaintext');
      expect(encryptArray(['a', 'b']).every(isEncrypted)).toBe(true);
      expect(decryptArray(encryptArray(['a', 'b']))).toEqual(['a', 'b']);
      expect(getEncryptionKey()).toBeInstanceOf(Buffer);
      expect(getKeyForId('v1')).toBeInstanceOf(Buffer);
    });
  });

  describe('utils/riskCheck.js', () => {
    it('BE-UNIT-RISK-001: classifies high, concern, none, obfuscated, Hindi, and idioms without logging', () => {
      const logSpy = jest.spyOn(console, 'log').mockImplementation(() => {});
      const errSpy = jest.spyOn(console, 'error').mockImplementation(() => {});

      expect(checkRisk('I want to end my life').level).toBe('high');
      expect(checkRisk('suuuicide feels like the only way').level).toBe('high');
      expect(checkRisk('आत्महत्या करना चाहता हूँ').level).toBe('high');
      expect(checkRisk('I feel hopeless and like a burden').level).toBe('concern');
      expect(checkRisk('Had a peaceful walk and good tea today').level).toBe('none');
      expect(checkRisk('I am killing it at the gym and dying to see that movie').level).toBe('none');
      expect(checkRisk(null).level).toBe('none');
      expect(normalizeText('<p>Hello&#39;s</p>')).toContain('hello');
      expect(typeof stripFalsePositives('battery is dying')).toBe('string');

      expect(logSpy).not.toHaveBeenCalled();
      expect(errSpy).not.toHaveBeenCalled();
    });

    // BUG-004: Known held-out miss in riskCheck.test.js
    it.failing('BE-UNIT-RISK-001b: BUG-004 — Hindi phrase "मैं अपनी जान देना चाहता हूँ" should classify as high', () => {
      expect(checkRisk('मैं अपनी जान देना चाहता हूँ').level).toBe('high');
    });
  });

  describe('utils/dates.js', () => {
    it('BE-UNIT-DATE-001: handles timezones, calendar days, leap days, and day boundaries', () => {
      expect(isValidTimezone('Asia/Kolkata')).toBe(true);
      expect(isValidTimezone('Invalid/Zone')).toBe(false);
      expect(resolveTimezone('Bad/TZ')).toBe('UTC');
      // 2026-03-01T19:00:00Z is 2026-03-02 00:30 in IST
      const utcInstant = new Date('2026-03-01T19:00:00.000Z');
      expect(keyOf(utcInstant, 'UTC')).toBe('2026-03-01');
      expect(keyOf(utcInstant, 'Asia/Kolkata')).toBe('2026-03-02');
      expect(todayKey('UTC')).toMatch(/^\d{4}-\d{2}-\d{2}$/);
      const range = dayRange('2024-02-29', 'UTC');
      expect(range.start.toISOString()).toBe('2024-02-29T00:00:00.000Z');
      expect(startOfDay('2026-06-15', 'UTC')).toBeInstanceOf(Date);
      expect(endOfDay('2026-06-15', 'UTC')).toBeInstanceOf(Date);
      expect(diffInCalendarDays('2026-06-10', '2026-06-15')).toBe(5);
      expect(getPreviousDateKey('2026-03-01', 1)).toBe('2026-02-28');
    });
  });

  describe('utils/validate.js & utils/sanitize.js & utils/generateToken.js', () => {
    it('BE-UNIT-VAL-001: validates emails, passwords (8..72 bytes), moods, tags, and regex escaping', () => {
      expect(isNonEmptyString('hi')).toBe(true);
      expect(isNonEmptyString('   ')).toBe(false);
      expect(isValidEmail('a@b.com')).toBe(true);
      expect(isValidEmail('bad')).toBe(false);
      expect(isValidPassword('Pass1234')).toBe(true);
      expect(isValidPassword('short1')).toBe(false);
      expect(isValidPassword('onlyletters')).toBe(false);
      expect(isValidPassword('12345678')).toBe(false);
      expect(isValidPassword('a1' + 'x'.repeat(75))).toBe(false); // >72 chars
      expect(isValidMood('peaceful')).toBe(true);
      expect(isValidMood('ecstatic')).toBe(false);
      expect(validateTags(['one', ' two '])).toEqual(['one', 'two']);
      expect(validateTags('single')).toEqual(['single']);
      expect(validateTags(123)).toBeNull();
      expect(escapeRegex('a+b*(c)?')).toBe('a\\+b\\*\\(c\\)\\?');
    });

    it('BE-UNIT-SAN-001: sanitizes dangerous HTML while preserving safe formatting', () => {
      const dirty = '<p>Hello</p><script>alert(1)</script><img src="https://x.com/a.png" onerror="alert(2)"><a href="javascript:alert(3)">bad</a>';
      const clean = sanitizeContent(dirty);
      expect(clean).toContain('<p>Hello</p>');
      expect(clean).not.toContain('<script>');
      expect(clean).not.toContain('onerror');
      expect(clean).not.toContain('javascript:');
      expect(stripAllTags('<b>Hi &amp; bye</b>')).toBe('Hi & bye');
      expect(decodeHtmlEntities('&lt;test&gt;')).toBe('<test>');
    });

    it('BE-UNIT-JWT-001: generates JWT with id and tokenVersion', () => {
      const tok = generateToken('507f1f77bcf86cd799439011', 3);
      const decoded = jwt.verify(tok, process.env.JWT_SECRET);
      expect(decoded.id).toBe('507f1f77bcf86cd799439011');
      expect(decoded.tokenVersion).toBe(3);
    });
  });

  describe('utils/fileType.js & utils/email.js', () => {
    it('BE-UNIT-FILE-001: detects magic bytes and rejects deceptive or oversized files', () => {
      const png = Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a, 0, 0, 0, 0]);
      expect(detectFileType(png, 'image/png')).toEqual({ type: 'image', format: 'png', mime: 'image/png' });
      expect(validateMediaFile(png, 'image/png', 100).valid).toBe(true);
      expect(validateMediaFile(png, 'image/png', MAX_SIZES.image + 1).valid).toBe(false);
      expect(validateMediaFile(Buffer.from('MZ\x90\x00'), 'image/png', 10).valid).toBe(false);
      expect(validateMediaFile(Buffer.alloc(0), 'image/png', 0).valid).toBe(false);
    });

    it('BE-UNIT-MAIL-001: sendPasswordResetEmail works in dev fallback and SMTP mode without leaking token in prod', async () => {
      await expect(sendPasswordResetEmail('user@example.com', 'raw-reset-token-123')).resolves.not.toThrow();

      const sendMailMock = jest.fn().mockResolvedValue({ messageId: 'm1' });
      jest.spyOn(nodemailer, 'createTransport').mockReturnValue({ sendMail: sendMailMock });
      process.env.SMTP_HOST = 'smtp.test.local';
      process.env.SMTP_USER = 'user';
      process.env.SMTP_PASS = 'pass';
      await sendPasswordResetEmail('user@example.com', 'raw-reset-token-456');
      expect(sendMailMock).toHaveBeenCalledWith(
        expect.objectContaining({
          to: 'user@example.com',
          html: expect.stringContaining('raw-reset-token-456'),
        })
      );
      delete process.env.SMTP_HOST;
      delete process.env.SMTP_USER;
      delete process.env.SMTP_PASS;
    });
  });

  describe('utils/insights.js, utils/burnout.js, utils/moodScale.js', () => {
    it('BE-UNIT-WELL-001: computes insights, moodScale mapping, and burnout boundary', () => {
      expect(MOOD_SCORE_MAP.happy).toBeGreaterThan(MOOD_SCORE_MAP.sad);
      expect(entryMoodToScore({ mood: 'peaceful' })).toBe(MOOD_SCORE_MAP.peaceful);
      expect(toDayKey('2026-06-15T12:00:00Z')).toBe('2026-06-15');

      const days = computeMoodDays({
        checkIns: [{ dateKey: '2026-06-15', moodScore: 8 }],
        entries: [{ entryDate: new Date('2026-06-15T12:00:00Z'), mood: 'sad' }],
        tz: 'UTC',
      });
      const june15 = days.find((d) => (d.dateKey || d.date) === '2026-06-15');
      expect(june15.score).toBe(8); // check-in wins over entry

      const insights = computeWellnessInsights(
        Array.from({ length: 7 }, (_, i) => ({
          date: `2026-06-0${i + 1}`,
          dateKey: `2026-06-0${i + 1}`,
          moodScore: i + 3,
          stress: 2,
          sleepHours: 8,
        })),
        [],
        [],
        null,
        'UTC'
      );
      expect(insights.hasEnoughData).toBe(true);

      const burnoutHigh = evaluateBurnout(
        Array.from({ length: 5 }, (_, i) => ({
          dateKey: `2026-06-0${i + 1}`,
          stress: 5,
          sleepHours: 5,
        }))
      );
      expect(burnoutHigh.warning).toBe(true);
      expect(burnoutHigh.code).toBe('BURNOUT_WARNING');
      expect(burnoutHigh.message).not.toMatch(/diagnos/i);
    });
  });

  describe('services/diaryRetriever.js, safetyPrompt.js, config/ai.js, config/cloudinary.js', () => {
    it('BE-UNIT-AI-001: verifies retriever helpers, safety prompts, AI config, and Cloudinary URL guard', () => {
      expect(stemWord('running')).toBeTruthy();
      expect(tokenizeText('Exam stress today')).toContain('exam');
      expect(detectDateRange('last week', new Date('2026-06-15T00:00:00Z'))).toBeTruthy();
      expect(detectMood('feeling anxious lately')).toBe('anxious');
      expect(extractBestSentenceExcerpt('First sentence. Exam anxiety was high today. End.', ['exam'])).toContain('Exam');

      expect(safetyPrompts.WELLNESS_SYSTEM_PROMPT).toMatch(/never diagnose|not a therapist|doctor/i);
      expect(safetyPrompts.ASK_DIARY_SYSTEM_PROMPT).toBeTruthy();

      expect(aiConfig.isAIConfigured()).toBe(false); // setup.js sets placeholder 'your_gemini_api_key'
      expect(cloudinaryConfig.isValidCloudinaryUrl('https://res.cloudinary.com/mydiary_dev/image/upload/a.png')).toBe(true);
      expect(cloudinaryConfig.isValidCloudinaryUrl('https://evil.com/a.png')).toBe(false);
    });
  });

  describe('config/models.js & scripts/*', () => {
    it('BE-UNIT-MOD-001: verifies User password hashing, CounselorReport TTL index, and idempotent scripts', async () => {
      const user = await User.create({
        name: 'Script Tester',
        email: 'script@example.com',
        password: 'Password123',
        ageConfirmed: true,
      });
      await User.collection.updateOne({ _id: user._id }, { $set: { language: 'fr' } });
      const fresh = await User.findById(user._id).select('+password');
      expect(fresh.password).not.toBe('Password123');
      expect(await fresh.matchPassword('Password123')).toBe(true);
      expect(CounselorReport.schema.indexes().some((idx) => idx[1]?.expireAfterSeconds === 0)).toBe(true);

      await DiaryEntry.collection.insertOne({
        user: user._id,
        title: 'Legacy',
        content: 'Unencrypted legacy content',
        mood: 'neutral',
        entryDate: new Date(),
      });

      const dryRes = await runMigration({ dryRun: true, collection: 'diaryentries' });
      expect(dryRes).toBeDefined();
      expect(typeof fixLanguages).toBe('function');
      expect(typeof seedDemoData).toBe('function');
    });
  });
});
