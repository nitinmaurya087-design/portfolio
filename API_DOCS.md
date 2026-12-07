# Portfolio Backend & API Documentation

## 1. Architecture Overview
- **Runtime**: Node.js `>=22.0.0` + Express
- **Database**: SQLite via built-in `node:sqlite` (`DatabaseSync`, WAL mode) stored at `DATABASE_PATH` (default `./data/portfolio.db`)
- **Security**: Helmet HTTP headers, restricted CORS (`CORS_ORIGIN`), rate limiting (`express-rate-limit`), `scrypt` salted password hashing, HMAC-SHA256 signed `HttpOnly` session cookies, server-side input validation, honeypot spam protection, and parameterized SQL queries.
- **Email**: `nodemailer` SMTP integration (optional; gracefully reports `emailConfigured: false` until SMTP environment variables are set).

---

## 2. Database Schema

Tables created automatically by `npm run migrate` (and on server boot):

- `contacts`: `id`, `name`, `email`, `subject`, `project_type`, `message`, `status` (`New` | `Contacted` | `Completed`), `ip_hash`, `created_at`, `updated_at`
- `collaborations`: `id`, `name`, `email`, `company`, `service_required`, `budget_range`, `timeline`, `description`, `status` (`New` | `Contacted` | `Completed`), `ip_hash`, `created_at`, `updated_at`
- `subscribers`: `id`, `email` (`UNIQUE`), `consent`, `created_at`
- `analytics_events`: `id`, `event_type` (`project_view` | `demo_click` | `github_click` | `contact_cta`), `project_name`, `target_url`, `created_at`
- `admins`: `id`, `email` (`UNIQUE`), `password_hash`, `created_at`

---

## 3. API Endpoints

### `GET /api/health`
Health check reporting server and database status without exposing secrets.
- **Response `200`**:
```json
{
  "ok": true,
  "status": "healthy",
  "database": "connected",
  "emailConfigured": false,
  "timestamp": "2026-12-07T05:40:00.000Z"
}
```

### `POST /api/contact`
Submit a general contact enquiry.
- **Request Body**:
```json
{
  "name": "Aarav Mehta",
  "email": "aarav@example.com",
  "subject": "Portfolio Website Enquiry",
  "projectType": "Website design and development",
  "message": "Looking to redesign our studio website."
}
```
- **Response `201`**: `{ "ok": true, "id": 1, "emailSent": false, "message": "Thank you. Your message has been received and I will reply soon." }`
- **Response `400`**: `{ "ok": false, "error": "Validation failed.", "errors": { "email": "Enter a valid email address." } }`

### `POST /api/collaboration`
Submit a freelance or brand collaboration enquiry.
- **Supported `serviceRequired` values**: `Website Development`, `Full Stack Development`, `UI/UX Design`, `AI Automation`, `WhatsApp Automation`, `AI Agents`, `Mobile Application Development`, `Brand Collaboration`, `Freelance Projects`
- **Request Body**:
```json
{
  "name": "Priya Sharma",
  "email": "priya@brand.com",
  "company": "FreshCart Retail",
  "serviceRequired": "WhatsApp Automation",
  "budgetRange": "$1,000 - $3,000",
  "timeline": "2-4 weeks",
  "description": "Need an AI-powered WhatsApp order assistant integrated with our catalog."
}
```
- **Response `201`**: `{ "ok": true, "id": 1, "emailSent": false, "message": "Thank you. Your collaboration enquiry has been saved and I will respond shortly." }`

### `POST /api/subscribe`
Subscribe to portfolio updates.
- **Request Body**:
```json
{
  "email": "reader@example.com",
  "consent": true
}
```
- **Response `201`**: `{ "ok": true, "id": 1, "message": "Thank you. You are subscribed to updates." }`
- **Response `409`**: `{ "ok": false, "error": "This email address is already subscribed." }`

### `POST /api/analytics`
Record anonymous interaction events (`project_view`, `demo_click`, `github_click`, `contact_cta`).
- **Request Body**:
```json
{
  "eventType": "demo_click",
  "projectName": "Real-Time Chat Application",
  "targetUrl": "https://realtime-web-flax.vercel.app"
}
```
- **Response `201`**: `{ "ok": true }`

### Admin Authentication & Management
- `POST /api/auth/login` — `{ "email", "password" }` -> sets `HttpOnly` session cookie.
- `POST /api/auth/logout` — clears session cookie.
- `GET /api/auth/me` — checks current session.
- `GET /api/admin/overview` — *(Protected)* returns contacts, collaborations, subscribers, and analytics summary.
- `PATCH /api/admin/enquiries/:type/:id` — *(Protected)* updates `status` (`New`, `Contacted`, `Completed`) for `contact` or `collaboration`.
- `DELETE /api/admin/enquiries/:type/:id` — *(Protected)* deletes `contact`, `collaboration`, or `subscriber`.
- `GET /api/admin/export/:type` — *(Protected)* downloads CSV for `contacts`, `collaborations`, or `subscribers`.

---

## 4. Environment Variables
See `.env.example` for all required and optional variables:
- `PORT`, `NODE_ENV`, `CORS_ORIGIN`, `DATABASE_PATH`
- `SESSION_SECRET` (minimum 16 chars; 32+ bytes hex recommended)
- `ADMIN_EMAIL`, `ADMIN_PASSWORD`
- `SMTP_HOST`, `SMTP_PORT`, `SMTP_SECURE`, `SMTP_USER`, `SMTP_PASS`, `SMTP_FROM`, `NOTIFY_EMAIL`

---

## 5. Local Development & Admin Setup
```sh
npm install
cp .env.example .env   # Fill in SESSION_SECRET, ADMIN_EMAIL, ADMIN_PASSWORD, and optional SMTP_*
npm run migrate
npm run seed:admin
npm start              # Runs on http://localhost:3000 (Portfolio at /, Admin at /admin)
npm test               # Runs automated API & security test suite
```

---

## 6. Production Deployment (Render + Netlify)
1. **Backend on Render** (using `render.yaml`):
   - Connect this repository to Render as a Web Service.
   - Set `CORS_ORIGIN` to your live Netlify URL (e.g. `https://your-portfolio.netlify.app`).
   - Set `ADMIN_EMAIL`, `ADMIN_PASSWORD`, and `SMTP_*` / `NOTIFY_EMAIL` environment variables in Render.
   - Health check path is `/api/health`.
2. **Frontend on Netlify**:
   - In `netlify.toml`, add a `/api/*` proxy redirect to your Render backend URL (`https://<your-render-service>.onrender.com/api/:splat`, `status = 200`, `force = true`) OR set `window.__PORTFOLIO_API_BASE__` in `index.html`. Using Netlify's `/api/*` proxy keeps all cookies and API requests same-origin!
