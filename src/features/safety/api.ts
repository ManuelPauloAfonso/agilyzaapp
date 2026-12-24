import { deleteUser, EmailAuthProvider, reauthenticateWithCredential } from 'firebase/auth';
import {
  collection,
  deleteDoc,
  doc,
  getDocs,
  getDocsFromServer,
  orderBy,
  query,
  serverTimestamp,
  setDoc,
  where,
} from 'firebase/firestore';
import { signOutFromGoogle } from '@/features/auth/google-signin';
import { t } from '@/i18n';
import { auth, db } from '@/lib/firebase';
import { type BlockedUser, blockedUserSchema, type ReportInput } from './schemas';

// ---------------------------------------------------------------------------
// Denúncias
// ---------------------------------------------------------------------------

export async function createReport(reporterId: string, input: ReportInput) {
  const ref = doc(collection(db, 'reports'));
  await setDoc(ref, {
    type: input.type,
    targetId: input.targetId,
    reason: input.reason,
    details: input.details?.trim() || null,
    reporterId,
    createdAt: serverTimestamp(),
    status: 'open',
  });
}

// ---------------------------------------------------------------------------
// Utilizadores bloqueados (users/{uid}/blocked/{otherUid})
// ---------------------------------------------------------------------------

const blockedRef = (uid: string) => collection(db, 'users', uid, 'blocked');

export async function blockUser(
  uid: string,
  other: { uid: string; name: string; photoURL: string | null },
) {
  await setDoc(doc(blockedRef(uid), other.uid), {
    blockedUid: other.uid,
    name: other.name,
    photoURL: other.photoURL,
    createdAt: serverTimestamp(),
  });
}

export async function unblockUser(uid: string, otherUid: string) {
  await deleteDoc(doc(blockedRef(uid), otherUid));
}

export async function fetchBlockedUsers(uid: string): Promise<BlockedUser[]> {
  const snap = await getDocsFromServer(query(blockedRef(uid), orderBy('createdAt', 'desc')));
  return snap.docs.map((d) =>
    blockedUserSchema.parse({ ...(d.data() as object), blockedUid: d.id }),
  );
}

// ---------------------------------------------------------------------------
// Apagar conta
// ---------------------------------------------------------------------------

/** Apaga favoritos, bloqueados, notificações, os quartos do utilizador e o documento users/{uid}. */
export async function deleteUserData(uid: string): Promise<void> {
  const favorites = await getDocs(collection(db, 'users', uid, 'favorites'));
  const blocked = await getDocs(collection(db, 'users', uid, 'blocked'));
  const notifications = await getDocs(collection(db, 'users', uid, 'notifications'));
  const rooms = await getDocs(query(collection(db, 'rooms'), where('ownerId', '==', uid)));

  await Promise.all([
    ...favorites.docs.map((d) => deleteDoc(d.ref)),
    ...blocked.docs.map((d) => deleteDoc(d.ref)),
    ...notifications.docs.map((d) => deleteDoc(d.ref)),
    // TODO(cloud-function): apagar as fotos destes quartos no Cloudinary numa
    // Cloud Function futura (destructive upload / Admin API). Aqui só se
    // apagam os documentos do Firestore.
    ...rooms.docs.map((d) => deleteDoc(d.ref)),
  ]);

  await deleteDoc(doc(db, 'users', uid));
}

/**
 * Apaga a conta na totalidade. A ordem importa: o Firestore é apagado
 * primeiro (ainda com a sessão válida, para as regras autorizarem) e só
 * depois a conta do Auth, que remove a sessão.
 */
export async function deleteUserAccount(): Promise<void> {
  const user = auth.currentUser;
  if (!user) throw new Error(t('Sessão necessária'));

  await deleteUserData(user.uid);
  await deleteUser(user);
  await signOutFromGoogle();
}

/** Reautenticação com palavra-passe (Firebase exige login recente para apagar). */
export async function reauthenticateWithPassword(password: string): Promise<void> {
  const user = auth.currentUser;
  if (!user) throw new Error(t('Sessão necessária'));
  const email = user.email;
  if (!email) throw new Error(t('Não foi possível identificar o email da conta'));

  await reauthenticateWithCredential(user, EmailAuthProvider.credential(email, password));
}
