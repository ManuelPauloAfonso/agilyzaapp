import { randomBytes } from 'node:crypto';
import { type DocumentSnapshot, FieldValue } from 'firebase-admin/firestore';
import { logger } from 'firebase-functions/v2';
import { onDocumentDeleted, onDocumentWritten } from 'firebase-functions/v2/firestore';
import { HttpsError, onCall } from 'firebase-functions/v2/https';

import { fail, limit, readId, requireUser } from './callable';
import { db } from './firebase';
import { sendPush } from './push';
import { hasBlocked } from './recipients';
import { addedPush, confirmedPush } from './roommate-text';
import {
  cleanAnswers,
  cleanSuggestion,
  compareHabits,
  comparePeople,
  isSearchable,
  matchesName,
  publicResident,
} from './roommates-core';
import { firstName } from './templates';

/**
 * Quem vive na casa, quando a pessoa tem conta.
 *
 * - `residencies/{roomId}_{studentId}`: ligação entre o quarto e o estudante. Só
 *   estas funções escrevem; os dois leem.
 * - `rooms/{roomId}.linkedResidents`: o que o anúncio mostra, já sem identificação.
 *   Só entra depois de o estudante confirmar, e sai quando ele sai.
 * - `roommateProfiles/{uid}`: género, idade e hábitos. Só o próprio lê; os hábitos
 *   comparam-se aqui e nunca saem.
 * - `residentHabits/{roomId}`: hábitos dos residentes sem conta, que o senhorio
 *   escreve com autorização. Só ele lê. Cada pessoa tem uma `key` ao acaso, a mesma
 *   do anúncio.
 */

const MAX_RESIDENTS = 10;
const MAX_RESULTS = 8;
/** `{roomId}_{studentId}`: pode passar dos 128 caracteres de um id simples. */
const RESIDENCY_ID = /^[A-Za-z0-9_-]{1,260}$/;

const residencies = () => db.collection('residencies');
const text = (value: unknown) => (typeof value === 'string' ? value.trim() : '');

async function ownRoom(uid: string, roomId: string): Promise<DocumentSnapshot> {
  const room = await db.doc(`rooms/${roomId}`).get();
  if (!room.exists || room.get('ownerId') !== uid) {
    throw fail('not-found', 'Este quarto já não existe.');
  }
  return room;
}

/** Refaz `linkedResidents` a partir de quem confirmou. */
async function publishResidents(roomId: string): Promise<void> {
  await db.runTransaction(async (tx) => {
    const roomRef = db.doc(`rooms/${roomId}`);
    const [room, active] = await Promise.all([
      tx.get(roomRef),
      tx.get(residencies().where('roomId', '==', roomId).where('status', '==', 'active')),
    ]);
    if (!room.exists) return;
    const people = await Promise.all(
      active.docs.map(async (residency) => {
        const uid = residency.get('studentId') as string;
        const [user, profile] = await Promise.all([
          tx.get(db.doc(`users/${uid}`)),
          tx.get(db.doc(`roommateProfiles/${uid}`)),
        ]);
        return user.exists
          ? {
              ref: residency.ref,
              // Ao acaso: o anúncio é público e não pode levar ao estudante.
              key: text(residency.get('key')) || randomBytes(4).toString('hex'),
              profile: publicResident(user.data(), profile.data()),
            }
          : null;
      }),
    );
    const present = people.filter((p) => p !== null);
    for (const { ref, key, profile } of present) tx.update(ref, { key, profile });
    tx.update(roomRef, { linkedResidents: present.map((p) => ({ key: p.key, ...p.profile })) });
  });
}

/** Estudantes por nome, guardados uns minutos para não os reler a cada pesquisa. */
type Student = { id: string; name: string; university: string; course: string };
const CACHE_MS = 5 * 60_000;
let cache: { at: number; students: Student[] } | null = null;

