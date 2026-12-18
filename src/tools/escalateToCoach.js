import { resolveStudent } from '../access.js';
import { invalidRequest, notFound } from '../errors.js';
import { studentIdArg } from './args.js';

const REASON_FORMAT = /^[a-z][a-z0-9_]{1,49}$/;

function normalizeReason(raw) {
  const reason = raw.trim().toLowerCase().replace(/[\s-]+/g, '_');
  if (!REASON_FORMAT.test(reason)) {
    throw invalidRequest('reason must be a short category such as "mentor_change" or "wellbeing_concern".');
  }
  return reason;
}

export const escalateToCoach = {
  name: 'escalate_to_coach',
  roles: ['teen', 'parent'],
  description:
    "Create a task for the student's own coach when a teen or parent needs a human: a mentor change, a " +
    'schedule problem the tools cannot fix, a concern about progress or wellbeing, a complaint that needs ' +
    'follow-up, or anything outside these tools. The coach is looked up from the student; you cannot choose ' +
    'another one. Write summary so the coach can act without reading the chat: who asked, what they want, and ' +
    'any preferences. Only call it once per request, after the user agrees. Returns task_id, student_id, ' +
    'coach_id and reason. Coaches cannot call this tool. Errors: forbidden if the caller may not act for this ' +
    'student, invalid_request for an empty summary or a malformed reason.',
  inputSchema: {
    type: 'object',
    properties: {
      student_id: studentIdArg,
      reason: {
        type: 'string',
        maxLength: 50,
        description:
          'Short snake_case category, e.g. mentor_change, schedule_issue, progress_concern, wellbeing_concern, ' +
          'complaint, billing_question, pause_request, other.',
      },
      summary: {
        type: 'string',
        minLength: 1,
        maxLength: 2000,
        description: 'What the coach needs to know and do, in a few sentences.',
      },
    },
    required: ['reason', 'summary'],
    additionalProperties: false,
  },
  handler({ store, data, caller }, args) {
    const student = resolveStudent(data, caller, args.student_id);
    const reason = normalizeReason(args.reason);
    const summary = args.summary.trim();
    if (!summary) throw invalidRequest('summary must not be blank.');

    const coach = data.coachesById.get(student.coach_id);
    if (!coach) throw notFound(`${student.name} has no coach assigned, so there is no one to escalate to.`);

    const taskId = store.createTask(caller, { studentId: student.student_id, coachId: coach.coach_id, reason, summary });
    return { task: { task_id: taskId, student_id: student.student_id, coach_id: coach.coach_id, reason } };
  },
};
