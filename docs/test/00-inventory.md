# MindDiary — Phase 0 Test Discovery Inventory

> Generated from source inspection (`server/`, `frontend/src/`, `docs/`, `README.md`). No `.env` files were read.

## Summary Counts

| Category | Count |
|---|---|
| Backend route handlers (incl. aliases) | 88 (across `app.js` + 9 route modules) |
| Backend exported functions / constants (`utils/`, `services/`, `middleware/`, `config/`) | 75 (across 21 files) |
| Mongoose models (`server/config/models.js`) | 16 |
| Backend scripts (`server/scripts/*`) | 8 |
| Frontend routes (`App.tsx`) | 27 (4 public, 1 unauth fallback, 14 protected, 8 redirects) |
| Frontend pages (`src/pages/**`) | 26 |
| Frontend component files (`src/components/**`) | 44 |
| Frontend hooks / contexts / services / utils / data / config | 30 files |
| Frontend interactive controls (buttons, links, inputs, selects, toggles, sliders, modals, shortcuts) | 220+ |
| Existing backend tests (`server/tests/*.test.js`) | 20 files, 260 test cases |
| Existing frontend tests (`frontend/src/__tests__/*.test.*`) | 20 files, 62 test cases |
| i18n keys (`en.json` ↔ `hi.json`) | 1,205 leaf keys (1,301 lines each, 100% parity) |

---

## A. Endpoint Inventory (`server/`)

### Global Middleware Chain (`server/app.js` & `server/index.js`)
- `app.set('trust proxy', 1)`
- `compression()`
- `helmet({ contentSecurityPolicy: ..., crossOriginEmbedderPolicy: false })`
- `cors(corsOptions)`: `credentials: true`, `methods: ['GET', 'POST', 'PUT', 'DELETE', 'OPTIONS']`, `allowedHeaders: ['Content-Type', 'Authorization', 'X-Requested-With']`, `exposedHeaders: ['X-Total-Count', 'X-Page-Count']`. Disallowed origin → `403 { success: false, message: 'Not allowed by CORS' }`.
- `limiter` on `/api/`: `15 * 60 * 1000` ms, `max`: `120` in `production`, `1000` in dev/test (`2` in `test` with `x-test-rate-limit`), keyed by `req.ip`, skips `/health` and `/api/health`. Exceeded → `429 { success: false, message: 'Too many requests, please try again later.', retryAfter: 900 }`.
- `morgan` (`combined` in prod, `dev` in non-test; redacts `/counselor-share/<token>` and `/shared/<token>`).
- `express.json({ limit: '100kb', type: 'application/json' })` & `express.urlencoded({ extended: true, limit: '100kb' })`. Oversized → `413 { success: false, message: 'Request payload is too large' }`; invalid JSON → `400 { success: false, message: 'Invalid JSON request body' }`.
- `/api` middleware: `Cache-Control: no-store`.
- `/uploads` static serving: `Cross-Origin-Resource-Policy: cross-origin`, serves `server/uploads`.
- `auth` (`server/middleware/auth.js`): verifies Bearer JWT, checks `user` exists & `Number(decoded.tokenVersion || 0) === Number(user.tokenVersion || 0)`, invokes `userLimiter` (`15 * 60 * 1000` ms, `max`: `600` non-test, `5000` test or `2` with `x-test-user-limit`, keyed by `user_${id}`). Errors: missing/malformed → `401 TOKEN_INVALID`; expired/`tokenVersion` mismatch → `401 TOKEN_EXPIRED`; DB/unexpected → `503 SERVICE_UNAVAILABLE`.
- `requireAI` (`server/middleware/requireAI.js`): `isFreeTierDiaryAIBlocked()` → `403 FREE_TIER_DIARY_AI_DISABLED`; `!req.user || !req.user.allowAIFeatures` → `403 AI_DISABLED`.
- `errorHandler` (`server/middleware/errorHandler.js`): `Not allowed by CORS` → `403`, `entity.parse.failed` → `400`, `entity.too.large` → `413`, `CastError` → `400` (`Invalid resource identifier`), `11000` → `400` (`Duplicate field value entered`), `ValidationError` → `400`, `JsonWebTokenError` → `401`, `TokenExpiredError` → `401`, fallback → `err.status || err.statusCode || 500`.

### A.1 System / App-Level (`server/app.js`)
| Method | Full Path | Auth | Middleware | Handler | Request | Response (200) | Error Branches |
|---|---|---|---|---|---|---|---|
| `GET` | `/api/health` | Public | `limiter` (skipped) | `healthHandler` | — | `{ status: 'ok', success: true, message, timestamp, environment, version: '1.0.0', database: 'connected', aiModel, aiConfigured, aiStatus, geminiTier, demoAiBanner, uptime }` | `503` when DB disconnected (`database: 'disconnected'`) |
| `GET` | `/health` | Public | — | `healthHandler` | — | Same as `/api/health` | `503` when DB disconnected |
| `GET` | `/api` | Public | `limiter`, `no-store` | inline | — | `{ success: true, message, version: '1.0.0', database: 'MongoDB', endpoints }` | — |
| `ALL` | `/api/*` | Public | `limiter`, `no-store` | 404 fallback | — | — | `404 { success: false, message: 'API endpoint not found', path, method }` |

