import { sendEmailVerification, type User } from 'firebase/auth';
import { MailCheck } from 'lucide-react-native';

import { dialog } from '@/components/dialog';

/** Envia o email de verificação (sem bloquear; falhas são ignoradas). */
export async function sendVerificationEmail(user: User): Promise<void> {
  await sendEmailVerification(user).catch(() => {});
}

/** Depois de criar conta com email: explica que enviámos o link. */
export function showVerificationSent(user: User): void {
  void dialog.info({
    icon: MailCheck,
    title: 'Confirme o seu email',
    message: `Enviámos um link de confirmação para ${user.email ?? 'o seu email'}. Abra-o para verificar a sua conta.`,
  });
}

/**
 * Ao entrar com email/palavra-passe e o email ainda não estiver verificado:
 * avisa e oferece reenviar o link. Não bloqueia o uso da app.
 */
export async function promptEmailVerification(user: User): Promise<void> {
  const usesPassword = user.providerData.some((p) => p.providerId === 'password');
  if (!usesPassword || user.emailVerified) return;

  const resend = await dialog.warning({
    icon: MailCheck,
    title: 'Email por verificar',
    message: `Ainda não confirmou ${user.email ?? 'o seu email'}. Abra o link que lhe enviámos ou peça um novo.`,
    primaryLabel: 'Reenviar email',
    secondaryLabel: 'Agora não',
  });
  if (!resend) return;

  try {
    await sendEmailVerification(user);
    void dialog.success({
      title: 'Email enviado',
      message: 'Verifique a sua caixa de correio (e o spam).',
    });
  } catch (error) {
    void dialog.fromError(error, { title: 'Não foi possível enviar o email' });
  }
}
