export function progressOf(data, studentId, { from, to } = {}) {
  return data.progress.filter(
    (entry) => entry.student_id === studentId && (!from || entry.date >= from) && (!to || entry.date <= to),
  );
}