### A.2 Auth & Account (`/api/auth` — `server/routes/auth.js`, `authController.js`)
`authLimiter`: 15 min window, `max: 10` (`2` with `x-test-rate-limit`), keyed by `${req.ip}_${email.toLowerCase().trim()}`, `skipSuccessfulRequests: true`.

| Method | Full Path | Auth | Middleware | Controller | Request | Success | Error Branches |
|---|---|---|---|---|---|---|---|
| `POST` | `/api/auth/register` | Public | `limiter`, `authLimiter` | `register` | `{ name, email, password, timezone?, ageConfirmed }` | `201 { success, message, token, user }` | `400 AGE_CONFIRMATION_REQUIRED`, missing/non-string fields, invalid email, weak password (8–72 bytes, letter+num), invalid timezone, duplicate email, `429` |
| `POST` | `/api/auth/login` | Public | `limiter`, `authLimiter` | `login` | `{ email, password, timezone? }` | `200 { success, message, token, user }` | `400` missing/invalid email, `401 BAD_CREDENTIALS`, `429` |
| `GET` | `/api/auth/me` | User | `limiter`, `auth` | `getMe` | — | `200 { success, user }` | `404 User not found` |
| `PUT` | `/api/auth/settings` | User | `limiter`, `auth` | `updateSettings` | `theme, fontSize, fontFamily, language, speechLanguage, reminderEnabled, reminderTime, country, trustedContact, appLockTimeoutMinutes, allowAIFeatures, allowDiaryAI, isStudent, timezone` | `200 { success, message, settings, user }` | `400` invalid body/enums/`reminderTime`/`country`/`trustedContact`/`timezone`/no valid settings |
| `POST` | `/api/auth/forgot-password` | Public | `limiter`, `authLimiter` | `forgotPassword` | `{ email }` | `200 { success, message }` | `400` invalid/missing email, `429` |
| `POST` | `/api/auth/reset-password` | Public | `limiter` | `resetPassword` | `{ token, password }` | `200 { success, message }` | `400` missing/invalid token, weak password, expired link |
| `POST` | `/api/auth/change-password` | User | `limiter`, `auth` | `changePassword` | `{ currentPassword, newPassword }` | `200 { success, message, token }` | `400` missing/weak password, `404`, `401 BAD_CREDENTIALS` |
| `POST` | `/api/auth/logout-all` | User | `limiter`, `auth` | `logoutAll` | — | `200 { success, message }` | `404 User not found` |
| `POST` | `/api/auth/app-lock/setup` | User | `limiter`, `auth` | `setupAppLock` | `{ pin, password, timeoutMinutes? }` | `200 { success, message }` | `400` PIN format / missing password, `404`, `401 BAD_CREDENTIALS` |
| `POST` | `/api/auth/app-lock/verify` | User | `limiter`, `auth` | `verifyAppLock` | `{ pin }` | `200 { success, message }` | `400` lock not enabled, `429` cooldown (`lockedSeconds`), `401 BAD_CREDENTIALS` (`attemptsRemaining`) |
| `POST` | `/api/auth/app-lock/disable` | User | `limiter`, `auth` | `disableAppLock` | `{ password?, pin? }` | `200 { success, message }` | `404`, `401 BAD_CREDENTIALS` |
| `GET` | `/api/auth/export-data` | User | `limiter`, `auth` | `exportAllData` | — | `200` JSON attachment (16 collections) | `errorHandler` |
| `POST` | `/api/auth/delete-account` | User | `limiter`, `auth` | `deleteAccount` | `{ password }` | `200 { success, message }` | `400` missing password, `404`, `401 BAD_CREDENTIALS` |
| `DELETE` | `/api/auth/delete-account` | User | `limiter`, `auth` | `deleteAccount` | `{ password }` | Same | Same |
| `DELETE` | `/api/auth/account` | User | `limiter`, `auth` | `deleteAccount` | `{ password }` | Same | Same |

