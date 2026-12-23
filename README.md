# ♻ GreenLoop — Recycling Pickup Coordinator (Assignment 3: full-stack MERN)
| | |
|---|---|
| **Working web app** | [https://greenloop-vercel-ten.vercel.app](https://greenloop-vercel-ten.vercel.app)
| **Assigned idea** | #19 Recycling Pickup Coordinator (GreenLoop) |
| **Stages in this repository** | Assignment 1 (`assignment-1-static/`, static UI, live at https://ridanawaz2701.github.io/GreenLoop/) → Assignment 2 (`assignment-2-php/`, PHP + SQLite) → **Assignment 3 (this stage: React + Express + MongoDB)**. See [Repository stages](#repository-stages). |
| **Stack** | React 18 + Vite + React Router · Express 4 · MongoDB + Mongoose 8 · JWT in an httpOnly cookie · bcrypt · zod · node:test + supertest · Vitest + Testing Library |

## The problem

Households and small shops sort their recyclables but have no easy way to hand them over. GreenLoop shows this week's collection slots per zone, which materials each slot accepts and how many places are left. A resident books a pickup; a coordinator confirms it and marks it collected. The same user problem and the same rules as Assignments 1 and 2 are carried forward; this stage adds accounts, roles and the coordinator workflow.

## Roles

| Role | Can do |
|---|---|
| Visitor | Browse and filter slots, see public totals, register, log in |
| **Resident** | Book a pickup, edit it while *pending*, cancel it, follow its status, see personal impact (kg and credit). Sees **only their own** requests |
| **Coordinator** | See every request, confirm / reject / mark collected, add / edit / delete slots, see the summary dashboard. Cannot book pickups |

Coordinator accounts are created by seed data only; the sign-up form always creates a resident, even if a `role` is sent in the request.

## Screenshots

All screenshots were captured from the running application. Numbers 1, 2, 3, 6, 7, 8, 14, 15, 19, 23 and 32 show the current design on the live site; the other app screens were captured earlier with `screenshots/_capture.py` and show the same features in the previous design. The three terminal images are the real output of the test runs and `npm run inspect`.

### Browsing slots (public)

| | |
|---|---|
| ![Home](screenshots/01-home-desktop.png) **1. Home (desktop).** The week strip shows the open places per day; the truck stands on today. | ![Filtered](screenshots/02-slots-filtered.png) **2. Search and filter.** Saturday chosen in the week strip; text search, zone, material and "only slots with space" below it. |
| ![Empty](screenshots/03-state-empty.png) **3. Empty state.** No result, with a reset action. | ![Loading](screenshots/04-state-loading.png) **4. Loading state.** Skeleton cards while the API answers. |
| ![Error](screenshots/05-state-error.png) **5. Error state.** Network failure with a retry button. | ![Mobile](screenshots/06-home-mobile.png) **6. Mobile layout.** Single column. |
| ![Menu](screenshots/07-mobile-menu.png) **7. Mobile menu.** Collapsing navigation. | |

### Accounts and protected routes

| | |
|---|---|
| ![Login required](screenshots/08-login-required.png) **8. Protected route.** Visiting `/request` while logged out redirects to login (and back afterwards). | ![Login failed](screenshots/09-login-failed.png) **9. Failed login.** Same generic message for a wrong password or unknown email. |
| ![Register](screenshots/10-register-validation.png) **10. Registration validation.** Server messages shown per field. | ![Forbidden](screenshots/18-forbidden-403.png) **18. Role check.** A resident opening `/coordinator` gets a 403 page. |

### Resident

| | |
|---|---|
| ![Empty requests](screenshots/11-my-requests-empty.png) **11. Empty state** for a new account. | ![Validation](screenshots/12-request-validation.png) **12. Form validation** (empty submit). |
| ![Server rule](screenshots/13-request-server-rule.png) **13. Server-side rule.** The API rejects a second pickup on the same day for one phone (HTTP 422, message shown on the field). | ![Filled](screenshots/14-request-form.png) **14. Request form** with material tiles and the credit estimate, which updates as you type. Once a slot is chosen, materials it does not accept are disabled. |
| ![My requests](screenshots/15-my-requests.png) **15. My requests** with the personal summary, status tabs, progress steps and **Add to calendar** on a confirmed pickup. | ![Edit](screenshots/16-edit-request.png) **16. Edit** a pending request. |
| ![Cancel](screenshots/17-cancel-dialog.png) **17. Confirm dialog** before cancelling (keyboard accessible, Escape closes). | |

### Coordinator (new in Assignment 3)

| | |
|---|---|
| ![Dashboard](screenshots/19-coordinator-dashboard.png) **19. Dashboard.** Summary cards and bar lists built from `GET /api/stats/summary` (MongoDB aggregation), then **Export CSV** and the request table with filters and pagination. | ![Filtered](screenshots/20-dashboard-filtered.png) **20. Filter** requests by status, zone or free text. |
| ![Reject](screenshots/21-reject-dialog.png) **21. Reject with a note** the resident will see. | ![Changed](screenshots/22-status-changed.png) **22. Status changed.** A confirmation toast and refreshed counts. |
| ![Slots](screenshots/23-manage-slots.png) **23. Manage slots.** | ![Slot validation](screenshots/24-slot-form-validation.png) **24. Slot form validation** (422 errors per field). |
| ![Mobile dashboard](screenshots/25-dashboard-mobile.png) **25. Responsive table.** On a phone each row becomes a labelled card. | |

### API, tests and database

| | |
|---|---|
| ![API docs](screenshots/26-api-docs.png) **26. API documentation** (Swagger UI at `/api/docs`). | ![API tests](screenshots/27-tests-api.png) **27. API tests: 57 passing** (normal, validation, unauthorized, concurrency). |
| ![Client tests](screenshots/28-tests-client.png) **28. Client tests: 19 passing** (40 with the enhancements below). | ![MongoDB](screenshots/29-mongodb-data.png) **29. MongoDB contents** from `npm run inspect`: collections, unique and partial unique indexes, a bcrypt-hashed password. |

## Run it locally

**You need:** Node.js 20 or newer, and MongoDB (a local `mongod` on port 27017, a free MongoDB Atlas cluster, or Docker).

```bash
# 1. install
npm run install:all

# 2. configure (the real .env is git-ignored)
cp server/.env.example server/.env
#    edit server/.env: set MONGODB_URI if it is not local, and set JWT_SECRET to a long random string:
#    node -e "console.log(require('crypto').randomBytes(48).toString('hex'))"

# 3. demo data: 6 materials, 8 slots, 4 fictional accounts, 8 requests in different statuses
npm run seed

# 4a. development: two terminals (React on :5173 proxies /api to Express on :5000)
npm run dev:server
npm run dev:client           # open http://localhost:5173

# 4b. or one process, like production (Express serves the built React app)
npm run build
npm start                    # open http://localhost:5000
```

**Demo accounts** (fictional seed data; password comes from `SEED_PASSWORD`, default `Demo@12345`):

| Email | Role |
|---|---|
| `coordinator@greenloop.test` | coordinator |
| `ayesha@greenloop.test`, `bilal@greenloop.test`, `sana@greenloop.test` | resident |

**With Docker** (MongoDB included, no local installs):

```bash
JWT_SECRET=$(openssl rand -hex 32) docker compose up --build     # then open http://localhost:5000
```

**Tests**

```bash
npm run test:server   # 57 API tests against a real MongoDB (database greenloop_test, wiped on each run)
npm run test:client   # 40 Vitest tests
npm test              # both
```

`npm run inspect` prints the collections, indexes and a sample document of each.

## Deployment

`render.yaml` is a ready blueprint: one web service serves the API and the built client. Create a free **MongoDB Atlas** cluster, put its connection string in the `MONGODB_URI` environment variable in the Render dashboard (never in Git), set `SEED_PASSWORD`, and deploy. `AUTO_SEED=true` fills an *empty* database with the demo data on first start. The `Dockerfile` works on any container host. Put the final URL in the table at the top of this file.

## Requirements carried forward from Assignments 1 and 2

| Requirement | Where it is enforced now |
|---|---|
| Browse weekly slots with search, zone, material and day filters, "only slots with space" | `GET /api/slots` (`server/src/services/slots.js`), `SlotFilters.jsx`, and `WeekStrip.jsx` for the day. Zone and "only with space" are remembered between visits (as in Assignment 2) |
| Slot capacity; the last place goes to one person only | `reservePlace()` atomic `$inc` (race test in `requests.test.js`) |
| A slot only accepts listed materials; max kg per request | `checkRules()` in `services/requests.js` |
| One phone cannot book a slot twice or two slots on one day | `checkRules()` **and** partial unique indexes in `PickupRequest.js` |
| Credit estimate = weight split across materials × rate per kg | `calcCredit()` on the server; the same function in `client/src/utils/format.js` for the live preview |
| Loading, empty, success and error states; validation messages per field | `StateBox`, `Alert`, toasts, `Field` |
| Create, edit and cancel own requests | `POST/PUT/DELETE /api/requests` |
| Server-side validation, safe error messages, no stack traces to the client | zod schemas + `errors.js` |

## New in Assignment 3

1. **Authentication and roles.** Register / log in / log out, `resident` and `coordinator` roles, ownership checks on every request endpoint.
2. **Coordinator workflow (the new feature).** Requests move through `pending → confirmed → collected` (or `rejected`); residents see the status, history and the coordinator's note. Collected and rejected requests release their place in the slot.
3. **Summary views.** A public "open places" board, a resident impact summary (`/api/stats/me`) and the coordinator dashboard (`/api/stats/summary`), all built with MongoDB aggregation pipelines (`$match`, `$group`, `$addFields`, `$unwind`, `$project`, `$sort`) in `server/src/services/stats.js`.
4. **Slot management** by coordinators with safety rules (cannot shrink below the places taken, cannot move a slot that has active requests, cannot delete a slot with request history).

### Enhancement: Add to calendar

A resident with a **confirmed** pickup can press **Add to calendar** on *My requests*. The browser downloads a standard `.ics` file (Google Calendar, Outlook, Apple Calendar) with the next pickup date and time, the address, the materials to have ready and a 1-hour reminder. It runs entirely in the client, so the API and database are unchanged. Code: `client/src/utils/calendar.js` and `client/src/components/AddToCalendarButton.jsx`.

### Enhancement: Export requests as CSV

On the dashboard a coordinator can press **Export CSV** to download the requests that match the current search, status and zone filters (all pages, not only the visible one) and open them in Excel or Google Sheets, for example as a collection list for the driver. It uses the existing `GET /api/requests` endpoint, so the server's coordinator check still applies and the API is unchanged. Text that looks like a spreadsheet formula is made harmless. Code: `client/src/utils/csv.js` and `client/src/components/ExportCsvButton.jsx`.

### Enhancement branches

Each enhancement was made on its own branch and merged with a pull request.

| Enhancement | Branch | Commit by | Pull request |
|---|---|---|---|
| Add to calendar | `feature/add-to-calendar` | Nida (`a497f73`) | [#1](https://github.com/Ridanawaz2701/greenloop-vercel/pull/1) |
| Export requests as CSV | `feature/export-csv` | Amna (`f178d21`) | [#2](https://github.com/Ridanawaz2701/greenloop-vercel/pull/2) |
| Interface refresh | `feature/ui-refresh` | Amna (`9bfccc1`) | [#3](https://github.com/Ridanawaz2701/greenloop-vercel/pull/3) |

## PHP data model → MongoDB collections

Full explanation with field tables and an ER diagram: **[docs/DATA_MODEL_MAPPING.md](docs/DATA_MODEL_MAPPING.md)**.

| SQLite (Assignment 2) | MongoDB (Assignment 3) |
|---|---|
| `materials` | `materials` (`code` unique) |
| `slots` + `slot_materials` | `slots` with an embedded `materials[]` array; `base_booked + COUNT(requests)` became a stored `booked` counter updated atomically |
| `pickup_requests` + `request_materials` | `pickuprequests` with an embedded `materials[]` array, a `slot` reference, a snapshot of zone/day/time, `status` and `statusHistory[]` |
| `owner_token` (PHP session) | `users` collection + `pickuprequests.user` reference |
| `CHECK` / `NOT NULL` / `FOREIGN KEY` | Mongoose + zod validation, unique and partial unique indexes, service-level reference checks |

## REST API

Interactive docs at **`/api/docs`**, written reference in **[docs/API.md](docs/API.md)**. Summary:

| Area | Endpoints |
|---|---|
| Auth | `POST /api/auth/register`, `login`, `logout`, `GET /api/auth/me` |
| Slots | `GET /api/slots` (filters), `GET /api/slots/:id`, `POST` / `PUT` / `DELETE` (coordinator) |
| Requests | `GET /api/requests` (own, or all for coordinators), `GET/PUT/DELETE /api/requests/:id`, `POST /api/requests` (resident), `PATCH /api/requests/:id/status` (coordinator) |
| Stats | `GET /api/stats/public`, `/me`, `/summary` (coordinator) |

Status codes used on purpose: 200, 201, 204, 400 (malformed id/JSON/filter), 401 (not logged in), 403 (wrong role / not the owner / cross-site), 404, 409 (state conflict), 415, 422 (validation), 429, 500.

## Authentication, authorization and safe configuration

* **Passwords:** hashed with bcrypt (12 rounds); never returned by the API (`select: false` + `toJSON` transform). Password rules: 8 to 72 characters with a letter and a number.
* **Sessions:** signed JWT in an **httpOnly, SameSite=Lax, Secure (in production)** cookie, so page scripts cannot read it. The user is re-loaded from MongoDB on every request, so a deleted user or changed role takes effect immediately.
* **Authorization:** `requireAuth` / `requireRole` middleware plus ownership checks in the service layer. Unauthenticated → 401; wrong role or someone else's record → 403. The React route guards (`ProtectedRoute`) are only for usability; the API enforces everything.
* **Validation:** every body and query string is validated on the server (zod + Mongoose). Values must be the right *type*, which also blocks NoSQL operator injection (`{"$ne": null}` is refused with 422/400). Regex searches escape user input.
* **Other protections:** login/register rate limit (429), Helmet with a strict Content-Security-Policy, origin check and JSON-only bodies for CSRF, 20 kB body limit, generic login error and constant-time comparison, no stack traces in responses, React escapes all output (a `<script>` name is shown as text).
* **Secrets:** `JWT_SECRET`, `MONGODB_URI` and `SEED_PASSWORD` come from environment variables. `.env` is git-ignored, `server/.env.example` has placeholders only, and the server **refuses to start in production without a `JWT_SECRET`**. Seed accounts are fictional and `npm run seed` refuses to run against a production environment unless forced.

## Testing

* **`server/tests` (57 tests, node:test + supertest, real MongoDB):** registration/login/logout, bcrypt storage, role escalation attempt, NoSQL injection, forged/deleted-user tokens, rate limiting, CSRF origin and content-type checks, slot filters, full CRUD for slots and requests, every business rule, **ownership (403) and unauthenticated (401) cases on every protected endpoint**, the status workflow and illegal transitions, statistics, and a **concurrency test** (six people race for the last place; exactly one wins).
* **`client/src` (40 tests, Vitest + Testing Library):** calendar file (dates, escaping, only for confirmed requests), CSV export (quoting, formulas, all pages, errors), week strip (open places per day, day filter, truck position), credit calculation (matches the server), route guard behaviour for anonymous / allowed / wrong role, role-aware slot cards, login form error handling, state components.

## Repository stages

```
assignment-1-static/   Assignment 1: static HTML/CSS/JS (own README, design note, screenshots)
assignment-2-php/      Assignment 2: PHP + SQLite + Fetch API (own README, design note, screenshots)
client/  server/       Assignment 3: React app and Express/MongoDB API
docs/                  DATA_MODEL_MAPPING.md, API.md, WALKTHROUGH.md, GITHUB_STAGES.md
screenshots/           the images used above (+ the scripts that created them)
index.html             tiny redirect so the Assignment 1 GitHub Pages link keeps working
```

| Stage | Folder | Original repository / tag | Where to see it |
|---|---|---|---|
| Assignment 1 | `assignment-1-static/` | original repo `Ridanawaz2701/GreenLoop` | Live: https://ridanawaz2701.github.io/GreenLoop/ (the original repository keeps serving it) |
| Assignment 2 | `assignment-2-php/` | original repo `Ridanawaz2701/GreenLoop-PHP` | its README and screenshots (PHP + SQLite) |
| Assignment 3 | `client/`, `server/` | tag `assignment-3` | this README |

The stages are also kept in their own earlier repositories (above). A 5-minute demo script is in **[docs/WALKTHROUGH.md](docs/WALKTHROUGH.md)**.

### GitHub evidence (Assignment 1 repository)

| | |
|---|---|
| ![Repository](screenshots/30-github-repo-assignment1.png) **30. The `GreenLoop` repository** with the Assignment 1 commits and its GitHub Pages deployment. | ![Contributors](screenshots/31-github-contributors.png) **31. Commit history** (contributors graph) of the Assignment 1 stage. |


## Where each marking criterion is covered

| Criterion (marks) | Evidence |
|---|---|
| React interface, usability, responsive layout (8) | Reusable components in `client/src/components`, loading / empty / error / success states (screenshots 3–5, 11, 15), responsive header and table-to-card layout (6, 7, 25), labelled forms with per-field errors and focus handling, keyboard-accessible dialog, skip link |
| Express REST API and HTTP behaviour (8) | `server/src/routes`, `services`, OpenAPI at `/api/docs`, [docs/API.md](docs/API.md), deliberate status codes |
| MongoDB schema, persistence, validation (7) | `server/src/models`, indexes, atomic counters, seed script, [data-model mapping](docs/DATA_MODEL_MAPPING.md), screenshot 29 |
| Authentication, authorization, safe configuration (7) | bcrypt, httpOnly JWT cookie, role and ownership checks, env-based secrets, `.env.example`, Helmet, rate limiting |
| Integration, additional feature, tests (5) | Coordinator workflow + aggregation dashboards; 57 API + 40 client tests incl. unauthorized cases |
| GitHub history, README, working app, walkthrough (5) | Stage folders/tags, this README, `render.yaml` / Docker, [walkthrough script](docs/WALKTHROUGH.md) |

## AI assistance and reused code

* **AI assistance disclosure:** as in Assignments 1 and 2, I used AI assistance (**Claude by Anthropic**) to generate the initial draft of this stage (the Express API, React client, tests, documentation and the screenshot scripts), starting from my own Assignment 1 and 2 projects. I reviewed, tested and can explain the code. The application and tests were run in a real environment (MongoDB, Chromium), and the screenshots are captured from the running app.
* The *Add to calendar*, *Export CSV* and interface refresh enhancements were also drafted with Claude.
* **Carried over from my own earlier stages:** the project idea, user problem, visual identity (green palette), the 6 materials, the 8 demo slots, the business rules and credit formula (Assignments 1 and 2), including the Assignment 1 and 2 code kept in their own folders.
* **Libraries (npm, open source):** express, mongoose, bcryptjs, jsonwebtoken, cookie-parser, helmet, express-rate-limit, zod, dotenv, morgan, swagger-ui-express, react, react-dom, react-router-dom, vite, vitest, @testing-library/*, supertest.
* **Fonts:** *Figtree* and *Bricolage Grotesque* (SIL Open Font License) via `@fontsource-variable/*`, bundled locally; no remote font requests.
* **Images/icons:** no external images. The ♻ symbol is a Unicode character; the street, truck and material icons are inline SVG; progress bars and charts are plain HTML/CSS.
* **No credentials or private data** are in the repository: only fictional demo accounts created by the seed script.

## Interface refresh

The home page follows the collection week. A Monday to Saturday strip shows the open places per day and works as the day filter, and a collection truck drives to the chosen day. Slots are laid out as a weekly timetable, each place is a block, every material has its own colour and icon, and *My requests* shows how far each pickup has come. The green identity, the features and the API are unchanged. The drawings are original inline SVG (`Street.jsx`, `MaterialIcon.jsx` in `client/src/components`).

![Login](screenshots/32-login.png)

**32. Login page**, in the same design as sign up. See also screenshots 1, 2, 6, 14 and 15.

## Known limitations

* Coordinator accounts exist only through seed data (no admin UI to create them).
* MongoDB multi-document transactions need a replica set, so the place counter and the request are kept consistent with atomic updates and compensation instead (documented in the data-model mapping).
* Email/SMS notifications are not implemented; residents see status changes in the app.
* The live URL depends on your hosting account (see Deployment).
