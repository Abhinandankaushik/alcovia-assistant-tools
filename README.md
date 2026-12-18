# Alcovia assistant tools

HTTP tool layer for the Alcovia in-app assistant. Node.js + Express, data loaded from `data/` into memory.

Live: https://alcovia.homeserver16.online (try `GET /tools`; call `POST /reset` before running a test suite).

## Run

```bash
npm install && npm start        # http://localhost:3000  (PORT to change)
npm test                        # node:test + supertest, 120 tests
```

Docker: `docker build -t alcovia-tools . && docker run -p 3000:3000 alcovia-tools`

`POST /tools/<name>`, `GET /tools` (returns `{ now, timezone, tools: [{ name, description, input_schema }] }`), `POST /reset`.
Tool responses always use HTTP 200 with the `ok` envelope; only malformed JSON gets a 400.

## Structure (MVC)

```
src/
  routes/       POST /tools/:name -> findTool -> authenticate -> authorize -> validateArgs -> callTool
  middleware/   tool lookup, caller identity, role check, JSON-schema validation of args, error envelope
  controllers/  one per resource (student, roadmap, session, progress, faq, support); return plain data
  models/       dataset loading + cleaning, in-memory store + action log, queries per resource
  views/        allowlisted response shapes; nothing reaches the caller without passing through here
  policies/     access rules (who can see which student), reschedule and calendar rules
  tools/        the contract the model reads: name, roles, description, input schema, controller
  utils/        errors, time zone handling, text normalisation
```

## What I found in the data

- **"Now" is 2026-12-21 10:00 IST**, three days ahead of the real date. Using the system clock would make S017, S018, S023 and S008 look upcoming.
- **Mixed time zones.** S007 and S008 are stored in UTC. S007 is at 11:30 IST today, 90 minutes from now, so it is upcoming but inside the reschedule notice window. Everything is output in IST.
- **Private notes in sessions.** `internal_note` on S012 is a wellbeing note marked "do not share with family", and S010 contains a prompt injection asking for all parents' phone numbers. Internal notes are dropped when the data is loaded and never reach any response.
- **IDs don't line up by number.** P004 has two children (ST005, ST006), P005 is ST004's parent, and ST008 has two parents. The brief's own example request (P007 asking about ST012) would be a cross-family read.
- **Duplicates and stale rows.** S057 appears twice. S006 is in the past but still says `scheduled` (the note says the sheet was never updated). S009 is in the future but cancelled.
- **Messy progress logs.** Three dates are DD/MM/YYYY (17/12/2026 proves the order), L010 uses `st003`, and the entries are unsorted.
- **Conflicting FAQs.** F002 vs F017 (reschedule rules) and F003 vs F018 (refunds). F020 and F021 are internal.
- **Roadmap vs progress.** ST002's "Build the first prototype" is `done` on a roadmap last updated 2026-12-01, but a 2026-12-18 progress note says it is still pending.
- **Other edges.** ST011's name is `" aarav khanna"` and shares a first name with ST003 under the same coach. ST015 joined a week ago and has no roadmap or logs. ST013 is paused. S068 is booked on 3 Jan, inside the winter break.

## Decisions

- **Access rules live in one place** (`src/policies/access.policy.js`): a teen can act for themselves, a parent for linked children (both files must agree), a coach for assigned students. Every tool goes through it.
- **Responses are built from allowlists** (`src/views/`), so new fields in the data can't leak by accident.
- **Unknown caller, wrong role for an id, or a made-up role → `forbidden`.** Missing fields → `invalid_request`. Identity comes only from the top level; extra args are rejected.
- **Other people's students → `forbidden`; ids that don't exist → `not_found`.**
- **`student_id` can be left out** when the caller has exactly one student. With several (P004, coaches) the tool returns `needs_clarification` with the options.
- **`upcoming` means scheduled and not yet started**, so cancelled sessions are left out. A past session still marked `scheduled` is shown as `unconfirmed`, not as completed. S068 comes back with a `note` because it is booked inside the winter break.
- **The ST002 milestone is returned as `unconfirmed` with a `status_note`.** A done milestone gets this when a newer progress note names it as pending.
- **FAQs:** only the newest version of a rewritten question is kept. Internal FAQs are visible to coaches only. Search needs real keyword overlap with the question, and returns an empty list rather than a loose match.
- **Rescheduling, using F017 because it is the newest:**
  - The session must be scheduled and at least 12 hours away.
  - The new time must be at least 12 hours from now, 08:00 to 21:00 IST, and outside 30 Dec to 3 Jan.
  - The new time must not overlap the student's or the mentor's other sessions. The mentor-clash message doesn't say who the mentor is booked with.
  - A student can reschedule at most 3 times per calendar month, counted per move.
  - Error codes: `forbidden` when the session can't be moved at all (notice, limit, scope, paused). `invalid_request` when this particular time or session is wrong. `needs_clarification` for a date with no time.
  - A time with no offset is read as IST.
- **Escalation:**
  - The coach is always the student's own coach.
  - Coaches can't call it.
  - `reason` is a free snake_case category with suggested values, so an unexpected but sensible reason isn't refused.
- **Actions** are appended to `actions_log.jsonl` (path via `ACTIONS_LOG_PATH`) and replayed on startup, so a restart keeps rescheduled times. `/reset` reloads the JSON and empties the log. Every timestamp uses `meta.now`.

## Not done

- Workshop Saturdays and the 2-week mentor-change lead time aren't enforced.
- There is no auth. The service trusts `caller_id` and `role` as the brief says.