// ponytail: percorre todos os estudantes em memória; com dezenas de milhares passa a índice.
async function allStudents(): Promise<Student[]> {
  if (cache && Date.now() - cache.at < CACHE_MS) return cache.students;
  const snap = await db
    .collection('users')
    .where('accountType', '==', 'student')
    .select('name', 'university', 'course')
    .get();
  const students = snap.docs.map((d) => ({
    id: d.id,
    name: text(d.get('name')),
    university: text(d.get('university')),
    course: text(d.get('course')),
  }));
  cache = { at: Date.now(), students };
  return students;
}

/**
 * Senhorio: procura a conta de um residente. Só devolve o que chega para a
 * reconhecer. Sem `roomId`, o quarto ainda está a ser publicado.
 */
export const searchStudents = onCall(async (request) => {
  const uid = requireUser(request);
  const search = text((request.data as { name?: unknown } | null)?.name).slice(0, 60);
  if ((request.data as { roomId?: unknown } | null)?.roomId !== undefined) {
    await ownRoom(uid, readId(request.data, 'roomId'));
  } else if ((await db.doc(`users/${uid}`).get()).get('accountType') !== 'landlord') {
    throw fail('permission-denied', 'Só os senhorios podem procurar residentes.');
  }
  if (!isSearchable(search)) return { students: [] };
  await limit(`student-search:${uid}`, 60);

  const found = (await allStudents())
    .filter((s) => matchesName(s.name, search))
    .slice(0, MAX_RESULTS);
  const visible = await Promise.all(found.map(async (s) => !(await hasBlocked(s.id, uid))));
  return { students: found.filter((_, i) => visible[i]) };
});

/**
 * Senhorio: associa um estudante à casa, ou sugere dados em falta enquanto ele não
 * confirma. Nada aparece no anúncio antes da confirmação.
 */
export const addResident = onCall(async (request) => {
  const uid = requireUser(request);
  const roomId = readId(request.data, 'roomId');
  const studentId = readId(request.data, 'studentId');
  const raw = (request.data as { suggestion?: unknown }).suggestion;
  await limit(`resident-add:${uid}`, 40);

  const [room, student, landlord] = await Promise.all([
    ownRoom(uid, roomId),
    db.doc(`users/${studentId}`).get(),
    db.doc(`users/${uid}`).get(),
  ]);
  if (student.get('accountType') !== 'student' || (await hasBlocked(studentId, uid))) {
    throw fail('not-found', 'Este estudante já não está disponível.');
  }

  const ref = residencies().doc(`${roomId}_${studentId}`);
  const roomTitle = room.get('title') as string;
  const isNew = await db.runTransaction(async (tx) => {
    const [current, all] = await Promise.all([
      tx.get(ref),
      tx.get(residencies().where('roomId', '==', roomId)),
    ]);
    const status = current.get('status') as string | undefined;
    if (status === 'active') throw fail('failed-precondition', 'Esta pessoa já vive nesta casa.');
    // Recusou: o senhorio não volta a insistir.
    if (status === 'declined') {
      throw fail('failed-precondition', 'Esta pessoa recusou aparecer nesta casa.');
    }
    const manual = (room.get('residents.genders') as unknown[] | undefined)?.length ?? 0;
    const linked = all.docs.filter((d) => d.get('status') !== 'declined' && d.id !== ref.id).length;
    if (manual + linked >= MAX_RESIDENTS) {
      throw fail('failed-precondition', 'Já chegou ao limite de residentes nesta casa.');
    }
    tx.set(
      ref,
      {
        roomId,
        roomTitle,
        landlordId: uid,
        landlordName: firstName(landlord.get('name')),
        studentId,
        studentName: text(student.get('name')),
        status: 'pending',
        ...(raw === undefined ? {} : { suggestion: cleanSuggestion(raw) }),
        ...(current.exists ? {} : { createdAt: FieldValue.serverTimestamp() }),
        updatedAt: FieldValue.serverTimestamp(),
      },
      { merge: true },
    );
    return !current.exists;
  });

  if (isNew) {
    await sendPush(studentId, 'bookings', (lang) => ({
      ...addedPush(firstName(landlord.get('name')), roomTitle, lang),
      path: '/casa',
      data: { type: 'resident_added', roomId },
    }));
  }
  return { status: 'pending' };
});

