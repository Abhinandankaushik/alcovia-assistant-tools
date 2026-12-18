import { normalizeText } from '../dataset.js';
import { invalidRequest } from '../errors.js';
import { studentView } from '../views.js';

function matchesName(fullName, query) {
  const nameTokens = normalizeText(fullName).split(' ');
  return normalizeText(query)
    .split(' ')
    .every((part) => nameTokens.some((token) => token.startsWith(part)));
}

export const listStudents = {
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
  handler({ data, caller }, { name }) {
    if (name !== undefined && !normalizeText(name)) throw invalidRequest('name must not be blank.');
    const students = caller.studentIds
      .map((id) => data.studentsById.get(id))
      .filter((student) => name === undefined || matchesName(student.name, name))
      .map(studentView);
    return { students };
  },
};
