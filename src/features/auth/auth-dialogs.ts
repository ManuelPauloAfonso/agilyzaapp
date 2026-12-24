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
import { t } from '@/i18n';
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

  const reset = hideReset
    ? {}
    : { secondaryLabel: t('Repor palavra-passe'), onSecondary: goToReset };

  switch ((error as { code?: string } | null)?.code) {
    case 'auth/invalid-credential':
    case 'auth/wrong-password':
    case 'auth/user-not-found':
      await dialog.error({
        icon: LockKeyhole,
        title: t('Email ou palavra-passe incorretos'),
        message: t('Confirme os dados e tente de novo. Se não se lembra, pode escolher uma nova.'),
        primaryLabel: t('Tentar de novo'),
        ...reset,
      });
      return;

    case 'auth/too-many-requests':
      await dialog.warning({
        icon: Timer,
        title: t('Demasiadas tentativas'),
        message: t('Por segurança, aguarde alguns minutos antes de tentar de novo.'),
        primaryLabel: t('Entendi'),
        ...reset,
      });
      return;

    case 'auth/email-already-in-use': {
      const login = await dialog.info({
        icon: UserRoundCheck,
        title: t('Este email já tem conta'),
        message: t('Entre com a sua palavra-passe ou use outro email para criar uma conta nova.'),
        primaryLabel: t('Entrar'),
        secondaryLabel: t('Usar outro email'),
      });
      if (login) router.push('/login');
      return;
    }

    case 'auth/account-exists-with-different-credential':
      await dialog.info({
        icon: KeyRound,
        title: t('Entre com outro método'),
        message: t('Já existe uma conta com este email. Entre como da primeira vez.'),
      });
      return;

    case 'auth/weak-password':
      await dialog.warning({
        icon: ShieldAlert,
        title: t('Palavra-passe fraca'),
        message: t('Use pelo menos 8 caracteres e 1 número.'),
        primaryLabel: t('Escolher outra'),
      });
      return;

    case 'auth/invalid-email':
      await dialog.warning({
        icon: AtSign,
        title: t('Email inválido'),
        message: t('Confirme se o email está bem escrito.'),
        primaryLabel: t('Corrigir'),
      });
      return;

    case 'auth/expired-action-code':
    case 'auth/invalid-action-code':
      await dialog.warning({
        icon: Link2Off,
        title: t('Link expirado ou já usado'),
        message: t('Este link já não é válido. Peça um novo e abra-o logo que o receber.'),
        primaryLabel: t('Entendi'),
      });
      return;

    case 'auth/user-disabled':
      await dialog.error({
        icon: UserRoundX,
        title: t('Conta desativada'),
        message: t('Não é possível entrar com esta conta. Se acha que é um engano, contacte-nos.'),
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
    title: t('Veja o seu email'),
    message: t(
      'Se este email tiver conta, recebe um link para escolher uma nova palavra-passe. Veja também no spam.',
    ),
    detail: { icon: Mail, text: email },
    primaryLabel: t('Voltar a entrar'),
    secondaryLabel: t('Reenviar email'),
    onSecondary: onResend,
  });
}
