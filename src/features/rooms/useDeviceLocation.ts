import * as Location from 'expo-location';
import { useCallback, useState } from 'react';
import { Linking } from 'react-native';

import type { Coords } from './home';

type Status = 'idle' | 'loading' | 'granted' | 'denied' | 'error';

/**
 * Localização aproximada do utilizador, pedida só quando é precisa (ex.: ao
 * tocar em "Perto de si"). Nunca pede automaticamente ao abrir a app.
 */
export function useDeviceLocation() {
  const [status, setStatus] = useState<Status>('idle');
  const [coords, setCoords] = useState<Coords | null>(null);
  const [canAskAgain, setCanAskAgain] = useState(true);

  const request = useCallback(async () => {
    setStatus('loading');
    try {
      const permission = await Location.requestForegroundPermissionsAsync();
      setCanAskAgain(permission.canAskAgain);
      if (!permission.granted) {
        setStatus('denied');
        return;
      }
      // A última posição conhecida é imediata; se não houver, pede uma nova
      // (precisão "Balanced" chega para ordenar por distância).
      const position =
        (await Location.getLastKnownPositionAsync()) ??
        (await Location.getCurrentPositionAsync({ accuracy: Location.Accuracy.Balanced }));
      setCoords({ lat: position.coords.latitude, lng: position.coords.longitude });
      setStatus('granted');
    } catch {
      setStatus('error');
    }
  }, []);

  /** "Permitir localização": volta a pedir ou, se o iOS já não deixa, abre as Definições. */
  const allow = useCallback(() => {
    if (!canAskAgain) {
      void Linking.openSettings();
      return;
    }
    void request();
  }, [canAskAgain, request]);

  return { status, coords, request, allow };
}