### A.3 Diary (`/api/diary` — `server/routes/diary.js`, `diaryController.js`)
| Method | Full Path | Auth | Middleware | Controller | Request / Query | Success | Error Branches |
|---|---|---|---|---|---|---|---|
| `GET` | `/api/diary/calendar` | User | `limiter`, `auth` | `getCalendarMonth` | `?month=YYYY-MM` | `200 { success, month, data }` | `400` invalid/missing `month` |
| `GET` | `/api/diary/entries` | User | `limiter`, `auth` | `getEntries` | `?page&limit&mood&tags&startDate&endDate&search` | `200 { success, count, pagination, data }` | `errorHandler` |
| `POST` | `/api/diary/entries` | User | `limiter`, `auth` | `createEntry` | `{ title, content, mood, tags?, date?, entryDate?, images?, media?, aiExcluded? }` | `201 { success, message, data, safety }` | `400` missing/invalid fields, >20 tags, tag >30, content >100k, media ownership/origin/caption >500, invalid date |
| `GET` | `/api/diary/entries/:id` | User | `limiter`, `auth` | `getEntry` | `:id` | `200 { success, data }` | `404 Entry not found`, `400` CastError |
| `PUT` | `/api/diary/entries/:id` | User | `limiter`, `auth` | `updateEntry` | Same as create | `200 { success, message, data, safety }` | Same `400`s, `404 Entry not found` |
| `DELETE` | `/api/diary/entries/:id` | User | `limiter`, `auth` | `deleteEntry` | `:id` | `200 { success, message }` | `404 Entry not found` |
| `GET` | `/api/diary/tags` | User | `limiter`, `auth` | `getTags` | — | `200 { success, data }` | `errorHandler` |
| `GET` | `/api/diary/stats` | User | `limiter`, `auth` | `getStats` | — | `200 { success, data }` | `errorHandler` |

### A.4 AI & Thought Records (`/api/ai` — `server/routes/ai.js`, `aiController.js`)
| Method | Full Path | Auth | Middleware | Controller | Request / Query | Success | Error Branches |
|---|---|---|---|---|---|---|---|
| `POST` | `/api/ai/generate-storybook` | User | `limiter`, `auth`, `requireAI` | `generateStorybookController` | `{ theme, startDate?, endDate?, protagonistNickname?, length?, language?, tone?, entryIds? }` | `200 { success, message, safety, excludedCount, entriesUsed, data }` | `403`, `400` enums/dates/entryIds/aiExcluded/all-high-risk, `429 QUOTA_EXCEEDED`, `502`/`503`/`504` |
| `POST` | `/api/ai/ask-diary` | User | `limiter`, `auth` | `askDiaryController` | `{ question, startDate?, endDate?, mood? }` | `200 { success, safety, data }` | `403 DIARY_AI_DISABLED`, `400` empty question, `429`, `503`/`502`/`504` |
| `GET` | `/api/ai/ask-diary/history` | User | `limiter`, `auth` | `getAskDiaryHistory` | — | `200 { success, data }` | `errorHandler` |
| `DELETE` | `/api/ai/ask-diary/history` | User | `limiter`, `auth` | `clearAskDiaryHistory` | — | `200 { success, message }` | `errorHandler` |
| `GET` | `/api/ai/storybooks` | User | `limiter`, `auth` | `getStorybooks` | `?page&limit` | `200 { success, data, pagination }` | `errorHandler` |
| `GET` | `/api/ai/storybooks/:id` | User | `limiter`, `auth` | `getStorybook` | `:id` | `200 { success, data }` | `404 Storybook not found` |
| `PUT` | `/api/ai/storybooks/:id` | User | `limiter`, `auth` | `updateStorybook` | `{ title?, chapters? }` | `200 { success, message, data }` | `404`, `400` empty title/chapters |
| `DELETE` | `/api/ai/storybooks/:id` | User | `limiter`, `auth` | `deleteStorybook` | `:id` | `200 { success, message }` | `404 Storybook not found` |
| `POST` | `/api/ai/reflect` | User | `limiter`, `auth`, `requireAI` | `reflectOnEntry` | `{ content?, mood?, entryId? }` | `200 { success, data }` | `403`, `400` invalid `entryId`/hidden/missing content, `404`, `429`/`502`/`503`/`504` |
| `POST` | `/api/ai/analyze-mood` | User | `limiter`, `auth`, `requireAI` | `analyzeMoodController` | `{ text?, entryId? }` | `200 { success, data }` | `403`, `400` invalid `entryId`/hidden/missing text, `404`, `llmClient` errors |
| `POST` | `/api/ai/challenge-thought` | User | `limiter`, `auth`, `requireAI` | `challengeThoughtController` | `{ situation?, thought, evidenceFor?, evidenceAgainst? }` | `200 { success, data }` | `403`, `400` missing thought, `llmClient` errors |
| `POST` | `/api/ai/writing-starters` | User | `limiter`, `auth`, `requireAI` | `getWritingStartersController` | `{ prompt? }` | `200 { success, safety, data }` | `403`, `llmClient` errors |
| `GET` | `/api/ai/usage` | User | `limiter`, `auth` | `getAIUsageController` | — | `200 { success, data }` | `404 User not found` |
| `GET` | `/api/ai/thoughts` | User | `limiter`, `auth` | `getThoughtRecords` | — | `200 { success, data }` | `errorHandler` |
| `POST` | `/api/ai/thoughts` | User | `limiter`, `auth` | `saveThoughtRecord` | `{ situation, thought, emotion?, initialIntensity?, evidenceFor?, evidenceAgainst?, balancedThought?, finalIntensity?, aiAssisted? }` | `201 { success, message, safety, data }` | `400` missing situation/thought, length limits (>2000 / >50) |
| `DELETE` | `/api/ai/thoughts/:id` | User | `limiter`, `auth` | `deleteThoughtRecord` | `:id` | `200 { success, message }` | `404 Thought record not found` |

