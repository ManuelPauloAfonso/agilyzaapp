import AsyncStorage from '@react-native-async-storage/async-storage';
import { createAsyncStoragePersister } from '@tanstack/query-async-storage-persister';
import type { PersistedClient } from '@tanstack/react-query-persist-client';

const serialize = (client: PersistedClient): string =>
  JSON.stringify(client, (_key, value: unknown) => {
    if (value instanceof Set) return { __set: Array.from(value) };
    if (value instanceof Date) return { __date: value.toISOString() };
    return value;
  });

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
