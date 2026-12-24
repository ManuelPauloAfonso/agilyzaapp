import { onCall } from 'firebase-functions/v2/https';

import { limit, readId } from './callable';
import { type CompanyLookup, isCompanyNif, lookupVies } from './vies';

/**
 * Nome da empresa de um NIF, para o registo de gestores de imóveis. Pública:
 * quem se está a registar ainda não tem sessão. É só uma ajuda, nunca bloqueia.
 */
export const lookupCompany = onCall({ timeoutSeconds: 20 }, async (request) => {
  const nif = readId(request.data, 'nif', /^\d{9}$/);
  await limit(`company-ip:${request.rawRequest.ip ?? ''}`, 30);
  if (!isCompanyNif(nif)) return { status: 'unknown' } satisfies CompanyLookup;
  return lookupVies(nif);
});