### A.5 Chat (`/api/chat` — `server/routes/chat.js`, `chatController.js`)
| Method | Full Path | Auth | Middleware | Controller | Request | Success | Error Branches |
|---|---|---|---|---|---|---|---|
| `GET` | `/api/chat/messages` | User | `limiter`, `auth` | `getMessages` | — | `200 { success, data }` | `errorHandler` |
| `POST` | `/api/chat/messages` | User | `limiter`, `auth`, `requireAI` | `sendMessage` | `{ message, attachCheckIn? }` | `200 { success, safety, blocked?, data }` | `403`, `400` missing message, `502 AI_EMPTY`, `429`/`502`/`503`/`504` |
| `DELETE` | `/api/chat/messages` | User | `limiter`, `auth` | `clearConversation` | — | `200 { success, message }` | `errorHandler` |

### A.6 Wellness (`/api/wellness` — `server/routes/wellness.js`, `wellnessController.js`)
`counselorShareLimiter` on `GET /shared/:token`: 15 min, max 60. All others use `router.use(auth)`.

| Method | Full Path | Auth | Middleware | Controller | Request / Query | Success | Error Branches |
|---|---|---|---|---|---|---|---|
| `GET` | `/api/wellness/shared/:token` | Public | `limiter`, `counselorShareLimiter` | `getSharedCounselorReport` | `:token` | `200 { success, data, expiresAt }` + `X-Robots-Tag: noindex, nofollow` | `400`, `404`, `429` |
| `POST` | `/api/wellness/checkins` (`/check-ins`) | User | `limiter`, `auth` | `saveCheckIn` | `{ moodScore, emotions?, sleepHours?, energy?, stress?, anxiety?, tags?, note?, date?, dateKey? }` | `200 { success, message, data, safety }` | `400` score not 1–10, note >500 |
| `GET` | `/api/wellness/checkins` (`/check-ins`) | User | `limiter`, `auth` | `getCheckIns` | `?startDate&endDate&limit` | `200 { success, data }` | `errorHandler` |
| `GET` | `/api/wellness/checkins/today` (`/check-ins/today`) | User | `limiter`, `auth` | `getTodayCheckIn` | — | `200 { success, data }` | `errorHandler` |
| `POST` | `/api/wellness/habits` | User | `limiter`, `auth` | `saveHabitLog` | `{ sleepHours?, sleepQuality?, waterGlasses?, exerciseMinutes?, screenTimeHours?, medicationTaken?, steps?, date?, dateKey? }` | `200 { success, message, data }` | `errorHandler` |
| `GET` | `/api/wellness/habits` | User | `limiter`, `auth` | `getHabits` | `?startDate&endDate&limit` | `200 { success, data }` | `errorHandler` |
| `GET` | `/api/wellness/habits/today` | User | `limiter`, `auth` | `getTodayHabit` | — | `200 { success, data }` | `errorHandler` |
| `POST` | `/api/wellness/gratitude` | User | `limiter`, `auth` | `saveGratitude` | `{ items, date?, dateKey? }` | `201 { success, message, data }` | `400` empty/non-array/item >200 |
| `GET` | `/api/wellness/gratitude` | User | `limiter`, `auth` | `getGratitudeEntries` | `?limit` | `200 { success, data }` | `errorHandler` |
| `GET` | `/api/wellness/gratitude/random` | User | `limiter`, `auth` | `getRandomGratitude` | — | `200 { success, data }` | `errorHandler` |
| `DELETE` | `/api/wellness/gratitude/:id` | User | `limiter`, `auth` | `deleteGratitude` | `:id` | `200 { success, message }` | `404` |
| `POST` | `/api/wellness/favorites/:id` | User | `limiter`, `auth` | `toggleFavorite` | `:id` | `200 { success, message, isFavorite }` | `404` |
| `POST` | `/api/wellness/pins/:id` | User | `limiter`, `auth` | `togglePin` | `:id` | `200 { success, message, isPinned }` | `404` |
| `GET` | `/api/wellness/happy-box` | User | `limiter`, `auth` | `getHappyBox` | — | `200 { success, data }` | `errorHandler` |
| `GET` | `/api/wellness/insights` | User | `limiter`, `auth` | `getInsights` | `?range` | `200 { success, range, data }` | `errorHandler` |
| `POST` | `/api/wellness/counselor-share` | User | `limiter`, `auth` | `createCounselorReportShare` | `{ range?, includeName? }` | `201 { success, message, data }` | `errorHandler` |
| `DELETE` | `/api/wellness/counselor-share/:token` | User | `limiter`, `auth` | `revokeCounselorReportShare` | `:token` | `200 { success, message }` | `404` |
| `POST` | `/api/wellness/calm-sessions` | User | `limiter`, `auth` | `logCalmSession` | `{ type, durationMinutes?, technique? }` | `201 { success, data }` | `400` missing type |
| `POST` | `/api/wellness/self-checks` | User | `limiter`, `auth` | `saveSelfCheck` | `{ type, answers, severity? }` | `201 { success, data, safety }` | `400` invalid type/length/0–3 |
| `GET` | `/api/wellness/self-checks` | User | `limiter`, `auth` | `getSelfChecks` | `?type` | `200 { success, data }` | `errorHandler` |
| `GET` | `/api/wellness/mood-days` | User | `limiter`, `auth` | `getMoodDaysEndpoint` | `?from&to` | `200 { success, from, to, data }` | `400` invalid/`from > to` |
| `GET` | `/api/wellness/home-summary` | User | `limiter`, `auth` | `getHomeSummary` | — | `200 { success, data }` | `errorHandler` |
| `GET` | `/api/wellness/year-pixels` | User | `limiter`, `auth` | `getYearPixels` | `?year` | `200 { success, data }` | `400` year outside 2000–2100 |
| `GET` | `/api/wellness/coping-plan` | User | `limiter`, `auth` | `getCopingPlan` | — | `200 { success, data }` | `errorHandler` |
| `PUT` | `/api/wellness/coping-plan` | User | `limiter`, `auth` | `saveCopingPlan` | `{ warningSigns?, copingStrategies?, peopleToContact?, safePlaces?, reasonsToKeepGoing? }` | `200 { success, message, data }` | `errorHandler` |

