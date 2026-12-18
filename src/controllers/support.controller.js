import { resolveStudent } from '../policies/access.policy.js';
import { createFeedback } from '../models/feedback.model.js';
import { coachOf } from '../models/student.model.js';
import { createTask } from '../models/task.model.js';
import { invalidRequest, notFound } from '../utils/errors.js';
import { feedbackView } from '../views/feedback.view.js';
import { taskView } from '../views/task.view.js';

const REASON_FORMAT = /^[a-z][a-z0-9_]{1,49}$/;

function normalizeReason(raw) {
  const reason = raw.trim().toLowerCase().replace(/[\s-]+/g, '_');
  if (!REASON_FORMAT.test(reason)) {
    throw invalidRequest('reason must be a short category such as "mentor_change" or "wellbeing_concern".');
  }
  return reason;
}

function requireText(value, field) {
  const text = value.trim();
  if (!text) throw invalidRequest(`${field} must not be blank.`);
  return text;
}

export function escalateToCoach({ store, data, caller }, args) {
  const student = resolveStudent(data, caller, args.student_id);
  const reason = normalizeReason(args.reason);
  const summary = requireText(args.summary, 'summary');
  const coach = coachOf(data, student);
  if (!coach) throw notFound(`${student.name} has no coach assigned, so there is no one to escalate to.`);

  const task = createTask(store, caller, { studentId: student.student_id, coachId: coach.coach_id, reason, summary });
  return { task: taskView(task) };
}

export function logFeedback({ store, data, caller }, args) {
  const student = resolveStudent(data, caller, args.student_id);
  const text = requireText(args.text, 'text');
  const feedback = createFeedback(store, caller, { studentId: student.student_id, text });
  return { feedback: feedbackView(feedback) };
}