/** Estudante: confirma que vive na casa, ou recusa. */
export const answerResidency = onCall(async (request) => {
  const uid = requireUser(request);
  const id = readId(request.data, 'residencyId', RESIDENCY_ID);
  const accept = (request.data as { accept?: unknown }).accept;
  if (typeof accept !== 'boolean') throw new HttpsError('invalid-argument', 'Pedido inválido.');

  const ref = residencies().doc(id);
  const userRef = db.doc(`users/${uid}`);
  const profileRef = db.doc(`roommateProfiles/${uid}`);
  const residency = await db.runTransaction(async (tx) => {
    const [current, user, profile] = await Promise.all([
      tx.get(ref),
      tx.get(userRef),
      tx.get(profileRef),
    ]);
    if (!current.exists || current.get('studentId') !== uid) {
      throw fail('not-found', 'Este pedido já não existe.');
    }
    if (current.get('status') !== 'pending') return null;
    const now = FieldValue.serverTimestamp();
    tx.update(ref, {
      status: accept ? 'active' : 'declined',
      suggestion: FieldValue.delete(),
      updatedAt: now,
    });
    if (accept) {
      // Ao confirmar, o que o senhorio sugeriu preenche só o que estava vazio.
      const s = cleanSuggestion(current.get('suggestion'));
      tx.set(
        profileRef,
        {
          gender: profile.get('gender') ?? s.gender,
          age: profile.get('age') ?? s.age,
          occupation: profile.get('occupation') ?? s.occupation ?? 'student',
          answers: profile.get('answers') ?? {},
          updatedAt: now,
        },
        { merge: true },
      );
      const fill = {
        ...(!text(user.get('course')) && s.detail ? { course: s.detail } : {}),
        ...(!(user.get('hobbies') as unknown[] | undefined)?.length && s.hobbies.length
          ? { hobbies: s.hobbies }
          : {}),
      };
      if (Object.keys(fill).length > 0) tx.update(userRef, fill);
    }
    return { landlordId: current.get('landlordId'), roomId: current.get('roomId'), user };
  });
  if (!residency || !accept) return { status: accept ? 'active' : 'declined' };

  await publishResidents(residency.roomId);
  await sendPush(residency.landlordId, 'bookings', (lang) => ({
    ...confirmedPush(firstName(residency.user.get('name')), lang),
    path: `/residentes/${residency.roomId}`,
    data: { type: 'resident_confirmed', roomId: residency.roomId },
  }));
  return { status: 'active' };
});

/** Senhorio ou estudante: a pessoa saiu da casa. Sai logo do anúncio. */
export const removeResident = onCall(async (request) => {
  const uid = requireUser(request);
  const ref = residencies().doc(readId(request.data, 'residencyId', RESIDENCY_ID));
  const residency = await ref.get();
  if (!residency.exists) return { removed: true };
  if (![residency.get('landlordId'), residency.get('studentId')].includes(uid)) {
    throw fail('permission-denied', 'Não pode alterar este residente.');
  }
  // Uma recusa fica guardada, para o senhorio não voltar a pedir.
  if (residency.get('status') === 'declined') return { removed: true };
  await ref.delete();
  await publishResidents(residency.get('roomId'));
  return { removed: true };
});

/**
 * Estudante: o match com cada pessoa que vive na casa. Devolve só os temas, por
 * `key`; as respostas nunca saem daqui.
 */
