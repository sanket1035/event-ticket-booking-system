# EventHub — Event Ticket Booking System

Full-stack **Event Ticket Booking System** built following **Test-Driven Development (TDD)** for the **Incubyte Software Craftsperson Apprentice Assessment**.

---

## Architecture Overview

The application follows a 5-layer modular architecture with strict separation between routing/HTTP concerns, business rules, and transactional database persistence:

```text
Frontend (React + TypeScript + Tailwind CSS)
  ├── Pages: Events, EventDetails, MyBookings, Admin, Login, Register
  ├── State & Hooks: AuthContext, typed API services
  └── Tests: Vitest + React Testing Library
        │
        ▼  REST / JSON + JWT Bearer Auth
API Layer (Express + TypeScript + Zod)
  ├── Routes & Controllers (thin HTTP adapters)
  ├── Middleware: authenticate, authorize(roles), validateRequest, errorHandler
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

* **Zero-Oversell Concurrency Control**: `BookingsService.bookTickets` runs inside a `prisma.$transaction` and acquires a PostgreSQL row-level lock (`SELECT id FROM "events" WHERE id = $id FOR UPDATE`) before validating availability, checking event start time, decrementing `availableSeats`, and creating the booking. Database `CHECK` constraints (`available_seats >= 0`, `available_seats <= total_seats`, `quantity >= 1`) provide a second line of defense.
* **Double-Cancellation Protection**: `BookingsService.cancelBooking` locks the booking row (`FOR UPDATE`), verifies ownership (`403` for non-owners), ensures `status === 'CONFIRMED'` (`409` if already cancelled), checks `eventDate > now` (`400` if started), and restores inventory inside the same transaction.
* **Price Snapshot Integrity**: `ticketPrice`, `unitPrice`, and `totalPrice` use `DECIMAL(10, 2)` and are computed server-side at booking time so later price edits by an admin never alter historical booking totals.
* **Privilege Escalation Prevention**: Public `POST /api/auth/register` always assigns `Role.USER` regardless of request payload; admin accounts are provisioned via database seed (`prisma/seed.ts`).
* **Real Database Integration Testing**: API and concurrency tests execute against a live PostgreSQL test instance rather than mocked ORM calls so transactions, row locks, and unique constraints are genuinely exercised.

---

## Tech Stack

* **Frontend**: React 18, TypeScript, Vite, Tailwind CSS, React Router, Lucide Icons, Vitest, React Testing Library
* **Backend**: Node.js, Express, TypeScript, Zod, bcryptjs, jsonwebtoken, Jest, Supertest
* **Database**: PostgreSQL, Prisma ORM
* **Quality Tooling**: ESLint, Prettier, Git with SSH-signed TDD commits

---

## API Endpoints

### Authentication
* `POST /api/auth/register` — Register a `USER` account and return JWT
* `POST /api/auth/login` — Authenticate user/admin and return JWT

### Events
* `GET /api/events` — List upcoming events (`?includePast=true` to include past events)
* `GET /api/events/search` — Filter by `q`, `name`, `venue`, `category`, `startDate`, `endDate`, `minPrice`, `maxPrice`
* `GET /api/events/:id` — Get event details
* `POST /api/events` — Create event (**ADMIN**)
* `PUT /api/events/:id` — Update event details (**ADMIN**)
* `DELETE /api/events/:id` — Delete event without existing bookings (**ADMIN**)
* `POST /api/events/:id/add-seats` — Add capacity to an existing event (**ADMIN**)

### Bookings
* `POST /api/events/:id/book` — Book tickets (authenticated)
* `GET /api/bookings/me` — List authenticated user's bookings
* `POST /api/bookings/:id/cancel` — Cancel booking owned by authenticated user before event start

---

## Local Setup Instructions

### Prerequisites
* Node.js 20+ (verified on v22.14.0)
* PostgreSQL (via Docker Compose or local PostgreSQL / `prisma dev`)

### 1. Start PostgreSQL
Using Docker Compose (creates `event_booking_dev` and `event_booking_test`):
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

Seeded admin credentials (from `backend/.env.example`, customize in your `.env`):
* Email: `admin@eventhub.local`
* Password: `ChangeMe123!` (or `AdminPassword123!` in local dev config)

---

## Running Automated Tests

Detailed results are recorded in [docs/test-report.md](docs/test-report.md).

```bash
# Backend (34 tests across 5 suites, 92.44% statement coverage)
cd backend
npm run test:coverage
npm run lint
npm run build

# Frontend (9 tests across 5 suites)
cd frontend
npm test
npm run lint
npm run build
```

---

## Application Screenshots

| Events Discovery & Search | Event Details & Booking |
|---|---|
| ![Events Dashboard](docs/screenshots/01-events-dashboard.png) | ![Event Details Booking](docs/screenshots/02-event-details-booking.png) |

| My Bookings History | Admin Event Management |
|---|---|
| ![My Bookings](docs/screenshots/03-my-bookings.png) | ![Admin Dashboard](docs/screenshots/04-admin-dashboard.png) |

---

## My AI Usage

### Tools Used & How They Were Applied
* **Antigravity (Google DeepMind coding agent, powered by Gemini)**: Used interactively as a pair-programming partner and architecture reviewer across all phases—from inspecting the local environment and designing the modular 5-layer architecture, to executing strict Red-Green-Refactor TDD cycles on backend modules (`auth`, `events`, `bookings`) and frontend pages (`EventsPage`, `EventDetailsPage`, `MyBookingsPage`, `AdminPage`), running live browser end-to-end verification, and compiling documentation.
* **Conversation Transcripts**: The complete, unedited session transcript (with local passwords, JWT secrets, and personal email redacted) is preserved in [`prompts/`](prompts/antigravity-session-transcript.jsonl).

### Reflection on AI Impact
* **What worked well**: Using AI to accelerate boilerplate setup, schema migrations, and comprehensive edge-case test authoring (such as concurrent `Promise.all` booking/cancellation tests and Zod query-param edge cases) freed time to focus on domain invariants, transaction locking (`SELECT ... FOR UPDATE`), and clean separation of concerns.
* **Risks & mitigations**: Automated agents can easily drift away from TDD or mock away real database behavior if not constrained. Enforcing strict Red $\rightarrow$ Green $\rightarrow$ Refactor checkpoints, running Supertest suites against a real PostgreSQL instance rather than mocks, and verifying live end-to-end flows in a real browser ensured every claimed behavior was genuinely tested and observed.
