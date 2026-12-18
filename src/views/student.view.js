export function studentView(student) {
  return {
    student_id: student.student_id,
    name: student.name,
    grade: student.grade,
    coach_id: student.coach_id,
    status: student.status,
  };
}
