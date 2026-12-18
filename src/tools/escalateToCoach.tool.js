import { escalateToCoach } from '../controllers/support.controller.js';
import { studentIdArg } from './args.js';

export const escalateToCoachTool = {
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
  handler: escalateToCoach,
};
