import {
  type DocumentData,
  type DocumentSnapshot,
  FieldValue,
  type Timestamp,
} from 'firebase-admin/firestore';
import { logger } from 'firebase-functions/v2';
import { onDocumentDeleted } from 'firebase-functions/v2/firestore';
import { type CallableRequest, HttpsError, onCall } from 'firebase-functions/v2/https';

import { db } from './firebase';
import { allow } from './limiter';
import {
  cityKey,
  type MatchPreferences,
  type MatchScore,
  MIN_MATCH_SCORE,
  scoreMatch,
} from './match-score';
import { interestPush, invitePush, MATCH_MESSAGE, matchPush } from './match-text';
import { sendPush } from './push';
import { hasBlocked } from './recipients';
import { firstName } from './templates';

/**
 * Match entre estudantes e quartos.
 *
 * - `studentPreferences/{uid}`: o que o estudante procura. Só ele lê; o senhorio
 *   nunca vê o orçamento, só a percentagem calculada aqui.
 * - `matches/{roomId}_{studentId}`: interesse de cada lado. Só estas funções
 *   escrevem; os dois participantes leem.
 *
 * É match quando o estudante tem interesse e o senhorio convida, por qualquer
 * ordem: abre a conversa e avisa o outro.
 */

export type MatchStatus = 'interested' | 'invited' | 'matched' | 'declined' | 'withdrawn';

/** Quantos estudantes se avaliam e se mostram por quarto. */
const CANDIDATES = 300;
const SHOWN = 30;

const ID = /^[A-Za-z0-9_-]{1,128}$/;

const fail = (code: 'failed-precondition' | 'permission-denied' | 'not-found', message: string) =>
  new HttpsError(code, message);

function readId(data: unknown, key: string): string {
  const value = (data as Record<string, unknown> | null)?.[key];
  if (typeof value !== 'string' || !ID.test(value)) {
    throw new HttpsError('invalid-argument', 'Pedido inválido.');
  }
  return value;
}

/** Sessão iniciada e email confirmado (como `hasVerifiedEmail` nas regras). */
function requireUser(request: CallableRequest<unknown>): string {
  if (!request.auth) throw new HttpsError('unauthenticated', 'Inicie sessão para continuar.');
  const { token, uid } = request.auth;
  if (!token.email_verified && token.firebase?.sign_in_provider === 'password') {
    throw fail('permission-denied', 'Confirme primeiro o seu email.');
  }
  return uid;
}

async function limit(key: string, max: number) {
  if (!(await allow(key, max))) {
    throw new HttpsError('resource-exhausted', 'Demasiados pedidos. Tente de novo mais tarde.');
  }
}

async function availableRoom(roomId: string): Promise<DocumentSnapshot> {
  const room = await db.doc(`rooms/${roomId}`).get();
  if (!room.exists || room.get('status') !== 'available') {
    throw fail('not-found', 'Este quarto já não está disponível.');
  }
  return room;
}

const toDate = (value: unknown): Date => (value as Timestamp | undefined)?.toDate?.() ?? new Date();

function toPreferences(data: DocumentData): MatchPreferences {
  return {
    city: String(data.city ?? ''),
    maxBudget: Number(data.maxBudget) || 1,
    moveInDate: toDate(data.moveInDate),
    durationMonths: Number(data.durationMonths) || 6,
    roomTypes: Array.isArray(data.roomTypes) ? data.roomTypes : [],
    privateBathroom: data.privateBathroom === true,
    billsIncluded: data.billsIncluded === true,
    furnished: data.furnished === true,
  };
}

function scoreFor(prefs: DocumentData | undefined, room: DocumentSnapshot): MatchScore | null {
  if (!prefs) return null;
  const r = room.data() as DocumentData;
  return scoreMatch(toPreferences(prefs), {
    city: r.city,
    pricePerMonth: r.pricePerMonth,
    billsIncluded: r.billsIncluded === true,
    roomType: r.roomType,
    furnished: r.furnished === true,
    privateBathroom: r.privateBathroom === true,
    availableFrom: toDate(r.availableFrom),
    reservedPeriods: ((r.reservedPeriods ?? []) as DocumentData[]).map((p) => ({
      start: toDate(p.start),
      end: toDate(p.end),
    })),
  });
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
  score: MatchScore | null,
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
        score: score?.score ?? null,
        reasons: score?.reasons ?? [],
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
  const [room, student, prefs] = await Promise.all([
    availableRoom(roomId),
    db.doc(`users/${uid}`).get(),
    db.doc(`studentPreferences/${uid}`).get(),
  ]);
  if (student.get('accountType') !== 'student') {
    throw fail('permission-denied', 'Só estudantes podem mostrar interesse num quarto.');
  }
  if (await blockedEitherWay(uid, room.get('ownerId'))) {
    throw fail('permission-denied', 'Não é possível contactar este senhorio.');
  }
  return register('student', room, student, scoreFor(prefs.data(), room));
});

