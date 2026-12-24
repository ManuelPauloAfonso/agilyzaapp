/**
 * Valida o NIF português (9 dígitos + dígito de controlo).
 * O primeiro dígito não pode ser 0.
 */
export function isValidPortugueseNif(nif: string): boolean {
  if (!/^[1-9]\d{8}$/.test(nif)) return false;
  let sum = 0;
  for (let i = 0; i < 8; i += 1) sum += Number(nif[i]) * (9 - i);
  const check = 11 - (sum % 11);
  return (check >= 10 ? 0 : check) === Number(nif[8]);
}

/** NIF de empresa (5 a 9), que se pode procurar no registo europeu do IVA. */
export const isCompanyNif = (nif: string): boolean =>
  /^[5-9]/.test(nif) && isValidPortugueseNif(nif);
