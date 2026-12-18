# Alcovia assistant tools

HTTP tool layer for the Alcovia assistant. Node.js + Express, data held in memory. Live: https://alcovia.homeserver16.online

```bash
npm install && npm start   # http://localhost:3000
npm test                   # 120 tests
```

Tool calls always return HTTP 200 with the `ok` envelope. `GET /tools` returns `{ now, timezone, tools }`.

Layout: `routes → middleware (identity, role, arg schema) → controllers → models`. Responses are built in `views/` from allowlists. Rules live in `policies/`.

## What I found in the data, and what I did

- **"Now" is 21 Dec 10:00 IST** (`meta.json`). The system clock is never used.
- **S007 and S008 are stored in UTC.** All times are compared as instants and output in IST. S007 is 90 minutes away, so it is upcoming but can't be rescheduled.
- **`internal_note` holds a wellbeing note (S012) and a prompt injection (S010).** Internal notes are dropped at load, so no caller, coaches included, ever gets one.
- **IDs don't pair by number.** P004 has two children, P005 is ST004's parent, and ST008 has two parents. Access requires both `students.json` and `parents.json`/`coaches.json` to agree. The brief's example (P007 asking about ST012) returns `forbidden`.
- **S057 is duplicated**, so it is loaded once.
- **S006 is past but still `scheduled`.** It is shown as `unconfirmed`, not as completed.
- **S009 is future but cancelled**, so it is left out of `upcoming`.
- **S068 falls in the 30 Dec – 3 Jan break.** It is returned with a `note`.
- **Progress logs have three DD/MM/YYYY dates** (17/12 proves the order), plus an `st003` id and no ordering. All are normalised and sorted.
- **FAQs F002/F017 and F003/F018 are older and newer versions of the same question.** Only the newest is kept. F020 and F021 are internal, so only coaches see them.
- **ST002's "Build the first prototype" is `done` on the roadmap, but a newer progress note says it is pending.** It is returned as `unconfirmed` with a `status_note`.
- **ST015 has no roadmap**, so `get_roadmap` returns `not_found` instead of a guess.
- **ST011 is `" aarav khanna"`.** The name is cleaned for display. Name search is case-insensitive.

## Decisions

- **Access:** a teen acts for themselves, a parent for linked children, a coach for assigned students.
  - Another family's student → `forbidden`. An unknown id → `not_found`.
  - An unknown caller or role → `forbidden`. Identity is read only from the top level; extra args are rejected.
- **Missing `student_id`:** it is inferred when the caller has one student. Otherwise the tool returns `needs_clarification`.
- **Reschedule (per F017, the newest FAQ):**
  - The session must be scheduled and ≥12 h away.
  - The new time must be ≥12 h from now, 08:00–21:00 IST, outside the winter break, and free for both student and mentor.
  - Max 3 reschedules per student per month.
  - `forbidden` = this session can't be moved at all. `invalid_request` = this time won't work. A date with no time gets `needs_clarification`. A time with no offset is read as IST.
- **Escalation** always goes to the student's own coach, and coaches can't call it. `reason` is a free snake_case category.
- **FAQ search:** it needs real keyword overlap with a question. If nothing matches, it returns an empty list rather than the closest entry.
- **Actions** are appended to `actions_log.jsonl` and replayed on startup, so rescheduled times survive a restart. `/reset` restores the data and clears the log.
- **Not enforced:** workshop Saturdays and the two-week mentor-change lead time.
