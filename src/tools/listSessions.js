import { resolveStudent } from '../access.js';
import { hasStarted, isUpcoming, sessionsOf } from '../sessions.js';
import { sessionView } from '../views.js';
import { studentIdArg } from './args.js';

export const listSessions = {
  name: 'list_sessions',
  roles: ['teen', 'parent', 'coach'],
  description:
    "List a student's mentor sessions, earliest first. Use status \"upcoming\" for \"when is my next session?\" " +
    '(only sessions still scheduled and not yet started; cancelled ones are left out), "past" for sessions that ' +
    'have already started or happened, or leave status out for everything. start is ISO 8601 in IST (+05:30). ' +
    'status is scheduled, completed, cancelled, or unconfirmed (the time has passed but nobody recorded whether ' +
    'it happened; do not say it took place). summary is the note written for the family, or null. A note field ' +
    'appears when a booking looks wrong (e.g. inside the winter break); pass that caveat on. Use the ' +
    'session_id with reschedule_session. Errors: forbidden if the caller may not see this student.',
  inputSchema: {
    type: 'object',
    properties: {
      student_id: studentIdArg,
      status: {
        type: 'string',
        enum: ['upcoming', 'past'],
        description: 'Optional. "upcoming" or "past"; leave out to get all sessions.',
      },
    },
    additionalProperties: false,
  },
  handler({ data, caller }, args) {
    const student = resolveStudent(data, caller, args.student_id);
    let sessions = sessionsOf(data, student.student_id);
    if (args.status === 'upcoming') sessions = sessions.filter((s) => isUpcoming(s, data.now));
    if (args.status === 'past') sessions = sessions.filter((s) => hasStarted(s, data.now));
    return { sessions: sessions.map((s) => sessionView(s, data.now)) };
  },
};
