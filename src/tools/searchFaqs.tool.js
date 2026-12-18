import { searchFaqs } from '../controllers/faq.controller.js';

export const searchFaqsTool = {
  name: 'search_faqs',
  roles: ['teen', 'parent', 'coach'],
  description:
    'Search the programme FAQ for policy questions: rescheduling rules, refunds, payments, session length, ' +
    'workshops, breaks, pausing, contacting the coach, and so on. Pass the user\'s question in plain words. ' +
    'Results are best match first (at most 3), each with the FAQ question, answer and updated_at; when an FAQ ' +
    'was rewritten only the latest version is returned. Answer only from the returned text. An empty results ' +
    'list means the FAQ does not cover the question: say you do not know and suggest asking the coach, do not ' +
    'guess. Not for student-specific data; use the other tools for that.',
  inputSchema: {
    type: 'object',
    properties: {
      query: {
        type: 'string',
        minLength: 1,
        maxLength: 300,
        description: 'The question in plain words, e.g. "how long is a mentor session".',
      },
    },
    required: ['query'],
    additionalProperties: false,
  },
  handler: searchFaqs,
};
