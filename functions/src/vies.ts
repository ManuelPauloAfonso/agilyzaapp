/** Registo europeu do IVA (VIES), da Comissão Europeia. Sem Firebase, para os testes. */

const VIES_URL = 'https://ec.europa.eu/taxation_customs/vies/rest-api/check-vat-number';
const TIMEOUT_MS = 8_000;

/** NIF de pessoa coletiva (empresa): 9 dígitos, não começado por 1 a 4, dígito de controlo certo. */
export function isCompanyNif(nif: string): boolean {
  if (!/^[5-9]\d{8}$/.test(nif)) return false;
  const sum = [...nif.slice(0, 8)].reduce((total, digit, i) => total + Number(digit) * (9 - i), 0);
  const check = 11 - (sum % 11);
  return (check >= 10 ? 0 : check) === Number(nif[8]);
}

/**
 * - `found`: a empresa existe e tem este nome;
 * - `not_found`: não está no VIES (não quer dizer que não exista: só lá estão as
 *   registadas para IVA na União Europeia);
 * - `unknown`: o serviço não respondeu.
 */
export type CompanyLookup = { status: 'found'; name: string } | { status: 'not_found' | 'unknown' };

export function readVies(body: unknown): CompanyLookup {
  const { valid, name } = (body ?? {}) as { valid?: unknown; name?: unknown };
  // Quando está ocupado responde 200 com `errorWrappers` e sem `valid`.
  if (typeof valid !== 'boolean') return { status: 'unknown' };
  if (!valid) return { status: 'not_found' };
  const clean = typeof name === 'string' ? name.replace(/\s+/g, ' ').trim() : '';
  return clean && clean !== '---' ? { status: 'found', name: clean } : { status: 'unknown' };
}

export async function lookupVies(nif: string): Promise<CompanyLookup> {
  try {
    const response = await fetch(VIES_URL, {
      method: 'POST',
      headers: { 'content-type': 'application/json' },
      body: JSON.stringify({ countryCode: 'PT', vatNumber: nif }),
      signal: AbortSignal.timeout(TIMEOUT_MS),
    });
    return response.ok ? readVies(await response.json()) : { status: 'unknown' };
  } catch {
    return { status: 'unknown' };
  }
}
