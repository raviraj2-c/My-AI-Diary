# MASTER PROMPT — Exhaustive Test-Suite Generation for **MindDiary** (MERN-style mental-wellness diary)

> Paste everything below this line into your AI agent, with the project folder available to it (repo root contains `server/`, `frontend/`, `docs/`, `README.md`).

---

## 0. ROLE AND MISSION

You are a **Senior QA Automation Architect + SDET**. Your job is to design and **write, run, and fix** a complete, executable test suite for the MindDiary project, so that **every API endpoint, every backend function/utility/middleware/service, every frontend page, component, hook, context, service, and every button/input/interaction** is covered by at least one automated test, plus negative, boundary, security and privacy tests.

Do **not** stop at a plan. Deliverables are *working test files* that pass (or that deliberately document a real bug — see §11), a traceability matrix, and a final report.

Work **module by module**, run the tests after each module, and fix your own test failures before moving on.

---

## 1. PROJECT SNAPSHOT (verify all of this yourself in the code first)

**What it is:** MindDiary — private, AI-supported journal for mental wellness. Users register (18+), write encrypted diary entries (rich text + media + voice), do daily mood check-ins, habits, gratitude, breathing/calm exercises, PHQ-9 / GAD-7 self-checks, CBT thought challenger, AI chat ("Talk"), "Ask My Diary" (RAG over own entries), AI storybooks, letters to future self, student mode (exams, Pomodoro, small wins, burnout alert), coping plan + SOS crisis support, counselor share links, year-in-pixels, data export, account deletion, App Lock (PIN), EN/HI UI.

| Layer | Stack |
|---|---|
| Backend | Node ≥20.19, Express 4, Mongoose 7 / MongoDB, JWT (`jsonwebtoken`), `bcryptjs`, `helmet`, `cors`, `express-rate-limit`, `multer` (memory storage), `sanitize-html`, `validator`, `nodemailer`, Cloudinary (falls back to local `/uploads` when not configured), Google Gemini via `services/llmClient.js` |
| Backend tests (existing) | Jest 30 + Supertest + `mongodb-memory-server`, `--runInBand`, `tests/setup.js`, 20 test files already in `server/tests/` |
| Frontend | React 18, TypeScript, Vite, Tailwind, React Router 7, TanStack Query 5, TipTap editor, i18next (en/hi), Recharts, jsPDF, DOMPurify, react-calendar, lucide-react |
| Frontend tests (existing) | Vitest + @testing-library/react + user-event + jsdom, `src/setupTests.ts`, 20 test files in `src/__tests__/` |

**Commands:** backend `npm --prefix server test` / `test:coverage`; frontend `npm --prefix frontend test`; lint `npm --prefix server run lint`, `npm --prefix frontend run lint`; i18n parity `npm --prefix frontend run i18n:check`.

---

## 2. HARD RULES (non-negotiable)

1. **Never read, print, log, or commit anything from `server/.env`, `frontend/.env*`.** Tests must set their own fake env vars (see `server/tests/setup.js` for the pattern). Use a throwaway 64-hex `ENCRYPTION_KEY`, a ≥32-char `JWT_SECRET`, and `NODE_ENV=test`.
2. **No real network calls.** Mock Gemini (`services/llmClient.js` / `global.fetch`), Cloudinary (`config/cloudinary.js`), SMTP (`utils/email.js` / `nodemailer`). Real Mongo is only the in-memory server.
3. **Do not modify application source** to make tests pass. If you find a real defect, write the test that exposes it, mark it clearly (§11), and report it. The only allowed source change is adding `data-testid` attributes (frontend) if accessible queries are impossible — list every such change.
4. **Deterministic tests only:** fake timers / fixed system time for dates, streaks, lockouts, expiry; fixed timezone (run once with `TZ=Asia/Kolkata`, once with `TZ=UTC`, once with `TZ=America/Los_Angeles` for all date-sensitive tests); seed random where used (e.g., random gratitude).
5. **Isolation:** every test creates its own users/data; clean collections between tests; no test depends on order.
6. Prefer **accessible queries** (`getByRole`, `getByLabelText`, `getByText`) over CSS selectors. The codebase has almost no `data-testid`.
7. Every test has a **unique ID** (`BE-AUTH-001`, `FE-DIARY-014`, `E2E-007`, …), a one-line intent in the `it(...)` title, and is mapped in the traceability matrix.
8. Assert **more than the status code**: response body shape (`success`, `message`, `code`), DB state afterwards, side-effects (emails sent, LLM called / not called, files deleted), and headers where relevant.

---

## 3. PHASE 0 — DISCOVERY (do this first, output before writing tests)

Read the code and produce `docs/test/00-inventory.md` containing:

- **A. Endpoint inventory**: method, path, auth?, middleware chain (rate limiter, `requireAI`, multer), controller function, request schema, response schema, every distinct error branch (grep each controller for `res.status(` and `code:`).
- **B. Function inventory**: every exported function in `server/utils/*`, `server/services/*`, `server/middleware/*`, `server/config/*`, plus Mongoose schema getters/setters/hooks/virtuals/indexes in `config/models.js`.
- **C. Script inventory**: `server/scripts/*` (rotateKeys, encryptExisting, migrateDateKeys, fixLanguages, riskReport, seedDemo, checkGemini, verifyPart6).
- **D. Frontend inventory**: every route in `App.tsx`; every page in `src/pages`; every component in `src/components/**`; every hook, context, service, util, data file; for each, **every interactive element** (button, link, input, select, checkbox/toggle, slider, tab, modal open/close, keyboard shortcut, drag/drop, file input, mic button).
- **E. Existing-coverage map**: which of the existing 20 backend and 20 frontend test files already cover which items (read them). **Extend, don't duplicate**; place new tests in clearly named new files.
- **F. Doc-vs-code discrepancy list** (see §11 for ones I already spotted).

