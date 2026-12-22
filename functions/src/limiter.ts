import { createHash } from 'node:crypto';
import { FieldValue, Timestamp } from 'firebase-admin/firestore';

import { db } from './firebase';

const HOUR_MS = 60 * 60_000;

/**
 * Conta os pedidos de uma chave durante uma hora (`emailLimits/{sha256}`, sem
 * guardar emails nem IPs). As regras do Firestore não dão acesso à coleção.
 * `expireAt` serve para uma política TTL opcional que apaga os antigos.
 */
export async function allow(key: string, max: number): Promise<boolean> {
  const id = createHash('sha256').update(key).digest('hex');
  const ref = db.collection('emailLimits').doc(id);
  return db.runTransaction(async (tx) => {
    const snap = await tx.get(ref);
    const now = Date.now();
    const resetAt = snap.get('resetAt') as Timestamp | undefined;
    if (!snap.exists || !resetAt || resetAt.toMillis() <= now) {
      const expireAt = Timestamp.fromMillis(now + HOUR_MS);
      tx.set(ref, { count: 1, resetAt: expireAt, expireAt });
      return true;
    }
    if ((snap.get('count') as number) >= max) return false;
    tx.update(ref, { count: FieldValue.increment(1) });
    return true;
  });
}
