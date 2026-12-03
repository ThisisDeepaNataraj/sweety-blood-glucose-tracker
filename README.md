# Sweety — Blood Glucose Tracker

A clean, responsive full-stack web application for tracking daily blood glucose readings, enforcing clinical time-slot rules, and viewing accurate daily and monthly glycemic reports.

Built with React (Vite), Express.js, Node.js, and PostgreSQL.

---

## Features

- **Secure Authentication**: User registration, login, session verification (`/api/auth/me`), and logout using bcrypt password hashing and JWT tokens stored in `HttpOnly` cookies.
- **Four Daily Time Slots**: Structured daily tracking across:
  1. `Morning (fasting)`
  2. `After breakfast`
  3. `After lunch`
  4. `After dinner`
- **Strict Server-Side & Database Validation**:
  - Glucose value required (`40`–`600` mg/dL whole numbers only).
  - Maximum 1 reading per time slot per day (enforced in application logic and PostgreSQL `UNIQUE` constraint).
  - Maximum 4 readings per day (protected against concurrent requests via PostgreSQL transactions and row-level locking).
  - Future dates rejected cleanly.
- **Full CRUD & History Controls**: Add, edit, and delete readings with confirmation dialogs, filter by date, and sort by date or clinical time-slot order.
- **Accurate Reporting**:
  - **Daily Report**: Highest, lowest, average (rounded to 1 decimal place), total readings, and slot breakdown for a selected date.
  - **Month-to-Date Report**: Aggregates from the 1st of the selected month through the selected date.
  - **Previous Month Report**: Aggregates across the entire previous calendar month.
  - Returns `null` statistics and `0` total count with friendly empty states when no readings exist.
- **Healthcare UI & Accessibility**: Calm teal/white/neutral palette, responsive desktop/tablet/mobile layouts, native accessible `<dialog>` modals, and clear validation feedback.

---

## Screenshots (Demo User Walkthrough)

### Login & Registration

**Login Page**

![Sweety Login Page](docs/screenshots/01-login.png)

**Registration Page**

![Sweety Registration Page](docs/screenshots/02-register.png)

### Dashboard & Reading Entry

**Dashboard Overview (Demo User: Deepa Nataraj)**

![Sweety Dashboard with Readings](docs/screenshots/03-dashboard.png)

**Add Reading Form**

![Sweety Add Reading Modal Form](docs/screenshots/04-add-reading.png)

**Validation Error (Out-of-Range Value: `39`)**

![Sweety Validation Error for Value 39](docs/screenshots/05-validation-error.png)

### Reading History (Filter, Sort, Edit & Delete)

![Sweety Readings History with Edit and Delete](docs/screenshots/06-readings-history.png)

### Reports (Daily, Month-to-Date & Previous Month)

**Daily Report**

![Sweety Daily Report](docs/screenshots/07-reports-daily.png)

**Month-to-Date & Previous Month Reports**

![Sweety Month-to-Date and Previous Month Reports](docs/screenshots/07-reports-monthly.png)

---

## Technology Stack

- **Frontend**: React 19, Vite 6, JavaScript (ES6+), React Router v7, React Context API & Hooks, Axios, Lucide icons, Responsive CSS
- **Backend**: Node.js, Express.js, REST API, `bcrypt`, `jsonwebtoken`, `cookie-parser`, `express-validator`, `helmet`, `cors`, `express-rate-limit`
- **Database**: PostgreSQL with parameterized `pg` queries, SQL migrations, and idempotent seed script
- **Testing**: Jest & Supertest integration tests against PostgreSQL

---

## Architecture Overview

