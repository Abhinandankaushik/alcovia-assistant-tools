import { HOUR_MS, istDay, istMinutesOfDay } from './time.js';

// Notice and monthly limit follow F017 (2026-09-01), which replaced F002. Winter break is F016.
export const RESCHEDULE = {
  minNoticeMs: 12 * HOUR_MS,
  maxPerStudentPerMonth: 3,
  earliestStartMinutes: 8 * 60,
  latestEndMinutes: 21 * 60,
};

export function inWinterBreak(date) {
  const monthDay = istDay(date).slice(5);
  return monthDay >= '12-30' || monthDay <= '01-03';
}

export function withinSessionHours(start, durationMin) {
  const startMinutes = istMinutesOfDay(start);
  return startMinutes >= RESCHEDULE.earliestStartMinutes && startMinutes + durationMin <= RESCHEDULE.latestEndMinutes;
}
