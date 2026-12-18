import { getProgress } from '../controllers/progress.controller.js';
import { dayArg, studentIdArg } from './args.js';

export const getProgressTool = {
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
  handler: getProgress,
};
