import { normalizeText } from '../utils/text.js';

export function findStudent(data, studentId) {
  return data.studentsById.get(studentId);
}

export function findPerson(data, role, id) {
  if (role === 'teen') return data.studentsById.get(id);
  if (role === 'parent') return data.parentsById.get(id);
  if (role === 'coach') return data.coachesById.get(id);
  return undefined;
}

export function childrenOf(data, parentId) {
  const parent = data.parentsById.get(parentId);
  return data.students.filter((s) => s.parent_ids.includes(parentId) && parent.student_ids.includes(s.student_id));
}

export function studentsCoachedBy(data, coachId) {
  const coach = data.coachesById.get(coachId);
  return data.students.filter((s) => s.coach_id === coachId && coach.student_ids.includes(s.student_id));
}

export function coachOf(data, student) {
  return data.coachesById.get(student.coach_id);
}

export function matchesName(student, query) {
  const nameTokens = normalizeText(student.name).split(' ');
  return normalizeText(query)
    .split(' ')
    .every((part) => nameTokens.some((token) => token.startsWith(part)));
}
