import * as Location from 'expo-location';
import { LocateOff } from 'lucide-react-native';
import { useCallback, useState } from 'react';
import { Linking } from 'react-native';
import { dialog } from '@/components/dialog';
import { t } from '@/i18n';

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

  const request = useCallback(async (): Promise<Status> => {
    setStatus('loading');
    try {
      const permission = await Location.requestForegroundPermissionsAsync();
      setCanAskAgain(permission.canAskAgain);
      if (!permission.granted) {
        setStatus('denied');
        return 'denied';
      }
      // A última posição conhecida é imediata; se não houver, pede uma nova
      // (precisão "Balanced" chega para ordenar por distância).
      const position =
        (await Location.getLastKnownPositionAsync()) ??
        (await Location.getCurrentPositionAsync({ accuracy: Location.Accuracy.Balanced }));
      setCoords({ lat: position.coords.latitude, lng: position.coords.longitude });
      setStatus('granted');
      return 'granted';
    } catch {
      setStatus('error');
      return 'error';
    }
  }, []);

  /** "Permitir localização": volta a pedir ou, se o iOS já não deixa, abre as Definições. */
  const allow = useCallback(() => {
    if (!canAskAgain) {
      void Linking.openSettings();
      return;
    }
    void request().then((result) => {
      // Ex.: Serviços de localização desligados no iPhone. Sem isto o botão
      // parecia não fazer nada.
      if (result !== 'error') return;
      void dialog.warning({
        icon: LocateOff,
        title: t('Localização indisponível'),
        message: t(
          'Não foi possível obter a sua localização. Confirme que os Serviços de localização estão ativos e tente de novo.',
        ),
      });
    });
  }, [canAskAgain, request]);

  return { status, coords, request, allow };
}