```
sweety-blood-glucose-tracker/
├── client/                  # React + Vite frontend
│   ├── public/              # Original Sweety SVG favicon & logo
│   └── src/
│       ├── api/             # Axios instance with cookie credentials
│       ├── components/      # Navbar, modals (<dialog>), alerts, empty/loading states
│       ├── context/         # AuthContext for session management
│       ├── pages/           # Login, Register, Dashboard, Readings, Reports
│       └── utils/           # Local date helpers and glucose validation
└── server/                  # Express + PostgreSQL REST API
    ├── src/
    │   ├── config/          # Environment loader and PostgreSQL pool (OID 1082 date parser)
    │   ├── controllers/     # HTTP request/response handlers
    │   ├── db/              # SQL migrations, runner, and idempotent seed script
    │   ├── middleware/      # Auth guard, rate limiter, validator runner, error handler
    │   ├── routes/          # Auth, readings, and reports Express routers
    │   ├── services/        # Business logic, transactions, SQL aggregations
    │   ├── utils/           # ApiError, constants, calendar date utilities
    │   └── validators/      # express-validator rules
    └── tests/               # Jest + Supertest integration test suites
```

### Key Architectural Decisions

1. **Timezone-Safe Date Handling**: PostgreSQL `DATE` columns are returned as raw `YYYY-MM-DD` strings by overriding `pg` OID `1082` type parsing, and all date arithmetic uses pure calendar strings rather than UTC-shifted timestamps.
2. **Concurrency-Safe Daily Limit**: `POST /api/readings` and `PUT /api/readings/:id` run inside `BEGIN ... COMMIT` transactions with `SELECT ... FOR UPDATE` on the user record, paired with a database `UNIQUE (user_id, reading_date, time_slot)` constraint.
3. **HttpOnly Cookie Sessions**: JWTs are issued inside `HttpOnly`, `SameSite=Lax` cookies (`Secure` in production) so browser JavaScript never touches raw tokens. In development, Vite proxies `/api` to the Express backend for seamless same-origin cookie handling.

---

## Database Schema

### `users`
| Column | Type | Constraints |
| :--- | :--- | :--- |
| `id` | `SERIAL` | `PRIMARY KEY` |
| `name` | `VARCHAR(100)` | `NOT NULL` |
| `email` | `VARCHAR(255)` | `NOT NULL UNIQUE` (+ unique index on `LOWER(email)`) |
| `password_hash` | `VARCHAR(255)` | `NOT NULL` |
| `created_at` | `TIMESTAMPTZ` | `NOT NULL DEFAULT NOW()` |
| `updated_at` | `TIMESTAMPTZ` | `NOT NULL DEFAULT NOW()` |

### `glucose_readings`
| Column | Type | Constraints |
| :--- | :--- | :--- |
| `id` | `SERIAL` | `PRIMARY KEY` |
| `user_id` | `INTEGER` | `NOT NULL REFERENCES users(id) ON DELETE CASCADE` |
| `reading_date` | `DATE` | `NOT NULL` |
| `time_slot` | `VARCHAR(30)` | `NOT NULL CHECK (time_slot IN (...))` |
| `glucose_value` | `INTEGER` | `NOT NULL CHECK (glucose_value >= 40 AND glucose_value <= 600)` |
| `created_at` | `TIMESTAMPTZ` | `NOT NULL DEFAULT NOW()` |
| `updated_at` | `TIMESTAMPTZ` | `NOT NULL DEFAULT NOW()` |
| **Unique** | `(user_id, reading_date, time_slot)` | Enforces one reading per slot per day |

---

## API Documentation

### Health Check
- `GET /api/health` — Verifies API & PostgreSQL connectivity.

### Authentication (`/api/auth`)
- `POST /api/auth/register` — Body: `{ name, email, password }`. Creates user, sets `HttpOnly` JWT cookie, returns `201 { user }`.
- `POST /api/auth/login` — Body: `{ email, password }`. Verifies credentials, sets `HttpOnly` JWT cookie, returns `200 { user }`.
- `GET /api/auth/me` — Protected. Returns `200 { user }` (never exposes `password_hash`).
- `POST /api/auth/logout` — Clears session cookie, returns `200`.

