/** Língua de cada pessoa, guardada pela app em `users/{uid}.lang`. */
export type Lang = 'pt' | 'en';

/** Sem valor (versões antigas da app) é português. */
export const toLang = (value: unknown): Lang => (value === 'en' ? 'en' : 'pt');

/** Escolhe o texto na língua certa: `say(lang, 'Olá', 'Hi')`. */
export const say = (lang: Lang, pt: string, en: string): string => (lang === 'en' ? en : pt);
