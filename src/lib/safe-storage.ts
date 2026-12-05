import AsyncStorage from '@react-native-async-storage/async-storage';
import type { StateStorage } from 'zustand/middleware';

/** Não faz nada: usado na renderização no servidor (web), onde não há `window`. */
const noopStorage: StateStorage = {
  getItem: async () => null,
  setItem: async () => {},
  removeItem: async () => {},
};

/**
 * AsyncStorage para os stores persistidos do zustand. Na renderização web no
 * servidor (`web.output: "server"`) não há `window` e o AsyncStorage rebenta o
 * processo do Metro; aí usa um storage vazio.
 */
export function safeAsyncStorage(): StateStorage {
  return typeof window === 'undefined' ? noopStorage : AsyncStorage;
}