### A.7 Upload (`/api/upload`), Export (`/api/export`), Letters (`/api/letters`), Student (`/api/student`)
| Group | Method & Path | Auth | Middleware | Controller | Error Branches |
|---|---|---|---|---|---|
| Upload | `POST /api/upload` | User | `limiter`, `auth`, `uploadRateLimiter` (30/hr), `checkContentLength`, `handleUploadMiddleware` | `uploadMedia` | `400` >50MB/multer/no file/magic-bytes, `429` |
| Upload | `DELETE /api/upload/*` | User | `limiter`, `auth` | `deleteMedia` | `400` missing ID, `403` ownership |
| Export | `GET /api/export/entries` | User | `limiter`, `auth` | `exportEntries` | `400 Unsupported export format` |
| Export | `POST /api/export/storybook/:id/download` | User | `limiter`, `auth` | `trackStorybookDownload` | `404 Storybook not found` |
| Letters | `POST /api/letters` | User | `limiter`, `auth` | `createLetter` | `400` missing fields/invalid date/<1 day future |
| Letters | `GET /api/letters` | User | `limiter`, `auth` | `getLetters` | `errorHandler` |
| Letters | `GET /api/letters/due` | User | `limiter`, `auth` | `getDueLetters` | `errorHandler` |
| Letters | `GET /api/letters/:id` | User | `limiter`, `auth` | `getLetter` | `404`, `403` locked until `deliverOn` |
| Letters | `DELETE /api/letters/:id` | User | `limiter`, `auth` | `deleteLetter` | `404` |
| Student | `GET /api/student/exams` | User | `limiter`, `auth` | `getExams` | `errorHandler` |
| Student | `POST /api/student/exams` | User | `limiter`, `auth` | `addExam` | `400` missing/invalid date/notes >1000 |
| Student | `DELETE /api/student/exams/:id` | User | `limiter`, `auth` | `deleteExam` | `404` |
| Student | `POST /api/student/study-session` | User | `limiter`, `auth` | `logStudySession` | `errorHandler` |
| Student | `GET /api/student/study-stats` | User | `limiter`, `auth` | `getStudyStats` | `errorHandler` |
| Student | `GET /api/student/burnout-status` | User | `limiter`, `auth` | `getBurnoutStatus` | `errorHandler` |
| Student | `GET /api/student/small-wins` | User | `limiter`, `auth` | `getSmallWins` | `400` invalid date |
| Student | `POST /api/student/small-wins` | User | `limiter`, `auth` | `saveSmallWins` | `400` invalid date/task >500 |

---

## B. Function & Model Inventory (`server/`)

