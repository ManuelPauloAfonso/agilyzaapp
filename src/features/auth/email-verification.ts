import { reload, type User } from 'firebase/auth';
import { Mail, MailCheck, MailWarning, MailX } from 'lucide-react-native';

import { dialog } from '@/components/dialog';
import { auth } from '@/lib/firebase';

import { showAuthError } from './auth-dialogs';
import { sendVerificationLink } from './email-sender';

/** O email da conta, em destaque no diálogo. */
function emailDetail(user: User) {
  return user.email ? { icon: Mail, text: user.email } : undefined;
}

/** Só quem entra com email/palavra-passe tem de confirmar (Google e Apple já confirmam). */
function needsVerification(user: User): boolean {
  return !user.emailVerified && user.providerData.some((p) => p.providerId === 'password');
}

/** Envia o link; se falhar explica porquê. Devolve `true` se foi enviado. */
async function resendVerificationEmail(user: User): Promise<boolean> {
  try {
    await sendVerificationLink(user);
    return true;
  } catch (error) {
    void showAuthError(error, { title: 'Não foi possível enviar o email', hideReset: true });
    return false;
  }
}

/** Depois de criar conta com email: envia o link e diz se foi mesmo enviado. */
export async function sendFirstVerificationEmail(user: User): Promise<void> {
  try {
    await sendVerificationLink(user);
  } catch {
    const retry = await dialog.warning({
      icon: MailX,
      title: 'Email de confirmação não enviado',
      message: 'A sua conta foi criada, mas não conseguimos enviar o link de confirmação.',
      detail: emailDetail(user),
      primaryLabel: 'Tentar de novo',
      secondaryLabel: 'Agora não',
    });
    if (!retry || !(await resendVerificationEmail(user))) return;
  }
  void dialog.info({
    icon: MailCheck,
    title: 'Confirme o seu email',
    message:
      'Abra o link que lhe enviámos para poder publicar quartos e pedir reservas. Se não o encontrar, veja no spam.',
    detail: emailDetail(user),
  });
}

/**
 * Ao entrar com email/palavra-passe e o email ainda não estiver verificado:
 * avisa e oferece reenviar o link. Não bloqueia o uso da app.
 */
export async function promptEmailVerification(user: User): Promise<void> {
  if (!needsVerification(user)) return;

  const resend = await dialog.warning({
    icon: MailWarning,
    title: 'Email por verificar',
    message: 'Abra o link que lhe enviámos ou peça um novo.',
    detail: emailDetail(user),
    primaryLabel: 'Reenviar email',
    secondaryLabel: 'Agora não',
  });
  if (!resend || !(await resendVerificationEmail(user))) return;

  void dialog.success({
    icon: MailCheck,
    title: 'Email enviado',
    message: 'Abra o link para confirmar a conta. Veja também no spam.',
    detail: emailDetail(user),
  });
}

/** Pergunta ao servidor se o link já foi aberto (a app não é avisada). */
async function refreshVerification(user: User): Promise<boolean> {
  if (needsVerification(user)) await reload(user);
  if (needsVerification(user)) return false;

  // As regras do Firestore leem o token, que pode ser de antes da confirmação
  // (dura 1 hora): renova-o para a escrita não ser recusada.
  const { claims } = await user.getIdTokenResult();
  if (user.emailVerified && claims.email_verified !== true) await user.getIdToken(true);
  return true;
}

/**
 * Porteiro das ações que exigem email confirmado (publicar quarto, pedir
 * reserva). Devolve `true` se pode avançar. Quem já abriu o link passa sem ver
 * nada; os outros podem confirmar ou pedir um novo email sem sair do ecrã.
 * `firestore.rules` (`hasVerifiedEmail`) impõe a mesma regra no servidor.
 */
export async function ensureEmailVerified(purpose: string): Promise<boolean> {
  const user = auth.currentUser;
  if (!user) return false;

  try {
    if (await refreshVerification(user)) return true;

    let title = 'Confirme o seu email';
    let message = `Para ${purpose}, abra o link que lhe enviámos e volte aqui.`;

    while (true) {
      const confirmed = await dialog.warning({
        icon: MailCheck,
        title,
        message,
        detail: emailDetail(user),
        primaryLabel: 'Já confirmei',
        secondaryLabel: 'Não recebi o email',
      });
      if (confirmed && (await refreshVerification(user))) return true;

      const resend = await dialog.warning({
        icon: confirmed ? MailWarning : Mail,
        title: confirmed ? 'Email ainda não confirmado' : 'Enviar um novo email?',
        message: 'Veja também na pasta de spam. Podemos enviar um novo link.',
        detail: emailDetail(user),
        primaryLabel: 'Reenviar email',
        secondaryLabel: 'Agora não',
      });
      if (!resend || !(await resendVerificationEmail(user))) return false;

      title = 'Email enviado';
      message = 'Abra o novo link e volte aqui.';
    }
  } catch (error) {
    void showAuthError(error, { title: 'Não foi possível verificar o email', hideReset: true });
    return false;
  }
}
