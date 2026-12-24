import { disableNetwork, enableNetwork } from 'firebase/firestore';

import { db } from './firebase';

let restarting: Promise<void> | null = null;

/**
 * Liga de novo ao Firestore já. Depois de falhas, o SDK espera cada vez mais (até
 * ~1 min) entre tentativas e, no telemóvel, não sabe que a rede voltou.
 */
export function restartFirestore(): Promise<void> {
  restarting ??= disableNetwork(db)
    .then(() => enableNetwork(db))
    .catch(() => {})
    .finally(() => {
      restarting = null;
    });
  return restarting;
}
