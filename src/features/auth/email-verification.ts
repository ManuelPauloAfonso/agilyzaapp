import { reload, type User } from 'firebase/auth';
import { t } from '@/i18n';

import { auth } from '@/lib/firebase';

import { showAuthError } from './auth-dialogs';
import { needsEmailConfirmation } from './email-confirmation';
import { sendVerificationLink } from './email-sender';
import { confirmEmailWithGoogle } from './google-signin';
import { useAuthStore } from './store';

/**
 * Confirmação obrigatória do email (ecrã `(auth)/verify-email`). O `_layout`
 * bloqueia a app enquanto `useAuthUser().emailPending`.
 */

/** Envia o link; se falhar explica porquê. Devolve `true` se foi enviado. */
export async function sendConfirmationEmail(user: User): Promise<boolean> {
  try {
    await sendVerificationLink(user);
    useAuthStore.getState().setVerificationSent({ uid: user.uid, at: Date.now() });
    return true;
  } catch (error) {
    void showAuthError(error, { title: t('Não foi possível enviar o email'), hideReset: true });
    return false;
  }
}

/**
 * Pergunta ao servidor se o link já foi aberto (a app não é avisada). Se já,
 * `useAuthUser` atualiza-se e o bloqueio sai sozinho.
 */
export async function checkEmailConfirmed(): Promise<boolean> {
  const user = auth.currentUser;
  if (!user) return false;
  await reload(user);
  return !needsEmailConfirmation(user);
}

/** Confirma com a conta Google do mesmo email. `false` se a pessoa cancelar. */
export async function confirmWithGoogle(): Promise<boolean> {
  const user = auth.currentUser;
  if (!user || !(await confirmEmailWithGoogle(user))) return false;
  return checkEmailConfirmed();
}
