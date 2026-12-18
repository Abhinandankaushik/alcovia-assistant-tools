const STILL_OPEN = /\b(still pending|pending|not submitted|not done|not finished|not complete|incomplete)\b/i;

export function findRoadmap(data, studentId) {
  return data.roadmapsByStudent.get(studentId);
}

export function findStatusConflicts(roadmap, progressEntries) {
  const conflicts = new Map();
  const newerNotes = progressEntries.filter(
    (entry) => entry.date > roadmap.updated_at && STILL_OPEN.test(entry.text),
  );
  for (const goal of roadmap.goals) {
    for (const milestone of goal.milestones) {
      if (milestone.status !== 'done') continue;
      const note = newerNotes.find((entry) => entry.text.toLowerCase().includes(milestone.title.toLowerCase()));
      if (note) conflicts.set(milestone.milestone_id, note);
    }
  }
  return conflicts;
}
