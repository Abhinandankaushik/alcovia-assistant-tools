const IST_OFFSET_MINUTES = 330;
const MINUTE_MS = 60 * 1000;
export const HOUR_MS = 60 * MINUTE_MS;

const ISO_DAY = /^(\d{4})-(\d{2})-(\d{2})$/;
const DMY_DAY = /^(\d{2})\/(\d{2})\/(\d{4})$/;
const DATE_TIME =
  /^(\d{4})-(\d{2})-(\d{2})[T ](\d{2}):(\d{2})(?::(\d{2})(?:\.\d{1,3})?)?(Z|[+-]\d{2}:\d{2})?$/;

function isCalendarDate(year, month, day) {
  if (month < 1 || month > 12 || day < 1) return false;
  return day <= new Date(Date.UTC(year, month, 0)).getUTCDate();
}

export function parseDay(value) {
  const match = ISO_DAY.exec(String(value).trim());
  if (!match) return null;
  const [, year, month, day] = match.map(Number);
  return isCalendarDate(year, month, day) ? `${match[1]}-${match[2]}-${match[3]}` : null;
}

export function normalizeLogDate(value) {
  const text = String(value).trim();
  const iso = parseDay(text);
  if (iso) return iso;
  const match = DMY_DAY.exec(text);
  if (!match) return null;
  const [, day, month, year] = match;
  return parseDay(`${year}-${month}-${day}`);
}

function zoneOffsetMinutes(zone) {
  if (zone === 'Z') return 0;
  const sign = zone[0] === '-' ? -1 : 1;
  const [hours, minutes] = zone.slice(1).split(':').map(Number);
  if (hours > 14 || minutes > 59) return null;
  return sign * (hours * 60 + minutes);
}

export function parseDateTime(value) {
  const text = String(value).trim();
  if (parseDay(text)) return { dateOnly: true };
  const match = DATE_TIME.exec(text);
  if (!match) return null;
  const [, year, month, day, hour, minute, second = '00', zone] = match;
  if (!isCalendarDate(+year, +month, +day) || +hour > 23 || +minute > 59 || +second > 59) return null;
  const offset = zoneOffsetMinutes(zone ?? '+05:30');
  if (offset === null) return null;
  const utc = Date.UTC(+year, +month - 1, +day, +hour, +minute, +second) - offset * MINUTE_MS;
  return { date: new Date(utc), hadZone: Boolean(zone) };
}

function shiftToIST(date) {
  return new Date(date.getTime() + IST_OFFSET_MINUTES * MINUTE_MS);
}

export function toIST(date) {
  return shiftToIST(date).toISOString().replace(/\.\d{3}Z$/, '+05:30');
}

export function istDay(date) {
  return toIST(date).slice(0, 10);
}

export function istMinutesOfDay(date) {
  const shifted = shiftToIST(date);
  return shifted.getUTCHours() * 60 + shifted.getUTCMinutes();
}

export function addMinutes(date, minutes) {
  return new Date(date.getTime() + minutes * MINUTE_MS);
}

export function formatHours(ms) {
  const hours = ms / HOUR_MS;
  return hours >= 10 ? `${Math.round(hours)} hours` : `${hours.toFixed(1)} hours`;
}
