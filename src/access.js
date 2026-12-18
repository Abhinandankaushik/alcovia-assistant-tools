import { forbidden, invalidRequest, needsClarification, notFound } from './errors.js';
import { normalizeId } from './dataset.js';

export const ROLES = ['teen', 'parent', 'coach'];

function linkedStudentIds(data, role, callerId) {
  if (role === 'teen') return [callerId];
  if (role === 'parent') {
    const parent = data.parentsById.get(callerId);
    return data.students
      .filter((s) => s.parent_ids.includes(callerId) && parent.student_ids.includes(s.student_id))
      .map((s) => s.student_id);
  }
  const coach = data.coachesById.get(callerId);
  return data.students
    .filter((s) => s.coach_id === callerId && coach.student_ids.includes(s.student_id))
    .map((s) => s.student_id);
}

function findPerson(data, role, callerId) {
  if (role === 'teen') return data.studentsById.get(callerId);
  if (role === 'parent') return data.parentsById.get(callerId);
  return data.coachesById.get(callerId);
}

export function resolveCaller(data, body) {
  const { caller_id: rawId, role: rawRole } = body;
  if (typeof rawId !== 'string' || !rawId.trim()) throw invalidRequest('caller_id is required.');
  if (typeof rawRole !== 'string' || !rawRole.trim()) throw invalidRequest('role is required.');

  const role = rawRole.trim().toLowerCase();
  const id = normalizeId(rawId);
  if (!ROLES.includes(role)) {
    throw forbidden(`Role "${rawRole}" is not recognised. Only teen, parent and coach callers can use these tools.`);
  }
  if (!findPerson(data, role, id)) {
    throw forbidden(`Caller ${id} is not a known ${role}. The identity could not be verified, so nothing can be shared.`);
  }
  return { id, role, studentIds: linkedStudentIds(data, role, id) };
}

export function assertRoleAllowed(tool, caller) {
  if (!tool.roles.includes(caller.role)) {
    throw forbidden(`A ${caller.role} cannot use ${tool.name}. Allowed roles: ${tool.roles.join(', ')}.`);
  }
}

export function requireStudentAccess(data, caller, studentId) {
  const student = data.studentsById.get(studentId);
  if (!student) {
    throw notFound(`No student with id ${studentId}. Use list_students to see the students this caller can act for.`);
  }
  if (!caller.studentIds.includes(studentId)) {
    throw forbidden(
      `Caller ${caller.id} (${caller.role}) cannot access student ${studentId}. ` +
        'Tell the user this information is not available to them; do not retry with other ids.',
    );
  }
  return student;
}

export function resolveStudent(data, caller, studentId) {
  if (studentId) return requireStudentAccess(data, caller, studentId);
  if (caller.studentIds.length === 1) return data.studentsById.get(caller.studentIds[0]);
  if (caller.studentIds.length === 0) {
    throw forbidden(`Caller ${caller.id} is not linked to any student.`);
  }
  const options = caller.studentIds
    .map((id) => `${data.studentsById.get(id).name} (${id})`)
    .join(', ');
  throw needsClarification(
    `student_id is required because this caller can act for more than one student: ${options}. ` +
      'Ask the user which student they mean, then call again with that student_id.',
  );
}
