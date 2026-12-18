import { bookingNote, displayStatus } from '../models/session.model.js';
import { toIST } from '../utils/time.js';

export function sessionView(session, now) {
  const view = {
    session_id: session.session_id,
    student_id: session.student_id,
    type: session.type,
    mentor_name: session.mentor_name,
    start: toIST(session.start),
    duration_min: session.duration_min,
    status: displayStatus(session, now),
    summary: session.summary_for_family,
  };
  const note = bookingNote(session, now);
  return note ? { ...view, note } : view;
}