### Readings (`/api/readings`) — *All routes require authentication*
- `GET /api/readings` — Optional query params: `date=YYYY-MM-DD`, `sortBy=date|slot`, `order=asc|desc`, `limit=1..100`.
- `POST /api/readings` — Body: `{ reading_date, time_slot, glucose_value }`. Returns `201 { reading }`.
- `PUT /api/readings/:id` — Body: `{ reading_date, time_slot, glucose_value }`. Ownership-protected. Returns `200 { reading }`.
- `DELETE /api/readings/:id` — Ownership-protected. Returns `200`.

### Reports (`/api/reports`) — *All routes require authentication*
- `GET /api/reports/daily?date=YYYY-MM-DD` — Returns `{ date, highest, lowest, average, totalReadings, readings }`.
- `GET /api/reports/month-to-date?date=YYYY-MM-DD` — Returns `{ startDate, endDate, highest, lowest, average, totalReadings }`.
- `GET /api/reports/previous-month?date=YYYY-MM-DD` — Returns `{ startDate, endDate, highest, lowest, average, totalReadings }`.

---

## Local Setup & Installation

### Prerequisites
- Node.js 18+ and npm
- PostgreSQL 14+

### 1. Install Dependencies
```bash
cd server && npm install
cd ../client && npm install
```

### 2. PostgreSQL Setup
Create the application and test databases in PostgreSQL:
```sql
CREATE DATABASE sweety_db;
CREATE DATABASE sweety_test_db;
```

### 3. Environment Variables
Copy the example environment files and fill in your local PostgreSQL credentials and a strong `JWT_SECRET`:
```bash
# macOS / Linux / Git Bash
cp server/.env.example server/.env
cp client/.env.example client/.env
```
```powershell
# Windows PowerShell
Copy-Item server\.env.example server\.env
Copy-Item client\.env.example client\.env
```

### 4. Run Migrations & Seed Data
```bash
cd server
npm run migrate
npm run seed
```
The seed script is idempotent and safe to run multiple times without creating duplicate users or readings.

### 5. Start Backend & Frontend
Start the backend first (Terminal 1, port `5000`), then start the frontend (Terminal 2, port `5173`):
```bash
cd server
npm run dev
```

Terminal 2 (Frontend on port `5173`):
```bash
cd client
npm run dev
```

Open `http://localhost:5173` in your browser. (If the backend is not running when Vite proxies `/api`, the UI will display a backend-unavailable message.)

### 6. Run Tests & Production Build
Run backend integration tests (requires `sweety_test_db` configured in `server/.env`):
```bash
cd server
npm test
```

![PowerShell showing npm test with all 18 tests passing](docs/screenshots/08-npm-test.png)

Build the frontend for production:
```bash
cd client
npm run build
```

---

## Demo Credentials (Local Assessment Only)

After running `npm run seed`, you can sign in with:
- **Email**: `demo@sweety.health`
- **Password**: `DemoUser123!`

---

## Notes, Assumptions & Limitations

- **Single Timezone per User Session**: Dates are recorded as calendar dates (`YYYY-MM-DD`) without per-user timezone offset settings; "future date" checks compare against the server's local calendar date.
- **No Medical Advice**: Range badges (`Low <70`, `In range 70–140`, `Moderate 141–180`, `Elevated >180`) are general informational indicators only and not clinical diagnoses.
- **Cookie Security in Development**: In local HTTP development (`NODE_ENV=development`), `Secure` is disabled on cookies so `localhost` works over HTTP; in production (`NODE_ENV=production`), `Secure=true` is enforced over HTTPS.
- **Windows Build Compatibility**: `client/package.json` uses `@rollup/wasm-node` for `rollup` so `vite build` succeeds on Windows environments with strict Application Control policies on unsigned native `.node` addons.

## Future Improvements

- CSV / PDF export for monthly clinician reports
- Configurable target glucose ranges per user
- Trend line visualization across 7-day and 30-day windows
- Password reset flow and multi-factor authentication
