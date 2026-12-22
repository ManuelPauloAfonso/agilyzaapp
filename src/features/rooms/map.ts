import { cityCenter, isCityCenter } from './publish/cities';
import type { Room } from './schemas';

/**
 * Mapa dos quartos. Só entram quartos com localização do GPS: os publicados
 * sem GPS ficam marcados no centro da cidade e amontoar-se-iam todos no mesmo
 * ponto. A localização é sempre aproximada (~100 m, ver `roundCoordinate`).
 */

export type MapRoom = Room & { approxLocation: { lat: number; lng: number } };

/** Raio do círculo "zona aproximada" no detalhe do quarto (metros). */
export const AREA_RADIUS_M = 300;

export const hasMapLocation = (room: Room): room is MapRoom =>
  !!room.approxLocation && !isCityCenter(room.approxLocation);

export const mapRooms = (rooms: Room[]): MapRoom[] => rooms.filter(hasMapLocation);

export type Camera = { coordinates: { latitude: number; longitude: number }; zoom: number };

const toCoordinates = (location: { lat: number; lng: number }) => ({
  latitude: location.lat,
  longitude: location.lng,
});

/**
 * Onde abrir o mapa: no quarto escolhido; senão no meio dos quartos (cidade
 * do primeiro, quando estão espalhados pelo país); sem quartos, em Lisboa.
 */
export function initialCamera(rooms: MapRoom[], focusId?: string): Camera {
  const focus = focusId ? rooms.find((room) => room.id === focusId) : undefined;
  if (focus) return { coordinates: toCoordinates(focus.approxLocation), zoom: 14 };
  if (rooms.length === 0) return { coordinates: toCoordinates(cityCenter('Lisboa')), zoom: 11 };

  const lats = rooms.map((r) => r.approxLocation.lat);
  const lngs = rooms.map((r) => r.approxLocation.lng);
  const spread = Math.max(
    Math.max(...lats) - Math.min(...lats),
    Math.max(...lngs) - Math.min(...lngs),
  );
  // Mais de ~1° (≈100 km): vários pontos do país; abre na cidade do primeiro.
  if (spread > 1) return { coordinates: toCoordinates(rooms[0].approxLocation), zoom: 11 };
  const center = {
    lat: (Math.max(...lats) + Math.min(...lats)) / 2,
    lng: (Math.max(...lngs) + Math.min(...lngs)) / 2,
  };
  return { coordinates: toCoordinates(center), zoom: spread > 0.1 ? 10 : spread > 0.03 ? 12 : 13 };
}

export const roomCoordinates = (room: MapRoom) => toCoordinates(room.approxLocation);
