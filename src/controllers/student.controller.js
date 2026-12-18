import { matchesName } from '../models/student.model.js';
import { invalidRequest } from '../utils/errors.js';
import { normalizeText } from '../utils/text.js';
import { studentView } from '../views/student.view.js';

export function listStudents({ data, caller }, { name }) {
  if (name !== undefined && !normalizeText(name)) throw invalidRequest('name must not be blank.');
  const students = caller.studentIds
    .map((id) => data.studentsById.get(id))
    .filter((student) => name === undefined || matchesName(student, name));
  return { students: students.map(studentView) };
}
