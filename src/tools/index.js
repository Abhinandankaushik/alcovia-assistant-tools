import { escalateToCoach } from './escalateToCoach.js';
import { getProgress } from './getProgress.js';
import { getRoadmap } from './getRoadmap.js';
import { listSessions } from './listSessions.js';
import { listStudents } from './listStudents.js';
import { logFeedback } from './logFeedback.js';
import { rescheduleSession } from './rescheduleSession.js';
import { searchFaqs } from './searchFaqs.js';

export const tools = [
  listStudents,
  getRoadmap,
  listSessions,
  getProgress,
  searchFaqs,
  rescheduleSession,
  escalateToCoach,
  logFeedback,
];
