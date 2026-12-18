import { resolveStudent } from '../access.js';
import { notFound } from '../errors.js';
import { roadmapView } from '../views.js';
import { studentIdArg } from './args.js';

const STILL_OPEN = /\b(still pending|pending|not submitted|not done|not finished|not complete|incomplete)\b/i;

function findStatusConflicts(roadmap, progressEntries) {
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

export const getRoadmap = {
  name: 'get_roadmap',
  roles: ['teen', 'parent', 'coach'],
  description:
    "Get a student's roadmap: their goals for the year and each goal's milestones with status and due date " +
    '(YYYY-MM-DD). Use it for "what\'s left on the roadmap?", "is X done?" or "what is due next?". Milestone ' +
    'status is done, in_progress, not_started, or unconfirmed. unconfirmed means the records disagree (for ' +
    'example the roadmap says done but a newer progress note says it is still pending); read status_note and do ' +
    'not tell the user it is finished. updated_at is when the roadmap was last edited. Errors: not_found if the ' +
    'student has no roadmap yet (do not invent one), forbidden if the caller may not see this student.',
  inputSchema: {
    type: 'object',
    properties: { student_id: studentIdArg },
    additionalProperties: false,
  },
  handler({ data, caller }, args) {
    const student = resolveStudent(data, caller, args.student_id);
    const roadmap = data.roadmapsByStudent.get(student.student_id);
    if (!roadmap) {
      throw notFound(
        `${student.name} (${student.student_id}) has no roadmap yet; they joined on ${student.joined_on}. ` +
          'Say that the roadmap has not been set up and suggest asking their coach.',
      );
    }
    const progress = data.progress.filter((entry) => entry.student_id === student.student_id);
    return roadmapView(roadmap, findStatusConflicts(roadmap, progress));
  },
};
