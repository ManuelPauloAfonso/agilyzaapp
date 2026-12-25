import { MapPinOff } from 'lucide-react-native';
import { dialog } from '@/components/dialog';
import type { DeviceLocationResult } from '@/features/rooms/publish/device-location';
import { t } from '@/i18n';

type Reason = Extract<DeviceLocationResult, { ok: false }>['reason'];

/** Explica porque não se conseguiu a localização. Escrever à mão é sempre possível. */
export function showLocationError(reason: Reason) {
  if (reason === 'services-off') {
    void dialog.warning({
      icon: MapPinOff,
      title: t('Localização desligada no iPhone'),
      message: t(
        'Ative em Definições › Privacidade e segurança › Serviços de localização e tente de novo. Também pode preencher à mão.',
      ),
    });
  } else if (reason === 'denied') {
    void dialog.permission({
      icon: MapPinOff,
      title: t('Sem acesso à localização'),
      message: t('Ative a localização para a Agyliza nas Definições, ou preencha à mão.'),
    });
  } else {
    void dialog.error({
      icon: MapPinOff,
      title: t('Não foi possível obter a localização'),
      message: t('Tente de novo junto a uma janela ou preencha à mão.'),
    });
  }
}
