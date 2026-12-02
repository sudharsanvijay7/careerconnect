# CareerConnect — Full-Stack Job Portal

React + TypeScript + Vite + Tailwind (frontend) · Node + Express + TypeScript (backend) · MongoDB/Mongoose · JWT (httpOnly cookie + Bearer fallback) · Cloudinary uploads.
Three roles: **Job Seeker**, **Recruiter**, **Admin**, each with its own dashboard and permissions.

## Quick start (Windows PowerShell)
Requires Node 20+ and a MongoDB (local, or a free Atlas cluster — see [docs/DEPLOYMENT.md](docs/DEPLOYMENT.md)).
```powershell
# Backend
cd backend
Copy-Item .env.example .env          # then edit: MONGODB_URI, JWT_SECRET (32+ chars)
npm install
$env:SEED_CONFIRM = "careerconnect"  # must equal the database name in MONGODB_URI
npm run seed                         # WIPES that database and loads demo data
npm run dev                          # http://localhost:5000

# Frontend (second terminal)
cd frontend
Copy-Item .env.example .env          # VITE_API_URL=http://localhost:5000/api
npm install
npm run dev                          # http://localhost:5173
```
Cloudinary variables are optional locally (files fall back to `backend/uploads`) and **required in production**.

## Demo accounts (created by `npm run seed`; password for all: `Password123!`)
| Role | Email |
|---|---|
| Admin | admin@careerconnect.dev |
| Recruiter | recruiter@careerconnect.dev |
| Job seeker | seeker@careerconnect.dev |

The seed also creates 6 companies, 19 jobs across 8 categories, more recruiters/seekers and sample applications. **It clears existing data** and refuses to run without typed confirmation of the database name, or if real (non-demo) users exist. Passwords are bcrypt-hashed.

## Scripts
Backend: `dev`, `build`, `start`, `seed`, `smoke` (post-deploy check of a live API), `typecheck`, `lint`, `test`. Frontend: `dev`, `build`, `typecheck`, `lint`.
`npm test` runs 97 Jest/Supertest tests; DB-backed ones need `TEST_MONGODB_URI` (real MongoDB/Atlas) or a downloadable mongod, otherwise they are skipped, never faked as passing. Tests use their own throw-away database.

## Structure
`backend/src/{config,controllers,middleware,models,routes,services,validators,utils,types,scripts}` · `frontend/src/{components,pages,layouts,hooks,context,services,types,utils,routes}`

## Security highlights
bcrypt (12 rounds) · JWT in httpOnly/Secure/SameSite cookie · role middleware + per-resource ownership checks · Zod validation on every body · upload type/size/magic-byte validation, resumes private (authenticated Cloudinary assets, streamed via authorized endpoint) · Helmet · CORS allow-list from `CLIENT_URL` · rate limiting on auth and contact · centralized error handling · no secrets in repo.

## Documentation
[API reference](docs/API.md) · [Deployment (Atlas, Render, Netlify, GitHub)](docs/DEPLOYMENT.md) · [Testing report & caveats](docs/TESTING.md)

## Feature checklist
Public: home, find jobs (search, location/type/salary/experience/category filters, sort, pagination), job details + similar jobs, companies (+ detail), about, contact (stored), login, register ✔ ·
Seeker: dashboard, profile (photo, skills, education, experience, resume), apply (resume + cover letter, duplicate prevention), saved jobs, application tracking ✔ ·
Recruiter: dashboard, company profile + logo, post/edit/delete/activate jobs, applicants, resume download, status updates ✔ ·
Admin: dashboard stats, users (search/role filter/activate), job approve/reject/remove, applications, contact inbox ✔ ·
Deploy config: root `netlify.toml`, `public/_redirects`, `render.yaml`, documented `.env.example` files, fail-fast production config checks ✔ (actual deployment, Atlas and Cloudinary are **not yet tested against the real services** — see docs/TESTING.md).
