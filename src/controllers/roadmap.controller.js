import { resolveStudent } from '../policies/access.policy.js';
import { progressOf } from '../models/progress.model.js';
import { findRoadmap, findStatusConflicts } from '../models/roadmap.model.js';
import { notFound } from '../utils/errors.js';
import { roadmapView } from '../views/roadmap.view.js';

export function getRoadmap({ data, caller }, args) {
  const student = resolveStudent(data, caller, args.student_id);
  const roadmap = findRoadmap(data, student.student_id);
  if (!roadmap) {
    throw notFound(
      `${student.name} (${student.student_id}) has no roadmap yet; they joined on ${student.joined_on}. ` +
        'Say that the roadmap has not been set up and suggest asking their coach.',
    );
  }
  const conflicts = findStatusConflicts(roadmap, progressOf(data, student.student_id));
  return roadmapView(roadmap, conflicts);
}
