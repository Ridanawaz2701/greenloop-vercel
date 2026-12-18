# From the PHP data model to MongoDB collections

Assignment 2 used SQLite (5 tables, written in `assignment-2-php/database/schema.sql`). Assignment 3 stores the same information in MongoDB (4 collections, Mongoose models in `server/src/models/`). The short version: **the two join tables disappear** because MongoDB lets a document hold an array, and **two things are new**: user accounts and a request status.

```mermaid
erDiagram
  USERS ||--o{ PICKUPREQUESTS : "owns (user)"
  SLOTS ||--o{ PICKUPREQUESTS : "booked in (slot)"
  MATERIALS ||..o{ SLOTS : "codes in materials[]"
  MATERIALS ||..o{ PICKUPREQUESTS : "codes in materials[]"
  USERS { ObjectId _id string name string email string passwordHash string role }
  MATERIALS { string code string label number ratePerKg }
  SLOTS { ObjectId _id string zone string day string timeRange number capacity number booked number maxKg array materials }
  PICKUPREQUESTS { ObjectId _id ObjectId user ObjectId slot string status boolean active array materials array statusHistory }
```

## Table to collection

| SQLite table (Assignment 2) | MongoDB collection (Assignment 3) | What changed and why |
|---|---|---|
| `materials` (`code` PK, `label`, `rate_per_kg`) | `materials` | Same data. `code` became a unique-indexed field (the `_id` is an ObjectId); `rate_per_kg` is `ratePerKg`; `sortOrder` keeps the display order. |
| `slots` + `slot_materials` | `slots` | The join table became an **embedded array** `materials: ['paper','glass']`. A slot is always read together with its materials, so one document answers "which slots accept glass?" with `{ materials: 'glass' }` and no JOIN. |
| `pickup_requests` + `request_materials` | `pickuprequests` | Same embedding: `materials: [...]`. Added the owner reference `user`, a `status`, an embedded `statusHistory` array and a few denormalised slot fields (see below). |
| *(none: the PHP session kept a random `owner_token`)* | `users` | **New.** Real accounts with a bcrypt `passwordHash` and a `role` (`resident` or `coordinator`). Ownership is now `pickuprequests.user`, an ObjectId reference, instead of a token. |

## Field by field

| PHP column | Mongo field | Notes |
|---|---|---|
| `slots.id` INTEGER | `slots._id` ObjectId | |
| `slots.zone`, `day`, `max_kg` | `zone`, `day`, `maxKg` | `day` is an enum of Monday to Saturday. |
| `slots.time_range` | `timeRange` | Validated with a pattern like `09:00–11:00`. |
| `slots.capacity` | `capacity` | 1 to 100. |
| `slots.base_booked` + `COUNT(requests)` computed on every read | `slots.booked` | **Biggest design change.** PHP computed "places taken" as `base_booked + count of requests` inside a `BEGIN IMMEDIATE` transaction. MongoDB (standalone) has no cheap multi-row lock, so `booked` is a stored counter changed only with the atomic `findOneAndUpdate({ booked < capacity }, { $inc: { booked: 1 } })`. Two people can never take the last place (test: "six people racing for the last place"). Seed data starts `booked` at the old `base_booked`. |
| `pickup_requests.id` | `_id` | |
| `owner_token` | `user` (ref to `users`) | Ownership checks compare `request.user` with the logged-in user. |
| `name`, `phone`, `address`, `weight`, `credit`, `notes` | same names | `phone` is stored as `03XXXXXXXXX`; `credit` is still calculated on the server. |
| `slot_id` | `slot` (ref to `slots`) | Plus a **snapshot** of `zone`, `day`, `timeRange` copied at booking time, so lists, filters and aggregations need no `$lookup` and history stays readable. |
| `created_at`, `updated_at` | `createdAt`, `updatedAt` | Mongoose `timestamps`. |
| *(new)* | `status` | `pending`, `confirmed`, `collected`, `rejected`. |
| *(new)* | `statusHistory[]` | Embedded `{ status, at, by, note }` entries: the timeline shown to the resident. |
| *(new)* | `active` | `true` while the status is `pending` or `confirmed` (the request holds a place). Used by the partial unique indexes below. |

## Constraints: SQL to MongoDB

| SQLite | MongoDB |
|---|---|
| `CHECK (capacity > 0)`, `CHECK (weight BETWEEN 1 AND 200)` | Mongoose validators (`min`, `max`, `enum`, `match`) **and** zod schemas on the server (`server/src/validators/schemas.js`). |
| `NOT NULL` | `required: true` |
| `PRIMARY KEY (code)` on materials | unique index on `materials.code` |
| `FOREIGN KEY ... ON DELETE CASCADE` | No foreign keys in MongoDB. The service layer checks references (`Slot.findById`) and **refuses** to delete a slot that has requests (409) instead of cascading, so history is never lost silently. |
| Rule: "one request per phone per slot" | Partial unique index `{ phone, slot }` where `active: true` |
| Rule: "no two pickups on the same day for one phone" | Partial unique index `{ phone, day }` where `active: true` |
| `CREATE INDEX idx_requests_owner` / `idx_requests_slot` | indexes on `user`, `slot`, `{ user, createdAt }`, `{ status, createdAt }`, `zone` |
| `UNIQUE` zone + day + time (implicit) | unique index `{ zone, day, timeRange }` on slots |

The two business rules are checked in the service first (to give a friendly message) **and** enforced by the database indexes, so a race between two simultaneous requests cannot slip through. `npm run inspect` prints the real indexes (see `screenshots/29-mongodb-data.png`).

## Why embed in some places and reference in others

* **Embedded** (`materials[]`, `statusHistory[]`): small, always read with the parent, never queried on their own.
* **Referenced** (`user`, `slot`): users and slots have their own lifecycle and are shared by many requests.
* **Denormalised** (`zone`, `day`, `timeRange` on a request): read far more often than a slot's day or zone changes, and a slot that has active requests is not allowed to change them (409), so the copies cannot go stale.

## Example documents

```jsonc
// slots
{ "zone": "Satellite Town", "day": "Monday", "timeRange": "09:00–11:00",
  "capacity": 8, "booked": 6, "maxKg": 40, "materials": ["paper", "cardboard", "plastic"] }

// pickuprequests
{ "user": ObjectId("…"), "slot": ObjectId("…"), "zone": "Satellite Town", "day": "Monday", "timeRange": "09:00–11:00",
  "name": "Ayesha Khan", "phone": "03001234567", "address": "House 14, Street 6, Saddar",
  "materials": ["paper", "plastic"], "weight": 12, "credit": 600, "notes": "",
  "status": "confirmed", "active": true,
  "statusHistory": [ { "status": "pending", "at": ISODate("…") }, { "status": "confirmed", "at": ISODate("…"), "note": "" } ] }
```
