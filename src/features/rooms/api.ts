import {
  collection,
  type DocumentData,
  doc,
  getDoc,
  getDocsFromServer,
  limit,
  onSnapshot,
  orderBy,
  type QueryConstraint,
  type QueryDocumentSnapshot,
  query,
  serverTimestamp,
  startAfter,
  Timestamp,
  updateDoc,
  where,
  writeBatch,
} from 'firebase/firestore';
import { t } from '@/i18n';
import { db } from '@/lib/firebase';
import { isUnknownEmpty, isUnknownMissing } from '@/lib/firestore-read';
import type { RoomFilters } from './queries';
import { encodeResidents, type Resident } from './residents';
import { type Room, type RoomForm, type RoomPhoto, roomSchema } from './schemas';

const PAGE = 20;

/** Cursor de paginação: a última snapshot devolvida, passada a `startAfter`. */
export type RoomCursor = QueryDocumentSnapshot<DocumentData> | null;

/** Foto já enviada para o Cloudinary (o que fica guardado no Firestore). */
export type RoomPhotoInput = RoomPhoto;

const toRoom = (d: { id: string; data: () => unknown }): Room =>
  roomSchema.parse({ id: d.id, ...(d.data() as object) });

function searchQuery(f: RoomFilters, cursor: RoomCursor) {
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

  return query(collection(db, 'rooms'), ...constraints);
}

export async function searchRooms(f: RoomFilters, cursor: RoomCursor) {
  const snap = await getDocsFromServer(searchQuery(f, cursor));
  const rooms = snap.docs.map(toRoom);
  const last = snap.docs.at(-1);

  return {
    rooms,
    nextCursor: snap.docs.length === PAGE ? (last ?? null) : null,
  };
}

export async function fetchRoom(id: string): Promise<Room> {
  const snap = await getDoc(doc(db, 'rooms', id));
  if (!snap.exists()) {
    throw Object.assign(new Error(t('Quarto não encontrado')), { code: 'not-found' });
  }
  return toRoom(snap);
}

/**
 * Avisa quando a primeira página da pesquisa muda (quarto novo, editado, apagado
 * ou em pausa). O primeiro resultado vai marcado com `first`: só interessa se for
 * diferente do que já está guardado.
 */
export function subscribeSearchChanges(
  f: RoomFilters,
  onChange: (ids: string[], first: boolean) => void,
) {
  let first = true;
  return onSnapshot(
    searchQuery(f, null),
    (snap) => {
      if (isUnknownEmpty(snap)) return;
      onChange(
        snap.docs.map((d) => d.id),
        first,
      );
      first = false;
    },
    (error) => {
      if (__DEV__) console.warn('[rooms] onSnapshot', error);
    },
  );
}

/**
 * Um quarto em tempo real. `null` quando deixou de existir ou de se poder ver
 * (apagado, em pausa ou arrendado).
 */
export function subscribeRoom(id: string, onNext: (room: Room | null) => void) {
  return onSnapshot(
    doc(db, 'rooms', id),
    (snap) => {
      if (!isUnknownMissing(snap)) onNext(snap.exists() ? toRoom(snap) : null);
    },
    (error) => {
      if (error.code === 'permission-denied') onNext(null);
    },
  );
}

export async function fetchMyRooms(ownerId: string): Promise<Room[]> {
  const snap = await getDocsFromServer(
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
    houseRooms: form.houseRooms,
    availableFrom: Timestamp.fromDate(form.availableFrom),
    rules: form.rules,
  };
}

/** Residente sem conta de um quarto novo, com os hábitos (privados). */
export type NewResident = { resident: Resident; answers: Partial<Record<string, number>> };

export async function createRoom(
  ownerId: string,
  owner: { name: string; photoURL: string | null; ownerType: Room['ownerType'] },
  input: { form: RoomForm; photos: RoomPhotoInput[]; residents: NewResident[] },
): Promise<Room> {
  const ref = doc(collection(db, 'rooms'));
  const { residents } = input;

  const batch = writeBatch(db);
  batch.set(ref, {
    ownerId,
    ownerName: owner.name,
    ownerPhotoURL: owner.photoURL,
    ownerType: owner.ownerType,
    ...roomContent(input.form),
    // A ordem escolhida é a ordem guardada; a 1.ª foto é a capa.
    photos: input.photos,
    ...(residents.length > 0
      ? { residents: encodeResidents(residents.map((r) => r.resident)) }
      : {}),
    status: 'available',
    // `Timestamp.now()` (em vez de `serverTimestamp()`) para a leitura
    // imediata abaixo já devolver uma data concreta.
    createdAt: Timestamp.now(),
  });
  if (residents.length > 0) {
    // À parte: o anúncio é público e os hábitos não.
    batch.set(doc(db, 'residentHabits', ref.id), {
      ownerId,
      answers: Object.fromEntries(residents.map((r) => [r.resident.key, r.answers])),
    });
  }
  await batch.commit();

  const snap = await getDoc(ref);
  return toRoom(snap);
}

/**
 * Edita um quarto existente. `photos` é o array final (fotos antigas mantidas +
 * novas já enviadas). A Cloud Function `onRoomWritten` apaga do Storage as
 * fotos que saíram do array.
 */
export async function updateRoom(
  roomId: string,
  input: { form: RoomForm; photos: RoomPhotoInput[] },
): Promise<Room> {
  const ref = doc(db, 'rooms', roomId);

  await updateDoc(ref, {
    ...roomContent(input.form),
    photos: input.photos,
    updatedAt: serverTimestamp(),
  });

  const snap = await getDoc(ref);
  return toRoom(snap);
}