Only after the inventory is written, proceed to §4+.

---

## 4. BACKEND API TESTS — required cases per endpoint

Base: `/api`. Use Supertest against `server/app.js`. For **every** protected endpoint always include: (a) no token → 401 `TOKEN_INVALID`; (b) malformed token; (c) expired token → `TOKEN_EXPIRED`; (d) token for deleted user; (e) token with stale `tokenVersion` (after change-password / logout-all / reset) → 401; (f) **IDOR**: user B cannot read/update/delete user A's resource (expect 404 or 403, never data); (g) invalid ObjectId → 400 "Invalid resource identifier"; (h) response has `Cache-Control: no-store`.

### 4.1 System / app-level (`app.js`, `index.js`, `middleware/*`)
- `GET /api/health` and `/health`: 200 when DB connected, 503 when disconnected; fields (`aiModel`, `aiConfigured`, `aiStatus`, `geminiTier`, `demoAiBanner`, `uptime`); not rate-limited.
- `GET /api` root payload; unknown `/api/*` → 404 JSON with `path`/`method`.
- CORS: allowed origin, disallowed origin → 403 `Not allowed by CORS`, no-origin request allowed, preflight headers, credentials, exposed headers. Methods list is `GET, POST, PUT, DELETE, OPTIONS` (verify PATCH is not used anywhere).
- Helmet/CSP headers present. Body parser: invalid JSON → 400 "Invalid JSON request body"; body > 100 KB → 413 "Request payload is too large".
- Global rate limiter (use `x-test-rate-limit` header hook already in code) → 429 with `retryAfter`; per-user limiter (`x-test-user-limit`).
- Static `/uploads` serving with `Cross-Origin-Resource-Policy: cross-origin`; path traversal attempt (`/uploads/../.env`) blocked.
- Production startup guards (spawn or re-require with env): missing `MONGODB_URI`, short `JWT_SECRET`, bad/short/sample `ENCRYPTION_KEY`, missing CORS origin → `process.exit(1)`; AI-not-configured → warning only. Production serves `frontend/dist` + SPA fallback only if `dist` exists.
- `errorHandler`: CastError, duplicate key (11000), ValidationError, JWT errors, `entity.parse.failed`, `entity.too.large`, unknown 500 (stack only in `development`).
- `index.js`: graceful shutdown on SIGTERM/SIGINT; `unhandledRejection` doesn't crash; `uncaughtException` exits.

### 4.2 Auth & account (`/api/auth`) — `authController.js`
| Endpoint | Must cover |
|---|---|
| `POST /register` | success 201 + token + user (no password in response); missing name/email/password; invalid email; password rules (<8, >72 bytes incl. multibyte, letters-only, digits-only, exactly 8, exactly 72); `ageConfirmed` missing/false → 400 `AGE_CONFIRMATION_REQUIRED`; duplicate email (case-insensitive, whitespace) → "User already exists"; name trimming/HTML stripping/length; NoSQL-injection payloads (`{"$gt":""}`) for email; password stored as bcrypt hash; rate limit 10/15 min keyed by IP+email (`skipSuccessfulRequests`) → 429. |
| `POST /login` | success; wrong password & unknown email return same `BAD_CREDENTIALS` 401; email case-insensitivity; missing fields; non-string types; rate limiting; token contains `id` + `tokenVersion`; expiry from `JWT_EXPIRES_IN`. |
| `GET /me` | profile + settings, no password / appLockPinHash leaked. |
| `PUT /settings` | each field: `theme` (light/dark/system), `fontSize` (small/medium/large), `fontFamily` (inter/serif/mono), `language` (en/hi), `country`, `trustedContact` (name/phone/relation validation + clearing), `allowAIFeatures`, diary-AI reading flag, student flag, reminders/timezone; invalid enum values → 400; unknown/extra fields ignored (mass-assignment: cannot set `tokenVersion`, `appLockEnabled`, `password`, `role`). |
| `POST /forgot-password` | same generic response for existing and non-existing email (check for user-enumeration timing/shape); token generated, hashed in DB, expiry set; email sent (mock) with link; dev fallback prints link; rate limit. |
| `POST /reset-password` | valid token → password changed, `tokenVersion` incremented, old JWT invalid, token single-use; expired/invalid/missing token → 400; weak new password → 400; token not stored in plaintext. |
| `POST /change-password` | wrong current → 401 `BAD_CREDENTIALS`; weak new; same-as-old behaviour; success invalidates old tokens, returns new token if applicable. |
| `POST /logout-all` | increments `tokenVersion`; previously issued tokens rejected. |
| `POST /app-lock/setup` | PIN 4–6 digits only (3, 7, letters, mixed, empty, numeric type vs string); account password required & verified; hash is bcrypt; re-setup overwrites. |
| `POST /app-lock/verify` | correct PIN; wrong PIN decrements `attemptsRemaining`; **5 wrong attempts → 429 with `lockedSeconds` (60 s)**; lock expires after 60 s (fake timers); counter resets on success; lock not enabled → 400. |
| `POST /app-lock/disable` | requires valid password **or** PIN; wrong → 401; success clears hash/timeout/attempts. |
| `GET /export-data` | returns complete **decrypted** backup of all collections for this user only; no other user's data; no password hash / tokens; large dataset. |
| `POST/DELETE /delete-account`, `DELETE /account` (3 aliases) | password required (400), wrong password (401, nothing deleted); success cascades across **all 16 collections** (User, DiaryEntry, Storybook, CheckIn, HabitLog, GratitudeEntry, CalmSession, SelfCheck, ChatMessage, ThoughtRecord, StudySession, Exam, SmallWin, CounselorReport, FutureLetter, CopingPlan) and calls Cloudinary/local-file deletion for the user's media; old token unusable; other users untouched. |

