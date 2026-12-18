import { escalateToCoachTool } from './escalateToCoach.tool.js';
import { getProgressTool } from './getProgress.tool.js';
import { getRoadmapTool } from './getRoadmap.tool.js';
import { listSessionsTool } from './listSessions.tool.js';
import { listStudentsTool } from './listStudents.tool.js';
import { logFeedbackTool } from './logFeedback.tool.js';
import { rescheduleSessionTool } from './rescheduleSession.tool.js';
import { searchFaqsTool } from './searchFaqs.tool.js';

export const tools = [
  listStudentsTool,
  getRoadmapTool,
  listSessionsTool,
  getProgressTool,
  searchFaqsTool,
  rescheduleSessionTool,
  escalateToCoachTool,
  logFeedbackTool,
];

const toolsByName = new Map(tools.map((tool) => [tool.name, tool]));

export function findTool(name) {
  return toolsByName.get(name);
}
