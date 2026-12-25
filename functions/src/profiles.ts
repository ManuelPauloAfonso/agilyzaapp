import { onDocumentWritten } from 'firebase-functions/v2/firestore';
import { onCall } from 'firebase-functions/v2/https';

import { fail, limit, readId, requireUser } from './callable';
import { db } from './firebase';
import { publicProfile } from './profiles-core';

/** Há uma conversa (um match também a abre) ou uma proposta entre os dois. */
async function haveDealt(a: string, b: string): Promise<boolean> {
  const pair = (landlord: string, student: string) => [
    db
      .collection('conversations')
      .where('ownerId', '==', landlord)
      .where('tenantId', '==', student)
      .limit(1)
      .get(),
    db
      .collection('bookings')
      .where('landlordId', '==', landlord)
      .where('studentId', '==', student)
      .limit(1)
      .get(),
  ];
  const found = await Promise.all([...pair(a, b), ...pair(b, a)]);
  return found.some((snap) => !snap.empty);
}

/**
 * Perfil de outra pessoa. `users/{uid}` só o próprio lê: tem o email, o telemóvel e
 * o NIF, e as regras do Firestore não escondem campos.
 */
export const userProfile = onCall(async (request) => {
  const uid = requireUser(request);
  const other = readId(request.data, 'uid');
  await limit(`profile:${uid}`, 200);
  const user = await db.doc(`users/${other}`).get();
  // A mesma resposta nos dois casos: não diz se a conta existe.
  if (!user.exists || (other !== uid && !(await haveDealt(uid, other)))) {
    throw fail('not-found', 'Esta conta já não existe.');
  }
  return publicProfile(user.data() ?? {});
});

/** As versões antigas da app ainda enviam o telemóvel na proposta: não fica guardado. */
export const onBookingContact = onDocumentWritten('bookings/{id}', async ({ data }) => {
  const after = data?.after;
  if (after?.exists && after.get('phone')) await after.ref.update({ phone: '' });
});
