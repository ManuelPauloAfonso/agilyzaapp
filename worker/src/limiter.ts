import { DurableObject } from 'cloudflare:workers';

import type { Env } from './index';

const HOUR_MS = 60 * 60_000;

/** Conta os pedidos de uma chave durante uma hora; depois apaga-se sozinho. */
export class Limiter extends DurableObject<Env> {
  async allow(max: number): Promise<boolean> {
    const count = (await this.ctx.storage.get<number>('count')) ?? 0;
    if (count >= max) return false;
    if (count === 0) await this.ctx.storage.setAlarm(Date.now() + HOUR_MS);
    await this.ctx.storage.put('count', count + 1);
    return true;
  }

  async alarm(): Promise<void> {
    await this.ctx.storage.deleteAll();
  }
}
