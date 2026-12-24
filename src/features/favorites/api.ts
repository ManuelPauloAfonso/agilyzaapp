import {
  collection,
  deleteDoc,
  doc,
  getDoc,
  getDocsFromServer,
  orderBy,
  query,
  serverTimestamp,
  setDoc,
} from 'firebase/firestore';
import { roomSchema } from '@/features/rooms/schemas';
import { isOfflineError } from '@/lib/errors';
import { db } from '@/lib/firebase';
import { favoriteSchema, type SavedRoom } from './schemas';

const favoritesRef = (uid: string) => collection(db, 'users', uid, 'favorites');

/** Ids guardados (o id do documento é o `roomId`). */
export async function fetchFavoriteIds(uid: string): Promise<Set<string>> {
  const snap = await getDocsFromServer(favoritesRef(uid));
  return new Set(snap.docs.map((d) => d.id));
}

/** Documento de favorito → roomId + createdAt (a ordem vem do `orderBy`). */
const toFavorite = (id: string, data: unknown): { roomId: string; createdAt: Date } => {
  const parsed = favoriteSchema.safeParse(data);
  const createdAt = parsed.success && parsed.data.createdAt ? parsed.data.createdAt : new Date(0);
  return { roomId: parsed.success ? parsed.data.roomId : id, createdAt };
};

/**
 * Lista de guardados, mais recente primeiro. Lê os quartos um a um; tolera
 * apagados e não legíveis (pausados/arrendados por outro dono) devolvendo
 * `room: null`, para que o ecrã mostre "Indisponível" e permita remover.
 */
export async function fetchFavoriteRooms(uid: string): Promise<SavedRoom[]> {
  const snap = await getDocsFromServer(query(favoritesRef(uid), orderBy('createdAt', 'desc')));
  const favorites = snap.docs.map((d) => toFavorite(d.id, d.data()));

  const results = await Promise.allSettled(
    favorites.map((f) => getDoc(doc(db, 'rooms', f.roomId))),
  );

  // Sem rede não se sabe se o quarto existe: falha tudo em vez de "Indisponível".
  const offline = results.find((r) => r.status === 'rejected' && isOfflineError(r.reason));
  if (offline?.status === 'rejected') throw offline.reason;

  return favorites.map((f, i) => {
    const res = results[i];
    if (res.status !== 'fulfilled' || !res.value.exists()) {
      return { roomId: f.roomId, createdAt: f.createdAt, room: null, available: false };
    }
    const parsed = roomSchema.safeParse({ id: res.value.id, ...res.value.data() });
    if (!parsed.success) {
      return { roomId: f.roomId, createdAt: f.createdAt, room: null, available: false };
    }
    return {
      roomId: f.roomId,
      createdAt: f.createdAt,
      room: parsed.data,
      available: parsed.data.status === 'available',
    };
  });
}

export async function addFavorite(uid: string, roomId: string) {
  await setDoc(doc(favoritesRef(uid), roomId), { roomId, createdAt: serverTimestamp() });
}

export async function removeFavorite(uid: string, roomId: string) {
  await deleteDoc(doc(favoritesRef(uid), roomId));
}
