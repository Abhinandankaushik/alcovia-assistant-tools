import { requireStudentAccess, resolveStudent } from '../policies/access.policy.js';
import { assertSessionMovable, assertSlotAllowed } from '../policies/reschedule.policy.js';
import { findSession, moveSession, sessionsOf } from '../models/session.model.js';
import { invalidRequest, needsClarification, notFound } from '../utils/errors.js';
import { parseDateTime } from '../utils/time.js';
import { sessionView } from '../views/session.view.js';

function parseNewStart(value) {
  const parsed = parseDateTime(value);
  if (!parsed) {
    throw invalidRequest(`new_datetime "${value}" is not a date and time. Use ISO 8601, e.g. 2026-12-28T17:30:00+05:30.`);
  }
  if (parsed.dateOnly) {
    throw needsClarification(`new_datetime "${value}" has no time. Ask the user what time they want on that day.`);
  }
  return parsed.date;
}

export function listSessions({ data, caller }, args) {
  const student = resolveStudent(data, caller, args.student_id);
  const sessions = sessionsOf(data, student.student_id, args.status);
  return { sessions: sessions.map((s) => sessionView(s, data.now)) };
}

export function rescheduleSession({ store, data, caller }, { session_id: sessionId, new_datetime: newDatetime }) {
  const session = findSession(data, sessionId);
  if (!session) throw notFound(`No session ${sessionId}. Use list_sessions to find the right session_id.`);
  const student = requireStudentAccess(data, caller, session.student_id);

  assertSessionMovable(store, session, student);
  const newStart = parseNewStart(newDatetime);
  assertSlotAllowed(data, session, newStart);

  moveSession(store, caller, session, newStart);
  return { session: sessionView(session, data.now) };
}
