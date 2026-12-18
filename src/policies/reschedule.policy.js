import { findClash, hasStarted, reschedulesThisMonth } from '../models/session.model.js';
import { forbidden, invalidRequest } from '../utils/errors.js';
import { formatHours, HOUR_MS, toIST } from '../utils/time.js';
import { inWinterBreak, withinSessionHours } from './calendar.policy.js';

// F017 (2026-09-01) replaced F002: 12 hours' notice, 3 reschedules a month per student.
export const RESCHEDULE_RULES = {
  minNoticeMs: 12 * HOUR_MS,
  maxPerStudentPerMonth: 3,
};

export function assertSessionMovable(store, session, student) {
  const { now } = store.data;
  const id = session.session_id;
  if (student.status !== 'active') {
    throw forbidden(`${student.name}'s programme is ${student.status}, so sessions cannot be moved. Suggest escalate_to_coach.`);
  }
  if (session.status === 'cancelled') {
    throw invalidRequest(`Session ${id} was cancelled, so there is nothing to move. A new session has to be booked by the coach.`);
  }
  if (session.status !== 'scheduled' || hasStarted(session, now)) {
    throw invalidRequest(`Session ${id} was at ${toIST(session.start)} and that time has passed. Only upcoming sessions can be moved.`);
  }
  const notice = session.start - now;
  if (notice < RESCHEDULE_RULES.minNoticeMs) {
    throw forbidden(
      `Session ${id} starts in ${formatHours(notice)} (${toIST(session.start)}). Sessions can only be moved with at ` +
        "least 12 hours' notice, so it cannot be changed here. Suggest contacting the coach.",
    );
  }
  const used = reschedulesThisMonth(store, student.student_id);
  if (used >= RESCHEDULE_RULES.maxPerStudentPerMonth) {
    throw forbidden(
      `${student.name} has already rescheduled ${used} sessions this month and the limit is ` +
        `${RESCHEDULE_RULES.maxPerStudentPerMonth}. Nothing was changed. Suggest contacting the coach.`,
    );
  }
}

export function assertSlotAllowed(data, session, newStart) {
  if (newStart.getTime() === session.start.getTime()) {
    throw invalidRequest(`Session ${session.session_id} is already at ${toIST(newStart)}. Nothing to change.`);
  }
  if (newStart - data.now < RESCHEDULE_RULES.minNoticeMs) {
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
  const clash = findClash(data, session, newStart);
  if (clash?.student_id === session.student_id) {
    throw invalidRequest(`That time overlaps the student's other session ${clash.session_id} at ${toIST(clash.start)}. Ask for another time.`);
  }
  if (clash) {
    throw invalidRequest(`The mentor, ${session.mentor_name}, is already booked at that time. Ask for another time.`);
  }
}
