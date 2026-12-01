# MindDiary — Tracked Bugs & §11 Discrepancy Report

## Tracked Bugs (`it.failing` / `it.fails` in Suite)

| Bug ID | Test ID | Location | Summary |
|---|---|---|---|
| **BUG-001** | `FE-DATA-001` | `frontend/src/data/helplines.ts` | Helpline entries have `lastVerified: null` (stale/unverified release blocker per §11.10). |
| **BUG-002** | `BE-AUTH-001b` | `server/controllers/authController.js` | `POST /api/auth/register` trims `name` but does not strip HTML tags (e.g. `<b>Aarav</b>` is persisted with tags). |
| **BUG-003** | `BE-WELL-003b` | `server/controllers/wellnessController.js` / `models.js` | `PUT /api/wellness/coping-plan` (`findOneAndUpdate`) stores `warningSigns` array elements unencrypted in raw MongoDB instead of `enc:v1:`/`enc:v2:`. |
| **BUG-004** | `BE-UNIT-RISK-001b` | `server/utils/riskCheck.js` | Known held-out Hindi miss: `"मैं अपनी जान देना चाहता हूँ"` classifies as `none` instead of `high`. |

## Verified §11 Doc-vs-Code Discrepancies

1. **Mood score range:** `docs/API.md` says 1–5; code (`wellnessController.js`, `models.js`) enforces **1–10** (`BE-WELL-001`).
2. **JWT lifetime:** `README.md` says 24h; `.env.example` says `7d`; `generateToken.js` defaults to `24h` (`BE-UNIT-JWT-001`).
3. **Storybook download:** `docs/API.md` lists `GET`; actual route in `routes/export.js` is **`POST`** (`BE-EXP-001`).
4. **`/api/health` response:** `docs/API.md` lists `service: "minddiary-server"`; code returns `aiModel`, `aiConfigured`, `aiStatus`, `geminiTier`, `demoAiBanner`, `uptime` (`BE-SYS-001`).
5. **Rate limiters:** `README.md` says authenticated endpoints are keyed by user ID; `app.js` runs an IP-keyed `limiter` before `auth`, plus `userLimiter` inside `auth` (`BE-SYS-007`).
6. **100 KB body vs 100,000 char content:** `express.json({ limit: '100kb' })` triggers `413` before the 100,000-char controller `400` check (`BE-DIARY-003`).
7. **Stack versions:** `README.md` lists Node 18+ / Vite 5; `package.json` files require Node `>=20.19` and Vite `^8.4.0`.
8. **Registration email existence:** `POST /api/auth/register` returns `"User already exists with this email"` (documented trade-off in `KNOWN_ISSUES.md`, `BE-AUTH-003`).
9. **Delete-account aliases:** `POST /api/auth/delete-account`, `DELETE /api/auth/delete-account`, and `DELETE /api/auth/account` all behave identically (`BE-AUTH-010`).
10. **Helpline `lastVerified`:** All entries in `helplines.ts` have `lastVerified: null` (`BUG-001`).
11. **Hindi PHQ-9/GAD-7:** Flagged `"needs clinical review"` in `frontend/src/data/questionnaires.ts` (`FE-DATA-002`).
12. **README test counts:** README states 238 backend / 45 frontend tests; repo now has **260 existing + 64 new = 324 backend tests** across 28 files and **62 existing + 25 new = 87 frontend tests** across 26 files.
