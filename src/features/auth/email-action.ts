import {
  applyActionCode,
  checkActionCode,
  confirmPasswordReset,
  reload,
  verifyPasswordResetCode,
} from 'firebase/auth';

import type { EmailActionMode } from '@/features/linking/resolve';
import { auth } from '@/lib/firebase';

/**
 * Links de ação do Firebase Auth (`https://agilyza.pt/app/auth/acao?mode&oobCode`),
 * tratados dentro da app em vez da página do Firebase. Ecrã: `app/email-action.tsx`.
 */

export type AppliedEmailAction = { mode: EmailActionMode; email: string | null };

/**
 * Confirmar email, repor o email antigo ou confirmar a mudança de email: um
 * só passo. Atualiza a sessão aberta para as regras do Firestore verem já o
 * email confirmado (o token antigo dura 1 hora).
 */
export async function applyEmailAction(
  mode: Exclude<EmailActionMode, 'resetPassword'>,
  oobCode: string,
): Promise<AppliedEmailAction> {
  const info = await checkActionCode(auth, oobCode);
  await applyActionCode(auth, oobCode);

  const user = auth.currentUser;
  if (user) {
    await reload(user);
    await user.getIdToken(true);
  }
  return { mode, email: info.data.email ?? null };
}

/** Valida o link de repor palavra-passe e devolve o email da conta. */
export function checkPasswordResetCode(oobCode: string): Promise<string> {
  return verifyPasswordResetCode(auth, oobCode);
}

export function confirmNewPassword(oobCode: string, password: string): Promise<void> {
  return confirmPasswordReset(auth, oobCode, password);
}
