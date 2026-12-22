/**
 * Copia as imagens do Cloudinary para o Firebase Storage e atualiza o Firestore.
 *
 *   GOOGLE_APPLICATION_CREDENTIALS=/caminho/service-account.json \
 *     node --env-file=.env --import tsx scripts/migrate-images.ts          # só mostra
 *   ... scripts/migrate-images.ts --apply                                  # escreve
 *
 * - Quartos: cada foto `{ publicId }` passa a `{ publicId: null, url, thumbUrl }`
 *   (versões 1600 px e 600×450 geradas pelo próprio Cloudinary).
 * - Perfis: `photo` passa a Storage (512×512, corte pelo rosto) e o novo
 *   `photoURL` é copiado para conversas, pedidos e quartos do utilizador.
 * - Pedidos e conversas: `room.photo` passa à miniatura nova do quarto.
 *
 * Pode correr várias vezes: o que já está no Storage é ignorado. Fotos do seed
 * (picsum) ficam como estão. Usa EXPO_PUBLIC_CLOUDINARY_CLOUD_NAME e
 * EXPO_PUBLIC_FIREBASE_STORAGE_BUCKET do `.env`.
 */
import { randomUUID } from 'node:crypto';
import { getApps, initializeApp } from 'firebase-admin/app';
import { type DocumentReference, getFirestore } from 'firebase-admin/firestore';
import { getStorage } from 'firebase-admin/storage';

import { storagePaths } from '../src/lib/storage-paths';

const PROJECT_ID = 'agyliza-app';
const APPLY = process.argv.includes('--apply');
const CLOUD_NAME = process.env.EXPO_PUBLIC_CLOUDINARY_CLOUD_NAME;
const BUCKET = process.env.EXPO_PUBLIC_FIREBASE_STORAGE_BUCKET;

if (!CLOUD_NAME || !BUCKET) {
  console.error(
    'Faltam EXPO_PUBLIC_CLOUDINARY_CLOUD_NAME e/ou EXPO_PUBLIC_FIREBASE_STORAGE_BUCKET.',
  );
  process.exit(1);
}

if (getApps().length === 0) initializeApp({ projectId: PROJECT_ID, storageBucket: BUCKET });
const db = getFirestore();
const bucket = getStorage().bucket();

const TRANSFORMS = {
  full: 'w_1600,h_1600,c_limit,f_jpg,q_70',
  thumb: 'w_600,h_450,c_fill,f_jpg,q_70',
  avatar: 'w_512,h_512,c_fill,g_face,f_jpg,q_85',
} as const;

const cloudinaryUrl = (publicId: string, transform: string) =>
  `https://res.cloudinary.com/${CLOUD_NAME}/image/upload/${transform}/${publicId}`;

const fileId = () => randomUUID().replaceAll('-', '');

/** Descarrega do Cloudinary e envia para o Storage; devolve o URL de download. */
async function copy(sourceUrl: string, path: string): Promise<string> {
  if (!APPLY) return `(storage) ${path}`;
  const response = await fetch(sourceUrl);
  if (!response.ok) throw new Error(`Cloudinary ${response.status}: ${sourceUrl}`);
  const data = Buffer.from(await response.arrayBuffer());
  const token = randomUUID();
  await bucket.file(path).save(data, {
    contentType: 'image/jpeg',
    metadata: {
      cacheControl: 'public, max-age=31536000, immutable',
      metadata: { firebaseStorageDownloadTokens: token },
    },
  });
  return `https://firebasestorage.googleapis.com/v0/b/${bucket.name}/o/${encodeURIComponent(path)}?alt=media&token=${token}`;
}

async function write(ref: DocumentReference, data: Record<string, unknown>) {
  if (APPLY) await ref.update(data);
}

type Photo = { publicId?: string | null; url?: string; thumbUrl?: string | null } | string;

/** Miniatura nova de cada quarto migrado (para os pedidos e conversas). */
const newThumbs = new Map<string, string>();

async function migrateRooms() {
  const rooms = await db.collection('rooms').get();
  for (const room of rooms.docs) {
    const ownerId = room.get('ownerId') as string;
    const photos = (room.get('photos') as Photo[] | undefined) ?? [];
    if (!photos.some((p) => typeof p === 'object' && p?.publicId)) continue;

    const migrated = [];
    for (const photo of photos) {
      if (typeof photo === 'string' || !photo?.publicId) {
        migrated.push(photo);
        continue;
      }
      const paths = storagePaths.roomPhoto(ownerId, fileId());
      const thumbUrl = await copy(cloudinaryUrl(photo.publicId, TRANSFORMS.thumb), paths.thumb);
      const url = await copy(cloudinaryUrl(photo.publicId, TRANSFORMS.full), paths.full);
      migrated.push({ publicId: null, url, thumbUrl });
    }
    const cover = migrated[0];
    if (cover && typeof cover === 'object' && cover.thumbUrl)
      newThumbs.set(room.id, cover.thumbUrl);

    console.log(`quarto ${room.id}: ${photos.length} fotos`);
    await write(room.ref, { photos: migrated });
  }
}

/** `room.photo` em pedidos e conversas: passa à miniatura nova do quarto. */
async function migrateRoomSnapshots() {
  for (const collection of ['bookings', 'conversations']) {
    const docs = await db.collection(collection).get();
    for (const doc of docs.docs) {
      const thumb = newThumbs.get(doc.get('roomId') as string);
      const current = doc.get('room.photo') as string | undefined;
      if (!thumb || !current?.includes('res.cloudinary.com')) continue;
      console.log(`${collection} ${doc.id}: room.photo`);
      await write(doc.ref, { 'room.photo': thumb });
    }
  }
}

async function migrateAvatars() {
  const users = await db.collection('users').get();
  for (const user of users.docs) {
    const photo = user.get('photo') as { publicId?: string | null } | undefined;
    if (!photo?.publicId) continue;

    const url = await copy(
      cloudinaryUrl(photo.publicId, TRANSFORMS.avatar),
      storagePaths.avatar(user.id, fileId()),
    );
    console.log(`perfil ${user.id}: foto`);
    await write(user.ref, { photo: { publicId: null, url }, photoURL: url });

    // Cópias desnormalizadas do photoURL (como `propagateIdentity` na app).
    const [conversations, bookings, rooms] = await Promise.all([
      db.collection('conversations').where('members', 'array-contains', user.id).get(),
      db.collection('bookings').where('studentId', '==', user.id).get(),
      db.collection('rooms').where('ownerId', '==', user.id).get(),
    ]);
    for (const c of conversations.docs)
      await write(c.ref, { [`participants.${user.id}.photoURL`]: url });
    for (const b of bookings.docs) await write(b.ref, { 'student.photoURL': url });
    for (const r of rooms.docs) await write(r.ref, { ownerPhotoURL: url });
  }
}

async function main() {
  console.log(APPLY ? 'A migrar (--apply)…' : 'Simulação (sem --apply, nada é escrito)…');
  await migrateRooms();
  await migrateRoomSnapshots();
  await migrateAvatars();
  console.log('Concluído.');
}

main().catch((error) => {
  console.error(error);
  process.exit(1);
});
