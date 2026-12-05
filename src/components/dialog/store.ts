import type React from 'react';
import { create } from 'zustand';

import type { AppDialogTone } from './AppDialog';

export type DialogKind = 'success' | 'error' | 'warning' | 'info' | 'confirm' | 'loading';

export type DialogResult = { action: 'primary' | 'secondary' | 'dismiss'; text?: string };

export type DialogEntry = {
  id: number;
  kind: DialogKind;
  tone: AppDialogTone;
  icon: React.ElementType;
  title: string;
  message?: string;
  primary?: { label: string; destructive?: boolean };
  secondary?: { label: string };
  input?: { placeholder?: string };
  /** Só `loading`: progresso 0–1 (null = indeterminado). */
  progress?: number | null;
  /** Fecha com "voltar"/gesto. O `loading` só fecha pelo código (ou "Cancelar"). */
  dismissible: boolean;
  resolve: (result: DialogResult) => void;
};

type DialogStore = {
  queue: DialogEntry[];
  push: (entry: Omit<DialogEntry, 'id'>) => number;
  update: (id: number, patch: Partial<Pick<DialogEntry, 'title' | 'message' | 'progress'>>) => void;
  /** Fecha o diálogo `id` (resolve a promessa) e mostra o seguinte da fila. */
  close: (id: number, result: DialogResult) => void;
};

let nextId = 1;

/**
 * Fila global de diálogos: só um visível de cada vez (o primeiro da fila),
 * desenhado pelo `DialogHost` com um único Modal — evita o problema do iOS de
 * abrir um Modal enquanto outro ainda está a fechar.
 */
export const useDialogStore = create<DialogStore>((set, get) => ({
  queue: [],
  push: (entry) => {
    const id = nextId++;
    set((s) => ({ queue: [...s.queue, { ...entry, id }] }));
    return id;
  },
  update: (id, patch) =>
    set((s) => ({ queue: s.queue.map((e) => (e.id === id ? { ...e, ...patch } : e)) })),
  close: (id, result) => {
    const entry = get().queue.find((e) => e.id === id);
    if (!entry) return;
    set((s) => ({ queue: s.queue.filter((e) => e.id !== id) }));
    entry.resolve(result);
  },
}));
