/** Dados da conta que contam para saber se falta confirmar o email. */
type Account = {
  emailVerified: boolean;
  providerData: { providerId: string }[];
};

/**
 * Só quem entra com email/palavra-passe tem de confirmar: a Google e a Apple
 * já confirmam. `firestore.rules` (`hasVerifiedEmail`) impõe o mesmo.
 */
export function needsEmailConfirmation(account: Account | null): boolean {
  return (
    !!account &&
    !account.emailVerified &&
    account.providerData.some((p) => p.providerId === 'password')
  );
}

/** Os endereços Gmail têm sempre conta Google: podem confirmar sem email. */
export const isGmail = (email: string | null | undefined): boolean =>
  /@(gmail|googlemail)\.com$/i.test(email ?? '');

/** Espera entre envios, para não encher a caixa (o servidor aceita 5 por hora). */
export const RESEND_WAIT_MS = 60_000;

/** Segundos que faltam para poder reenviar (0 = já pode). */
export function resendWaitSeconds(sentAt: number | null, now: number): number {
  if (sentAt === null) return 0;
  return Math.min(60, Math.max(0, Math.ceil((sentAt + RESEND_WAIT_MS - now) / 1000)));
}
