import { normalizeText } from '../utils/text.js';

const STOPWORDS = new Set(
  (
    'a an the and or but if of to in on at for from by with about as into is are was were be been being am do does ' +
    'did doing have has had having i me my mine we us our you your he him his she her it its they them their this ' +
    'that these those what which who whom when where why how can could would should will shall may might must ' +
    'there here any some all much many more most also just so than then too very not no yes get got go going ' +
    'please tell know want need like hi hello hey thanks thank ok okay let lets one'
  ).split(' '),
);

const SYNONYMS = {
  move: 'reschedule', shift: 'reschedule', postpone: 'reschedule', rebook: 'reschedule', prepone: 'reschedule',
  program: 'programme', programs: 'programme',
  length: 'long', duration: 'long', minutes: 'long',
  holiday: 'break', holidays: 'break', vacation: 'break',
  pay: 'payment', paying: 'payment', instalment: 'instalments', installment: 'instalments', installments: 'instalments', emi: 'instalments',
  money: 'refund',
  brother: 'sibling', sister: 'sibling', siblings: 'sibling',
  college: 'university', colleges: 'university', universities: 'university',
  install: 'download',
  reach: 'contact', message: 'contact',
  stop: 'pause', freeze: 'pause',
  privacy: 'protected', safe: 'protected', secure: 'protected',
  missed: 'misses', miss: 'misses', skip: 'misses', absent: 'misses',
};

const ANSWER_WEIGHT = 0.7;
const UNKNOWN_WORD_WEIGHT = 1;
const MIN_COVERAGE = 0.5;
const MIN_QUESTION_COVERAGE = 0.35;
const MAX_RESULTS = 3;

function stem(word) {
  let w = word;
  if (w.length > 4 && w.endsWith('ies')) w = `${w.slice(0, -3)}y`;
  else if (w.length > 5 && w.endsWith('ing')) w = w.slice(0, -3);
  else if (w.length > 4 && w.endsWith('ed')) w = w.slice(0, -2);
  else if (w.length > 3 && w.endsWith('s') && !w.endsWith('ss')) w = w.slice(0, -1);
  if (w.length > 3 && w.endsWith('e')) w = w.slice(0, -1);
  return w;
}

export function tokenize(text) {
  const words = normalizeText(text).replace(/[^a-z0-9 ]+/g, ' ').split(' ').filter(Boolean);
  const tokens = new Set();
  for (const word of words) {
    if (STOPWORDS.has(word)) continue;
    tokens.add(stem(SYNONYMS[word] ?? word));
  }
  return tokens;
}

export function visibleFaqs(data, role) {
  return data.faqs.filter((faq) => faq.audience === 'all' || (role === 'coach' && faq.audience === 'internal'));
}

function scoreDoc(doc, weights, total) {
  let questionScore = 0;
  let answerScore = 0;
  let matchedQuestionTokens = 0;
  for (const [token, weight] of weights) {
    if (doc.question.has(token)) {
      questionScore += weight;
      matchedQuestionTokens += 1;
    } else if (doc.answer.has(token)) {
      answerScore += weight * ANSWER_WEIGHT;
    }
  }
  return {
    faq: doc.faq,
    coverage: (questionScore + answerScore) / total,
    questionCoverage: questionScore / total,
    precision: matchedQuestionTokens / Math.max(doc.question.size, 1),
  };
}

export function searchFaqs(faqs, query) {
  const queryTokens = [...tokenize(query)];
  if (queryTokens.length === 0) return [];

  const docs = faqs.map((faq) => ({
    faq,
    question: tokenize(faq.question),
    answer: tokenize(`${faq.answer} ${faq.category}`),
  }));
  const weightOf = (token) => {
    const df = docs.filter((d) => d.question.has(token) || d.answer.has(token)).length;
    return df === 0 ? UNKNOWN_WORD_WEIGHT : Math.log(1 + docs.length / df);
  };
  const weights = new Map(queryTokens.map((token) => [token, weightOf(token)]));
  const total = [...weights.values()].reduce((sum, w) => sum + w, 0);

  return docs
    .map((doc) => scoreDoc(doc, weights, total))
    .filter((hit) => hit.coverage >= MIN_COVERAGE && hit.questionCoverage >= MIN_QUESTION_COVERAGE)
    .sort(
      (a, b) =>
        b.coverage - a.coverage ||
        b.precision - a.precision ||
        b.faq.updated_at.localeCompare(a.faq.updated_at),
    )
    .slice(0, MAX_RESULTS)
    .map((hit) => hit.faq);
}
