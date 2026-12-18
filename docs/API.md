# GreenLoop REST API

Base URL: `http://localhost:5000/api` (same origin as the web app). Interactive documentation (Swagger UI) is served at **`/api/docs`** and the OpenAPI document at `/api/openapi.json`; both are generated from `server/src/docs/openapi.js`.

* Bodies are JSON (`Content-Type: application/json`).
* Login sets an **httpOnly cookie** (`gl_token`, a signed JWT). Browsers and Swagger UI send it automatically; with curl use `-c jar -b jar`.
* Every answer has `ok`. Errors look like `{ "ok": false, "code": "validation", "message": "…", "errors": { "field": "message" } }`.

## Endpoints

| Method and path | Who | Success | Notable errors |
|---|---|---|---|
| `POST /auth/register` | anyone | 201 + user, cookie | 409 email used, 422 invalid, 429 too many attempts |
| `POST /auth/login` | anyone | 200 + user, cookie | 401 wrong credentials, 422, 429 |
| `POST /auth/logout` | anyone | 204 | |
| `GET /auth/me` | logged in | 200 + user | 401 |
| `GET /meta` | anyone | 200 materials (with rates), zones, days, statuses | |
| `GET /slots?zone&day&material&q&available` | anyone | 200 `{ slots, total }` | 400 bad filter |
| `GET /slots/:id` | anyone | 200 | 400 bad id, 404 |
| `POST /slots` | **coordinator** | 201 | 401, 403, 409 duplicate slot, 422 |
| `PUT /slots/:id` | **coordinator** | 200 | 401, 403, 404, 409 active requests block day/time change, 422 (capacity below places taken, limit below an active load, material still in use) |
| `DELETE /slots/:id` | **coordinator** | 204 | 401, 403, 404, 409 slot has requests |
| `GET /requests?status&zone&q&page&limit` | logged in | 200 `{ requests, total, page, pages }`. Residents get **only their own**; coordinators get all (with the owner's name and email) | 400, 401 |
| `GET /requests/:id` | owner or coordinator | 200 | 400, 401, 403, 404 |
| `POST /requests` | **resident** | 201 (status `pending`, place reserved atomically) | 401, 403 coordinator, 422 (see rules below) |
| `PUT /requests/:id` | **owner**, while `pending` | 200 | 401, 403, 404, 409 no longer pending, 422 |
| `PATCH /requests/:id/status` | **coordinator** | 200 | 401, 403, 404, 409 illegal transition, 422 |
| `DELETE /requests/:id` | owner, or any for a coordinator | 204 (place returned if it was active) | 401, 403, 404, 409 residents cannot remove a collected pickup |
| `GET /stats/public` | anyone | 200 totals and places left per zone | |
| `GET /stats/me` | logged in | 200 my kg, credit, counts, kg per material | 401 |
| `GET /stats/summary` | **coordinator** | 200 counts by status, kg per material, requests per zone, places per zone (MongoDB aggregation) | 401, 403 |
| `GET /health` | anyone | 200 `{ ok, db }` | |

## Request rules (422 with an error per field)

Carried forward from Assignments 1 and 2 and enforced on the server: name 3 to 60 characters; Pakistani mobile `03XX-XXXXXXX`; address 8 to 120; weight 1 to 200 kg; at least one material; every material must be accepted by the chosen slot; weight must not exceed the slot's per-request limit; the slot must have a free place; one phone cannot book the same slot twice or two slots on the same day (checked against active requests only).

## Status workflow (new in Assignment 3)

```
pending ──confirm──▶ confirmed ──collect──▶ collected   (final)
   │                     │
   └──────reject─────────┴──────────────────▶ rejected    (final)
```

`pending` and `confirmed` hold a place in the slot; `collected` and `rejected` release it. A change is a conditional update (`status` must still be what the coordinator saw), so two coordinators cannot both act on one request.

## Status codes used

200 OK · 201 Created · 204 No Content · 400 malformed id, JSON or filter · 401 not logged in · 403 logged in but not allowed (wrong role, or not the owner, or a cross-site request) · 404 not found · 409 conflict with the current state · 413 body too large · 415 wrong content type · 422 validation failed · 429 rate limited · 500 unexpected (details only in the server log).

## Examples

```bash
# log in as the coordinator and keep the cookie
curl -c jar -X POST localhost:5000/api/auth/login -H 'Content-Type: application/json' \
     -d '{"email":"coordinator@greenloop.test","password":"Demo@12345"}'

# the dashboard summary (aggregation)
curl -b jar localhost:5000/api/stats/summary

# without the cookie the same call is refused
curl -i localhost:5000/api/stats/summary        # 401

# confirm a request
curl -b jar -X PATCH localhost:5000/api/requests/<id>/status \
     -H 'Content-Type: application/json' -d '{"status":"confirmed","note":"See you Tuesday"}'
```
