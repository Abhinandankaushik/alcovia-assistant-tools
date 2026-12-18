import { resolveStudent } from '../policies/access.policy.js';
import { progressOf } from '../models/progress.model.js';
import { invalidRequest } from '../utils/errors.js';
import { parseDay } from '../utils/time.js';
import { progressView } from '../views/progress.view.js';

function readDay(args, key) {
  if (args[key] === undefined) return undefined;
  const day = parseDay(args[key]);
  if (!day) throw invalidRequest(`"${key}" must be a real date in YYYY-MM-DD format, got "${args[key]}".`);
  return day;
}

export function getProgress({ data, caller }, args) {
  const student = resolveStudent(data, caller, args.student_id);
  const from = readDay(args, 'from');
  const to = readDay(args, 'to');
  if (from && to && from > to) throw invalidRequest(`"from" (${from}) is after "to" (${to}).`);
  return { entries: progressOf(data, student.student_id, { from, to }).map(progressView) };
}