- **`server/utils/`**: `burnout.js` (`evaluateBurnout`), `dates.js` (`isValidTimezone`, `resolveTimezone`, `getTimezoneOffsetMs`, `keyOf`, `todayKey`, `dayRange`, `startOfDay`, `endOfDay`, `diffInCalendarDays`, `getPreviousDateKey`), `email.js` (`sendPasswordResetEmail`), `encrypt.js` (`encryptText`, `decryptText`, `encrypt`, `decrypt`, `encryptArray`, `decryptArray`, `getEncryptionKey`, `getKeyForId`, `isEncrypted`), `fileType.js` (`detectFileType`, `validateMediaFile`, `MAX_SIZES`), `generateToken.js` (`generateToken`), `insights.js` (`computeWellnessInsights`, `toDayKey`), `moodScale.js` (`MOOD_SCORE_MAP`, `entryMoodToScore`, `computeMoodDays`, `getMoodDays`), `riskCheck.js` (`checkRisk`, `normalizeText`, `stripFalsePositives`, `FALSE_POSITIVE_PATTERNS`, `MAX_WINDOW_TOKENS`), `sanitize.js` (`SANITIZE_CONTENT_OPTIONS`, `sanitizeContent`, `stripAllTags`, `decodeHtmlEntities`), `validate.js` (`isNonEmptyString`, `isValidEmail`, `isValidPassword`, `isValidMood`, `validateTags`, `escapeRegex`).
- **`server/services/`**: `aiService.js` (`AIService` static methods: `generateStorybook`, `generateReflection`, `analyzeMood`, `challengeThought`, `generateWritingStarters`, `askDiary`), `diaryRetriever.js` (`STOPWORDS`, `stemWord`, `tokenizeText`, `detectDateRange`, `detectMood`, `extractBestSentenceExcerpt`, `retrieveDiaryExcerpts`), `llmClient.js` (`callLLM`, `checkAndIncrementUsage`, `refundDailyUsage`, `verifyModelHealth`, `getAIStatus`, `DAILY_LIMIT`, `MODEL`), `safetyPrompt.js` (`WELLNESS_SYSTEM_PROMPT`, `STORYBOOK_SYSTEM_PROMPT`, `MOOD_ANALYZER_SYSTEM_PROMPT`, `CBT_CHALLENGER_SYSTEM_PROMPT`, `ASK_DIARY_SYSTEM_PROMPT`).
- **`server/middleware/`**: `auth.js` (`auth`), `errorHandler.js` (`errorHandler`), `requireAI.js` (`requireAI`).
- **`server/config/`**: `ai.js` (`MODEL`, `GEMINI_API_BASE`, `getModel`, `getApiKey`, `isAIConfigured`, `getGeminiTier`, `isFreeTierDiaryAIBlocked`, `isDemoFreeTierAI`), `cloudinary.js` (`cloudinary`, `isCloudinaryConfigured`, `isValidCloudinaryUrl`, `deleteCloudinaryMedia`, `deleteCloudinaryFolder`, `generateThumbnailUrl`), `database.js` (`connectDB`), `data/riskKeywords.js` (`PATTERN_FAMILIES`, `HIGH_RISK_PHRASES`, `CONCERN_PHRASES`).
- **`server/config/models.js` (16 Models)**: `User` (pre-save bcrypt 12, `matchPassword`), `DiaryEntry` (`content`, `media[].caption` encrypted; pre-update hook), `Storybook` (`generatedContent`, `chapters[].content` encrypted), `CheckIn` (`note` encrypted; unique `{user, date}`), `HabitLog` (unique `{user, date}`), `GratitudeEntry` (`items[]` encrypted), `CalmSession`, `SelfCheck` (`answers` encrypted; pre-update hook), `ChatMessage` (`content` encrypted), `ThoughtRecord` (`situation`, `thought`, `evidenceFor`, `evidenceAgainst`, `balancedThought` encrypted), `StudySession`, `Exam` (`notes` encrypted; pre-update hook), `SmallWin` (`tasks[].text` encrypted; unique `{user, dateKey}`), `CounselorReport` (`token` SHA-256 hash, TTL index `expiresAt`), `FutureLetter` (`content` encrypted), `CopingPlan` (5 encrypted array fields, unique `user`).

---

## C. Script Inventory (`server/scripts/*`)
- `checkGemini.js`: CLI only — validates `GEMINI_MODEL` against Gemini API.
- `encryptExisting.js`: exports `{ runMigration }`, flags `--dry-run`, `--collection=<name>`.
- `fixLanguages.js`: exports `{ fixLanguages }`, flag `--dry-run`.
- `migrateDateKeys.js`: exports `migrateDateKeys`, flags `--dry-run`, `--apply`.
- `riskReport.js`: CLI only — prints `PATTERN_FAMILIES` & `FALSE_POSITIVE_PATTERNS`.
- `rotateKeys.js`: exports `{ runKeyRotation }`, flags `--dry-run`, `--target-kid=<kid>`.
- `seedDemo.js`: exports `{ seedDemoData }`, seeds 30 days for `demo@minddiary.app`.
- `verifyPart6.js`: CLI only — offline safety & AI resilience checks.

---

## D. Frontend Inventory (`frontend/src/`)

