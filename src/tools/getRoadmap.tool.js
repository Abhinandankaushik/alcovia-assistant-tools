import { getRoadmap } from '../controllers/roadmap.controller.js';
import { studentIdArg } from './args.js';

export const getRoadmapTool = {
  name: 'get_roadmap',
  roles: ['teen', 'parent', 'coach'],
  description:
    "Get a student's roadmap: their goals for the year and each goal's milestones with status and due date " +
    '(YYYY-MM-DD). Use it for "what\'s left on the roadmap?", "is X done?" or "what is due next?". Milestone ' +
    'status is done, in_progress, not_started, or unconfirmed. unconfirmed means the records disagree (for ' +
    'example the roadmap says done but a newer progress note says it is still pending); read status_note and do ' +
    'not tell the user it is finished. updated_at is when the roadmap was last edited. Errors: not_found if the ' +
    'student has no roadmap yet (do not invent one), forbidden if the caller may not see this student.',
  inputSchema: {
    type: 'object',
    properties: { student_id: studentIdArg },
    additionalProperties: false,
  },
  handler: getRoadmap,
};