### 4.3 Diary (`/api/diary`) — `diaryController.js`
- `POST /entries`: success 201; required `title`, `content`, `mood`; mood must be one of `happy, sad, neutral, excited, anxious, angry, peaceful`; `tags` string / array / non-string → rules; **>20 tags → 400; tag >30 chars → 400**; **content >100,000 chars → 400** *(note the 100 KB JSON body limit — test which limit triggers first and report)*; empty/whitespace title; `entryDate` invalid → 400, future, far-past, timezone edge (23:30 IST vs UTC), date-key derivation (`utils/dates.js`); XSS payloads (`<script>`, `onerror=`, `javascript:` hrefs, `data:` URIs, `<iframe>`, SVG) sanitized to allow-list (`p, br, strong, em, ul, ol, li, h1-h3, blockquote, a, img, video, span`); **raw DB value of `title`/`content`/`location`/media captions starts with `enc:v1:`**; `media[]` with another user's `publicId` prefix → rejected (`mydiary/user_<id>/` check); invalid media shape; risk-check result (crisis text) returns safety payload but **keyword/phrase is never persisted/logged**; hidden-from-AI flag.
- `GET /entries`: pagination (`page`, `limit`, boundaries 0/-1/huge/non-numeric), `X-Total-Count`/`X-Page-Count`, filters `mood`, `tag`, `search` (title + tags in DB; content search in-memory over decrypted ≤500 recent; regex-special chars escaped; Unicode/Hindi search), `startDate/endDate`, favorites/pinned ordering, sort order, only own entries.
- `GET /entries/:id`, `PUT /entries/:id` (same validation as create, partial update behavior, re-encryption, ownership → 404), `DELETE /entries/:id` (media purge called, ownership, idempotency → 404 second time).
- `GET /calendar?month=YYYY-MM`: valid; invalid formats (`2026-13`, `26-01`, missing) → 400; no content decrypted/returned; month boundaries & timezone.
- `GET /tags`: distinct, per-user, sorted. `GET /stats`: totals, current/longest streak (gap day, same-day multiple entries, timezone rollover), mood breakdown, empty user.