### D.1 Routes (`App.tsx`)
- **Public**: `/privacy` (`PrivacyPage`), `/shared/:token` (`CounselorReportView`), `/reset-password/:token` (`ResetPasswordPage`), `/dev/ui` (`DevUiPage`).
- **Unauthenticated fallback**: `*` → `AuthPage`.
- **Protected**: `/` (`Dashboard`), `/write` (`DiaryPage`), `/write/:id` (`DiaryPage`), `/journal` (`JournalPage`), `/mood` (`MoodPage`), `/calm` (`CalmPage`), `/talk` (`TalkPage`), `/letters` (`LettersPage`), `/gratitude` (`GratitudePage`), `/export` (`ExportPage`), `/stories` (`StoriesPage`), `/settings` (`SettingsPage`), `/self-check` (`SelfCheckPage`), `/student` (`StudentPage`).
- **Legacy redirects**: `/checkin`→`/mood`, `/pixels`→`/mood?tab=year`, `/insights`→`/mood?tab=trends`, `/calendar`→`/journal?tab=calendar`, `/search`→`/journal?tab=search`, `/happy-box`→`/journal?filter=favorites`, `/ask`→`/talk?mode=diary`, `/chat`→`/talk`, `*`→`/`.
- **`ROUTE_TITLES`**: 14 route-to-title entries.

### D.2 Pages (26) & Interactive Controls
- `AskDiaryPage`: 7 buttons, 2 links, 1 textarea (`onKeyDown`), 1 modal.
- `AuthPage`: renders `LoginForm` / `SignUpForm` / `ForgotPassword`.
- `CalendarPage`: 3 buttons + `CalendarView`.
- `CalmPage`: 8 buttons, 2 textareas + `BreathingCircle`, `SoundPlayer`, `ThoughtChallenger`.
- `ChatPage`: 6 buttons, 1 link, 2 inputs, 1 toggle, 2 forms, 1 `BottomSheet`.
- `CheckInPage`: 5 buttons + `CheckIn`.
- `CounselorReportView`: 1 button, 1 link.
- `Dashboard`: 3+ buttons (incl. 5 mood faces), 1 link (`/mood`).
- `DevUiPage`: `Button` variants, `IconButton`, `Tabs`, `SegmentedControl`, `Input`, `Textarea`, `Toggle`, `Slider`, `Modal`, `BottomSheet`.
- `DiaryPage`: 1 button, 1 `ConfirmDialog` + `DiaryEditor`/`DiaryList`.
- `ExportPage`: 2 buttons, 1 link + `StorybookExport`.
- `GratitudePage`: 3 buttons, 1 input, 2 forms.
- `HappyBox`: 2 buttons.
- `InsightsPage`: 7 buttons, 1 input, 1 toggle, 1 `BottomSheet`.
- `JournalPage`: `Tabs`, 1 favorites filter button.
- `LettersPage`: 10 buttons, 1 link, 2 inputs, 1 textarea, 2 modals, 2 forms.
- `MoodPage`: `Tabs`.
- `PrivacyPage`: 2 buttons, 4 links.
- `ResetPasswordPage`: 1 button, 2 links, 2 inputs, 2 forms.
- `SearchPage`: 1 button, 1 `ConfirmDialog` + `SearchBar`/`FilterPanel`/`DiaryList`.
- `SelfCheckPage`: 10 buttons.
- `SettingsPage`: 3+ buttons + `UserSettings`/`PrivacySettings`/`CopingPlanSettings`.
- `StoriesPage`: 6 buttons, 1 `ConfirmDialog` + `StoryCover`/`StoryReader`/`StoryEditModal`.
- `StudentPage`: 6 buttons, 4 inputs, 2 forms + `StudyTimer`.
- `TalkPage`: 2 buttons, `SegmentedControl`, 1 `BottomSheet`.
- `YearInPixelsPage`: 8+ buttons (incl. pixel cells), 1 modal.

### D.3 Components (44 files)
- `Auth/`: `ForgotPassword`, `LoginForm`, `SignUpForm`
- `common/`: `AppLockScreen`, `Badge`, `ConfirmDialog`, `ErrorBoundary`, `Header`, `Illustrations`, `Layout`, `MobileBottomBar`, `Modal`, `OnboardingModal`, `Sidebar`, `SOSButton`, `Spinner`, `Toast`, `index.ts`
- `Diary/`: `CalendarView`, `DiaryEditor`, `DiaryEntry`, `DiaryList`, `MediaGallery`, `MediaUploader`, `PromptPicker`, `VoiceInput`
- `Export/`: `StorybookExport`, `StoryCover`, `StoryEditModal`, `StoryReader`
- `Search/`: `FilterPanel`, `SearchBar`
- `Settings/`: `CopingPlanSettings`, `PrivacySettings`, `UserSettings`
- `ui/`: `Button`, `Display`, `FormControls`, `Overlays`, `index.ts`
- `Wellness/`: `BreathingCircle`, `CheckIn`, `EmotionWheel`, `HabitTracker`, `MoodChart`, `SafetyBanner`, `SelfCheckChart`, `SoundPlayer`, `StudyTimer`, `ThoughtChallenger`

### D.4 Hooks, Contexts, Services, Utils, Data
- Hooks: `useDiary`, `useDocumentTitle`, `useQueries`, `useReminders`, `useSettings`, `useSpeechToText`.
- Contexts: `AuthContext`, `DiaryContext`.
- Services: `aiService`, `authService`, `chatService`, `diaryService`, `exportService`, `letterService`, `studentService`, `uploadService`, `wellnessService`.
- Utils: `dates`, `moods`, `musicSearch`, `sanitize`, `storage`.
- Data: `emotions`, `helplines`, `prompts`, `questionnaires`, `quotes`.

