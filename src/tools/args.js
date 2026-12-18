export const studentIdArg = {
  type: 'string',
  pattern: '^ST\\d+$',
  description:
    'Student id such as "ST001", taken from list_students. May be left out only when the caller has exactly one ' +
    'student (a teen asking about themselves, or a parent with one child); otherwise the tool asks for it.',
};

export const dayArg = (description) => ({
  type: 'string',
  pattern: '^\\d{4}-\\d{2}-\\d{2}$',
  description,
});
