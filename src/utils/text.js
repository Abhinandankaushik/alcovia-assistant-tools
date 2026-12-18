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
