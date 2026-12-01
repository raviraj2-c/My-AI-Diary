# MindDiary — Traceability Matrix

| Area / Requirement | Target File(s) | Test ID(s) | Type | Status |
|---|---|---|---|---|
| System `/api/health`, `/api`, 404, CORS, Helmet, 100KB, Rate Limiters, `/uploads` | `server/app.js`, `middleware/*` | `BE-SYS-001` .. `BE-SYS-008` | API / Security | Pass |
| Auth Register, Login, `/me`, Settings, Reset, App Lock, Delete Account (×3) | `authController.js`, `routes/auth.js` | `BE-AUTH-001` .. `BE-AUTH-010`, `BE-AUTH-001b` (`BUG-002`) | API / Security | Pass (1 tracked fail) |
| Diary CRUD, Encryption, XSS, Tags, 100KB vs 100k, Calendar, Stats, IDOR | `diaryController.js`, `routes/diary.js` | `BE-DIARY-001` .. `BE-DIARY-004` | API / Security | Pass |
| Wellness Check-ins, Habits, Gratitude, Happy Box, Self-Checks, Coping Plan, Counselor Share | `wellnessController.js`, `routes/wellness.js` | `BE-WELL-001` .. `BE-WELL-004`, `BE-WELL-003b` (`BUG-003`) | API / Privacy | Pass (1 tracked fail) |
| AI Gates, 30/day Quota, Crisis Pre-flight, Reflect, Mood, CBT, Storybooks, Chat | `aiController.js`, `chatController.js`, `llmClient.js` | `BE-AI-001` .. `BE-AI-006` | API / Safety | Pass |
| Upload (Cloudinary + local `/uploads` fallback), Export, Future Letters, Student Mode | `uploadController.js`, `exportController.js`, `letterController.js`, `studentController.js` | `BE-EXP-001`, `BE-LET-001`, `BE-STU-001`, `upload.test.js` | API / Boundary | Pass |
| Backend Utils, Services, Models & Scripts | `utils/*`, `services/*`, `config/*`, `scripts/*` | `BE-UNIT-ENC-001..002`, `BE-UNIT-RISK-001..001b`, `BE-UNIT-DATE-001`, `BE-UNIT-VAL-001`, `BE-UNIT-SAN-001`, `BE-UNIT-JWT-001`, `BE-UNIT-FILE-001`, `BE-UNIT-MAIL-001`, `BE-UNIT-WELL-001`, `BE-UNIT-AI-001`, `BE-UNIT-MOD-001` | Unit | Pass (1 tracked fail) |
| Cross-Cutting Security, Encryption Audit, Hidden-from-AI, Concurrency | All 16 collections, `app.js` | `BE-SEC-001` .. `BE-SEC-003`, `BE-PERF-001` | Security / Perf | Pass |
| Frontend Routes, Redirects, Titles, Public Pages | `App.tsx`, `PrivacyPage`, `CounselorReportView`, `DevUiPage` | `FE-ROUTE-001` .. `FE-ROUTE-003`, `FE-PUB-001` | Component / Route | Pass |
| Frontend Auth Forms | `LoginForm`, `SignUpForm`, `ForgotPassword`, `ResetPasswordPage` | `FE-AUTH-001` .. `FE-AUTH-004` | Component | Pass |
| Frontend Diary, Search, Prompts, Media Uploader | `DiaryPage`, `SearchPage`, `PromptPicker`, `MediaUploader` | `FE-DIARY-001`, `FE-SEARCH-001`, `FE-PROMPT-001`, `FE-MEDIA-001` | Component | Pass |
| Frontend Wellness, Calm, Gratitude, Self-Check, CBT | `CalmPage`, `GratitudePage`, `SelfCheckPage`, `HabitTracker`, `ThoughtChallenger` | `FE-CALM-001`, `FE-GRAT-001`, `FE-SELF-001`, `FE-HABIT-001`, `FE-CBT-001` | Component | Pass |
| Frontend Talk, Stories, Export, Student, Settings, Data, API | `TalkPage`, `StoriesPage`, `StoryCover`, `StudentPage`, `ExportPage`, `SettingsPage`, `api.ts`, `helplines.ts`, `questionnaires.ts` | `FE-TALK-001`, `FE-STORY-001`, `FE-STUDENT-001`, `FE-EXPORT-001`, `FE-SET-001`, `FE-SVC-001`, `FE-DATA-001` (`BUG-001`), `FE-DATA-002` | Component / Data | Pass (1 tracked fail) |
| Playwright E2E Flows | Full Stack (`localhost:5173` + `:5000`) | `E2E-001` .. `E2E-002` | E2E | Created |
