# MindDiary — Running the Test Suite

## Backend (Jest + Supertest + mongodb-memory-server)
```bash
# Full backend suite (existing + new)
cd server && npm test

# New exhaustive suites only
cd server && node --experimental-vm-modules ./node_modules/jest/bin/jest.js tests/unit/ tests/api/ tests/securityAndPrivacy.full.test.js --runInBand --forceExit

# Coverage report
cd server && npm run test:coverage

# Timezone matrix runs
TZ=Asia/Kolkata npm --prefix server test
TZ=UTC npm --prefix server test
TZ=America/Los_Angeles npm --prefix server test
```

## Frontend (Vitest + Testing Library + ESLint + i18n)
```bash
cd frontend && npm test
cd frontend && npm run lint
cd frontend && npm run i18n:check
cd frontend && npx vitest run --coverage
```

## End-to-End (Playwright)
```bash
# Ensure backend (:5000) and frontend (:5173) are running, then:
cd frontend && npx playwright test
```
