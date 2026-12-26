# Letters Clinic — Documentation

Full documentation for **Letters Clinic**, a full-stack **MERN** (MongoDB, Express.js, React 19, Node.js) telemedicine platform connecting patients, verified doctors, and platform administrators in one role-based clinical workspace.

## Documentation Contents
- **[code0_readme.md](./code0_readme.md)** — AI-assisted review & development log (Code0)
- **[report.pdf](./report.pdf)** — Project report
- **[Application_screenshots/](./Application_screenshots/)** — Application UI screenshots
- **[Code0_application/](./Code0_application/)** — Code0 review & validation screenshots

---

## Screenshots

### Landing Page
![Letters Clinic Landing Page](./Application_screenshots/landing-page.png)

### Login Page
![Login Page](./Application_screenshots/login-page.png)

### Registration Page
![Registration Page](./Application_screenshots/register-page.png)

### Patient Dashboard
![Patient Dashboard](./Application_screenshots/patient-dashboard.png)

### Admin Dashboard
![Admin Dashboard](./Application_screenshots/admin-dashboard.png)

### Admin — Doctor Verifications
![Admin Doctor Verifications](./Application_screenshots/admin-verifications.png)

### Admin — Activity Logs
![Admin Activity Logs](./Application_screenshots/admin-activity-logs.png)

### Code0 Development & Review Screenshots
![Code0 Architecture Trace](./Code0_application/code0-architecture.png)
![Code0 Booking Review](./Code0_application/code0-booking-review.png)
![Code0 Slot Validator Enhancement](./Code0_application/code0-slot-validator.png)

---

## Problem Statement

Patients frequently struggle to determine which medical specialist to consult for their symptoms, find verified practitioners, book appointments cleanly, and keep prescriptions and medication reminders organized. **Letters Clinic** unifies symptom triage, a verified doctor marketplace, atomic appointment scheduling, consultation modals, digital prescriptions, medication reminders, and doctor license verification into a single web application.

---

## Key Features & User Workflows

### Patient Workflow
- Register/Login with JWT authentication and protected routes
- Submit symptoms (age, gender, symptoms, duration, severity) for rule-based triage recommendations
- Browse and filter verified doctors by search term, specialty, and consultation fee
- Book, reschedule, and cancel available time slots
- Launch the consultation modal, view/print digital prescriptions, manage medication reminders, and submit/edit/delete reviews

### Doctor Workflow
- Register and submit medical license/degree details for admin verification
- Manage profile (specialty, experience, fee, hospital, bio) and availability slots
- View incoming appointments, launch consultations, and issue digital prescriptions
- Track appointment and review statistics

### Admin Workflow
- Approve, set pending, or reject doctor verification requests (automatically syncs doctor `verified` flag)
- Perform CRUD operations on patients, doctors, appointments, and reviews
- Monitor platform metrics and activity audit logs

---

## Tech Stack

- **Frontend:** React 19, Vite, React Router 7, Context API, Bootstrap 5, Lucide Icons, native `fetch` API
- **Backend:** Node.js (ESM), Express.js, Mongoose, `express-validator`, JWT (`jsonwebtoken`), `bcryptjs`, `helmet`, `cors`, `morgan`, `cookie-parser`
- **Database:** MongoDB (local instance or MongoDB Atlas)
- **DevOps / Deployment:** Docker & Docker Compose, Jenkinsfile, Render (`render.yaml`), Vercel (`frontend/vercel.json`, `vercel.json`)

---

## Project Structure

```text
mernapplication/
├── docs/                       # All documentation, reports & screenshots
│   ├── README.md               # Full documentation (this file)
│   ├── code0_readme.md         # Code0 development & review log
│   ├── report.pdf              # Project report
│   ├── Application_screenshots/ # App UI screenshots
│   └── Code0_application/      # Code0 workflow screenshots
├── api/                    # Vercel serverless entrypoint
├── backend/
│   ├── src/
│   │   ├── app.js          # Express app setup, security middleware, /api/health, error handlers
│   │   ├── server.js       # Server bootstrap, DB connection, initial seed
│   │   ├── controllers/    # HTTP handlers (asyncHandler + consistent JSON)
│   │   ├── database/       # Mongoose connection & seed script
│   │   ├── middleware/     # JWT auth/RBAC & express-validator middleware
│   │   ├── models/         # 12 Mongoose schemas
│   │   ├── routes/         # REST API route definitions
│   │   ├── services/       # Business logic & DB queries
│   │   ├── utils/          # AppError class & formatting helpers
│   │   └── validators/     # Request body & param validators
│   └── tests/              # Automated Node.js unit & API tests
├── frontend/
│   └── src/
│       ├── components/     # Header, ProtectedRoute, Toast, LoadingSpinner, Modals
│       ├── context/        # AuthProvider, AuthContext object, useAuth hook
│       ├── features/       # Landing, Auth, Patient, Doctor, Admin dashboards
│       └── services/       # Native fetch API client
├── docker-compose.yml
├── Jenkinsfile
├── render.yaml
└── vercel.json
```

---

## Core API Endpoints

