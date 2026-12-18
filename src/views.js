import { inWinterBreak } from './policy.js';
import { displayStatus } from './sessions.js';
import { toIST } from './time.js';

export function studentView(student) {
  return {
    student_id: student.student_id,
    name: student.name,
    grade: student.grade,
    coach_id: student.coach_id,
    status: student.status,
  };
}

function milestoneView(milestone, conflictNote, roadmapUpdatedAt) {
  const view = {
    milestone_id: milestone.milestone_id,
    title: milestone.title,
    status: milestone.status,
    due_date: milestone.due_date,
  };
  if (!conflictNote) return view;
  return {
    ...view,
    status: 'unconfirmed',
    status_note:
      `The roadmap (last updated ${roadmapUpdatedAt}) marks this as done, but a progress note from ` +
      `${conflictNote.date} says: "${conflictNote.text}" Treat it as not confirmed; the coach can confirm.`,
  };
}

export function roadmapView(roadmap, conflicts = new Map()) {
  return {
    student_id: roadmap.student_id,
    updated_at: roadmap.updated_at,
    goals: roadmap.goals.map((goal) => ({
      goal_id: goal.goal_id,
      title: goal.title,
      milestones: goal.milestones.map((m) =>
        milestoneView(m, conflicts.get(m.milestone_id), roadmap.updated_at),
      ),
    })),
  };
}

export function sessionView(session, now) {
  const view = {
    session_id: session.session_id,
    student_id: session.student_id,
    type: session.type,
    mentor_name: session.mentor_name,
    start: toIST(session.start),
    duration_min: session.duration_min,
    status: displayStatus(session, now),
    summary: session.summary_for_family,
  };
  if (view.status === 'scheduled' && inWinterBreak(session.start)) {
    view.note = 'This falls in the 30 Dec to 3 Jan winter break, when no sessions run. Confirm with the coach before relying on it.';
  }
  return view;
}

export function progressView(entry) {
  return { log_id: entry.log_id, student_id: entry.student_id, date: entry.date, text: entry.text };
}

export function faqView(faq) {
  return { faq_id: faq.faq_id, question: faq.question, answer: faq.answer, updated_at: faq.updated_at };
}
