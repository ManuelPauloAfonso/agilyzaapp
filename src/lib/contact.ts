/**
 * Tem um email, um link de contacto ou um número de telefone português ou
 * internacional. Datas, preços e áreas não contam.
 */
export const sharesContact = (text: string): boolean =>
  /[^\s@]+@[^\s@]+\.[a-z]{2,}/i.test(text) ||
  /\b(wa\.me|t\.me)\//i.test(text) ||
  /(?:\+|\b00)\d(?:[\s.-]?\d){7,}/.test(text) ||
  /(?<!\d)[29]\d{2}[\s.-]?\d{3}[\s.-]?\d{3}(?!\d)/.test(text);
