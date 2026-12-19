import AsyncStorage from '@react-native-async-storage/async-storage';
import { createAsyncStoragePersister } from '@tanstack/query-async-storage-persister';
import type { PersistedClient } from '@tanstack/react-query-persist-client';
import { DocumentSnapshot } from 'firebase/firestore';

/**
 * O `JSON.stringify` chama `toJSON()` antes do replacer (uma `Date` já chegaria
 * como string), por isso lê-se o valor original em `this[key]`.
 */
function replacer(this: Record<string, unknown>, key: string, value: unknown): unknown {
  const raw = this[key];
  if (raw instanceof Date) {
    return Number.isNaN(raw.getTime()) ? null : { __date: raw.toISOString() };
  }
  if (raw instanceof Set) return { __set: Array.from(raw) };
  // Cursores de paginação do Firestore não são serializáveis: ficam a `null` e
  // são calculados de novo no próximo refetch (que lê a 1.ª página primeiro).
  if (raw instanceof DocumentSnapshot) return null;
  return value;
}

const serialize = (client: PersistedClient): string => JSON.stringify(client, replacer);

const deserialize = (cachedString: string): PersistedClient =>
  JSON.parse(cachedString, (_key, value: unknown) => {
    if (value && typeof value === 'object' && !Array.isArray(value)) {
      const obj = value as Record<string, unknown>;
      if (Array.isArray(obj.__set)) return new Set(obj.__set);
      if (typeof obj.__date === 'string') return new Date(obj.__date);
    }
    return value;
  }) as PersistedClient;

export const persister = createAsyncStoragePersister({
  storage: AsyncStorage,
  serialize,
  deserialize,
});