async function ownRoom(uid: string, roomId: string): Promise<DocumentSnapshot> {
  const room = await availableRoom(roomId);
  if (room.get('ownerId') !== uid) throw fail('permission-denied', 'Este quarto não é seu.');
  return room;
}

/** Senhorio: convida um estudante compatível (ou aceita o interesse dele). */
export const inviteStudent = onCall(async (request) => {
  const uid = requireUser(request);
  const roomId = readId(request.data, 'roomId');
  const studentId = readId(request.data, 'studentId');
  await limit(`match-invite:${uid}`, 60);

  const [room, student, prefs, match] = await Promise.all([
    ownRoom(uid, roomId),
    db.doc(`users/${studentId}`).get(),
    db.doc(`studentPreferences/${studentId}`).get(),
    db.doc(`matches/${roomId}_${studentId}`).get(),
  ]);
  const score = scoreFor(prefs.data(), room);
  const visible =
    match.get('status') === 'interested' ||
    match.get('status') === 'matched' ||
    (prefs.get('discoverable') === true && !!score && score.score >= MIN_MATCH_SCORE);
  if (student.get('accountType') !== 'student' || !visible) {
    throw fail('not-found', 'Este estudante já não está disponível.');
  }
  if (await blockedEitherWay(uid, studentId)) {
    throw fail('permission-denied', 'Não é possível contactar este estudante.');
  }
  return register('landlord', room, student, score);
});

/**
 * Senhorio: estudantes compatíveis com um quarto seu. Só quem aceitou aparecer,
 * com o primeiro nome, a universidade e a compatibilidade (nunca o orçamento, o
 * contacto nem a foto). Quem já tem `matches` ou proposta não se repete.
 */
export const findCompatibleStudents = onCall(async (request) => {
  const uid = requireUser(request);
  const roomId = readId(request.data, 'roomId');
  await limit(`match-list:${uid}`, 120);
  const room = await ownRoom(uid, roomId);

  const [prefs, matches, bookings] = await Promise.all([
    db
      .collection('studentPreferences')
      .where('cityKey', '==', cityKey(room.get('city')))
      .where('discoverable', '==', true)
      .limit(CANDIDATES)
      .get(),
    db.collection('matches').where('roomId', '==', roomId).get(),
    db.collection('bookings').where('roomId', '==', roomId).get(),
  ]);
  const skip = new Set<string>([
    ...matches.docs
      .filter((d) => d.get('status') !== 'withdrawn')
      .map((d) => d.get('studentId') as string),
    ...bookings.docs
      .filter((d) => ['pending', 'accepted'].includes(d.get('status')))
      .map((d) => d.get('studentId') as string),
  ]);

  const best = prefs.docs
    .filter((d) => !skip.has(d.id))
    .flatMap((d) => {
      const score = scoreFor(d.data(), room);
      return score && score.score >= MIN_MATCH_SCORE ? [{ id: d.id, score }] : [];
    })
    .sort((a, b) => b.score.score - a.score.score)
    .slice(0, SHOWN);

  const students = await Promise.all(
    best.map(async ({ id, score }) => {
      const [user, blocked] = await Promise.all([
        db.doc(`users/${id}`).get(),
        blockedEitherWay(uid, id),
      ]);
      if (blocked || user.get('accountType') !== 'student') return null;
      return {
        studentId: id,
        name: firstName(user.get('name')),
        university: (user.get('university') as string | undefined)?.trim() ?? '',
        ...score,
      };
    }),
  );
  return { students: students.filter((s) => s !== null) };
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

/** Quarto apagado: os interesses e convites deixam de fazer sentido. */
export const onRoomDeleted = onDocumentDeleted('rooms/{roomId}', async (event) => {
  await deleteMatches('roomId', event.params.roomId);
});
