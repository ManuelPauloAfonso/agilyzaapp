import { Timestamp } from 'firebase/firestore';
import { z } from 'zod';

import type { Room } from '@/features/rooms/schemas';

const date = z.instanceof(Timestamp).transform((t) => t.toDate());

export const favoriteSchema = z.object({
  roomId: z.string(),
  createdAt: date.optional().catch(undefined),
});
export type Favorite = z.infer<typeof favoriteSchema>;

/**
 * Item da lista de guardados, ordenada por `createdAt` desc.
 *
 * - `room` é `null` quando o quarto foi apagado ou já não é legível (pausado/
 *   arrendado por outro dono) — nesse caso mostra-se "Indisponível" e permite-se
 *   remover o favorito.
 * - `available` é `false` quando o quarto existe mas não está `available`.
 */
export type SavedRoom = {
  roomId: string;
  createdAt: Date;
  room: Room | null;
  available: boolean;
};