export const compareRoommates = onCall(async (request) => {
  const uid = requireUser(request);
  const roomId = readId(request.data, 'roomId');
  await limit(`roommates:${uid}`, 120);

  const activeQuery = residencies().where('roomId', '==', roomId).where('status', '==', 'active');
  let active = await activeQuery.get();
  // Confirmados antes de haver `key`.
  if (active.docs.some((d) => !d.get('key'))) {
    await publishResidents(roomId);
    active = await activeQuery.get();
  }
  const answersOf = async (id: string) =>
    (await db.doc(`roommateProfiles/${id}`).get()).get('answers') as
      | Record<string, unknown>
      | undefined;
  const [mine, room, habits, linked] = await Promise.all([
    answersOf(uid),
    db.doc(`rooms/${roomId}`).get(),
    db.doc(`residentHabits/${roomId}`).get(),
    Promise.all(
      active.docs
        .filter((d) => d.get('studentId') !== uid)
        .map(async (d) => ({
          key: text(d.get('key')),
          answers: await answersOf(d.get('studentId') as string),
        })),
    ),
  ]);
  // Só quem ainda está no anúncio: uma pessoa removida deixa de contar.
  const manual = ((room.get('residents.keys') as unknown[] | undefined) ?? [])
    .filter((key): key is string => typeof key === 'string' && key !== '')
    .map((key) => ({ key, answers: habits.data()?.answers?.[key] as unknown }));
  const house = [...linked, ...manual];
  const residents = comparePeople(mine, house);
  return {
    residents,
    me: text(active.docs.find((d) => d.get('studentId') === uid)?.get('key')) || null,
    // Build 28: um só cartão para a casa toda.
    ...compareHabits(
      mine,
      house.map(({ answers }) => cleanAnswers(answers)),
    ),
    known: residents.some((r) => r.known),
  };
});

async function refreshHomes(studentId: string): Promise<void> {
  const homes = await residencies()
    .where('studentId', '==', studentId)
    .where('status', '==', 'active')
    .get();
  await Promise.all(homes.docs.map((d) => publishResidents(d.get('roomId'))));
}

const changed = (
  before: DocumentSnapshot | undefined,
  after: DocumentSnapshot | undefined,
  fields: string[],
) => fields.some((f) => JSON.stringify(before?.get(f)) !== JSON.stringify(after?.get(f)));

/** O estudante mudou o perfil: o anúncio da casa acompanha. */
export const onRoommateProfileWritten = onDocumentWritten(
  'roommateProfiles/{uid}',
  async ({ data, params }) => {
    if (changed(data?.before, data?.after, ['gender', 'age', 'occupation'])) {
      await refreshHomes(params.uid);
    }
  },
);

export const onStudentProfileWritten = onDocumentWritten('users/{uid}', async (event) => {
  const { data, params } = event;
  if (data?.after.exists && changed(data.before, data.after, ['course', 'hobbies'])) {
    await refreshHomes(params.uid);
  }
});

async function deleteResidencies(field: 'roomId' | 'studentId', id: string): Promise<string[]> {
  const snap = await residencies().where(field, '==', id).get();
  await Promise.all(snap.docs.map((d) => d.ref.delete()));
  return snap.docs.map((d) => d.get('roomId') as string);
}

/** Conta apagada: o perfil desaparece dos anúncios. */
export const onRoommateDeleted = onDocumentDeleted('users/{uid}', async ({ params }) => {
  try {
    await db.doc(`roommateProfiles/${params.uid}`).delete();
    const rooms = await deleteResidencies('studentId', params.uid);
    await Promise.all(rooms.map(publishResidents));
  } catch (error) {
    logger.error('onRoommateDeleted', error instanceof Error ? error.message : error);
    throw error;
  }
});

export const onResidenceDeleted = onDocumentDeleted('rooms/{roomId}', async ({ params }) => {
  await db.doc(`residentHabits/${params.roomId}`).delete();
  await deleteResidencies('roomId', params.roomId);
});
