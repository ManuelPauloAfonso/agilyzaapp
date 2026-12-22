import { router } from 'expo-router';
import {
  AtSign,
  KeyRound,
  Link2Off,
  LockKeyhole,
  Mail,
  MailCheck,
  ShieldAlert,
  Timer,
  UserRoundCheck,
  UserRoundX,
} from 'lucide-react-native';

import { dialog } from '@/components/dialog';
import { isOfflineError } from '@/lib/errors';

import { authErrorMessage } from './errors';

type AuthErrorOptions = {
  /** Título para os erros sem aviso próprio (ex.: "Não foi possível entrar"). */
  title: string;
  /** Esconde "Repor palavra-passe" (ex.: já estamos nesse ecrã). */
  hideReset?: boolean;
};

const goToReset = () => router.push('/forgot-password');

/**
 * Mostra o aviso certo para cada erro de conta ou palavra-passe, com a saída
 * mais útil no botão (repor a palavra-passe, entrar com a conta que já existe…).
 * Usa isto em vez de `dialog.error` em tudo o que seja autenticação.
 */
export async function showAuthError(
  error: unknown,
  { title, hideReset = false }: AuthErrorOptions,
): Promise<void> {
  if (isOfflineError(error)) return dialog.offline();

  const reset = hideReset ? {} : { secondaryLabel: 'Repor palavra-passe', onSecondary: goToReset };

  switch ((error as { code?: string } | null)?.code) {
    case 'auth/invalid-credential':
    case 'auth/wrong-password':
    case 'auth/user-not-found':
      await dialog.error({
        icon: LockKeyhole,
        title: 'Email ou palavra-passe incorretos',
        message: 'Confirme os dados e tente de novo. Se não se lembra, pode escolher uma nova.',
        primaryLabel: 'Tentar de novo',
        ...reset,
      });
      return;

    case 'auth/too-many-requests':
      await dialog.warning({
        icon: Timer,
        title: 'Demasiadas tentativas',
        message: 'Por segurança, aguarde alguns minutos antes de tentar de novo.',
        primaryLabel: 'Entendi',
        ...reset,
      });
      return;

    case 'auth/email-already-in-use': {
      const login = await dialog.info({
        icon: UserRoundCheck,
        title: 'Este email já tem conta',
        message: 'Entre com a sua palavra-passe ou use outro email para criar uma conta nova.',
        primaryLabel: 'Entrar',
        secondaryLabel: 'Usar outro email',
      });
      if (login) router.push('/login');
      return;
    }

    case 'auth/account-exists-with-different-credential':
      await dialog.info({
        icon: KeyRound,
        title: 'Entre com outro método',
        message: 'Já existe uma conta com este email. Entre como da primeira vez.',
      });
      return;

    case 'auth/weak-password':
      await dialog.warning({
        icon: ShieldAlert,
        title: 'Palavra-passe fraca',
        message: 'Use pelo menos 8 caracteres e 1 número.',
        primaryLabel: 'Escolher outra',
      });
      return;

    case 'auth/invalid-email':
      await dialog.warning({
        icon: AtSign,
        title: 'Email inválido',
        message: 'Confirme se o email está bem escrito.',
        primaryLabel: 'Corrigir',
      });
      return;

    case 'auth/expired-action-code':
    case 'auth/invalid-action-code':
      await dialog.warning({
        icon: Link2Off,
        title: 'Link expirado ou já usado',
        message: 'Este link já não é válido. Peça um novo e abra-o logo que o receber.',
        primaryLabel: 'Entendi',
      });
      return;

    case 'auth/user-disabled':
      await dialog.error({
        icon: UserRoundX,
        title: 'Conta desativada',
        message: 'Não é possível entrar com esta conta. Se acha que é um engano, contacte-nos.',
      });
      return;

    default:
      await dialog.error({ title, message: authErrorMessage(error) });
  }
}

/**
 * Link para repor a palavra-passe enviado. Não confirma se a conta existe.
 * Devolve `true` se o utilizador quer voltar a entrar.
 */
export function showResetEmailSent(email: string, onResend: () => void): Promise<boolean> {
  return dialog.success({
    icon: MailCheck,
    title: 'Veja o seu email',
    message:
      'Se este email tiver conta, recebe um link para escolher uma nova palavra-passe. Veja também no spam.',
    detail: { icon: Mail, text: email },
    primaryLabel: 'Voltar a entrar',
    secondaryLabel: 'Reenviar email',
    onSecondary: onResend,
  });
}
