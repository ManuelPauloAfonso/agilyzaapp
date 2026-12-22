import { appPath } from './config';

/** Conteúdo de uma push (sem dependências do Firebase, para os testes). */
export type Push = {
  title: string;
  body: string;
  /** Caminho da app sem `/app`, ex.: `/chat/abc` (vai em `data.url` como `/app/chat/abc`). */
  path: string;
  /** Campos extra em `data` (só texto), para versões antigas da app. */
  data?: Record<string, string>;
  /**
   * Texto completo guardado no ecrã Notificações da app (a push é cortada).
   * Sem ele, guarda-se `body`.
   */
  fullBody?: string;
  /** Guarda no ecrã Notificações (por omissão sim; as mensagens de chat não). */
  inbox?: boolean;
};

/** Documento em `users/{uid}/notifications` (ver o ecrã Notificações). */
export function inboxEntry(push: Push) {
  return {
    title: push.title,
    body: push.fullBody?.trim() || push.body,
    path: push.path,
    type: push.data?.type ?? 'other',
    read: false,
  };
}

/** Erros de token que já não serve (app apagada, token rodado). */
export const STALE_TOKEN_ERRORS = new Set([
  'messaging/registration-token-not-registered',
  'messaging/invalid-registration-token',
]);

const truncate = (value: string, max: number) =>
  value.length > max ? `${value.slice(0, max - 1).trimEnd()}…` : value;

/** Monta a mensagem FCM (exportada para os testes). */
export function buildMessage(push: Push) {
  return {
    notification: { title: truncate(push.title, 80), body: truncate(push.body, 180) },
    data: { ...push.data, url: appPath(push.path) },
    apns: { payload: { aps: { sound: 'default' } } },
    android: { priority: 'high' as const, notification: { channelId: 'default' } },
  };
}
