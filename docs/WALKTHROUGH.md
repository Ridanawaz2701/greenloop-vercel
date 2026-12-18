# Walkthrough script (about 5 minutes)

Use this order for the demo video or the viva. Every step names the marking criterion it shows.

**Setup:** `npm run seed`, `npm run build`, `npm start`, open http://localhost:5000. Demo password for all accounts: `Demo@12345`.

1. **Public home (React interface, responsive).** Slot cards, live "open places" board, search and filters. Type `glass`, pick a zone, tick "only slots with space". Resize the window or use the phone view: the menu collapses and the cards stack. Show the empty state (search `zzz`).
2. **Protected route.** While logged out click "Request this slot". You land on the login page with a message, and after logging in you return to the request form. *(Authentication.)*
3. **Resident flow, ayesha@greenloop.test.** Fill the request form: the estimate updates live. Submit empty to see the validation messages. Then book Bahria Town Phase 4 on Monday with phone `0300-1234567`: the **server** rejects it with a time clash (Ayesha already has a Monday pickup). Book Wednesday instead: success toast, card appears as *Pending*. *(Express validation, HTTP 422, rules from Assignments 1 and 2.)*
4. **Edit and cancel.** Edit the pending request (change the weight, the credit changes). Cancel one and show the place returning on the home page.
5. **Authorization.** While logged in as the resident open `/coordinator`: a 403 page. In a terminal run `curl -i localhost:5000/api/stats/summary` (401) and show the matching tests in `screenshots/27-tests-api.png`. *(Roles, ownership, 401 vs 403.)*
6. **Coordinator flow, coordinator@greenloop.test.** Dashboard: counts, material volume and places per zone (MongoDB aggregation). Filter to *Pending*, confirm Ayesha's request, reject another with a note, mark a confirmed one collected. Log back in as the resident: the status and note are visible. *(New feature, MongoDB persistence.)*
7. **Manage slots.** Add a slot, try invalid values (422 per field), try to delete a slot that has requests (409 message).
8. **Database and API.** `npm run inspect` shows the collections, the unique and partial unique indexes and a bcrypt-hashed password. Open `/api/docs` for the documented endpoints.
9. **Tests.** `npm test`: 57 API tests (including unauthorized operations and a race for the last place) and 19 client tests.
10. **GitHub.** Show the three stage folders (`assignment-1-static`, `assignment-2-php`, `client`/`server`), the tags `assignment-1`, `assignment-2`, `assignment-3`, the README and the live Assignment 1 link.

## Questions you should be ready for

* *Why a counter on the slot instead of counting requests?* Atomic `$inc` with a `booked < capacity` filter: the database decides who gets the last place. See `reservePlace` in `server/src/services/slots.js`.
* *Why JWT in a cookie, not localStorage?* JavaScript cannot read an httpOnly cookie, so an XSS bug cannot steal the session; SameSite plus the origin and content-type checks handle CSRF.
* *Why can residents not register as coordinators?* The register schema strips `role`; the controller always creates `resident`. Covered by a test.
* *What happens if two coordinators click at once?* The status change is a conditional update on the current status; the second gets a 409.
