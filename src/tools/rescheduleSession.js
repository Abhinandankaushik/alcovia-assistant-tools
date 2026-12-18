import { requireStudentAccess } from '../access.js';
import { forbidden, invalidRequest, needsClarification, notFound } from '../errors.js';
import { inWinterBreak, RESCHEDULE, withinSessionHours } from '../policy.js';
import { hasStarted } from '../sessions.js';
import { addMinutes, formatHours, parseDateTime, toIST } from '../time.js';
import { sessionView } from '../views.js';

function overlaps(startA, durationA, startB, durationB) {
  return startA < addMinutes(startB, durationB) && startB < addMinutes(startA, durationA);
}

function assertMovable(store, data, session, student) {
  const id = session.session_id;
  if (student.status !== 'active') {
    throw forbidden(`${student.name}'s programme is ${student.status}, so sessions cannot be moved. Suggest escalate_to_coach.`);
  }
  if (session.status === 'cancelled') {
    throw invalidRequest(`Session ${id} was cancelled, so there is nothing to move. A new session has to be booked by the coach.`);
  }
  if (session.status !== 'scheduled' || hasStarted(session, data.now)) {
    throw invalidRequest(`Session ${id} was at ${toIST(session.start)} and that time has passed. Only upcoming sessions can be moved.`);
  }
  const notice = session.start - data.now;
  if (notice < RESCHEDULE.minNoticeMs) {
    throw forbidden(
      `Session ${id} starts in ${formatHours(notice)} (${toIST(session.start)}). Sessions can only be moved with at ` +
        "least 12 hours' notice, so it cannot be changed here. Suggest contacting the coach.",
    );
  }
  const used = store.reschedulesThisMonth(student.student_id);
  if (used >= RESCHEDULE.maxPerStudentPerMonth) {
    throw forbidden(
      `${student.name} has already rescheduled ${used} sessions this month and the limit is ` +
        `${RESCHEDULE.maxPerStudentPerMonth}. Nothing was changed. Suggest contacting the coach.`,
    );
  }
}

function readNewStart(value) {
  const parsed = parseDateTime(value);
  if (!parsed) {
    throw invalidRequest(`new_datetime "${value}" is not a date and time. Use ISO 8601, e.g. 2026-12-28T17:30:00+05:30.`);
  }
  if (parsed.dateOnly) {
    throw needsClarification(`new_datetime "${value}" has no time. Ask the user what time they want on that day.`);
  }
  return parsed.date;
}

function assertSlotFree(data, session, newStart) {
  if (newStart.getTime() === session.start.getTime()) {
    throw invalidRequest(`Session ${session.session_id} is already at ${toIST(newStart)}. Nothing to change.`);
  }
  if (newStart - data.now < RESCHEDULE.minNoticeMs) {
    throw invalidRequest(
      `${toIST(newStart)} is in the past or less than 12 hours from now (${toIST(data.now)}). Ask for a later time.`,
    );
  }
  if (inWinterBreak(newStart)) {
    throw invalidRequest('There are no sessions from 30 December to 3 January (winter break). Ask for another date.');
  }
  if (!withinSessionHours(newStart, session.duration_min)) {
    throw invalidRequest(
      `${toIST(newStart)} is outside session hours (08:00 to 21:00 IST). If the user gave a time in another ` +
        'time zone, convert it to IST; otherwise ask for a time within those hours.',
    );
  }
  const clash = data.sessions.find(
    (other) =>
      other !== session &&
      other.status === 'scheduled' &&
      (other.student_id === session.student_id || other.mentor_id === session.mentor_id) &&
      overlaps(newStart, session.duration_min, other.start, other.duration_min),
  );
  if (clash?.student_id === session.student_id) {
    throw invalidRequest(`That time overlaps the student's other session ${clash.session_id} at ${toIST(clash.start)}. Ask for another time.`);
  }
  if (clash) {
    throw invalidRequest(`The mentor, ${session.mentor_name}, is already booked at that time. Ask for another time.`);
  }
}

export const rescheduleSession = {
  name: 'reschedule_session',
  roles: ['teen', 'parent', 'coach'],
  description:
    'Move one upcoming session to a new start time. This changes a real family\'s calendar, so only call it ' +
    'after the user has clearly asked for the change and confirmed the exact new date and time. Get session_id ' +
    'from list_sessions. new_datetime is ISO 8601; without an offset it is read as IST. Rules: the session must ' +
    "be scheduled and at least 12 hours away, the new time must be at least 12 hours from now, between 08:00 " +
    'and 21:00 IST, outside the 30 Dec to 3 Jan winter break, and free for both the student and the mentor; ' +
    'each student can reschedule at most 3 times a month. Returns the updated session. Errors: forbidden means ' +
    'this session cannot be moved at all (not your student, under 12 hours\' notice, monthly limit reached, ' +
    'paused programme) so do not try other times; invalid_request means this particular time or session is not ' +
    'possible, read the message and ask the user; needs_clarification means the user must give more detail.',
  inputSchema: {
    type: 'object',
    properties: {
      session_id: {
        type: 'string',
        pattern: '^S\\d+$',
        description: 'Session id such as "S005", from list_sessions.',
      },
      new_datetime: {
        type: 'string',
        maxLength: 40,
        description: 'New start time, e.g. "2026-12-28T17:30:00+05:30". Must include a time, not just a date.',
      },
    },
    required: ['session_id', 'new_datetime'],
    additionalProperties: false,
  },
  handler({ store, data, caller }, { session_id: sessionId, new_datetime: newDatetime }) {
    const session = data.sessions.find((s) => s.session_id === sessionId);
    if (!session) throw notFound(`No session ${sessionId}. Use list_sessions to find the right session_id.`);
    const student = requireStudentAccess(data, caller, session.student_id);

    assertMovable(store, data, session, student);
    const newStart = readNewStart(newDatetime);
    assertSlotFree(data, session, newStart);

    store.rescheduleSession(caller, session, newStart);
    return { session: sessionView(session, data.now) };
  },
};
