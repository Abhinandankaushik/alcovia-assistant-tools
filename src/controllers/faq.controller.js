import { searchFaqs as rankFaqs, visibleFaqs } from '../models/faq.model.js';
import { invalidRequest } from '../utils/errors.js';
import { faqView } from '../views/faq.view.js';

export function searchFaqs({ data, caller }, { query }) {
  if (!query.trim()) throw invalidRequest('query must not be blank.');
  return { results: rankFaqs(visibleFaqs(data, caller.role), query).map(faqView) };
}
