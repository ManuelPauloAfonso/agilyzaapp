import * as Location from 'expo-location';

import { roundCoordinate } from './cities';

export type DeviceLocationResult =
  | { ok: true; lat: number; lng: number; city?: string; area?: string; countryCode?: string }
  | { ok: false; reason: 'services-off' | 'denied' | 'unavailable' };

/** Tempo máximo à espera do GPS (dentro de casa pode nunca responder). */
const POSITION_TIMEOUT_MS = 12_000;
/** Uma posição recente serve: o anúncio só guarda ~100 m de precisão. */
const LAST_KNOWN_MAX_AGE_MS = 5 * 60_000;

function withTimeout<T>(promise: Promise<T>, ms: number): Promise<T | null> {
  return new Promise((resolve, reject) => {
    const timer = setTimeout(() => resolve(null), ms);
    promise.then(
      (value) => {
        clearTimeout(timer);
        resolve(value);
      },
      (error: unknown) => {
        clearTimeout(timer);
        reject(error);
      },
    );
  });
}

/** Cidade e zona a partir das coordenadas (sem rede ou sem resultado → vazio). */
async function placeOf(latitude: number, longitude: number) {
  try {
    const [place] = await withTimeout(
      Location.reverseGeocodeAsync({ latitude, longitude }),
      5000,
    ).then((r) => r ?? []);
    if (!place) return {};
    return {
      city: place.city ?? place.subregion ?? undefined,
      area: place.district ?? undefined,
      countryCode: place.isoCountryCode ?? undefined,
    };
  } catch {
    return {};
  }
}

/**
 * Localização do dispositivo para o anúncio, arredondada a ~100 m.
 * Distingue "Serviços de localização desligados" (definição do iPhone) de
 * "permissão recusada à app", porque o utilizador tem de ir a sítios diferentes.
 */
export async function getRoomLocation(): Promise<DeviceLocationResult> {
  if (!(await Location.hasServicesEnabledAsync())) return { ok: false, reason: 'services-off' };

  const permission = await Location.requestForegroundPermissionsAsync();
  if (!permission.granted) return { ok: false, reason: 'denied' };

  try {
    const position =
      (await Location.getLastKnownPositionAsync({ maxAge: LAST_KNOWN_MAX_AGE_MS })) ??
      (await withTimeout(
        Location.getCurrentPositionAsync({ accuracy: Location.Accuracy.Balanced }),
        POSITION_TIMEOUT_MS,
      ));
    if (!position) return { ok: false, reason: 'unavailable' };

    const { latitude, longitude } = position.coords;
    return {
      ok: true,
      lat: roundCoordinate(latitude),
      lng: roundCoordinate(longitude),
      ...(await placeOf(latitude, longitude)),
    };
  } catch {
    return { ok: false, reason: 'unavailable' };
  }
}
