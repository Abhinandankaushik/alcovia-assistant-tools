import { listStudents } from '../controllers/student.controller.js';

export const listStudentsTool = {
  name: 'list_students',
  roles: ['teen', 'parent', 'coach'],
  description:
    'List the students this caller is allowed to act for: a teen sees only themselves, a parent sees their own ' +
    'children, a coach sees the students assigned to them. Call this first to turn a name or a phrase like ' +
    '"my son" into the student_id the other tools need. Optional `name` filters by first or last name ' +
    '(case-insensitive, start of a word, e.g. "aar" or "Mehta"). If several students match, ask the user which ' +
    'one they mean. An empty list means no student this caller can access has that name: say so, do not pick ' +
    'someone else. Returns students[] with student_id, name, grade, coach_id and status (active or paused).',
  inputSchema: {
    type: 'object',
    properties: {
      name: {
        type: 'string',
        maxLength: 100,
        description: 'Optional first name, last name or both, e.g. "Anaya" or "aarav khanna".',
      },
    },
    additionalProperties: false,
  },
  handler: listStudents,
};
