export function taskView(task) {
  return { task_id: task.task_id, student_id: task.student_id, coach_id: task.coach_id, reason: task.reason };
}
