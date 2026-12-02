# CareerConnect API

Base URL: `{host}/api`. JSON in/out. Auth: httpOnly cookie set on login/register, or `Authorization: Bearer <token>`.
Errors: `{ "success": false, "message": "...", "errors": { field: msg } }` with 400 (validation), 401, 403, 404, 409 (duplicate), 429 (rate limit).
List endpoints accept `page`, `limit` and return `pagination: { total, page, limit, totalPages }`.

| Method | Path | Access | Notes |
|---|---|---|---|
| POST | /auth/register | public | role `jobseeker` or `recruiter` (recruiter also sends `companyName`) |
| POST | /auth/login | public | rate limited; deactivated accounts get 403 |
| POST | /auth/logout | public | clears cookie |
| GET | /auth/me | any user | |
| GET | /stats | public | live counts + jobs per category |
| POST | /contact | public | rate limited; stored as ContactMessage |
| GET | /companies, /companies/:id | public | `q` search |
| GET/PUT | /companies/me | recruiter | company profile |
| POST | /companies/me/logo | recruiter | png/jpg/webp, magic-byte checked |
| GET | /jobs | public | `q, location, type, experience, category, minSalary, sort=latest\|relevance, page, limit` (approved + active + unexpired only) |
| GET | /jobs/:id, /jobs/:id/similar | public | |
| GET | /jobs/mine | recruiter | own jobs |
| POST | /jobs | recruiter | new jobs start `pending` approval |
| PUT / DELETE | /jobs/:id | recruiter (owner) | |
| PATCH | /jobs/:id/status | recruiter (owner) | activate / deactivate |
| GET | /jobs/:id/applications | recruiter (owner), admin | |
| POST | /applications | jobseeker | multipart: `jobId, coverLetter, resume` (PDF/DOC/DOCX, size + magic-byte validated); 409 on duplicate |
| GET | /applications/my | jobseeker | |
| GET | /applications/recruiter | recruiter | applicants across own jobs |
| GET | /applications/:id | owner seeker, job's recruiter, admin | |
| GET | /applications/:id/resume | job's recruiter, owner seeker, admin | authorized stream |
| PATCH | /applications/:id/status | recruiter (owner) | Applied, Under Review, Shortlisted, Interview, Rejected, Hired |
| GET/PUT | /users/profile | any user | |
| POST/GET | /users/profile/resume | jobseeker | profile resume |
| POST | /users/profile/photo | any user | |
| GET | /users | admin | |
| GET | /saved-jobs | jobseeker | |
| POST/DELETE | /saved-jobs/:jobId | jobseeker | |
| GET | /dashboard/seeker, /dashboard/recruiter | respective role | computed from DB |
| GET | /admin/dashboard | admin | computed from DB |
| GET | /admin/users | admin | `q, role, page` |
| PATCH | /admin/users/:id/status | admin | `{isActive}` |
| GET | /admin/jobs | admin | |
| PATCH | /admin/jobs/:id/approval | admin | approve / reject |
| DELETE | /admin/jobs/:id | admin | remove listing |
| GET | /admin/applications | admin | |
| GET / PATCH | /admin/messages, /admin/messages/:id/read | admin | contact inbox |
