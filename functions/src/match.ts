import { type DocumentSnapshot, FieldValue } from 'firebase-admin/firestore';
import { logger } from 'firebase-functions/v2';
import { onDocumentDeleted } from 'firebase-functions/v2/firestore';
import { onCall } from 'firebase-functions/v2/https';

import { fail, limit, readId, requireUser } from './callable';
import { db } from './firebase';
import { interestPush, invitePush, MATCH_MESSAGE, matchPush } from './match-text';
import { sendPush } from './push';
import { hasBlocked } from './recipients';
import { declineForRemovedRoom } from './reservations';
import { firstName } from './templates';

/**
 * Match entre estudantes e quartos.
 *
 * - `matches/{roomId}_{studentId}`: interesse de cada lado. Só estas funções
 *   escrevem; os dois participantes leem.
 *
 * É match quando os dois têm interesse: abre a conversa e avisa o outro.
 */

export type MatchStatus = 'interested' | 'invited' | 'matched' | 'declined' | 'withdrawn';

async function availableRoom(roomId: string): Promise<DocumentSnapshot> {
  const room = await db.doc(`rooms/${roomId}`).get();
  if (!room.exists || room.get('status') !== 'available') {
    throw fail('not-found', 'Este quarto já não está disponível.');
  }
  return room;
}

const photoOf = (user: DocumentSnapshot): string | null =>
  (user.get('photo') as { url?: string } | null | undefined)?.url ?? user.get('photoURL') ?? null;

const roomPhoto = (room: DocumentSnapshot): string => {
  const photo = (room.get('photos') as unknown[] | undefined)?.[0];
  if (typeof photo === 'string') return photo;
  const p = photo as { url?: string; thumbUrl?: string } | undefined;
  return p?.thumbUrl ?? p?.url ?? '';
};

async function blockedEitherWay(a: string, b: string): Promise<boolean> {
  const [ab, ba] = await Promise.all([hasBlocked(a, b), hasBlocked(b, a)]);
  return ab || ba;
}

type Side = 'student' | 'landlord';

/**
 * Regista o interesse de um dos lados. Se o outro já o tinha, passa a `matched`
 * e, na mesma transação, abre a conversa com a mensagem de sistema.
 */
async function register(
  side: Side,
  room: DocumentSnapshot,
  student: DocumentSnapshot,
): Promise<{ status: MatchStatus; conversationId: string }> {
  const landlordId = room.get('ownerId') as string;
  const id = `${room.id}_${student.id}`;
  const matchRef = db.doc(`matches/${id}`);
  const conversationRef = db.doc(`conversations/${id}`);
  const landlord = await db.doc(`users/${landlordId}`).get();
  const roomInfo = {
    title: room.get('title') as string,
    area: room.get('area') as string,
    pricePerMonth: room.get('pricePerMonth') as number,
    photo: roomPhoto(room),
  };

  const result = await db.runTransaction(async (tx) => {
    const [match, conversation] = await Promise.all([tx.get(matchRef), tx.get(conversationRef)]);
    const before = match.get('status') as MatchStatus | undefined;
    if (before === 'matched') return { status: before, notify: false };

    const other = side === 'student' ? match.get('landlordInvited') : before === 'interested';
    const status: MatchStatus = other ? 'matched' : side === 'student' ? 'interested' : 'invited';
    // O estudante recusou: o senhorio não volta a insistir.
    if (side === 'landlord' && before === 'declined') {
      throw fail('failed-precondition', 'Este estudante não tem interesse neste quarto.');
    }

    const studentKnown = side === 'student' || match.get('studentInterested') === true;
    tx.set(
      matchRef,
      {
        roomId: room.id,
        room: roomInfo,
        landlordId,
        landlordName: firstName(landlord.get('name')),
        studentId: student.id,
        student: {
          name: firstName(student.get('name')),
          university: (student.get('university') as string | undefined)?.trim() ?? '',
          // A foto só aparece ao senhorio depois de o estudante mostrar interesse.
          photoURL: studentKnown ? photoOf(student) : null,
        },
        ...(side === 'student' ? { studentInterested: true } : { landlordInvited: true }),
        status,
        ...(match.exists ? {} : { createdAt: FieldValue.serverTimestamp() }),
        ...(status === 'matched' ? { matchedAt: FieldValue.serverTimestamp() } : {}),
        updatedAt: FieldValue.serverTimestamp(),
      },
      { merge: true },
    );

    if (status === 'matched') {
      const now = FieldValue.serverTimestamp();
      const recipient = side === 'student' ? landlordId : student.id;
      const last = {
        lastMessage: { text: MATCH_MESSAGE, senderId: landlordId, createdAt: now },
        lastMessageAt: now,
        lastSenderId: landlordId,
        updatedAt: now,
      };
      if (conversation.exists) {
        tx.update(conversationRef, {
          ...last,
          [`unread.${recipient}`]: FieldValue.increment(1),
        });
      } else {
        const participant = (user: DocumentSnapshot, fallback: string) => ({
          name: (user.get('name') as string | undefined) ?? fallback,
          photoURL: photoOf(user),
        });
        tx.set(conversationRef, {
          roomId: room.id,
          room: roomInfo,
          ownerId: landlordId,
          tenantId: student.id,
          members: [landlordId, student.id],
          participants: {
            [landlordId]: participant(landlord, 'Senhorio'),
            [student.id]: participant(student, 'Estudante'),
          },
          ...last,
          lastReadAt: {},
          unread: { [landlordId]: 0, [student.id]: 0, [recipient]: 1 },
        });
      }
      tx.set(conversationRef.collection('messages').doc(), {
        senderId: landlordId,
        text: MATCH_MESSAGE,
        type: 'system',
        createdAt: now,
      });
    }

    // Repetir (retirar e voltar a mostrar interesse) não volta a avisar.
    const first = side === 'student' ? !before : match.get('landlordInvited') !== true;
    return { status, notify: status === 'matched' || first };
  });

  if (result.notify) {
    const to = side === 'student' ? landlordId : student.id;
    const from = firstName((side === 'student' ? student : landlord).get('name'));
    if (result.status === 'matched') {
      await sendPush(to, 'bookings', (lang) => ({
        ...matchPush(from, roomInfo.title, lang),
        path: `/chat/${id}`,
        data: { type: 'match', conversationId: id },
      }));
    } else if (side === 'student') {
      await sendPush(to, 'bookings', (lang) => ({
        ...interestPush(from, roomInfo.title, lang),
        path: `/match/${room.id}`,
        data: { type: 'match_interest', roomId: room.id },
      }));
    } else {
      await sendPush(to, 'bookings', (lang) => ({
        ...invitePush(from, roomInfo.title, lang),
        path: `/quarto/${room.id}`,
        data: { type: 'match_invite', roomId: room.id },
      }));
    }
  }
  return { status: result.status, conversationId: id };
}

