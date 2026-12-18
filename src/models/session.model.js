import { inWinterBreak } from '../policies/calendar.policy.js';
import { addMinutes, toIST } from '../utils/time.js';

export function findSession(data, sessionId) {
  return data.sessions.find((s) => s.session_id === sessionId);
}

export function hasStarted(session, now) {
  return session.start <= now;
}

export function isUpcoming(session, now) {
  return session.status === 'scheduled' && !hasStarted(session, now);
}

export function displayStatus(session, now) {
  return session.status === 'scheduled' && hasStarted(session, now) ? 'unconfirmed' : session.status;
}

export function bookingNote(session, now) {
  if (displayStatus(session, now) !== 'scheduled' || !inWinterBreak(session.start)) return null;
  return 'This falls in the 30 Dec to 3 Jan winter break, when no sessions run. Confirm with the coach before relying on it.';
}

export function sessionsOf(data, studentId, status) {
  return data.sessions
    .filter((s) => s.student_id === studentId)
    .filter((s) => status !== 'upcoming' || isUpcoming(s, data.now))
    .filter((s) => status !== 'past' || hasStarted(s, data.now))
    .sort((a, b) => a.start - b.start || a.session_id.localeCompare(b.session_id));
}

function overlaps(startA, durationA, startB, durationB) {
  return startA < addMinutes(startB, durationB) && startB < addMinutes(startA, durationA);
}

export function findClash(data, session, newStart) {
  return data.sessions.find(
    (other) =>
      other !== session &&
      other.status === 'scheduled' &&
      (other.student_id === session.student_id || other.mentor_id === session.mentor_id) &&
      overlaps(newStart, session.duration_min, other.start, other.duration_min),
  );
}

export function reschedulesThisMonth(store, studentId) {
  const month = toIST(store.data.now).slice(0, 7);
  return store.actions.filter(
    (a) => a.type === 'reschedule_session' && a.student_id === studentId && a.at.startsWith(month),
  ).length;
}

export function moveSession(store, caller, session, newStart) {
  store.record('reschedule_session', caller, {
    session_id: session.session_id,
    student_id: session.student_id,
    previous_start: toIST(session.start),
    new_start: toIST(newStart),
  });
  return session;
}
