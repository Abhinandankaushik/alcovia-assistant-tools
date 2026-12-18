import { rescheduleSession } from '../controllers/session.controller.js';

export const rescheduleSessionTool = {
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
  handler: rescheduleSession,
};
