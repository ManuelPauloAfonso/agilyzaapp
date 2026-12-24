import type { Lang } from './lang';
import { buildMessage, inboxEntry, type Push } from './push-message';

/** Aviso para todos, lido de `announcements/{id}` (sem Firebase, para os testes). */
export type Announcement = {
  title: string;
  body: string;
  /** Versão em inglês (opcional): sem ela, todos recebem o português. */
  titleEn?: string;
  bodyEn?: string;
  onlyEmail?: string;
};

const FIELDS = ['title', 'body', 'titleEn', 'bodyEn', 'onlyEmail'];
const MAX_TITLE = 120;
const MAX_BODY = 5000;

/**
 * Valida o documento criado na consola. Um campo desconhecido é erro: um
 * `onlyEmail` mal escrito enviaria um teste a toda a gente.
 */
export function parseAnnouncement(data: Record<string, unknown>): Announcement | { error: string } {
  const unknown = Object.keys(data).filter((key) => !FIELDS.includes(key));
  if (unknown.length > 0) {
    return { error: `Campo desconhecido: ${unknown.join(', ')}. Usa só ${FIELDS.join(', ')}.` };
  }
  // Num campo de uma linha da consola, "\n" escrito à mão é uma mudança de linha.
  const text = (key: string) =>
    typeof data[key] === 'string' ? data[key].replace(/\\n/g, '\n').trim() : '';

  const title = text('title');
  const body = text('body');
  if (!title || !body) return { error: 'Preenche title e body com texto.' };
  const titleEn = text('titleEn');
  const bodyEn = text('bodyEn');
  if (!titleEn !== !bodyEn) return { error: 'Preenche titleEn e bodyEn, ou nenhum dos dois.' };
  if (Math.max(title.length, titleEn.length) > MAX_TITLE) {
    return { error: `O title tem mais de ${MAX_TITLE} caracteres.` };
  }
  if (Math.max(body.length, bodyEn.length) > MAX_BODY) {
    return { error: `O body tem mais de ${MAX_BODY} caracteres.` };
  }
  const texts = { title, body, ...(titleEn ? { titleEn, bodyEn } : {}) };

  if (!('onlyEmail' in data)) return texts;
  const onlyEmail = text('onlyEmail').toLowerCase();
  if (!onlyEmail.includes('@')) return { error: 'O onlyEmail não é um email.' };
  return { ...texts, onlyEmail };
}

const toPush = (a: Announcement, lang: Lang): Push => ({
  title: (lang === 'en' && a.titleEn) || a.title,
  body: (lang === 'en' && a.bodyEn) || a.body,
  path: '',
  data: { type: 'announcement' },
});

/** Texto completo para o ecrã Notificações. */
export const announcementEntry = (announcement: Announcement, lang: Lang = 'pt') =>
  inboxEntry(toPush(announcement, lang));

/**
 * Push (cortada) que abre este aviso no ecrã Notificações. O `url` é a rota
 * interna, e não `/app/...`, para as versões já instaladas também a abrirem.
 */
export function announcementMessage(id: string, announcement: Announcement, lang: Lang = 'pt') {
  return {
    ...buildMessage(toPush(announcement, lang)),
    data: { type: 'announcement', url: `/notifications?open=${encodeURIComponent(id)}` },
  };
}
