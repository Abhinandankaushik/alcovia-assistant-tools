import { istDay, istMinutesOfDay } from '../utils/time.js';

export const SESSION_HOURS = {
  earliestStartMinutes: 8 * 60,
  latestEndMinutes: 21 * 60,
};

// F016: no sessions from 30 December to 3 January.
export function inWinterBreak(date) {
  const monthDay = istDay(date).slice(5);
  return monthDay >= '12-30' || monthDay <= '01-03';
}

export function withinSessionHours(start, durationMin) {
  const startMinutes = istMinutesOfDay(start);
  return (
    startMinutes >= SESSION_HOURS.earliestStartMinutes &&
    startMinutes + durationMin <= SESSION_HOURS.latestEndMinutes
  );
}
