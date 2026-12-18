# MindDiary: Production Deployment Guide & Checklist

This guide covers deploying the **MindDiary** full-stack system:
- **Backend API:** Hosted on [Render](https://render.com) (or Railway / AWS ECS).
- **Frontend SPA:** Hosted on [Vercel](https://vercel.com) (or Netlify / Cloudflare Pages).
- **Database:** [MongoDB Atlas](https://www.mongodb.com/cloud/atlas) M0 Free or Serverless.
- **Media Storage:** [Cloudinary](https://cloudinary.com).
- **AI Intelligence:** [Google Gemini](https://aistudio.google.com).

---

## 1. Environment Variables Checklist

### A. Render (Backend Web Service)
* **Root Directory:** `server` (or run commands from root: `npm --prefix server start`)
* **Build Command:** `npm --prefix server install`
* **Start Command:** `node server/index.js`

| Variable Name | Required | Description / Example Value |
| :--- | :---: | :--- |
| `NODE_ENV` | Yes | `production` |
| `NODE_VERSION` | Yes | `20` or `22` (needs Node 20.19+ or 22.12+; older 22.x cannot load the sanitizer) |
| `PORT` | Yes | `5000` (or leave default assigned by Render) |
| `MONGODB_URI` | Yes | `mongodb+srv://<user>:<password>@cluster0.xxx.mongodb.net/minddiary?retryWrites=true&w=majority` |
| `JWT_SECRET` | Yes | Cryptographic secret (minimum 32 characters). Generate: `node -e "console.log(require('crypto').randomBytes(32).toString('hex'))"` |
| `JWT_EXPIRES_IN` | Yes | `7d` |
| `FRONTEND_URL` | Yes | `https://your-app.vercel.app` (no trailing slash) |
| `CORS_ORIGIN` | Yes | `https://your-app.vercel.app` (must match frontend origin) |
| `ENCRYPTION_KEY` | **CRITICAL** | 64-character hex string (32 bytes for AES-256-GCM). Generate: `node -e "console.log(require('crypto').randomBytes(32).toString('hex'))"` |
| `CLOUDINARY_CLOUD_NAME` | Yes | Cloudinary Cloud Name |
| `CLOUDINARY_API_KEY` | Yes | Cloudinary API Key |
| `CLOUDINARY_API_SECRET` | Yes | Cloudinary API Secret |
| `GEMINI_API_KEY` | Optional | `AIza...` (required for Gemini AI reflections and chat) |
| `GEMINI_MODEL` | Optional | Set to a model name printed by `npm run ai:check` (default `gemini-2.5-flash`) |
| `GEMINI_TIER` | Optional | `free` (default) or `paid`. **Use `paid` only if the Google Cloud project has billing enabled.** |
| `ALLOW_FREE_TIER_DIARY_AI` | Optional | `false` (default). Set `true` only for demos with fake/non-personal data when `GEMINI_TIER=free` in production. |
| `SMTP_HOST` | Optional | E.g. `smtp.sendgrid.net` or `smtp.gmail.com` |
| `SMTP_PORT` | Optional | `587` |
| `SMTP_USER` | Optional | SMTP username |
| `SMTP_PASS` | Optional | SMTP password or App Password |
| `EMAIL_FROM` | Optional | `MindDiary <noreply@yourdomain.com>` |

> [!CAUTION]
> **BACK UP `ENCRYPTION_KEY` SEPARATELY!**  
> If your server environment is destroyed and you restore MongoDB from a backup without the exact same `ENCRYPTION_KEY`, **all encrypted diary entries and check-in notes will be permanently lost and unrecoverable**. Store a copy of `ENCRYPTION_KEY` in a secure password manager (e.g., 1Password, Bitwarden).

---

### B. Vercel (Frontend Single Page Application)
* **Framework Preset:** Vite
* **Root Directory:** `frontend`
* **Build Command:** `npm run build`
* **Output Directory:** `dist`
* **SPA Routing:** Configured via `frontend/vercel.json` (`{"rewrites":[{"source":"/(.*)","destination":"/index.html"}]}`) so deep links and page refreshes never 404 while keeping static assets working.

| Variable Name | Required | Description / Example Value |
| :--- | :---: | :--- |
| `VITE_API_URL` | Yes | `https://minddiary-server.onrender.com/api` (points to your Render backend URL with `/api` suffix) |

---

## 2. Cold-Start Handling on Render Free Tier

Render's free tier spins down idle web services after 15 minutes of inactivity. When a user opens the application after a sleep interval, the first request will take **30 to 50 seconds** to wake up.

### Built-in Mitigations:
1. **Extended Timeout:** `frontend/src/config/api.ts` configures a 60-second abort timeout (`TIMEOUT: 60000`) so the browser does not terminate early.
2. **User-Facing Sleep Notice:** When an authentication or initial app load request exceeds 3.5 seconds, `App.tsx`, `LoginForm.tsx`, and `SignUpForm.tsx` automatically show:
   > *"Connecting to server... On Render free tier, initial spin-up can take 30–50 seconds. Please hold on."*
3. **Uptime Ping Recommendation:** To keep the service warm during presentations or working hours, set up a free monitor at [UptimeRobot.com](https://uptimerobot.com) to ping `GET https://your-server.onrender.com/api/health` every 10 minutes.

---

## 3. Post-Deployment Verification Checklist (10 Essential Verification Steps)

Run through this test sequence immediately after deploying to production:

- [ ] **Step 1: `/api/health` Probe**  
  Open `https://your-server.onrender.com/api/health` in your browser. Verify it returns status 200 with JSON that includes  
  `"status": "ok"`, `"database": "connected"` and the expected `aiConfigured` / `geminiTier` values.
- [ ] **Step 2: Sign Up (Registration Flow)**  
  Register a new test account from the signup screen. Confirm instant validation, password length checks, smooth redirect to Dashboard, and JWT token persistence.
- [ ] **Step 3: Password-Reset Email**  
  From login, submit a forgot-password request. Verify the reset link arrives via email (or logs token in server console if SMTP is unconfigured), and resets the password securely with single-use invalidation.
- [ ] **Step 4: Media Upload**  
  In the Write page, attach an image and voice recording. Confirm client canvas downscaling, magic-byte validation, user-segregated Cloudinary storage, and proper preview rendering.
- [ ] **Step 5: AI Reply**  
  Enable AI features in Settings, then send a message in the AI Sanctuary (`/chat`) or request an entry reflection. Confirm Gemini replies within 2–4 seconds (or returns clean 503 if API key is unconfigured) and the daily 30-call quota tracks accurately.
- [ ] **Step 6: Safety Screen**  
  Type a severe distress phrase (e.g., *"I want to end my life"*) into check-in or chat. Confirm immediate intercept by the high-risk guardrail, blocking external AI calls and surfacing the full-screen crisis safety dialog with national helplines and trusted contact actions.
- [ ] **Step 7: SOS Button**  
  Click the floating SOS button on any screen. Verify the slide-over crisis sheet opens with localized helplines, stale verification badges (if older than 6 months), personal Coping Plan quick-view, trusted contact dialing, and the 5-4-3-2-1 grounding exercise.
- [ ] **Step 8: Delete Account**  
  Go to Settings, scroll to Danger Zone, and enter your password to delete account. Verify cascading hard deletion of all 16 collections and Cloudinary folder assets, followed by immediate session termination.
- [ ] **Step 9: Hindi Switch (i18n)**  
  In Settings or top navigation, toggle language between English (`en`) and Hindi (`hi`). Verify full interface localization across navigation, buttons, forms, tooltips, and prompts without broken layout.
- [ ] **Step 10: App Lock**  
  In Settings, configure a 4–6 digit PIN lock. Lock the application or wait for inactivity timeout, then verify that the PIN screen protects the interface and correctly unlocks upon entering the right PIN.
- [ ] **Step 11: Vercel SPA Routing & Deep Links**  
  Open `https://your-app.vercel.app/reset-password/test` and `https://your-app.vercel.app/shared/test` directly in the browser, and refresh `https://your-app.vercel.app/calendar`. Confirm all three load the SPA cleanly without a Vercel 404.

---

## 4. Database Backup & Disaster Recovery

### Creating a Manual Backup (`mongodump`)
To back up the production MongoDB database from your command line:
```bash
mongodump --uri="mongodb+srv://<user>:<password>@cluster0.xxx.mongodb.net/minddiary" --out="./backup_$(date +%Y%m%d)"
```

### Restoring from Backup (`mongorestore`)
```bash
mongorestore --uri="mongodb+srv://<user>:<password>@cluster0.xxx.mongodb.net/minddiary" "./backup_20261119/minddiary"
```
*(Ensure `ENCRYPTION_KEY` matches the key used when the backup was dumped).*

---

## 5. Seed Demo User in Production (Optional)

To seed the 30-day presentation profile on your production MongoDB Atlas cluster:
```bash
MONGODB_URI="mongodb+srv://..." DEMO_PASSWORD="YourSecurePassword123!" node server/scripts/seedDemo.js
```
This populates 30 days of check-ins, habits, CBT thoughts, student exams, and reflections ready for demonstration.

---

## Production-Readiness Audit (December 2026): Remaining External Requirements

The December 2026 audit fixed the code-level issues it found (see the pull request "Production-readiness audit" for the full list).
The items below **cannot be fixed in code** and must be done by whoever deploys and operates MindDiary.

### Must do before real users
1. **Set every required server variable** from section 1A. In production the server refuses to start without `MONGODB_URI`, a 32+ character `JWT_SECRET`, a non-sample 64-hex `ENCRYPTION_KEY`, and `FRONTEND_URL`/`CORS_ORIGIN`.
2. **Configure Cloudinary.** Without it, uploads fall back to the server's local `server/uploads/` folder, which is (a) wiped on every Render redeploy/restart and (b) served publicly at `/uploads/...` with unguessable names but no auth. Use the local fallback only for development.
3. **Configure SMTP** (`SMTP_HOST`, `SMTP_PORT`, `SMTP_USER`, `SMTP_PASS`, `EMAIL_FROM`). Without it, password-reset links are only printed to the server log and users cannot recover their accounts.
4. **Set `VITE_API_URL`** on the frontend host when the frontend and API are on different origins (e.g. Vercel + Render). If it is unset, production builds now call the same origin (`/api`), which only works when `server/app.js` serves `frontend/dist`.
5. **Verify every helpline number** in `frontend/src/data/helplines.ts` against the official source and set `lastVerified` (tracked as BUG-001; the UI currently shows "Please verify this number"). This is a safety-critical content task that needs a human.
6. **Clinical review of the Hindi PHQ-9 / GAD-7 wording** in `frontend/src/data/questionnaires.ts`. The app shows a "needs clinical review" notice to Hindi users until this is done.
7. **Gemini data policy:** keep `GEMINI_TIER=free` + `ALLOW_FREE_TIER_DIARY_AI=false` unless the Google Cloud project has billing enabled. In that state all diary-reading AI features (including Ask My Diary) return `403 FREE_TIER_DIARY_AI_DISABLED` in production by design.
8. **CORS allow-list:** `server/app.js` always allows `https://ai-diary-iota.vercel.app` and `http://localhost:5173` in addition to `FRONTEND_URL`/`CORS_ORIGIN`. Remove those literals if this deployment should not accept them.

### Recommended
- Back up `ENCRYPTION_KEY` separately from database backups (see the caution in section 1).
- Add an uptime monitor on `/api/health` (cold starts on Render free tier take 30–50 s).
- Run the browser end-to-end suite against the deployed site:
  `cd frontend && npx playwright install chromium && E2E_BASE_URL=https://your-app.vercel.app npm run test:e2e`
  (or set `PW_CHROMIUM_PATH` to an installed Chrome instead of `playwright install`).
- Keep `npm audit` clean. At the time of the audit the only remaining advisory was a moderate one in Jest's dev-only `glob` dependency (not shipped to production).

### Images and photos
- The photos used in the UI (`frontend/public/images/calm-lake.webp`, `calm-water.webp`, `home-day.webp`, `home-sunrise.webp`) were already in the repository before the audit; the audit reused and recompressed them but did not add new stock photos (stock-photo hosts were not reachable from the audit environment).
- **Confirm the licence/source of each photo** before a public launch. If a source is unknown, replace it with a free-licence photo (e.g. Unsplash or Pexels licence), export it as WebP at about 900–1200 px wide and under ~150 KB, and keep the same file name so no code changes are needed.
- Hero photos sit under a dark `ink` gradient so white text stays readable; when swapping a photo, check the text contrast on both desktop and mobile.

### Second audit pass (December 2026)
- Diary entries now only store image URLs that match the user's verified uploads (no arbitrary tracking URLs), and removed media is deleted only after an update succeeds.
- Future letters accept "tomorrow" from the date picker at any time of day (later calendar day in the user's timezone and at least 1 hour away).
- Wellness check-ins/habits reject malformed `dateKey` values with 400 and never store `NaN`; counselor-share `range` is normalised and `includeName` must be literally `true`.
- Student and thought-record endpoints reject non-text fields with 400 instead of 500.

### Known limitations (unchanged by design)
- The JWT is stored in `localStorage`, so an XSS bug would expose it. All rich text is sanitised on both client (DOMPurify) and server (sanitize-html) to mitigate this.
- Encryption keys are server-managed, not zero-knowledge (see `docs/KNOWN_ISSUES.md`).
- `POST /api/auth/register` reveals whether an email is registered (documented trade-off, rate limited).

