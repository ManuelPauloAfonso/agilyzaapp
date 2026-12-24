import type { DocumentSnapshot, QuerySnapshot } from 'firebase/firestore';

/**
 * Sem servidor, o Firestore não dá erro: devolve "vazio" da cache. Mostrar isso
 * diria "Sem mensagens" a quem as tem. As leituras únicas usam
 * `getDocsFromServer` (falha sem rede); os `onSnapshot` ignoram estes casos.
 */
export const isUnknownEmpty = (snap: QuerySnapshot): boolean =>
  snap.empty && snap.metadata.fromCache;

/** O mesmo para um documento: "não existe" só conta se o servidor o disse. */
export const isUnknownMissing = (snap: DocumentSnapshot): boolean =>
  !snap.exists() && snap.metadata.fromCache;
