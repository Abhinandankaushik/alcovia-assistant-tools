export function isUpcoming(session, now) {
  return session.status === 'scheduled' && session.start > now;
}

export function hasStarted(session, now) {
  return session.start <= now;
}

export function displayStatus(session, now) {
  return session.status === 'scheduled' && hasStarted(session, now) ? 'unconfirmed' : session.status;
}

export function sessionsOf(data, studentId) {
  return data.sessions
    .filter((session) => session.student_id === studentId)
    .sort((a, b) => a.start - b.start || a.session_id.localeCompare(b.session_id));
}
