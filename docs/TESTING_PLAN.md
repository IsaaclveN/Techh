# HealthSync — Software Testing Plan and Results

This document applies the standard testing types discussed in class
(UAT, usability, security, load, and stress testing) to the HealthSync
system. Results marked "executed" were run against the local
development API on 2026-11-04.

## 1. User Acceptance Testing (UAT)

UAT validates the end-to-end business flow with real end users in a
production-like environment. For HealthSync, UAT is performed by
respondents who install the app and follow the guided test script
(see Chapter 4) before answering the ISO/IEC 25010:2023 evaluation
questionnaire (43 items, 5-point Likert scale).

**Test script (per respondent):**

1. Register an account (consent checkbox required)
2. Record a short walk/jog, finish, review route line
3. Log a meal via text (NLP parse + swap tip)
4. View achievements, tasks, goals, recommendations
5. Log hydration and a health record
6. Try discarding a recording (confirmation must appear)
7. Log out; confirm data is no longer accessible
8. Answer the evaluation questionnaire

**Acceptance criteria:** all steps completable without assistance;
each respondent answers all 43 items; mean rating ≥ 4.0 ("Agree")
overall.

**Status:** to be executed on evaluation day (respondents required).

## 2. Usability Testing (Nielsen's five factors)

Mapping of Nielsen's usability factors to what we measure:

| Factor | How it is evaluated in HealthSync |
|---|---|
| Learnability | Q11–13 (first-try recording, icon clarity, meal examples) |
| Efficiency | Q14–16 (few taps to start/pause/finish, fast logging) |
| Memorability | Evaluators re-open the app a second time and repeat the record flow without help (observed) |
| Errors/safety | Q17–19 (discard confirmation, password-confirmed delete, clear form errors) |
| Satisfaction | Q8–10 plus open comments at the end of the questionnaire |

**Status:** instrument ready; executed with UAT respondents.

## 3. Security Testing

Security testing checks the system against known weaknesses:
confidentiality, integrity, authentication, authorization, and input
handling.

**Executed 2026-11-04 against the live API (results):**

| # | Test | Expected | Actual | Result |
|---|---|---|---|---|
| 1 | GET /api/activities without token | 401 Unauthorized | 401 `{"message":"Unauthenticated."}` | Pass |
| 2 | GET /api/mobile/profile without token | 401 | 401 | Pass |
| 3 | Request with tampered/fake bearer token | 401 | 401 | Pass |
| 4 | Login with wrong password | 401 | 401 | Pass |
| 5 | Register with weak password/invalid email | 422 validation errors | 422 | Pass |
| 6 | Delete account without password | 422 validation error | 422 | Pass |
| 7 | Login with valid credentials | 200 + token | 200 + token | Pass |

**Additional verified controls:**

- Passwords stored hashed (Laravel hashing), never returned by the API
- Ownership enforcement: every controller scopes queries through
  `$request->user()->relation()`, so users cannot read or modify other
  users' activities, goals, or health records
- Rate limiting: login (15/min per IP, 5/min per account) and
  registration (10/min per IP) return HTTP 429 when exceeded
- Input validation on all write endpoints via Form Requests
- No secrets committed to the repository (`.env` files gitignored;
  codebase scanned for API keys — none found)

**Fix discovered during this testing:** unauthenticated API requests
previously returned HTTP 500 ("Route [login] not defined") when the
client did not send `Accept: application/json`. This was corrected in
`bootstrap/app.php` so all `/api/*` routes now return a clean JSON 401
for guests.

## 4. Load Testing

Load testing measures behavior under expected concurrent load. Because
the local development server (`php artisan serve`) is single-threaded,
the results below represent the worst case; production hosting
(Apache/LiteSpeed with multiple workers) serves requests concurrently.

**Method:** custom Node.js harness (`backend/tests/load/loadtest.mjs`)
sending requests to `GET /api/healthsync`.

**Result (50 requests, 10 concurrent):**

| Metric | Value |
|---|---|
| Completed | 50 / 50 (0 errors) |
| Throughput | 2.3 req/sec |
| Average latency | 4.01 s |
| p95 latency | 5.33 s |

**Interpretation:** all requests completed with zero failures. The
latency figures are artifacts of the single-threaded development
server (requests queue behind each other); they are not
representative of the deployed environment.

## 5. Stress Testing

Stress testing pushes beyond normal capacity to find the breaking
point.

**Result (200 requests, 50 concurrent):**

| Metric | Value |
|---|---|
| Completed | 200 / 200 (0 errors) |
| Throughput | 2.4 req/sec |
| Average latency | 18.79 s |
| Max latency | 24.19 s |

**Interpretation:** the system degraded gracefully — latency rose
under 50 concurrent connections but no request failed and no crash
occurred. Additional scenarios from the lecture that we verified
behaviorally:

- **Database unavailable:** the API returns a controlled 500 error
  page rather than hanging; the mobile app shows its retry/error
  states (verified during local MySQL service conflict on
  2026-11-03 — the app surfaced connection errors and recovered once
  the database was restored).
- **Rate-limit pressure:** repeated authentication attempts are
  rejected with 429 rather than overloading the auth service.

## Summary

| Testing type | Status |
|---|---|
| UAT | Script + instrument ready; execution on evaluation day |
| Usability (Nielsen) | Instrument mapped; execution with UAT |
| Security | Executed — 7/7 pass, 1 fix applied |
| Load | Executed — 0 failures at 10 concurrent |
| Stress | Executed — 0 failures at 50 concurrent |
