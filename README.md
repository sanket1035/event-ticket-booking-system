<div align="center">

# EventHub — Event Ticket Booking System

### Full-Stack Transactional Ticketing Platform · Incubyte Software Craftsperson TDD Kata

Enforces strict booking and inventory invariants end-to-end — row-locked PostgreSQL transactions to prevent overselling, role-based access control, preserved price snapshots, and a verified Red-Green-Refactor test suite.

![Node.js](https://img.shields.io/badge/Node.js-22%2B-339933?style=flat&logo=node.js&logoColor=white)
![TypeScript](https://img.shields.io/badge/TypeScript-5.8-3178C6?style=flat&logo=typescript&logoColor=white)
![React](https://img.shields.io/badge/React-18%20%2B%20Tailwind-61DAFB?style=flat&logo=react&logoColor=black)
![Express](https://img.shields.io/badge/Express-REST%20API-000000?style=flat&logo=express&logoColor=white)
![PostgreSQL](https://img.shields.io/badge/PostgreSQL-Prisma%20ORM-4169E1?style=flat&logo=postgresql&logoColor=white)
![Tests](https://img.shields.io/badge/Tests-50%20passing%20(38%20BE%20%C2%B7%2012%20FE)-2EA44F?style=flat)
![Coverage](https://img.shields.io/badge/Backend%20Coverage-92.4%25-10B981?style=flat)

</div>

---

## Architecture Overview

The application follows a 5-layer modular architecture with strict separation between HTTP transport, domain rules, and transactional database persistence:

```text
Frontend (React + TypeScript + Tailwind CSS)
  ├── Pages: Landing, Events, EventDetails, MyBookings, MyAccount, Admin, Login, Register
  ├── State & Services: AuthContext, ProtectedRoute, typed API services
  └── Tests: Vitest + React Testing Library (12 passing)
        │
        ▼  REST / JSON + JWT Bearer Auth
API Layer (Express + TypeScript + Zod)
  ├── Routes & Controllers (thin HTTP adapters)
  └── Middleware: authenticate, authorize(roles), validateRequest, errorHandler
        │
        ▼
Service Layer (Pure Domain & Business Logic)
  ├── AuthService
  ├── EventsService
  └── BookingsService (row-locked Prisma transactions)
        │
        ▼
Data Access Layer (Prisma ORM + PostgreSQL CHECK constraints)
  └── Users · Events · Bookings
```

### Key Engineering Decisions

| Concern | Implementation | Why It Matters |
|---|---|---|
| **Zero-Oversell Concurrency** | `prisma.$transaction` + `SELECT id FROM "events" WHERE id = $id FOR UPDATE` + DB `CHECK (available_seats >= 0)` | Serializes concurrent booking attempts on hot events so seats can never drop below zero. |
| **Double-Cancel Guard** | Row lock on `bookings` inside `cancelBooking` verifying `status === 'CONFIRMED'` before restoring seats | Prevents two parallel cancel requests from restoring seats twice. |
| **Price Snapshot Integrity** | `DECIMAL(10, 2)` columns (`ticket_price`, `unit_price`, `total_price`) computed server-side at booking time | Later admin price updates never mutate historical booking totals. |
| **Privilege Escalation Guard** | `POST /api/auth/register` ignores any client-supplied `role` and assigns `Role.USER`; admins are seeded | Prevents self-registration as an administrator. |
| **Real DB Integration Tests** | Jest + Supertest run against live PostgreSQL with `Promise.all` stress tests | Mocks cannot verify SQL row locks, unique constraints, or transaction rollbacks. |

---

## Tech Stack

| Layer | Technologies |
|---|---|
| **Frontend** | React 18, TypeScript, Vite, Tailwind CSS, React Router, Lucide Icons, Vitest, React Testing Library |
| **Backend** | Node.js, Express, TypeScript, Zod, `bcryptjs`, `jsonwebtoken`, Jest, Supertest |
| **Database** | PostgreSQL, Prisma ORM, SQL `CHECK` constraints |
| **Tooling** | ESLint, Prettier, Docker Compose, Git (TDD-oriented commit history) |

---

## API Endpoints

### Authentication
| Method | Endpoint | Access | Purpose |
|---|---|---|---|
| `POST` | `/api/auth/register` | Public | Register a `USER` account and return JWT |
| `POST` | `/api/auth/login` | Public | Authenticate user/admin and return JWT |

### Events
| Method | Endpoint | Access | Purpose |
|---|---|---|---|
| `GET` | `/api/events` | Public | List upcoming events (`?includePast=true` includes past events) |
| `GET` | `/api/events/search` | Public | Filter by `q`, `name`, `venue`, `category`, `startDate`, `endDate`, `minPrice`, `maxPrice` |
| `GET` | `/api/events/:id` | Public | Fetch single event details |
| `POST` | `/api/events` | `ADMIN` | Create event with unique `eventCode` |
| `PUT` | `/api/events/:id` | `ADMIN` | Update event details and proportional seat capacity |
| `DELETE` | `/api/events/:id` | `ADMIN` | Delete event (blocked with `409` if bookings exist) |
| `POST` | `/api/events/:id/add-seats` | `ADMIN` | Atomically add seats to `totalSeats` and `availableSeats` |

### Bookings & Account Wallet
| Method | Endpoint | Access | Purpose |
|---|---|---|---|
| `POST` | `/api/events/:id/book` | Authenticated | Book tickets (supports Early Bird, Group 10 pay-for-8, and Student 20% offers) |
| `GET` | `/api/bookings/me` | Authenticated | Retrieve authenticated user's booking history |
| `POST` | `/api/bookings/:id/cancel` | Booking Owner | Cancel before event start, restore seats, and credit refund policy (80% / 50% / 30%) to wallet |
| `GET` | `/api/account/me` | Authenticated | Get profile and available refund wallet balance |
| `POST` | `/api/account/withdraw` | Authenticated | Withdraw available refund wallet funds inside a row-locked transaction |

---

## Local Setup Instructions

### Prerequisites
* Node.js 20+ (verified on `v22.14.0`)
* PostgreSQL (via Docker Compose or local PostgreSQL / `prisma dev`)

### 1. Start PostgreSQL
Using Docker Compose (provisions `event_booking_dev` and `event_booking_test`):
```bash
docker compose up -d
```

### 2. Configure & Start Backend
```bash
cd backend
cp .env.example .env
cp .env.example .env.test   # point DATABASE_URL to event_booking_test
npm install
npx prisma generate
npx prisma migrate deploy
npm run prisma:seed
npm run dev
```
Backend runs at `http://localhost:5000`.

### 3. Configure & Start Frontend
```bash
cd frontend
cp .env.example .env
npm install
npm run dev
```
Frontend runs at `http://localhost:5173`.

Seeded credentials (from `backend/.env.example`, customize in your `.env`):
* **Demo User Login:** Username `demo123` (or `demo123@eventhub.local`) · Password `pass@123`
* **Admin Login:** `admin@eventhub.local` · Password `ChangeMe123!` (or `AdminPassword123!` in local dev config)

---

## Running Automated Tests

Detailed results are recorded in [docs/test-report.md](docs/test-report.md).

```bash
# Backend (6 suites, 38 passing, 92.44% statement coverage)
cd backend
npm run test:coverage
npm run lint
npm run build

# Frontend (6 suites, 12 passing)
cd frontend
npm test
npm run lint
npm run build
```

---

## Application Screenshots

| Landing Showcase | Events Catalog & Offers |
|---|---|
| ![Landing Showcase](docs/screenshots/01-events-dashboard.png) | ![Events Catalog](docs/screenshots/05-events-catalog.png) |

| Event Details & Group/Student Pricing | My Bookings & Refund Policy |
|---|---|
| ![Event Details Booking](docs/screenshots/02-event-details-booking.png) | ![My Bookings](docs/screenshots/03-my-bookings.png) |

| My Account & Refund Wallet | Admin Event Management |
|---|---|
| ![My Account Wallet](docs/screenshots/06-my-account.png) | ![Admin Dashboard](docs/screenshots/04-admin-dashboard.png) |

---

## My AI Usage

### Tools Used & How They Were Applied
* **Antigravity (Google DeepMind coding agent, powered by Gemini)**: Used interactively as a pair-programming partner and architecture reviewer across all phases — designing the 5-layer modular architecture, writing Red-Green-Refactor tests and implementations across `auth`, `events`, `bookings`, and React UI modules, running live browser end-to-end checks, and organizing documentation.
* **Conversation Transcripts**: The complete, unedited session transcript (with local passwords, JWT secrets, and personal email redacted) is preserved in [`prompts/`](prompts/antigravity-session-transcript.jsonl).

### Reflection on AI Impact
* **What worked well**: Using AI to accelerate project scaffolding, Prisma migrations, and edge-case test authoring (such as `Promise.all` concurrency booking/cancellation stress tests and Zod query-param validation) freed time to focus on domain invariants, row-level locking (`SELECT ... FOR UPDATE`), and clean separation of concerns.
* **Risks & mitigations**: Automated agents can easily drift away from TDD or mock away real database behavior if not constrained. Enforcing strict Red → Green → Refactor checkpoints, running Supertest suites against a real PostgreSQL instance rather than mocks, and verifying live end-to-end flows in a real browser ensured every claimed behavior was genuinely tested and observed.