---

## E. Existing-Coverage Map

- **Backend (`server/tests/`, 20 files, 260 tests)**: `accountExport`, `ai`, `aiHardening`, `askDiary`, `auth`, `boot`, `elevenFixes`, `encryption`, `entries`, `insights`, `modules`, `ownership`, `partL`, `passwordAndAppLock`, `riskCheck`, `securityHardening`, `threeFeatures`, `timezone`, `u1DataFlow`, `upload`.
  - **Gaps to fill**: `app.js`/`index.js` startup guards & signals, `errorHandler` edge branches, `POST /logout-all`, `PUT /settings` mass-assignment/all fields, `diary` `GET /tags` & `GET /stats` edge cases, `wellness` habits/calm-sessions/insights/year-pixels boundaries, `export` unsupported format & download tracking, `student` endpoints, direct unit tests for `utils/email.js`, `utils/validate.js`, `utils/fileType.js`, `utils/moodScale.js`, `services/safetyPrompt.js`, `config/database.js`, `scripts/*`.
- **Frontend (`frontend/src/__tests__/`, 20 files, 62 tests)**: `AppLockScreen`, `AuthContext`, `authSafeguards`, `CheckIn`, `DiaryEntryReflect`, `EmotionWheel`, `i18n`, `i18nComplete`, `navigationU3`, `newFeatures`, `paletteGuard`, `queryInvalidation`, `SafetyBanner`, `sanitize`, `SOSButton`, `storage`, `u5Coverage`, `uiPrimitives`, `useSettings`, `writeEntryPoints`.
  - **Gaps to fill**: `AuthPage`/`LoginForm`/`SignUpForm`/`ForgotPassword`/`ResetPasswordPage`, `DiaryEditor`/`DiaryList`/`MediaUploader`/`MediaGallery`/`VoiceInput`/`PromptPicker`, `SearchBar`/`FilterPanel`, `MoodChart`/`HabitTracker`/`GratitudePage`/`HappyBox`/`CalmPage`/`BreathingCircle`/`SoundPlayer`/`SelfCheckPage`/`ThoughtChallenger`, `TalkPage`/`ChatPage`/`AskDiaryPage`, `StoriesPage`/`StorybookExport`/`StoryReader`/`StoryEditModal`/`ExportPage`/`exportService`, `StudentPage`/`StudyTimer`, `SettingsPage`/`UserSettings`/`PrivacySettings`, `PrivacyPage`/`CounselorReportView`, `services/*` & `config/api.ts`, Playwright E2E (§8) & cross-cutting suites (§9).

---

## F. Doc-vs-Code Discrepancies (§11)

1. **Mood score range**: `docs/API.md` says `moodScore` 1–5; `wellnessController.js:44` & `models.js:382-383` enforce **1–10**.
2. **JWT lifetime**: `README.md:102` says 24h; `.env.example:16` & `README.md:147` say `7d`; `generateToken.js:5` defaults to `'24h'`.
3. **Storybook download**: `docs/API.md:161` says `GET`; `routes/export.js:11` is **`POST`**.
4. **`/api/health` fields**: `docs/API.md:16-21` shows `service: "minddiary-server"`; `app.js:179-193` returns `message`, `version`, `aiModel`, `aiConfigured`, `aiStatus`, `geminiTier`, `demoAiBanner`, `uptime` (no `service`).
5. **Rate limiters**: `README.md:103` says authenticated endpoints are keyed by user ID; `app.js:119-133` runs IP-keyed `limiter` (120/15m) *before* `auth`, plus `userLimiter` (600/15m) in `middleware/auth.js`.
6. **100 KB body vs 100k chars**: `diaryController.js` caps content at 100,000 chars, while `app.js:148` sets `express.json({ limit: '100kb' })` (can hit 413 before 400).
7. **Node / Vite versions**: `README.md` says Node 18+ / Vite 5; `package.json` files specify Node `>=20.19` / Vite `^8.4.0`.
8. **Registration email existence**: `authController.js:120-125` returns `"User already exists with this email"` (documented in `KNOWN_ISSUES.md` §6).
9. **Delete-account aliases**: `routes/auth.js:49-51` exposes 3 aliases (`POST /delete-account`, `DELETE /delete-account`, `DELETE /account`); `API.md` documents only `POST`.
10. **Helpline `lastVerified`**: `frontend/src/data/helplines.ts` has `lastVerified: null` on entries (`KNOWN_ISSUES.md` §8), while `README.md:181` calls them "Verified Helplines".
11. **Hindi PHQ-9/GAD-7**: `frontend/src/data/questionnaires.ts:5` flags `"needs clinical review"`.
12. **Test counts in README**: `README.md` claims 238 backend / 45 frontend tests; actual repo has **260 backend** (20 files) and **62 frontend** (20 files).
