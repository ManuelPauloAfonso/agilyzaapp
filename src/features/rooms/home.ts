import type { Room } from './schemas';
import { normalizeText } from './search/schemas';

export type Coords = { lat: number; lng: number };

/** Distância em km entre dois pontos (fórmula de haversine). */
export function distanceKm(a: Coords, b: Coords): number {
  const R = 6371;
  const toRad = (deg: number) => (deg * Math.PI) / 180;
  const dLat = toRad(b.lat - a.lat);
  const dLng = toRad(b.lng - a.lng);
  const h =
    Math.sin(dLat / 2) ** 2 +
    Math.cos(toRad(a.lat)) * Math.cos(toRad(b.lat)) * Math.sin(dLng / 2) ** 2;
  return 2 * R * Math.asin(Math.sqrt(h));
}

const sameCity = (room: Room, city: string) => normalizeText(room.city) === normalizeText(city);

/** Destaques: os disponíveis mais recentes (a pesquisa já vem por data). */
export function featuredRooms(rooms: Room[]): Room[] {
  return rooms;
}

/**
 * Perto de si: com coordenadas, ordena pela distância à localização aproximada
 * do quarto (quartos sem localização ficam no fim). Sem coordenadas, usa a
 * cidade do perfil. Sem nenhuma das duas, devolve uma lista vazia.
 */
export function nearbyRooms(rooms: Room[], coords: Coords | null, city?: string): Room[] {
  if (coords) {
    return rooms
      .map((room) => ({
        room,
        d: room.approxLocation ? distanceKm(coords, room.approxLocation) : Number.POSITIVE_INFINITY,
      }))
      .sort((a, b) => a.d - b.d)
      .map((x) => x.room);
  }
  if (city) return rooms.filter((room) => sameCity(room, city));
  return [];
}

function median(values: number[]): number {
  const sorted = [...values].sort((a, b) => a - b);
  const mid = Math.floor(sorted.length / 2);
  return sorted.length % 2 ? sorted[mid] : (sorted[mid - 1] + sorted[mid]) / 2;
}

/**
 * Recomendados: quartos da cidade do perfil (para estudantes, só os de preço
 * até à mediana dessa cidade). Sem cidade ou sem resultados: os mais baratos.
 */
export function recommendedRooms(
  rooms: Room[],
  { city, isStudent }: { city?: string; isStudent: boolean },
): Room[] {
  if (city) {
    const inCity = rooms.filter((room) => sameCity(room, city));
    if (inCity.length > 0) {
      if (!isStudent) return inCity;
      const limit = median(inCity.map((r) => r.pricePerMonth));
      const affordable = inCity.filter((r) => r.pricePerMonth <= limit);
      if (affordable.length > 0) return affordable;
    }
  }
  return [...rooms].sort((a, b) => a.pricePerMonth - b.pricePerMonth);
}
