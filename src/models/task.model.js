export function createTask(store, caller, { studentId, coachId, reason, summary }) {
  const task = {
    task_id: store.nextId('escalate_to_coach', 'T'),
    student_id: studentId,
    coach_id: coachId,
    reason,
    summary,
  };
  store.record('escalate_to_coach', caller, task);
  return task;
}