/** Estudante: "Tenho interesse" (ou retira o interesse / recusa o convite). */
export const setRoomInterest = onCall(async (request) => {
  const uid = requireUser(request);
  const roomId = readId(request.data, 'roomId');
  const interested = (request.data as { interested?: unknown }).interested !== false;

  if (!interested) {
    const ref = db.doc(`matches/${roomId}_${uid}`);
    return db.runTransaction(async (tx) => {
      const match = await tx.get(ref);
      if (!match.exists) return { status: 'withdrawn' };
      if (match.get('status') === 'matched') {
        throw fail('failed-precondition', 'Já é um match. Fale com o senhorio na conversa.');
      }
      const status: MatchStatus = match.get('landlordInvited') ? 'declined' : 'withdrawn';
      tx.update(ref, {
        studentInterested: false,
        status,
        'student.photoURL': null,
        updatedAt: FieldValue.serverTimestamp(),
      });
      return { status };
    });
  }

  await limit(`match-interest:${uid}`, 60);
  const [room, student] = await Promise.all([availableRoom(roomId), db.doc(`users/${uid}`).get()]);
  if (student.get('accountType') !== 'student') {
    throw fail('permission-denied', 'Só estudantes podem mostrar interesse num quarto.');
  }
  if (await blockedEitherWay(uid, room.get('ownerId'))) {
    throw fail('permission-denied', 'Não é possível contactar este senhorio.');
  }
  return register('student', room, student);
});

async function ownRoom(uid: string, roomId: string): Promise<DocumentSnapshot> {
  const room = await availableRoom(roomId);
  if (room.get('ownerId') !== uid) throw fail('permission-denied', 'Este quarto não é seu.');
  return room;
}

/** Senhorio: responde ao interesse de um estudante. */
export const inviteStudent = onCall(async (request) => {
  const uid = requireUser(request);
  const roomId = readId(request.data, 'roomId');
  const studentId = readId(request.data, 'studentId');
  await limit(`match-invite:${uid}`, 60);

  const [room, student, match] = await Promise.all([
    ownRoom(uid, roomId),
    db.doc(`users/${studentId}`).get(),
    db.doc(`matches/${roomId}_${studentId}`).get(),
  ]);
  // Só quem mostrou interesse: o senhorio não procura estudantes.
  const visible = ['interested', 'matched'].includes(match.get('status'));
  if (student.get('accountType') !== 'student' || !visible) {
    throw fail('not-found', 'Este estudante já não está disponível.');
  }
  if (await blockedEitherWay(uid, studentId)) {
    throw fail('permission-denied', 'Não é possível contactar este estudante.');
  }
  return register('landlord', room, student);
});

/**
 * Sugestões de estudantes: já não existem (o match deixou de usar o que cada um
 * procura). Fica a devolver uma lista vazia para as versões antigas da app, até
 * ao build 26.
 */
export const findCompatibleStudents = onCall((request) => {
  requireUser(request);
  return { students: [] };
});

async function deleteMatches(field: 'roomId' | 'studentId' | 'landlordId', id: string) {
  const snap = await db.collection('matches').where(field, '==', id).get();
  await Promise.all(snap.docs.map((d) => d.ref.delete()));
}

/** Conta apagada: apaga as preferências e os matches dessa pessoa. */
export const onUserDeleted = onDocumentDeleted('users/{uid}', async (event) => {
  const { uid } = event.params;
  try {
    await Promise.all([
      db.doc(`studentPreferences/${uid}`).delete(),
      deleteMatches('studentId', uid),
      deleteMatches('landlordId', uid),
    ]);
  } catch (error) {
    logger.error('onUserDeleted', error instanceof Error ? error.message : error);
    throw error;
  }
});

/**
 * Quarto apagado: os interesses e convites deixam de fazer sentido, e as
 * propostas ativas são recusadas (o estudante é avisado por `onBookingWritten`).
 */
export const onRoomDeleted = onDocumentDeleted('rooms/{roomId}', async (event) => {
  const { roomId } = event.params;
  await Promise.all([
    deleteMatches('roomId', roomId),
    declineForRemovedRoom(roomId, event.data?.get('status') === 'rented'),
  ]);
});
