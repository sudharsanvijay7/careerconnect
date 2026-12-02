# Testing report

Last full run: 30 Nov 2026, in the author's sandbox (Linux, Node 22). Re-run everything on your machine before submitting.

## Results

| Check | Result |
|---|---|
| Backend `tsc --noEmit`, `npm run lint`, `npm run build` | pass |
| Frontend `tsc -b --noEmit`, `npm run lint`, `npm run build` | pass |
| Backend Jest + Supertest, **97 tests** in 4 suites (79 original unit + DB-backed integration tests, 12 deployment-safety, 6 seed-guard) | **97/97 pass** |
| Browser E2E, Playwright/Chromium, 46 checks: recruiter register → company → post job → admin approve; seeker register → search → save → apply (PDF) → duplicate blocked → track; recruiter shortlist + resume download (bytes verified); logout; contact form; no horizontal overflow at 375 / 768 / 1440 px | 46/46 pass |
| Deep-link refresh (public, role-protected, 404), session persistence on refresh, Bearer-token fallback with cookies cleared, role gating, anonymous redirect | 14/14 pass (404 check re-verified separately: first attempt was a timing artifact in the script) |
| Live-HTTP smoke of the compiled server in **production mode** (`npm run smoke`): health, DB-connected, CORS for the Netlify origin, rejection of unknown origins, HttpOnly+Secure+SameSite=None cookie, login, Bearer auth, RBAC | pass |
| Production-config validation: server refuses to start with http `CLIENT_URL` / missing Cloudinary; Netlify-style build fails on missing or localhost `VITE_API_URL` | pass |
| Seed safety: refuses without database-name confirmation, with wrong name, with real users present, and in production without `ALLOW_PRODUCTION_SEED` | pass |

## What these results do and do NOT prove

| Integration | Status |
|---|---|
| MongoDB | Tests ran against **FerretDB 1.24 (SQLite)**, a MongoDB-protocol-compatible server, because MongoDB downloads were blocked in the sandbox. **Real MongoDB and MongoDB Atlas were NOT tested.** Run `npm test` yourself (below). |
| Cloudinary | The Cloudinary SDK was **mocked** in tests: they prove our code calls it with the right options (private/authenticated raw resumes, public images, matching delete, signed URLs). **No real Cloudinary upload, download or deletion has been performed.** Local-disk storage was exercised end to end instead. |
| Render / Netlify | **Not deployed.** Config files were validated locally (`render.yaml`, `netlify.toml`, `_redirects` is present in the build output). Vite preview was used for SPA-refresh tests, not Netlify itself. |
| Browsers | Chromium only. Safari, Firefox and real phones are untested. |

## How to run the checks (PowerShell)
```powershell
cd backend
npm install
npx tsc --noEmit ; npm run lint ; npm run build
npm test                                   # DB-backed tests are SKIPPED (not passed) if no database is reachable
# Run them against a real MongoDB (local install, Docker, or your Atlas cluster):
$env:TEST_MONGODB_URI = "mongodb://127.0.0.1:27017"      # or your mongodb+srv:// Atlas string
npm test                                   # expect: 97 passed
Remove-Item Env:TEST_MONGODB_URI

cd ..\frontend
npm install
npx tsc -b --noEmit ; npm run lint ; npm run build
```
Tests always use their own throw-away database (`careerconnect_test_<pid>`), created and dropped automatically, so they never touch the application's database — even if `TEST_MONGODB_URI` is your Atlas cluster.

Post-deployment: `npm run smoke` (see DEPLOYMENT.md §9). Browser E2E scripts were run from the author's scratch folder and are not part of the repository.

## Bugs found and fixed during testing
1. Runtime crash after login/navigation: layout effects returned `window.scrollTo()`'s value as a cleanup function.
2. Horizontal scrolling on phones: jobs list, job details and dashboards (grids without an explicit single-column track).
3. Disallowed CORS origins caused a server error instead of a plain CORS rejection.
4. Production could start without Cloudinary and silently use ephemeral local disk — now refuses to start.
5. The frontend could be built pointing at `localhost` — the Netlify build now fails.
6. The seed could wipe any database it was pointed at — now requires typed confirmation and refuses real data.
7. `/api/health` didn't report database state; Render health check now uses lightweight `/health`.
