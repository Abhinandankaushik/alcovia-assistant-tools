import { logFeedback } from '../controllers/support.controller.js';
import { studentIdArg } from './args.js';

export const logFeedbackTool = {
  name: 'log_feedback',
  roles: ['teen', 'parent', 'coach'],
  description:
    'Record feedback or a complaint about the programme (a session, a workshop, a mentor, the app) for the ' +
    'student it concerns. Use the user\'s own words in text. It only records the feedback; nobody is notified ' +
    'and nothing is changed. If the user needs someone to act on it, use escalate_to_coach instead or as well. ' +
    'Returns feedback_id and student_id. Errors: forbidden if the caller may not act for this student, ' +
    'invalid_request for empty text.',
  inputSchema: {
    type: 'object',
    properties: {
      student_id: studentIdArg,
      text: {
        type: 'string',
        minLength: 1,
        maxLength: 2000,
        description: 'The feedback, ideally in the user\'s own words.',
      },
    },
    required: ['text'],
    additionalProperties: false,
  },
  handler: logFeedback,
};
