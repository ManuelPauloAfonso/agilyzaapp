import { FieldValue } from 'firebase-admin/firestore';
import { getMessaging } from 'firebase-admin/messaging';
import { logger } from 'firebase-functions/v2';
import { onDocumentCreated } from 'firebase-functions/v2/firestore';

import { announcementEntry, announcementMessage, parseAnnouncement } from './announcement-text';
import { auth, db } from './firebase';
import { type Lang, toLang } from './lang';
import { STALE_TOKEN_ERRORS } from './push-message';

/** Máximo de tokens por pedido do FCM. */
const FCM_BATCH = 500;

/** Quem recebe, e em que língua: só o dono de `onlyEmail` (teste) ou todos os perfis. */
async function recipients(onlyEmail: string | undefined): Promise<Map<string, Lang>> {
  if (onlyEmail) {
    const user = await auth.getUserByEmail(onlyEmail).catch(() => null);
    if (!user) return new Map();
    const profile = await db.doc(`users/${user.uid}`).get();
    return new Map([[user.uid, toLang(profile.get('lang'))]]);
  }
  const users = await db.collection('users').select('lang').get();
  return new Map(users.docs.map((d) => [d.id, toLang(d.get('lang'))]));
}

/** Envia a todos os dispositivos de `people`, na língua de cada um; apaga os tokens inválidos. */
async function pushTo(
  people: Map<string, Lang>,
  message: (lang: Lang) => ReturnType<typeof announcementMessage>,
) {
  const targets: Record<Lang, { uid: string; token: string }[]> = { pt: [], en: [] };
  const seen = new Set<string>();
  const docs =
    people.size === 1
      ? [await db.doc(`pushTokens/${[...people.keys()][0]}`).get()]
      : (await db.collection('pushTokens').get()).docs;
  for (const doc of docs) {
    const lang = people.get(doc.id);
    if (!lang) continue;
    for (const token of (doc.get('fcmTokens') as unknown[] | undefined) ?? []) {
      // O mesmo telefone pode estar em duas contas: recebe uma só vez.
      if (typeof token !== 'string' || !token || seen.has(token)) continue;
      seen.add(token);
      targets[lang].push({ uid: doc.id, token });
    }
  }

  const batches = (['pt', 'en'] as const).flatMap((lang) =>
    Array.from({ length: Math.ceil(targets[lang].length / FCM_BATCH) }, (_, i) => ({
      lang,
      chunk: targets[lang].slice(i * FCM_BATCH, (i + 1) * FCM_BATCH),
    })),
  );
  let delivered = 0;
  for (const { lang, chunk } of batches) {
    try {
      const { responses, successCount } = await getMessaging().sendEachForMulticast({
        tokens: chunk.map((t) => t.token),
        ...message(lang),
      });
      delivered += successCount;
      const stale = chunk.filter((_, j) => {
        const code = responses[j].error?.code;
        return !!code && STALE_TOKEN_ERRORS.has(code);
      });
      await Promise.all(
        stale.map(({ uid, token }) =>
          db.doc(`pushTokens/${uid}`).update({ fcmTokens: FieldValue.arrayRemove(token) }),
        ),
      );
    } catch (error) {
      logger.error('announcement push', error instanceof Error ? error.message : error);
    }
  }
  return delivered;
}

/**
 * Aviso para todos os utilizadores. Cria-se um documento em `announcements` na
 * consola do Firebase com `title` e `body` (`titleEn` e `bodyEn` para quem tem
 * a app em inglês; `onlyEmail` para testar só com uma conta). Fica no ecrã Notificações de cada um, com o texto completo, e segue
 * por push. O resultado é escrito no próprio documento (`status`). Os clientes
 * não têm acesso a esta coleção (`firestore.rules`).
 */
export const onAnnouncementCreated = onDocumentCreated(
  { document: 'announcements/{id}', timeoutSeconds: 540 },
  async (event) => {
    const snap = event.data;
    if (!snap) return;
    const { ref } = snap;
    const announcement = parseAnnouncement(snap.data());
    if ('error' in announcement) {
      await ref.update({ status: 'error', error: announcement.error });
      return;
    }

    // O mesmo evento pode chegar duas vezes: só a primeira envia.
    const claimed = await db.runTransaction(async (tx) => {
      const current = await tx.get(ref);
      if (!current.exists || current.get('status')) return false;
      tx.update(ref, { status: 'sending' });
      return true;
    });
    if (!claimed) return;

    try {
      const people = await recipients(announcement.onlyEmail);
      if (people.size === 0) {
        await ref.update({ status: 'error', error: 'Nenhuma conta encontrada.' });
        return;
      }

      const writer = db.bulkWriter();
      let saved = 0;
      for (const [uid, lang] of people) {
        writer
          .set(db.doc(`users/${uid}/notifications/${ref.id}`), {
            ...announcementEntry(announcement, lang),
            createdAt: FieldValue.serverTimestamp(),
          })
          .then(
            () => {
              saved += 1;
            },
            (error: Error) => logger.error('announcement inbox', error.message),
          );
      }
      await writer.close();

      // Só depois de guardado: quem tocar na push já encontra o aviso.
      const devices = await pushTo(people, (lang) =>
        announcementMessage(ref.id, announcement, lang),
      );
      await ref.update({
        status: 'sent',
        users: saved,
        devices,
        sentAt: FieldValue.serverTimestamp(),
      });
    } catch (error) {
      const message = error instanceof Error ? error.message : String(error);
      logger.error('onAnnouncementCreated', message);
      await ref.update({ status: 'error', error: message });
    }
  },
);
