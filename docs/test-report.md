# Test Execution Report

**Date**: 13 December 2026  
**Project**: EventHub — Event Ticket Booking System (Incubyte TDD Kata)

---

## 1. Summary

| Layer | Runner | Suites | Tests Passed | Failures | Lint | Build |
|---|---|---:|---:|---:|---|---|
| Backend API & Domain | Jest + Supertest (real PostgreSQL) | 5 | 36 | 0 | ESLint Pass | `tsc` Pass |
| Frontend UI | Vitest + React Testing Library | 5 | 10 | 0 | ESLint Pass | `vite build` Pass |
| Live Full-Stack E2E | Browser UI against local API + DB | 1 flow | All steps verified | 0 | — | — |

---

## 2. Backend Test Suite (`npm run test:coverage`)

Executed sequentially (`jest --runInBand --coverage`) against an isolated PostgreSQL test instance with database truncation between test cases.

### Test Suites Breakdown

* `tests/health.test.ts` (1 test): Health endpoint (`GET /api/health`) status verification.
* `tests/authMiddleware.test.ts` (5 tests): Missing/invalid Bearer token rejection (`401`), valid JWT payload attachment, `USER` rejection on `ADMIN` route (`403`), `ADMIN` access allowance.
* `tests/auth.test.ts` (7 tests): Registration (`201`), password hashing verification, email normalization, privilege escalation prevention (client `role: "ADMIN"` forced to `USER`), duplicate email rejection (`409`), malformed payload rejection (`400`), login (`200`), invalid credentials (`401`).
* `tests/events.test.ts` (12 tests): RBAC enforcement on create/update/delete/add-seats (`401`/`403`), unique `eventCode` enforcement on create & update (`409`), upcoming-only chronological listing & `?includePast=true`, detail lookup (`200`/`404`), multi-filter search (name, venue, category, date range, price range, invalid range `400`), proportional seat updates & guard against reducing `totalSeats` below booked seats (`400`), atomic seat addition (`POST /api/events/:id/add-seats`), delete protection when bookings exist (`409`).
* `tests/bookings.test.ts` (9 tests): Booking creation & seat deduction (`201`), price snapshot preservation after admin price changes, unauthenticated rejection (`401`), invalid quantity validation without modifying seats (`400`), over-capacity rejection (`409`), past-event booking rejection (`400`), **10-request concurrent `Promise.all` booking stress test** verifying zero overselling, `GET /api/bookings/me` isolation, ownership enforcement on cancel (`403`), post-start cancel rejection (`400`), seat restoration & double-cancel rejection (`409`), and **concurrent double-cancel `Promise.all` test** verifying seats are restored only once.

### Coverage Summary

```text
All files                |   92.44 % Stmts |   70.00 % Branch |   97.26 % Funcs |   92.44 % Lines
src/modules/auth         |  100.00 % Stmts |  100.00 % Branch |  100.00 % Funcs |  100.00 % Lines
src/modules/events       |   96.24 % Stmts |   75.43 % Branch |   96.77 % Funcs |   96.24 % Lines
src/modules/bookings     |   92.64 % Stmts |   54.54 % Branch |  100.00 % Funcs |   92.64 % Lines
```

---

## 3. Frontend Test Suite (`npm test`)

Executed with Vitest (`vitest run`) and React Testing Library (`jsdom`):

* `src/tests/AuthPages.test.tsx` (3 tests): Login error alert & redirect, user registration redirect, `ProtectedRoute` blocking non-admin users from `/admin`.
* `src/tests/EventsPage.test.tsx` (2 tests): Upcoming events + sold-out display, search filter submission.
* `src/tests/EventDetailsPage.test.tsx` (2 tests): Unauthenticated sign-in prompt, authenticated ticket booking updating remaining seat counts.
* `src/tests/MyBookingsPage.test.tsx` (1 test): Booking history rendering, eligible booking cancellation hiding cancel controls for past events and updating status to `CANCELLED`.
* `src/tests/AdminPage.test.tsx` (1 test): Creating a new event and adding capacity seats to an existing event.

---

## 4. End-to-End Browser Verification

Verified live against Express (`http://localhost:5000`) + Vite React (`http://localhost:5173`) + PostgreSQL:

1. Loaded upcoming seeded events on `/`.
2. Registered a new user via `/register`.
3. Booked 2 tickets for `Craftsperson Engineering Summit` (`120 -> 118` available seats).
4. Verified booking appeared as `CONFIRMED` on `/bookings` and cancelled it (`status -> CANCELLED`).
5. Signed in as seeded `ADMIN` (`admin@eventhub.local`), accessed `/admin`, and confirmed `EVT-CONF-2027` inventory restored to `120 / 120`.
6. Zero console or UI errors observed.
