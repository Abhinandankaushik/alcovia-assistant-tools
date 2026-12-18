import { appendFileSync, existsSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { dirname } from 'node:path';
import { fileURLToPath } from 'node:url';
import { loadDataset } from './dataset.js';
import { toIST } from './time.js';

const DEFAULT_LOG_PATH = fileURLToPath(new URL('../actions_log.jsonl', import.meta.url));

function readLog(path) {
  if (!existsSync(path)) return [];
  return readFileSync(path, 'utf8')
    .split('\n')
    .filter((line) => line.trim())
    .flatMap((line) => {
      try {
        return [JSON.parse(line)];
      } catch {
        console.warn(`Skipping unreadable line in ${path}`);
        return [];
      }
    });
}

export function createStore({
  dataDir,
  actionsLogPath = process.env.ACTIONS_LOG_PATH || DEFAULT_LOG_PATH,
} = {}) {
  mkdirSync(dirname(actionsLogPath), { recursive: true });
  let data;
  let actions;

  function apply(action) {
    if (action.type !== 'reschedule_session') return;
    const session = data.sessions.find((s) => s.session_id === action.session_id);
    if (session) session.start = new Date(action.new_start);
  }

  function load({ replayLog }) {
    data = loadDataset(dataDir);
    actions = replayLog ? readLog(actionsLogPath) : [];
    actions.forEach(apply);
  }

  function nextId(type, prefix) {
    const count = actions.filter((a) => a.type === type).length;
    return `${prefix}-${String(count + 1).padStart(4, '0')}`;
  }

  function record(type, caller, details) {
    const action = { type, at: toIST(data.now), caller_id: caller.id, role: caller.role, ...details };
    appendFileSync(actionsLogPath, `${JSON.stringify(action)}\n`);
    actions.push(action);
    apply(action);
    return action;
  }

  load({ replayLog: true });

  return {
    get data() {
      return data;
    },
    get actions() {
      return actions;
    },
    reset() {
      writeFileSync(actionsLogPath, '');
      load({ replayLog: false });
    },
    reschedulesThisMonth(studentId) {
      const month = toIST(data.now).slice(0, 7);
      return actions.filter(
        (a) => a.type === 'reschedule_session' && a.student_id === studentId && a.at.startsWith(month),
      ).length;
    },
    rescheduleSession(caller, session, newStart) {
      return record('reschedule_session', caller, {
        session_id: session.session_id,
        student_id: session.student_id,
        previous_start: toIST(session.start),
        new_start: toIST(newStart),
      });
    },
    createTask(caller, { studentId, coachId, reason, summary }) {
      const taskId = nextId('escalate_to_coach', 'T');
      record('escalate_to_coach', caller, { task_id: taskId, student_id: studentId, coach_id: coachId, reason, summary });
      return taskId;
    },
    logFeedback(caller, { studentId, text }) {
      const feedbackId = nextId('log_feedback', 'FB');
      record('log_feedback', caller, { feedback_id: feedbackId, student_id: studentId, text });
      return feedbackId;
    },
  };
}
