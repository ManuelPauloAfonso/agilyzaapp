import {
  collection,
  type DocumentData,
  doc,
  getDoc,
  getDocsFromServer,
  increment,
  limit,
  onSnapshot,
  orderBy,
  type QueryDocumentSnapshot,
  query,
  serverTimestamp,
  setDoc,
  startAfter,
  updateDoc,
  where,
  writeBatch,
} from 'firebase/firestore';
import { t } from '@/i18n';
import { db } from '@/lib/firebase';
import { isUnknownEmpty, isUnknownMissing } from '@/lib/firestore-read';
import { type Conversation, conversationSchema, type Message, messageSchema } from './schemas';

const MESSAGES_PAGE = 50;

export const conversationId = (roomId: string, tenantId: string) => `${roomId}_${tenantId}`;

const toConversation = (d: { id: string; data: () => unknown }): Conversation =>
  conversationSchema.parse({ id: d.id, ...(d.data() as object) });

const toMessage = (d: { id: string; data: () => unknown }): Message =>
  messageSchema.parse({ id: d.id, ...(d.data() as object) });

const conversationsQuery = (uid: string) =>
  query(
    collection(db, 'conversations'),
    where('members', 'array-contains', uid),
    orderBy('updatedAt', 'desc'),
  );

export async function fetchConversation(id: string): Promise<Conversation | null> {
  const snap = await getDoc(doc(db, 'conversations', id));
  if (!snap.exists()) return null;
  return toConversation(snap);
}

export async function fetchConversations(uid: string): Promise<Conversation[]> {
  const snap = await getDocsFromServer(conversationsQuery(uid));
  return snap.docs.map(toConversation);
}

/** Uma conversa em tempo real (a leitura do outro participante atualiza o recibo). */
export function subscribeConversation(
  id: string,
  onNext: (conversation: Conversation | null) => void,
  onError: (error: Error) => void,
) {
  return onSnapshot(
    doc(db, 'conversations', id),
    (snap) => {
      if (!isUnknownMissing(snap)) onNext(snap.exists() ? toConversation(snap) : null);
    },
    onError,
  );
}

export function subscribeConversations(
  uid: string,
  onNext: (conversations: Conversation[]) => void,
) {
  return onSnapshot(conversationsQuery(uid), (snap) => {
    if (isUnknownEmpty(snap)) return;
    onNext(snap.docs.map(toConversation));
  });
}

export type MessagesCursor = QueryDocumentSnapshot<DocumentData> | null;

export type MessagesPage = { messages: Message[]; nextCursor: MessagesCursor };

export async function fetchMessagesPage(
  conversationId: string,
  cursor: MessagesCursor,
): Promise<MessagesPage> {
  const q = query(
    collection(db, 'conversations', conversationId, 'messages'),
    orderBy('createdAt', 'desc'),
    ...(cursor ? [startAfter(cursor)] : []),
    limit(MESSAGES_PAGE),
  );
  const snap = await getDocsFromServer(q);
  const messages = snap.docs.map(toMessage);
  const last = snap.docs.at(-1);
  return {
    messages,
    nextCursor: snap.docs.length === MESSAGES_PAGE ? (last ?? null) : null,
  };
}

export function subscribeLatestMessages(
  conversationId: string,
  onNext: (messages: Message[]) => void,
) {
  const q = query(
    collection(db, 'conversations', conversationId, 'messages'),
    orderBy('createdAt', 'desc'),
    limit(MESSAGES_PAGE),
  );
  return onSnapshot(q, (snap) => {
    if (isUnknownEmpty(snap)) return;
    onNext(snap.docs.map(toMessage));
  });
}

export type Participant = { uid: string; name: string; photoURL: string | null };

export type ConversationSeed = {
  roomId: string;
  room: { title: string; area: string; pricePerMonth: number; photo: string };
  owner: Participant;
  tenant: Participant;
};

/** Cria (ou reabre) a conversa no id fixo `${roomId}_${tenantId}` — idempotente. */
export async function ensureConversation(seed: ConversationSeed): Promise<string> {
  const id = conversationId(seed.roomId, seed.tenant.uid);
  const ref = doc(db, 'conversations', id);

  const participants = {
    [seed.owner.uid]: { name: seed.owner.name, photoURL: seed.owner.photoURL },
    [seed.tenant.uid]: { name: seed.tenant.name, photoURL: seed.tenant.photoURL },
  };

  const existing = await getDoc(ref);
  if (existing.exists()) {
    // Reabrir: só refresca os participantes (nome/foto podem ter mudado).
    await setDoc(ref, { participants }, { merge: true });
  } else {
    await setDoc(ref, {
      roomId: seed.roomId,
      room: seed.room,
      ownerId: seed.owner.uid,
      tenantId: seed.tenant.uid,
      members: [seed.owner.uid, seed.tenant.uid],
      participants,
      lastMessage: null,
      lastMessageAt: null,
      lastSenderId: '',
      lastReadAt: {},
      unread: { [seed.owner.uid]: 0, [seed.tenant.uid]: 0 },
      updatedAt: serverTimestamp(),
    });
  }
  return id;
}

/** Envia uma mensagem `type: 'text'` e atualiza lastMessage/updatedAt/unread. */
/** Id gerado no cliente: permite mostrar "A enviar…"/"Falhou" e reenviar sem duplicar. */
export function newMessageId(conversationId: string): string {
  return doc(collection(db, 'conversations', conversationId, 'messages')).id;
}

export async function sendMessage(
  conversationId: string,
  senderId: string,
  text: string,
  messageId: string = newMessageId(conversationId),
) {
  const convRef = doc(db, 'conversations', conversationId);
  const convSnap = await getDoc(convRef);
  const members = (convSnap.data()?.members as string[] | undefined) ?? [];
  const otherUid = members.find((m) => m !== senderId);
  if (!otherUid) throw new Error(t('Não foi possível identificar o destinatário'));

  const batch = writeBatch(db);
  batch.set(doc(db, 'conversations', conversationId, 'messages', messageId), {
    senderId,
    text,
    type: 'text',
    createdAt: serverTimestamp(),
  });
  batch.update(convRef, {
    lastMessage: { text, senderId, createdAt: serverTimestamp() },
    lastMessageAt: serverTimestamp(),
    lastSenderId: senderId,
    [`lastReadAt.${senderId}`]: serverTimestamp(),
    updatedAt: serverTimestamp(),
    [`unread.${otherUid}`]: increment(1),
  });
  await batch.commit();
}

/** Escreve uma mensagem `type: 'system'` (fluxo do pedido de reserva). */
export async function writeSystemMessage(seed: ConversationSeed, text: string): Promise<string> {
  const id = await ensureConversation(seed);

  const batch = writeBatch(db);
  batch.set(doc(collection(db, 'conversations', id, 'messages')), {
    senderId: seed.owner.uid,
    text,
    type: 'system',
    createdAt: serverTimestamp(),
  });
  batch.update(doc(db, 'conversations', id), {
    lastMessage: { text, senderId: seed.owner.uid, createdAt: serverTimestamp() },
    lastMessageAt: serverTimestamp(),
    lastSenderId: seed.owner.uid,
    [`lastReadAt.${seed.owner.uid}`]: serverTimestamp(),
    updatedAt: serverTimestamp(),
    [`unread.${seed.tenant.uid}`]: increment(1),
  });
  await batch.commit();
  return id;
}

export async function markAsRead(conversationId: string, uid: string) {
  await updateDoc(doc(db, 'conversations', conversationId), {
    [`lastReadAt.${uid}`]: serverTimestamp(),
    [`unread.${uid}`]: 0,
  });
}
