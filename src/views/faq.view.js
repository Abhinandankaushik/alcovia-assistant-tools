export function faqView(faq) {
  return { faq_id: faq.faq_id, question: faq.question, answer: faq.answer, updated_at: faq.updated_at };
}
