# Uzboy Textile Management System

Full-stack management system for the **Uzboy Textile** garment workshop, covering customers, service orders, payments, employees, daily attendance, monthly salaries & advance requests, expenses, cash shifts, reporting, activity logs, and role-based access control.

## Tech Stack

### Backend (`/backend`)
- **Runtime & Framework:** Node.js, Express.js (`express`)
- **Database & ORM:** PostgreSQL (`pg`), Sequelize (`sequelize`)
- **Authentication & Validation:** JWT (`jsonwebtoken`), `bcryptjs`, `joi`
- **API Documentation:** OpenAPI 3.0 (`swagger-jsdoc`, `swagger-ui-express`)

### Frontend (`/frontend`)
- **Framework & Build Tool:** React 19, Vite 6
- **State & Routing:** Redux Toolkit (`@reduxjs/toolkit`, `react-redux`), React Router (`react-router-dom`)
- **Styling & UI:** Tailwind CSS v4, Lucide Icons (`lucide-react`), Recharts (`recharts`), React Hook Form (`react-hook-form`), Axios

---

## Project Structure

```text
uzboy_textile/
├── backend/
│   ├── config/          # Sequelize & database configuration
│   ├── controller/      # Route controllers (business logic)
│   ├── middleware/      # JWT auth & role authorization middlewares
│   ├── models/          # Sequelize PostgreSQL models & associations
│   ├── routes/          # Express route definitions + Swagger JSDoc
│   ├── swagger/         # OpenAPI 3.0 specification setup
│   ├── utils/           # Formatting helpers & salary calculator
│   ├── validations/     # Joi request validation schemas
│   ├── .env.example     # Backend environment template
│   ├── app.js           # Express app entry point
│   ├── package.json
│   ├── package-lock.json
│   └── seed.js          # Initial database seed script
├── frontend/
│   ├── src/             # React components, pages, Redux slices, utils
│   ├── .env.example     # Frontend environment template
│   ├── index.html
│   ├── package.json
│   ├── package-lock.json
│   └── vite.config.js
├── .env.example         # Root environment reference template
├── .gitattributes
├── .gitignore
├── package.json         # Root scripts (concurrently)
├── package-lock.json
└── README.md
```

---

## Prerequisites

- **Node.js** (v18+ recommended)
- **PostgreSQL** (running locally or accessible remotely)
- **npm**

---

## Installation

`uzboy_textile` keeps `frontend` and `backend` as separate applications with their own dependencies, plus a root `package.json` (`concurrently`) to run both together.

### Option A: Install all dependencies from root
```bash
npm run install:all
```

### Option B: Install step-by-step
```bash
# 1. Root tooling (concurrently)
npm install

# 2. Backend dependencies
cd backend
npm install

# 3. Frontend dependencies
cd ../frontend
npm install
```

---

## Environment Configuration

1. Create `backend/.env` based on `backend/.env.example` (or root `.env.example`):

```env
PORT=3000
DB_NAME=uzboy_textile
DB_USER=postgres
DB_PASSWORD=your_postgres_password
DB_HOST=localhost
DB_PORT=5432
JWT_SECRET=your_strong_jwt_secret
JWT_EXPIRES_IN=7d
CORS_ORIGIN=http://localhost:5173
```

2. Create `frontend/.env` based on `frontend/.env.example`:

```env
VITE_API_URL=http://localhost:3000/api
VITE_USE_MOCK_FALLBACK=true
```

> Never commit real `.env` files or secrets to Git. Only `.env.example` templates are tracked.

---

## Database Seed (Optional)

Ensure the PostgreSQL database (`uzboy_textile`) exists, then run from `backend/`:

```bash
cd backend
npm run seed
```

Default seeded accounts:

| Role       | Username         | Password   |
|------------|------------------|------------|
| SuperAdmin | `sardor_boshliq` | `admin123` |
| Admin      | `dilshod_admin`  | `admin123` |

---

## Running the Application

### Run Both Frontend and Backend Together (Recommended)
From the root folder (`uzboy_textile/`):

```bash
npm run dev
```

- **Frontend:** `http://localhost:5173`
- **Backend API:** `http://localhost:3000`
- **Swagger UI:** `http://localhost:3000/api-docs/`

### Run Individually from Root
```bash
# Backend only
npm run dev:backend

# Frontend only
npm run dev:frontend
```

### Additional Root Scripts
- `npm run start:backend` — Start backend with `node app.js`
- `npm run build:frontend` — Build frontend production bundle (`frontend/dist`)

---

## Core API Modules

- **Auth** (`/api/auth`) — Login, forgot password request, profile, logout
- **Users** (`/api/users`) — User & role management (`SuperAdmin` only)
- **Customers** (`/api/customers`) — Customer directory, order & debt history
- **Services** (`/api/services`) — Clothing service orders, status timeline, deadlines
- **Payments** (`/api/payments`) — Customer payments & reversals
- **Employees** (`/api/employees`) — Employee records & salary profiles
- **Attendance** (`/api/attendance`) — Daily attendance tracking & monthly stats
- **Salaries** (`/api/salaries`, `/api/salary-payments`, `/api/salary-requests`) — Monthly payroll calculation, payments, and advance requests
- **Expenses** (`/api/expenses`) — Workshop expense tracking & cancellation
- **Cash Sessions** (`/api/cash-sessions`, `/api/cash`) — Opening, monitoring, and closing cash shifts
- **Reports** (`/api/reports`, `/api/reports/export`) — Financial & operational reports + CSV export
- **Dashboard** (`/api/dashboard`) — KPIs, charts, alerts, and recent activity
- **Settings** (`/api/settings`) — Company and payroll policy settings
- **Activity Logs** (`/api/activity-logs`) — System audit trail

---

## Uploading to GitHub

```bash
git add .
git commit -m "chore: prepare Uzboy Textile monorepo structure for GitHub"
git remote add origin https://github.com/<your-username>/uzboy_textile.git
git push -u origin main
```
