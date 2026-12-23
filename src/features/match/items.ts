import { photoSource } from '@/features/rooms/format';

import type { RoomMatch } from './hooks';
import type { Match, MatchStatus } from './schemas';
import type { MatchReason } from './score';

/** Linha do ecrã "Match": um quarto compatível e/ou com interesse de algum lado. */
export type MatchItem = {
  roomId: string;
  title: string;
  area: string;
  pricePerMonth: number;
  photo: string | null;
  score: number | null;
  reasons: MatchReason[];
  status: MatchStatus | null;
};

const ORDER: Partial<Record<MatchStatus, number>> = { invited: 0, matched: 1, interested: 2 };
const rank = (item: MatchItem) => (item.status ? (ORDER[item.status] ?? 3) : 3);

/**
 * Junta os quartos compatíveis com os interesses e convites (que podem ser de
 * quartos já arrendados, ou fora das preferências). Convites por responder
 * primeiro, depois matches e interesses, e por fim o resto por compatibilidade.
 */
export function matchItems(rooms: RoomMatch[], matches: Match[]): MatchItem[] {
  const statusOf = new Map(matches.map((m) => [m.roomId, m.status]));
  const items: MatchItem[] = rooms
    // Um convite recusado não volta a aparecer aqui.
    .filter(({ room }) => statusOf.get(room.id) !== 'declined')
    .map(({ room, score }) => {
      const status = statusOf.get(room.id);
      return {
        roomId: room.id,
        title: room.title,
        area: room.area,
        pricePerMonth: room.pricePerMonth,
        photo: photoSource(room.photos[0], 'thumb') ?? null,
        ...score,
        status: status && status !== 'withdrawn' ? status : null,
      };
    });
  const shown = new Set(items.map((item) => item.roomId));
  for (const match of matches) {
    if (shown.has(match.roomId) || !(match.status in ORDER)) continue;
    items.push({
      roomId: match.roomId,
      ...match.room,
      score: match.score,
      reasons: match.reasons,
      status: match.status,
    });
  }
  return items.sort((a, b) => rank(a) - rank(b) || (b.score ?? 0) - (a.score ?? 0));
}
