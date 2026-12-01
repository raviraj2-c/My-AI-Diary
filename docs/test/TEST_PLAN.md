# MindDiary — Test Plan

## 1. Scope & Strategy
- **Backend Unit Tests (`server/tests/unit/`):** Direct in-process testing of `utils/*`, `services/*`, `config/*`, `models.js`, and `scripts/*` with zero real network calls.
- **Backend API & Security Tests (`server/tests/api/`, `server/tests/securityAndPrivacy.full.test.js`):** Supertest against `server/app.js` backed by `mongodb-memory-server` (`--runInBand`), covering auth/401/expired/tampered/IDOR/ObjectId/no-store, boundary validation, rate limiters, encryption-at-rest audit, and LLM crisis pre-flight.
- **Frontend Unit/Component/Route Tests (`frontend/src/__tests__/*.full.test.tsx`):** Vitest + `@testing-library/react` + `user-event` in `jsdom` with mocked `fetch` (`test-utils/testUtils.tsx`).
- **End-to-End (`frontend/e2e/minddiary.spec.ts`):** Playwright across `desktop-light` (1280×800), `mobile-dark` (360×800), and `hi-locale` (`hi-IN`).

## 2. Environments & Isolation
- `NODE_ENV=test`, throwaway 64-hex `ENCRYPTION_KEY`, 32+ char `JWT_SECRET`, no `.env` files read or committed.
- Gemini (`global.fetch`), Cloudinary (`config/cloudinary.js`), and SMTP (`nodemailer`) are mocked; MongoDB runs in-memory.
- Fake timers (`jest.useFakeTimers` / `vi.useFakeTimers`) control lockouts, quota rollovers, and future-letter delivery dates.

## 3. Risks & Mitigations
- **Real bugs kept non-blocking:** Tracked as `it.failing` (Jest) / `it.fails` (Vitest) in `docs/test/BUGS.md` so CI stays green while exposing defects.
- **External AI/Cloudinary outages:** Covered via mocked error/timeout tests rather than live third-party calls.
