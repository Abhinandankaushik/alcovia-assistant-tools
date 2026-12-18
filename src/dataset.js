import { readFileSync } from 'node:fs';
import { normalizeLogDate } from './time.js';

const DEFAULT_DATA_DIR = new URL('../data/', import.meta.url);

function readJson(dir, file) {
  return JSON.parse(readFileSync(new URL(file, dir), 'utf8'));
}

export function normalizeId(value) {
  return typeof value === 'string' ? value.trim().toUpperCase() : value;
}

export function normalizeText(value) {
  return String(value)
    .normalize('NFKD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/['’]/g, '')
    .toLowerCase()
    .replace(/\s+/g, ' ')
    .trim();
}

function cleanName(raw) {
  const name = String(raw).replace(/\s+/g, ' ').trim();
  if (name !== name.toLowerCase()) return name;
  return name.replace(/(^|[\s'-])(\p{L})/gu, (match, sep, letter) => sep + letter.toUpperCase());
}

function emptyToNull(value) {
  return typeof value === 'string' && value.trim() === '' ? null : value ?? null;
}

function cleanStudents(rows, issues) {
  return rows.map((row) => {
    const name = cleanName(row.name);
    if (name !== row.name) issues.push(`student ${row.student_id}: name "${row.name}" normalised to "${name}"`);
    return {
      ...row,
      student_id: normalizeId(row.student_id),
      coach_id: normalizeId(row.coach_id),
      parent_ids: row.parent_ids.map(normalizeId),
      name,
    };
  });
}

function cleanSessions(rows, studentsById, issues) {
  const byId = new Map();
  for (const row of rows) {
    const sessionId = normalizeId(row.session_id);
    if (byId.has(sessionId)) {
      issues.push(`session ${sessionId}: duplicate row dropped`);
      continue;
    }
    const start = new Date(row.start);
    if (Number.isNaN(start.getTime())) {
      issues.push(`session ${sessionId}: unparseable start "${row.start}", dropped`);
      continue;
    }
    const studentId = normalizeId(row.student_id);
    if (!studentsById.has(studentId)) {
      issues.push(`session ${sessionId}: unknown student ${row.student_id}, dropped`);
      continue;
    }
    byId.set(sessionId, {
      session_id: sessionId,
      student_id: studentId,
      mentor_id: row.mentor_id,
      mentor_name: row.mentor_name,
      type: row.type,
      start,
      duration_min: row.duration_min,
      status: row.status,
      summary_for_family: emptyToNull(row.summary_for_family),
    });
  }
  return [...byId.values()];
}

function cleanProgress(rows, studentsById, issues) {
  const entries = [];
  for (const row of rows) {
    const studentId = normalizeId(row.student_id);
    const date = normalizeLogDate(row.date);
    if (studentId !== row.student_id) issues.push(`progress ${row.log_id}: student_id "${row.student_id}" normalised`);
    if (date && date !== row.date) issues.push(`progress ${row.log_id}: date "${row.date}" read as ${date} (DD/MM/YYYY)`);
    if (!date || !studentsById.has(studentId)) {
      issues.push(`progress ${row.log_id}: unusable date or student, dropped`);
      continue;
    }
    entries.push({ log_id: row.log_id, student_id: studentId, date, text: row.text });
  }
  return entries.sort((a, b) => a.date.localeCompare(b.date) || a.log_id.localeCompare(b.log_id));
}

function dropSupersededFaqs(rows, issues) {
  const latest = new Map();
  for (const faq of rows) {
    const key = normalizeText(faq.question).replace(/[^a-z0-9 ]/g, '');
    const current = latest.get(key);
    if (!current || faq.updated_at > current.updated_at) {
      if (current) issues.push(`faq ${current.faq_id}: superseded by ${faq.faq_id}`);
      latest.set(key, faq);
    } else {
      issues.push(`faq ${faq.faq_id}: superseded by ${current.faq_id}`);
    }
  }
  const kept = new Set(latest.values());
  return rows.filter((faq) => kept.has(faq));
}

function indexBy(rows, key) {
  return new Map(rows.map((row) => [row[key], row]));
}

export function loadDataset(dataDir = DEFAULT_DATA_DIR) {
  const issues = [];
  const meta = readJson(dataDir, 'meta.json');
  const now = new Date(meta.now);
  if (Number.isNaN(now.getTime())) throw new Error('meta.json has no valid "now"');

  const students = cleanStudents(readJson(dataDir, 'students.json'), issues);
  const studentsById = indexBy(students, 'student_id');
  const parents = readJson(dataDir, 'parents.json').map((row) => ({
    ...row,
    parent_id: normalizeId(row.parent_id),
    student_ids: row.student_ids.map(normalizeId),
  }));
  const coaches = readJson(dataDir, 'coaches.json').map((row) => ({
    ...row,
    coach_id: normalizeId(row.coach_id),
    student_ids: row.student_ids.map(normalizeId),
  }));
  const roadmaps = readJson(dataDir, 'roadmaps.json').map((row) => ({
    ...row,
    student_id: normalizeId(row.student_id),
  }));

  return {
    now,
    timezone: meta.timezone,
    students,
    studentsById,
    parentsById: indexBy(parents, 'parent_id'),
    coachesById: indexBy(coaches, 'coach_id'),
    roadmapsByStudent: indexBy(roadmaps, 'student_id'),
    sessions: cleanSessions(readJson(dataDir, 'sessions.json'), studentsById, issues),
    progress: cleanProgress(readJson(dataDir, 'progress_logs.json'), studentsById, issues),
    faqs: dropSupersededFaqs(readJson(dataDir, 'faqs.json'), issues),
    issues,
  };
}