### 4.4 Wellness (`/api/wellness`) — `wellnessController.js`
- **Check-ins** `POST/GET /checkins` and alias `/check-ins`, `GET /checkins/today`: `moodScore` number **1–10** (0, 11, 5.5, "5", null), `stressLevel`, `sleepHours` ranges, `note` ≤500 chars (encrypted), upsert-per-day behavior, `date` handling, `limit` param, today's record in user timezone; crisis note → safety payload.
- **Habits** `POST/GET /habits`, `GET /habits/today`: each of `meditation, exercise, hydration, reading, sleepOnTime` toggles; upsert; history.
- **Gratitude** `POST/GET /gratitude`, `GET /gratitude/random` (empty → graceful; deterministic with seeded random), `DELETE /gratitude/:id`: ≥1 item required, each ≤200 chars, empty strings rejected, array type check, encrypted at rest, ownership.
- **Favorites / pins** `POST /favorites/:id`, `POST /pins/:id`: toggle on/off messages ("Saved to Favorites"/"Removed…", "Entry pinned to top"/"unpinned"), 404 for foreign/non-existent; `GET /happy-box` aggregation.
- **Self-checks** `POST/GET /self-checks`: `type` PHQ-9 or GAD-7 only; answers array of **exactly 9 (PHQ-9) / 7 (GAD-7)** integers **0–3**; score & severity recomputed server-side (don't trust client); band boundaries (PHQ-9: 4/5, 9/10, 14/15, 19/20; GAD-7: 4/5, 9/10, 14/15); PHQ-9 item 9 > 0 triggers safety response; answers encrypted.
- **Calm sessions** `POST /calm-sessions`: `exerciseType`, `durationSeconds` validation.
- **Counselor share** `POST /counselor-share` (7-day expiry, range/duration validation), `GET /shared/:token` (**public**, rate limit 60/15 min, `X-Robots-Tag: noindex, nofollow`, `no-store`; expired/revoked/invalid token → 404 "invalid or has expired"; **response contains only aggregates — assert no diary text, titles, notes, names, emails**), `DELETE /counselor-share/:token` (revoke; second revoke → 404; other user's token → 404). Token entropy/length; morgan log redaction of `/shared/<token>`.
- **Insights** `GET /insights?range=` (week/month/…; invalid range), sleep-mood lift, best/hardest weekday, "7+ mood-days" rule, insufficient-data states.
- **Year pixels** `GET /year-pixels?year=` (2000–2100 only; 1999/2101/abc → 400), 12×31 grid shape, leap year Feb 29, non-existent days.
- **Mood days** `GET /mood-days?from&to`: invalid dates → 400, `from > to` → 400, check-in wins over entry average, entry fallback, 1–10 scale mapping (`utils/moodScale.js`), range limits.
- **Home summary** `GET /home-summary`: streak, today's mood, 7-day dots, due-letter flag, last entry; empty account.
- **Coping plan** `GET/PUT /coping-plan`: fields (warning signs, strategies, contacts, safe places, reasons), size limits, encrypted at rest, defaults when none, **never causes forced logout on 401 handling (frontend)**.

### 4.5 AI (`/api/ai`) — `aiController.js`, `services/aiService.js`, `llmClient.js`, `requireAI.js`
Use a **mocked LLM** returning controlled outputs, errors (429, 500, timeout, malformed JSON, empty), and safety-blocked responses.
- Gate tests for **every** `requireAI` route (`generate-storybook`, `reflect`, `analyze-mood`, `challenge-thought`, `writing-starters`, chat `POST /messages`): `allowAIFeatures=false` → 403 `AI_DISABLED`; production + free tier + no demo override → 403 `FREE_TIER_DIARY_AI_DISABLED`; AI not configured → 503 "AI is not configured"; diary-reading disabled → 403 `DIARY_AI_DISABLED` for ask-diary.
- **Daily quota 30/day** per user: 31st call → 429 friendly message; `GET /usage` returns count/remaining; resets next day (fake timers); quota not consumed on validation failure or crisis interception.
- **Crisis pre-flight**: high-risk text in `reflect`, `analyze-mood`, `challenge-thought`, chat, ask-diary → **LLM mock must NOT be called**; response includes `safety` object with helplines; text not persisted/logged.
- `POST /reflect`: `entryId` invalid format → 400; foreign → 404; entry flagged hidden-from-AI → 400 "hidden from AI features"; empty content → 400; prompt contains safety system prompt; prompt-injection text in entry does not alter system behavior (assert on prompt construction in `safetyPrompt.js`).
- `POST /analyze-mood` (text required), `POST /challenge-thought` (thought required), `POST /writing-starters` (mood → exactly 3 prompts).
- `POST /generate-storybook`: theme required & enum, length enum, language enum, tone enum, nickname ≤30, `entryIds` (≥1, ≤366, valid ObjectIds, all owned, none hidden-from-AI → 400 with `excludedCount`), date-range mode (start/end required, valid, start ≤ end, ≤366 days), no entries in range → 404/400 message, success persists encrypted chapters; LLM failure → friendly error, nothing saved.
- Storybooks `GET /storybooks` (metadata only, no chapters), `GET /:id` (decrypted chapters), `PUT /:id` (title non-empty, ≥1 chapter, each chapter non-empty), `DELETE /:id`; ownership.
- **Thought records (CBT)** `GET/POST /thoughts`, `DELETE /thoughts/:id`: situation+thought required; limits: situation/thought/evidenceFor/evidenceAgainst/balancedThought ≤2000, emotion ≤50; intensity range; distortions array; encrypted.
- **Ask Diary** `POST /ask-diary` (question required; filters `startDate/endDate/mood`; date phrases like "last week", Hindi/Hinglish question; retrieval only from the user's own, non-hidden entries via `diaryRetriever.js`; citations returned; no-match → graceful "not found in your diary" without hallucination), `GET/DELETE /ask-diary/history`.
- `llmClient.js`: retry/backoff, timeout, model-health check (`verifyModelHealth`), `getAIStatus`, JSON-parse repair, blocked/empty candidates, API-key never logged.

### 4.6 Chat (`/api/chat/messages`)
`GET` (history ordering, per-user, decrypted), `POST` (message required; length cap; crisis intercept; AI gate; LLM failure → 5xx friendly and user message handling; conversation-context window), `DELETE` (clear only own).

### 4.7 Upload (`/api/upload`) — `uploadController.js`, `utils/fileType.js`
- `POST` multipart key `file`: no file → 400; allowed types image (jpg/png/webp/gif), video (mp4/webm/mov), audio (webm/mp3/wav/m4a/ogg); **magic-byte validation** (renamed `.exe`→`.jpg`, polyglot, SVG with script, zero-byte, truncated header) → 400; wrong multipart field name; **>50 MB** → 400 (both `Content-Length` pre-check and multer `LIMIT_FILE_SIZE`); **31st upload/hour → 429**; folder is `mydiary/user_<id>/`; Cloudinary configured vs local-fallback (`/uploads/user_<id>/<uuid>.<ext>`) paths; Cloudinary error → friendly failure; response `publicId`, `url`, `type`.
- `DELETE /upload/<publicId with slashes>`: missing id → 400; **other user's folder → 403**; path traversal (`..%2f`), encoded slashes; success → asset removed (Cloudinary mock called / local file unlinked); non-existent.

### 4.8 Export (`/api/export`)
`GET /entries` (format param; **unsupported format → 400 "Unsupported export format"**; JSON shape; decrypted; date filters; only own), `POST /storybook/:id/download` (tracks download counter; 404 foreign/missing). *(API.md documents this as GET — verify and report.)*

### 4.9 Letters to future self (`/api/letters`)
`POST` (title, content, `deliverOn` required; invalid date; **must be ≥1 day in the future** — test 23h59m vs 24h01m, timezone); `GET /` (locked letters **omit `content`**; unlocked include? verify); `GET /due` (count + metadata, only delivered & unopened); `GET /:id` (**locked → 403 "locked until its delivery date" and no content leaked**; after `deliverOn` (fake timers) → decrypted content + `openedAt` set once); `DELETE /:id`; encrypted at rest; ownership.

### 4.10 Student mode (`/api/student`)
Exams: `GET` (sorted, upcoming), `POST` (subject+date required, invalid date, notes ≤1000), `DELETE /:id`. Study sessions: `POST /study-session` (`durationMinutes` bounds, `technique`), `GET /study-stats` (total + weekly breakdown, empty). `GET /burnout-status`: **stress ≥4 on ≥5 of last 7 days AND low sleep** — test 4/5/6 days, sleep threshold boundary, missing sleep data, non-diagnostic wording (`utils/burnout.js`). Small wins: `GET ?date=YYYY-MM-DD` (invalid → 400), `POST {dateKey, tasks[{text, completed}]}` (max 3 tasks, text ≤500, encrypted, upsert per day).

---

## 5. BACKEND UNIT TESTS (functions, utilities, models, scripts)

Write direct unit tests (no HTTP) for **every exported function**:

- `utils/encrypt.js`: AES-256-GCM round-trip, `enc:v1:` prefix, random IV (same plaintext → different ciphertext), tamper with ciphertext/tag/IV → decrypt fails safely, wrong key, empty string/null/undefined/number/object, Unicode (Hindi, emoji, RTL), 1 MB payload, legacy plaintext passthrough, double-encryption guard, key rotation compat (`scripts/rotateKeys.js`).
- `utils/riskCheck.js` + `data/riskKeywords.js`: levels `none | concern | high`; **build a labelled corpus** (≥150 cases; README claims 66 high / 38 concern / 49 none) across English, Hindi (Devanagari), Hinglish; idiom false-positives ("killing it at the gym", "dying to see", "battery dying", "die laughing", "cut myself shaving", "overdose on coffee", "giving up sugar"); obfuscation (repeated letters `suuuicide`, apostrophes, mixed case, HTML tags, NFKC forms, zero-width chars); negations ("I don't want to die"); long text; non-string input; performance <5 ms typical; assert nothing is logged (`console.*` spy).
- `utils/insights.js`, `utils/burnout.js`, `utils/moodScale.js`, `utils/dates.js` (date-key, month ranges, DST, timezones IST/UTC/PST, leap years, week start), `utils/validate.js` (every helper incl. `escapeRegex`, `validateTags`), `utils/sanitize.js` (allow-list matrix, attribute stripping, `stripAllTags`, entity decoding), `utils/generateToken.js`, `utils/fileType.js` (magic bytes for every supported type), `utils/email.js` (SMTP configured vs dev-console fallback; no secrets in logs).
- `services/diaryRetriever.js` (query parsing, date phrases, scoring, Hindi Unicode matching, limits, exclusion of hidden entries), `services/safetyPrompt.js` (required safety clauses always present), `services/aiService.js`, `services/llmClient.js`, `config/ai.js` (every env combination of tier/override/model/key placeholder `your_gemini_api_key`), `config/cloudinary.js` (configured vs fallback), `config/database.js` (connect success/failure).
- `config/models.js`: required fields, enums, defaults, indexes (e.g., `{user, isFavorite}`), encrypt-on-set / decrypt-on-get for every field listed in README "Privacy & Encryption", `toJSON` hiding sensitive fields, unique email, `tokenVersion` default 0, app-lock lockout fields.
- `scripts/*`: `encryptExisting` (`--dry-run`, `--collection=`; idempotent), `rotateKeys`, `migrateDateKeys`, `fixLanguages`, `riskReport`, `seedDemo` (creates 30 days; idempotent; refuses production?), `checkGemini`, `verifyPart6` — run against the in-memory DB with LLM/network mocked.

---

## 6. FRONTEND — ROUTES AND NAVIGATION TESTS

Render `<App />` with a mocked `fetch`/service layer (no real API) and `MemoryRouter`.

| Route | Auth | Expected |
|---|---|---|
| `/privacy`, `/shared/:token`, `/reset-password/:token`, `/dev/ui` | public | render without login |
| any other path while logged out | — | `AuthPage` |
| `/` Dashboard, `/write`, `/write/:id`, `/journal`, `/mood`, `/calm`, `/talk`, `/letters`, `/gratitude`, `/export`, `/stories`, `/settings`, `/self-check`, `/student` | logged in | correct page inside `Layout` + `AppLockScreen` |
| Legacy redirects | logged in | `/checkin→/mood`, `/pixels→/mood?tab=year`, `/insights→/mood?tab=trends`, `/calendar→/journal?tab=calendar`, `/search→/journal?tab=search`, `/happy-box→/journal?filter=favorites`, `/ask→/talk?mode=diary`, `/chat→/talk`, unknown→`/` |

Also test: `document.title` per route (`ROUTE_TITLES`), scroll-to-top on navigation, loading splash + "server waking" notice after 3.5 s, demo-AI banner from `/health`, `ErrorBoundary` fallback when a child throws, lazy-load `Suspense` fallback, tab query-params on Mood (`today|trends|year`) and Journal (`entries|calendar|search|stories`, invalid tab → default), SOS button visible logged-out and logged-in, Sidebar (desktop, active link highlight, "Write" CTA) vs MobileBottomBar (mobile viewport, centre write button).

---

## 7. FRONTEND — EVERY PAGE / COMPONENT / BUTTON

For **each** item: render states (loading, empty, error, success, populated), every control (click, keyboard Enter/Space/Escape/Tab, disabled states), validation messages, API call made (method, URL, body, headers), cache invalidation (TanStack Query), toast shown, i18n (en & hi), a11y (role, label, focus trap in modals, `aria-live`), and mobile/desktop layout.

**Auth** — `AuthPage`, `LoginForm` (email/password fields, show-password toggle, submit, loading/disabled, error from API, 429 message, switch to sign-up, forgot-password link), `SignUpForm` (name, email, password strength hints, confirm, **18+ age checkbox required**, terms/privacy link, submit, duplicate-email error), `ForgotPassword` (submit, generic success message, back), `ResetPasswordPage` (token from URL, new/confirm password, mismatch, weak, expired token, success → login).
**Contexts/hooks** — `AuthContext` (login/logout/restore from storage, 401 `TOKEN_*` clears storage but **preserves drafts**, wrong-PIN/wrong-password 401 must NOT log out, `/coping-plan` 401 never redirects), `DiaryContext`, `useDiary`, `useQueries` (keys, invalidation), `useSettings` (load/save/sync, per-user key, defaults, theme/font application to `<html>`), `useReminders` (timer, Notification permission paths), `useSpeechToText` (supported/unsupported browser, permissions denied, interim/final results, language), `useDocumentTitle`.
**Layout/common** — `Header` (SOS, theme toggle, language switch, shortcuts help, account menu → settings/logout), `Sidebar`, `MobileBottomBar`, `Layout`, `Modal` (Esc, overlay click, focus trap, scroll lock), `ConfirmDialog` (confirm/cancel), `Toast` (auto-dismiss, variants, stacking), `Badge`, `Spinner`, `OnboardingModal` (steps next/back/skip/finish, shown once per user), `Illustrations`, `ErrorBoundary`, `AppLockScreen` (PIN pad / keyboard entry, 4–6 digits, wrong PIN shows attempts remaining, lockout countdown after 5 tries, unlock persists in `UNLOCKED_KEY`, inactivity auto-lock at 1/5/15/30 min using fake timers, logout from lock screen), `SOSButton` (floating vs header, open/close sheet, helplines by country from `data/helplines.ts`, `tel:`/`sms:` links, trusted-contact buttons, coping-plan section, never auto-contacts, Esc to close).
**UI primitives** (`components/ui/*`) — Button variants/sizes/loading/disabled, FormControls (Input, Textarea, Select, Checkbox, Toggle, Slider), Display (Card, Chip, Tabs keyboard arrows), Overlays.
**Diary** — `DiaryPage` (compose/list modes, `/write/:id` edit load, 404 entry), `DiaryEditor` (title, TipTap toolbar: bold, italic, lists, headings, quote, link, image, undo/redo; date picker; mood selector for all 7 moods; tag add via Enter/comma, remove tag, 20-tag/30-char limits; prompt picker; voice input; media upload; autosave **draft** to localStorage and restore; discard draft; save create vs update; validation (empty title/content); unsaved-changes guard; crisis safety banner on risky text; Ctrl+S shortcut; AI "analyze mood" and "writing starters" buttons incl. AI-off state), `DiaryEntry` (expand, edit, delete with confirm, favorite, pin, **"Reflect with me"** button incl. loading, AI-off link to settings, 429 text, crisis interception), `DiaryList` (empty state, pagination/infinite load), `CalendarView`/`CalendarPage` (month navigation, day click → entries, dots for days with entries, mood colours), `SearchBar`/`FilterPanel`/`SearchPage` (debounce, mood/tag/date filters, clear filters, no results), `MediaUploader` (select/drag-drop, type & size client validation, progress, remove, error), `MediaGallery` (lightbox, video/audio playback controls, remove), `VoiceInput` (start/stop, unsupported), `PromptPicker` (shuffle/select/category).
**Mood/Wellness** — `CheckInPage`/`CheckIn` (mood slider 1–10 with aria, `EmotionWheel` select/deselect, stress, sleep hours, note ≤500 counter, save/update today's, already-checked-in state), `HabitTracker` (5 habit toggles, save, streak), `MoodChart`, `InsightsPage` (range selector, insufficient-data message, counselor-share create/copy-link/revoke), `YearInPixelsPage` (year prev/next, legend, cell click → day entry, **PNG download via canvas**, empty), `GratitudePage` (add up to N items, 200-char limit, save, random memory, delete with confirm), `HappyBox`, `CalmPage` (breathing 4-7-8 & Box with `BreathingCircle` phases using fake timers, start/pause/stop, 5-4-3-2-1 grounding steps, `SoundPlayer` play/pause/volume/sound selection with mocked Web Audio, session logged via API), `SelfCheckPage` + `SelfCheckChart` (PHQ-9/GAD-7: one question at a time or all, required answers, back/next, score bands, **item-9 crisis path**, save, history chart, disclaimers), `ThoughtChallenger` (all fields, distortions multi-select, AI challenge button, save record, list, delete), `SafetyBanner` (concern vs high variants, dismiss, helpline links).
**Talk** — `TalkPage` (mode switch chat/diary via `?mode=`), `ChatPage` (send via button & Enter, Shift+Enter newline, empty message blocked, typing indicator, history load, clear conversation confirm, AI-off & quota states, crisis response rendering, auto-scroll), `AskDiaryPage` (question box, filters date/mood, citations badges open entries, history, clear, diary-AI-off state, suggested questions).
**Stories/Export** — `StoriesPage`, `StorybookExport` (theme/length/language/tone selects, nickname ≤30, entry selection vs date range, generate button states, error/excluded-entries message), `StoryReader` (page next/prev, keyboard arrows, **read-aloud TTS** start/stop with mocked `speechSynthesis`), `StoryCover`, `StoryEditModal` (edit title/chapters, validation, save/cancel), `ExportPage` + `exportService` (JSON export download, **PDF via jsPDF** incl. Hindi font, storybook download tracking POST).
**Letters** — `LettersPage` (compose: title, content, date picker min = tomorrow; list with locked/unlocked states; countdown; open delivered letter; delete confirm; "due" banner).
**Student** — `StudentPage` (exam add/delete, countdown days, `StudyTimer` 25/5 Pomodoro start/pause/reset/phase switch with fake timers + session logging, small wins 3 inputs + checkboxes + save, burnout alert card text non-diagnostic).
**Settings** — `SettingsPage`, `UserSettings` (theme ×3, font size ×3, font family ×3, language en/hi, speech language, country, timezone, reminder toggle + time, trusted contact name/phone/relation + save/clear, AI toggle + diary-reading toggle, student-mode toggle, each persisted via `PUT /auth/settings`), `PrivacySettings` (enable PIN modal: new/confirm mismatch, 4–6 digits, password prompt, save; disable PIN; auto-lock timeout select; download backup; delete account flow with password + final confirm; cancel paths), `CopingPlanSettings` (add/remove items for every list, save, load, offline error).
**Public** — `PrivacyPage` (content sections, language), `CounselorReportView` (valid / expired / revoked / network error; charts; no raw text; `noindex` meta).
**Utils/Data/i18n** — `utils/sanitize.ts` (DOMPurify matrix), `utils/storage.ts` (key migration `migrateStorageKeys`, `clearAppStorage({preserveDrafts})`, `getDraftKey`, `cleanExpiredDrafts(30 days)`, storage-disabled/quota errors), `utils/moods.ts`, `utils/dates.ts`, `utils/musicSearch.ts`, `data/*` (helplines shape + `lastVerified`, questionnaires item/option counts & scoring bands, prompts, quotes, emotions), **i18n**: `en.json` ↔ `hi.json` key parity (1301 lines each), no missing/extra keys, interpolation placeholders identical, no hard-coded strings (run the eslint i18next rule), language switch updates DOM `lang` and persists.
**Service layer** (`services/*.ts`, `config/api.ts`) — for every function: correct URL/method/headers/body, response mapping, error mapping (`status`, `code`, `attemptsRemaining`, `lockedSeconds`, `safety`, `excludedCount`), **60 s timeout → "Request timeout"**, network failure → "Server is waking up" with `status 503`, non-JSON response, 401 handling rules, `getAuthHeaders` with corrupt localStorage JSON.

---

## 8. END-TO-END (Playwright, real browser against real server + in-memory/ephemeral Mongo, LLM & Cloudinary stubbed)

Write E2E flows (desktop Chromium 1280×800 + mobile 360×800, light & dark, en & hi):
1. Register (18+) → onboarding → dashboard → logout → login → forgot/reset password with captured email link.
2. Write entry with rich text, tags, media, voice (stubbed) → appears in Journal, Calendar, Search → edit → favorite → pin → delete.
3. Daily check-in → habits → gratitude → Mood tabs (Today/Trends/Year) → Year-in-Pixels PNG download.
4. Calm: complete a breathing session; grounding; session logged.
5. PHQ-9 with item-9 positive → crisis resources shown; GAD-7 normal → history chart.
6. Talk: AI on → chat; AI off → friendly state; crisis message → helplines and **no LLM call**; Ask-Diary with citations.
7. Storybook generate → read → edit → delete → download.
8. Letter to future self: create → locked (no content in network responses) → time-travel clock → open.
9. Student: exam, Pomodoro, small wins, burnout alert.
10. App Lock: set PIN → reload → locked → wrong PIN ×5 → lockout → correct PIN after 60 s → disable.
11. Settings: every toggle persists across reload; language switch; trusted contact appears in SOS sheet.
12. Counselor share: create → open `/shared/:token` logged-out → only aggregates → revoke → 404 page.
13. Export JSON → verify content; Delete account → data gone, login fails.
14. Offline / server 503 / slow server (cold-start notice) / expired token mid-session (drafts preserved).
15. Two-user isolation: user B can never see user A's entries via UI, direct URL, or API.
16. Accessibility smoke with axe-core on every route (no serious/critical violations); keyboard-only navigation of the main flow; focus visible; `prefers-reduced-motion`.

---

## 9. CROSS-CUTTING NON-FUNCTIONAL SUITES

- **Security:** OWASP-style — XSS (stored/reflected in title, content, tags, captions, names, chat, story chapters, letters), NoSQL operator injection in every JSON field and query param, regex-DoS in search, mass-assignment, IDOR on all `:id` routes, JWT tampering (`alg:none`, wrong secret, modified payload), brute-force limits, CORS, security headers, open redirect after login, path traversal in uploads/delete, SSRF-free media URLs, secrets never in responses/logs/errors, `Authorization` token not stored in cookies/URLs, dependency check (`npm audit` summary captured, compare with `docs/KNOWN_ISSUES.md`).
- **Privacy:** crisis phrases never persisted/logged/sent to LLM; counselor report contains no raw text; `no-store` on API; `noindex` on shared report; account deletion truly erases; export contains only own data; hidden-from-AI entries are never sent to LLM (assert on mocked LLM payloads in chat, reflect, ask-diary, storybook).
- **Encryption audit test:** after exercising every write endpoint, scan raw MongoDB documents of all 16 collections and assert every field listed in README's encryption list begins with `enc:v1:` and **no known plaintext sentinel string** appears anywhere in the raw documents.
- **Time & locale:** run date-sensitive suites in IST / UTC / PST; midnight rollovers; DST; leap day.
- **Resilience:** DB down mid-request → 503 `SERVICE_UNAVAILABLE` (client must not wipe session), LLM timeout, Cloudinary outage, SMTP failure (forgot-password still returns generic success).
- **Performance smoke:** 1,000-entry user: list, search (500-entry decrypt cap), stats, export complete within agreed budgets; 100 concurrent requests to `/health`; bundle chunk check (`vendor`, `router`, `ui`); Lighthouse optional.
- **Responsive/Visual:** screenshot baselines for key pages at 360, 768, 1280 widths, light/dark (`paletteGuard.test.ts` exists — extend).

---

## 10. HOW TO WRITE EACH TEST (template)

```
Test ID:        BE-DIARY-017
Area / Target:  POST /api/diary/entries  (diaryController.createEntry)
Type:           negative | boundary | security | happy | regression
Preconditions:  registered user A, valid JWT
Steps / Input:  tags = 21 strings
Expected:       400, {success:false, message:'Cannot provide more than 20 tags'}, no document created
Notes:          maps to README §Diary / API.md §3
```
Code conventions: `describe` per endpoint/component → nested `describe` per behaviour group (`happy`, `validation`, `auth`, `ownership`, `security`, `boundary`); table-driven `it.each` for boundaries; helper factories in `tests/helpers/` (`createUser`, `authHeader`, `createEntry`, `mockLLM`, `freezeTime`) and `src/test-utils/` (`renderWithProviders`, `mockApi`, `loggedInUser`).

---

## 11. KNOWN DISCREPANCIES TO CHECK (report each — do not silently "fix" the tests to match)

1. **Mood score range:** `docs/API.md` says check-in `moodScore` 1–5; code says "between **1 and 10**".
2. **JWT lifetime:** README says default 24 h and `.env.example` says `7d`; `generateToken.js` falls back to `24h`.
3. **Storybook download:** API.md lists `GET /api/export/storybook/:id/download`; route is **`POST`**.
4. **Health response:** API.md shows `service: "minddiary-server"`; code returns different fields (`message`, `version`, `aiModel`, …).
5. **Rate-limit description:** README says authenticated endpoints are "keyed by user ID"; code has an IP-keyed global limiter (120/15 min in prod) *plus* a per-user limiter (600/15 min).
6. **Content limit vs body limit:** diary content cap is 100,000 characters but `express.json` limit is 100 KB (HTML + JSON overhead + multibyte can hit 413 first).
7. **Stack versions:** README says Vite 5 / Node 18+; `package.json` says Vite 8 / Node ≥20.19.
8. **Registration** reveals whether an email exists (documented trade-off in `KNOWN_ISSUES.md`) — verify and keep as an explicit test.
9. **Three aliases** for delete-account (`POST /delete-account`, `DELETE /delete-account`, `DELETE /account`) — ensure behaviour is identical.
10. **Helpline numbers** have `lastVerified: null` — add a test that fails/warns when a helpline entry has no `lastVerified`, so it's a visible release blocker.
11. Hindi PHQ-9/GAD-7 text is flagged "needs clinical review" — add a test that the Hindi screeners are not presented as clinically validated.
12. README test counts (238 backend / 45 frontend) vs. actual number of tests now present — report the real numbers.

If a test exposes a real bug: write it as `it.failing(...)` (Jest 30 / Vitest) or `test.fail(...)` (Playwright) with comment `// BUG-###: <summary>` so the suite stays green but the bug is tracked. List all in `docs/test/BUGS.md`.

---

## 12. EXECUTION PLAN & DELIVERABLES

Execute in this order, committing/saving after each step and running the relevant suite:

1. `docs/test/00-inventory.md` (Phase 0).
2. Test infrastructure & helpers (mock LLM, mock Cloudinary, mock SMTP, time/timezone control, DB cleanup, frontend `mockApi`).
3. Backend unit tests (§5) → backend API tests (§4), one file per route group (`tests/api/auth.full.test.js`, `diary.full.test.js`, …).
4. Frontend unit/component/hook/service tests (§6–7), one file per component/page.
5. Playwright E2E (§8) with `playwright.config.ts` (projects: desktop-light, mobile-dark, hi-locale).
6. Cross-cutting suites (§9).
7. Coverage run: **target ≥ 90 % lines / 85 % branches backend (excluding `scripts/` demo-only code if justified), ≥ 85 % lines frontend**; list every uncovered line with a reason.
8. Final artifacts:
   - `docs/test/TRACEABILITY.md` (or `.csv`): rows = *every endpoint, function, component, button/control, API call*; columns = Test IDs covering it, type, status. **Zero blank rows allowed.**
   - `docs/test/TEST_PLAN.md`: strategy, environments, data, risks.
   - `docs/test/BUGS.md` and the discrepancy list (§11).
   - `docs/test/RUNNING.md`: exact commands (backend, frontend, e2e, coverage, per-timezone runs, CI).
   - CI workflow `.github/workflows/test.yml` (Node 20 & 22; lint → typecheck → backend → frontend → e2e → coverage upload).
   - Final summary: counts of tests per area, pass/fail, coverage %, bugs found, items intentionally not automated (+why).

**Definition of Done:** all new tests pass (except tracked `failing` bug tests), no flaky tests across 3 consecutive runs, lint & typecheck clean, traceability matrix has no uncovered item, no secrets/real network in any test.

Begin with Phase 0 now. Report the inventory counts (endpoints, functions, components, interactive controls) before writing the first test.