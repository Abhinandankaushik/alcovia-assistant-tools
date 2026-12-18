export function createFeedback(store, caller, { studentId, text }) {
  const feedback = {
    feedback_id: store.nextId('log_feedback', 'FB'),
    student_id: studentId,
    text,
  };
  store.record('log_feedback', caller, feedback);
  return feedback;
}
