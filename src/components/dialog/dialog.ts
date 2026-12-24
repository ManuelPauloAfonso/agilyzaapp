import {
  Check,
  CircleHelp,
  CircleX,
  Info,
  LoaderCircle,
  TriangleAlert,
  WifiOff,
} from 'lucide-react-native';
import type React from 'react';
import { Linking, Platform } from 'react-native';
import { t } from '@/i18n';

import { friendlyError, isOfflineError, OFFLINE_DIALOG_MESSAGE } from '@/lib/errors';

import type { AppDialogDetail, AppDialogTone } from './AppDialog';
import { type DialogKind, type DialogResult, useDialogStore } from './store';

export type MessageDialogOptions = {
  title: string;
  message?: string;
  /** Dado em destaque por baixo da mensagem (ex.: um email). */
  detail?: AppDialogDetail;
  icon?: React.ElementType;
  /** Texto do botão principal (por omissão "OK"). */
  primaryLabel?: string;
  /** Link secundário opcional (ex.: "Agora não"). */
  secondaryLabel?: string;
  /** Só corre se carregar no link secundário (fechar com "voltar" não conta). */
  onSecondary?: () => void;
};

export type PermissionDialogOptions = {
  icon: React.ElementType;
  title: string;
  message: string;
};

export type ConfirmDialogOptions = {
  title: string;
  message?: string;
  confirmLabel: string;
  /** Por omissão "Cancelar". */
  cancelLabel?: string;
  /** Ação destrutiva: botão vermelho de erro e ícone de aviso. */
  destructive?: boolean;
  icon?: React.ElementType;
  /** Campo de texto opcional (ex.: motivo da recusa). */
  input?: { placeholder?: string };
};

export type ConfirmDialogResult = { ok: boolean; text?: string };

export type LoadingDialogOptions = {
  title: string;
  message?: string;
  /** 0–1 para mostrar a barra de progresso; omite para indeterminado. */
  progress?: number | null;
  /** Com `onCancel`, mostra o link "Cancelar" (ex.: cancelar o envio). */
  cancelLabel?: string;
  onCancel?: () => void;
};

export type LoadingDialogHandle = {
  update: (patch: { title?: string; message?: string; progress?: number | null }) => void;
  close: () => void;
};

const KIND_STYLE: Record<
  Exclude<DialogKind, 'confirm' | 'loading'>,
  { tone: AppDialogTone; icon: React.ElementType }
> = {
  success: { tone: 'success', icon: Check },
  error: { tone: 'danger', icon: CircleX },
  warning: { tone: 'warning', icon: TriangleAlert },
  info: { tone: 'info', icon: Info },
};

function message(kind: keyof typeof KIND_STYLE, opts: MessageDialogOptions): Promise<boolean> {
  return new Promise((resolve) => {
    useDialogStore.getState().push({
      kind,
      tone: KIND_STYLE[kind].tone,
      icon: opts.icon ?? KIND_STYLE[kind].icon,
      title: opts.title,
      message: opts.message,
      detail: opts.detail,
      primary: { label: opts.primaryLabel ?? 'OK' },
      secondary: opts.secondaryLabel ? { label: opts.secondaryLabel } : undefined,
      dismissible: true,
      resolve: (r: DialogResult) => {
        resolve(r.action === 'primary');
        if (r.action === 'secondary') opts.onSecondary?.();
      },
    });
  });
}

/**
 * API única de diálogos. Dá sempre um `icon` que mostre o assunto (lixo, chave,
 * calendário…); o ícone por omissão é só para casos genéricos. Todos devolvem uma
 * promessa; `success/error/warning/info` resolvem `true` se o utilizador
 * carregar no botão principal.
 *
 *   await dialog.success({ title: 'Pedido enviado', message: '…' });
 *   const { ok } = await dialog.confirm({ title: 'Apagar?', confirmLabel: 'Apagar', destructive: true });
 *   const loading = dialog.loading({ title: 'A publicar…', progress: 0 });
 *   loading.update({ progress: 0.5 }); loading.close();
 */
export const dialog = {
  success: (opts: MessageDialogOptions) => message('success', opts),
  error: (opts: MessageDialogOptions) => message('error', opts),
  warning: (opts: MessageDialogOptions) => message('warning', opts),
  info: (opts: MessageDialogOptions) => message('info', opts),

  confirm: (opts: ConfirmDialogOptions): Promise<ConfirmDialogResult> =>
    new Promise((resolve) => {
      useDialogStore.getState().push({
        kind: 'confirm',
        tone: opts.destructive ? 'danger' : 'info',
        icon: opts.icon ?? (opts.destructive ? TriangleAlert : CircleHelp),
        title: opts.title,
        message: opts.message,
        primary: { label: opts.confirmLabel, destructive: opts.destructive },
        secondary: { label: opts.cancelLabel ?? t('Cancelar') },
        input: opts.input,
        dismissible: true,
        resolve: (r) =>
          resolve({ ok: r.action === 'primary', ...(opts.input ? { text: r.text ?? '' } : {}) }),
      });
    }),

  /** Bloqueante: só fecha com `handle.close()` (ou "Cancelar", se houver `onCancel`). */
  loading: (opts: LoadingDialogOptions): LoadingDialogHandle => {
    const store = useDialogStore.getState();
    const id = store.push({
      kind: 'loading',
      tone: 'info',
      icon: LoaderCircle,
      title: opts.title,
      message: opts.message,
      progress: opts.progress ?? null,
      secondary: opts.onCancel ? { label: opts.cancelLabel ?? t('Cancelar') } : undefined,
      dismissible: false,
      resolve: (r) => {
        if (r.action === 'secondary') opts.onCancel?.();
      },
    });
    return {
      update: (patch) => useDialogStore.getState().update(id, patch),
      close: () => useDialogStore.getState().close(id, { action: 'dismiss' }),
    };
  },

  /** Permissão recusada: explica porquê e abre as Definições do telemóvel. */
  permission: async ({ icon, title, message: text }: PermissionDialogOptions): Promise<void> => {
    if (Platform.OS === 'web') {
      await message('warning', { icon, title, message: text });
      return;
    }
    const open = await message('warning', {
      icon,
      title,
      message: text,
      primaryLabel: t('Abrir Definições'),
      secondaryLabel: t('Agora não'),
    });
    if (open) await Linking.openSettings().catch(() => {});
  },

  /** "Sem ligação" com "Tentar de novo" (escritas offline). */
  offline: async (onRetry?: () => void): Promise<void> => {
    const retry = await message('error', {
      icon: WifiOff,
      title: t('Sem ligação'),
      message: OFFLINE_DIALOG_MESSAGE,
      primaryLabel: onRetry ? t('Tentar de novo') : 'OK',
      secondaryLabel: onRetry ? t('Fechar') : undefined,
    });
    if (retry) onRetry?.();
  },

  /**
   * Erro de uma ação: sem rede → `dialog.offline`; senão → `dialog.error` com a
   * mensagem traduzida e "Tentar de novo" (se `onRetry`).
   */
  fromError: async (
    error: unknown,
    {
      title = t('Não foi possível concluir'),
      onRetry,
    }: { title?: string; onRetry?: () => void } = {},
  ): Promise<void> => {
    if (isOfflineError(error)) return dialog.offline(onRetry);
    const retry = await message('error', {
      title,
      message: friendlyError(error),
      primaryLabel: onRetry ? t('Tentar de novo') : 'OK',
      secondaryLabel: onRetry ? t('Fechar') : undefined,
    });
    if (retry) onRetry?.();
  },
};