| Group | Method & Path | Access | Notes |
| :--- | :--- | :--- | :--- |
| Health | `GET /api/health` | Public | Server and MongoDB connection status |
| Auth | `POST /api/auth/register` | Public | `patient` or `doctor` only (`201`) |
| Auth | `POST /api/auth/login` | Public | Returns JWT + sanitized user (`401` on bad credentials) |
| Auth | `GET /api/auth/current-user` | Protected | Returns authenticated user without password hash |
| Auth | `PUT /api/auth/password` | Protected | Verifies current password and updates hash |
| Marketplace | `GET /api/marketplace/doctors` | Public | Filter by `search`, `specialty`, `maxFee`, `onlyVerified` |
| Marketplace | `GET /api/marketplace/doctors/:id/slots` | Public | Doctor slots (validated ObjectId) |
| Marketplace | `GET /api/marketplace/doctors/:id/reviews` | Public | Doctor reviews (validated ObjectId) |
| Patient | `PUT /api/patient/profile` | Patient | Update profile details |
| Patient | `GET/POST/DELETE /api/patient/triage` | Patient | Symptom triage evaluation & history |
| Patient | `GET/POST/PUT/DELETE /api/patient/reminders` | Patient | Medication reminders CRUD + toggle |
| Patient | `GET/POST/PUT/DELETE /api/patient/reviews` | Patient | Manage doctor reviews |
| Patient | `GET /api/patient/prescriptions` | Patient | View own prescriptions |
| Doctor | `PUT /api/doctor/profile` | Doctor | Update doctor profile |
| Doctor | `GET/POST/PUT/DELETE /api/doctor/slots` | Doctor | Manage own slots (unique per date/time) |
| Doctor | `GET/POST /api/doctor/prescription` | Doctor | Issue & view prescriptions (`/:id` owner-checked) |
| Doctor | `GET/POST /api/doctor/verification` | Doctor | View/submit license verification |
| Appointments | `POST /api/appointments/book` | Patient | Atomic slot reservation (`409` if taken) |
| Appointments | `GET /api/appointments` | Protected | Scoped by caller role |
| Appointments | `PUT /api/appointments/:id/cancel` | Participant/Admin | Releases slot if status was `Booked` |
| Appointments | `PUT /api/appointments/:id/complete` | Doctor/Patient/Admin | Marks consultation completed |
| Appointments | `PUT /api/appointments/:id/reschedule` | Participant/Admin | Same-doctor atomic slot swap |
| Notifications | `GET/PUT/DELETE /api/notifications` | Protected | Scoped strictly to authenticated user |
| Admin | `GET /api/admin/stats` | Admin | Platform counts |
| Admin | `GET/PUT /api/admin/verifications` | Admin | Syncs `Doctor.verified` boolean |
| Admin | `GET/POST/PUT/DELETE /api/admin/patients` | Admin | Patient management |
| Admin | `POST/PUT/DELETE /api/admin/doctors` | Admin | Doctor management |
| Admin | `GET/PUT/DELETE /api/admin/appointments` | Admin | Appointment management |
| Admin | `GET/DELETE /api/admin/reviews` | Admin | Review moderation |
| Admin | `GET/DELETE /api/admin/logs` | Admin | System activity logs |

---

## Local Setup

### Prerequisites
- Node.js 20+
- MongoDB (local service on `27017` or a MongoDB Atlas cluster URI)

### 1. Environment Variables
```bash
cp backend/.env.example backend/.env
cp frontend/.env.example frontend/.env
```

Key backend variables (`backend/.env`):
- `PORT=5050`
- `MONGODB_URI=mongodb://localhost:27017/letter_clinic` (or your Atlas `mongodb+srv://...` URI)
- `JWT_SECRET=<strong-random-secret>`
- `JWT_EXPIRES_IN=7d`
- `NODE_ENV=development`
- `CLIENT_URL` *(optional)* — additional allowed CORS origin

Key frontend variables (`frontend/.env`):
- `VITE_API_URL=http://localhost:5050/api` *(defaults to `http://localhost:5050/api` locally and `/api` on non-localhost origins)*

### 2. Install & Run
```bash
# Backend (port 5050)
cd backend && npm install && npm run dev

# Frontend (port 5173)
cd frontend && npm install && npm run dev
```

Or run both services with Docker Compose:
```bash
docker compose up -d --build
```

### Seeded Demo Accounts
On first startup against an empty database, `backend/src/database/seed.js` creates:
- **Patient:** `patient@clinic.com` / `password`
- **Doctor:** `doctor@clinic.com` / `password`
- **Admin:** `admin@clinic.com` / `password` *(Admin demo quick-fill button is intentionally hidden on the Login UI)*

---

## Testing, Linting & Building

```bash
# Automated backend unit & API integration tests (uses Node's built-in test runner)
npm test

# Frontend lint (oxlint) & production build
cd frontend && npm run lint && npm run build
```

---

## Known Limitations

- **Rule-based AI Triage & Assistant:** Symptom evaluation and the floating chatbot use deterministic keyword rules rather than an external LLM or clinically certified diagnostic engine. Output is for demonstration only, not medical advice.
- **Simulated Video Consultation Room:** `VideoConsultationModal` opens local camera/microphone controls and a call timer, but does not include a live WebRTC signaling/TURN server for peer-to-peer remote video streaming.
- **No File Upload Backend:** Doctor license/degree verification accepts text metadata only (`license`, `degree`). Document/PDF storage is not wired up yet.
- **MongoDB Atlas Network Access:** When connecting to Atlas from a dynamic IP, the host IP (or `0.0.0.0/0` for development) must be whitelisted in Atlas Network Access. Local fallback (`host.docker.internal` / `127.0.0.1`) is enabled only in non-production environments (unless `ALLOW_DB_FALLBACK=true`).
- **No Rate Limiting or Email Verification:** Auth endpoints do not yet include rate limiting (`express-rate-limit`), email verification, or password-reset email flows.
- **Free-Tier Deployment Behavior:** On Render's free tier, the backend service sleeps after inactivity and may take 30–60 seconds on the first request.
- **Test Coverage Scope:** Automated tests run offline against the Express app and mocked Mongoose methods; full end-to-end browser tests (Playwright/Cypress) and live MongoDB integration tests are not included yet.
- **Default Seed Passwords:** Seeded accounts and admin-created accounts without a provided password default to `"password"` — change these before any public production use.
