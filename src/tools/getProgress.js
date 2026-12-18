import { resolveStudent } from '../access.js';
import { invalidRequest } from '../errors.js';
import { parseDay } from '../time.js';
import { progressView } from '../views.js';
import { dayArg, studentIdArg } from './args.js';

function readDay(args, key) {
  if (args[key] === undefined) return undefined;
  const day = parseDay(args[key]);
  if (!day) throw invalidRequest(`"${key}" must be a real date in YYYY-MM-DD format, got "${args[key]}".`);
  return day;
}

export const getProgress = {
  name: 'get_progress',
  roles: ['teen', 'parent', 'coach'],
  description:
    "Get a student's progress log: short dated notes the coach writes after check-ins, earliest first. Use it " +
    'for "how is my child doing?" or "what happened last month?". from and to are optional, inclusive, and ' +
    'YYYY-MM-DD; leave both out for the whole history. An empty entries list means nothing was logged in that ' +
    'range: say so rather than guessing. Errors: invalid_request for a bad date or from after to, forbidden if ' +
    'the caller may not see this student.',
  inputSchema: {
    type: 'object',
    properties: {
      student_id: studentIdArg,
      from: dayArg('Optional first day to include, YYYY-MM-DD.'),
      to: dayArg('Optional last day to include, YYYY-MM-DD.'),
    },
    additionalProperties: false,
  },
  handler({ data, caller }, args) {
    const student = resolveStudent(data, caller, args.student_id);
    const from = readDay(args, 'from');
    const to = readDay(args, 'to');
    if (from && to && from > to) throw invalidRequest(`"from" (${from}) is after "to" (${to}).`);

    const entries = data.progress.filter(
      (entry) =>
        entry.student_id === student.student_id && (!from || entry.date >= from) && (!to || entry.date <= to),
    );
    return { entries: entries.map(progressView) };
  },
};
