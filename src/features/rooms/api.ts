import {
  collection,
  type DocumentData,
  doc,
  getDoc,
  getDocs,
  limit,
  orderBy,
  type QueryConstraint,
  type QueryDocumentSnapshot,
  query,
  serverTimestamp,
  setDoc,
  startAfter,
  Timestamp,
  updateDoc,
  where,
} from 'firebase/firestore';
import { db } from '@/lib/firebase';
import type { RoomFilters } from './queries';
import { type Room, type RoomForm, roomSchema } from './schemas';

const PAGE = 20;

/** Cursor de paginação: a última snapshot devolvida, passada a `startAfter`. */
export type RoomCursor = QueryDocumentSnapshot<DocumentData> | null;

/** Foto já enviada para o Cloudinary (o que fica guardado no Firestore). */
export type RoomPhotoInput = { publicId: string | null; url: string };

const toRoom = (d: { id: string; data: () => unknown }): Room =>
  roomSchema.parse({ id: d.id, ...(d.data() as object) });

export async function searchRooms(f: RoomFilters, cursor: RoomCursor) {
  const constraints: QueryConstraint[] = [where('status', '==', 'available')];

  if (f.city) constraints.push(where('city', '==', f.city));

  // O Firestore só ordena; preço, tipo, comodidades e data são filtrados no cliente.
  if (f.sort === 'price_asc') {
    constraints.push(orderBy('pricePerMonth', 'asc'));
  } else if (f.sort === 'price_desc') {
    constraints.push(orderBy('pricePerMonth', 'desc'));
  } else {
    constraints.push(orderBy('createdAt', 'desc'));
  }

  constraints.push(...(cursor ? [startAfter(cursor)] : []), limit(PAGE));

  const snap = await getDocs(query(collection(db, 'rooms'), ...constraints));
  const rooms = snap.docs.map(toRoom);
  const last = snap.docs.at(-1);

  return {
    rooms,
    nextCursor: snap.docs.length === PAGE ? (last ?? null) : null,
  };
}

export async function fetchRoom(id: string): Promise<Room> {
  const snap = await getDoc(doc(db, 'rooms', id));
  if (!snap.exists()) throw new Error('Quarto não encontrado');
  return toRoom(snap);
}

export async function fetchMyRooms(ownerId: string): Promise<Room[]> {
  const snap = await getDocs(
    query(collection(db, 'rooms'), where('ownerId', '==', ownerId), orderBy('createdAt', 'desc')),
  );
  return snap.docs.map(toRoom);
}

/** Campos de conteúdo comuns à criação e à edição. */
function roomContent(form: RoomForm) {
  return {
    title: form.title,
    description: form.description,
    city: form.city,
    area: form.area,
    approxLocation: form.approxLocation,
    pricePerMonth: form.pricePerMonth,
    billsIncluded: form.billsIncluded,
    roomType: form.roomType,
    furnished: form.furnished,
    privateBathroom: form.privateBathroom,
    floor: form.floor,
    availableFrom: Timestamp.fromDate(form.availableFrom),
    rules: form.rules,
  };
}

export async function createRoom(
  ownerId: string,
  owner: { name: string; photoURL: string | null; ownerType: Room['ownerType'] },
  input: { form: RoomForm; photos: RoomPhotoInput[] },
): Promise<Room> {
  const ref = doc(collection(db, 'rooms'));

  await setDoc(ref, {
    ownerId,
    ownerName: owner.name,
    ownerPhotoURL: owner.photoURL,
    ownerType: owner.ownerType,
    ...roomContent(input.form),
    // A ordem escolhida é a ordem guardada; a 1.ª foto é a capa.
    photos: input.photos,
    status: 'available',
    // `Timestamp.now()` (em vez de `serverTimestamp()`) para a leitura
    // imediata abaixo já devolver uma data concreta.
    createdAt: Timestamp.now(),
  });

  const snap = await getDoc(ref);
  return toRoom(snap);
}

/**
 * Edita um quarto existente. `photos` é o array final (fotos antigas mantidas +
 * novas já enviadas). As fotos removidas deixam de estar no array mas continuam
 * no Cloudinary — ver TODO abaixo.
 */
export async function updateRoom(
  roomId: string,
  input: { form: RoomForm; photos: RoomPhotoInput[] },
): Promise<Room> {
  const ref = doc(db, 'rooms', roomId);

  // TODO(cloud-function): apagar do Cloudinary as fotos que saíram do array
  // (destructive upload / Admin API) quando existir uma Cloud Function.
  await updateDoc(ref, {
    ...roomContent(input.form),
    photos: input.photos,
    updatedAt: serverTimestamp(),
  });

  const snap = await getDoc(ref);
  return toRoom(snap);
}
