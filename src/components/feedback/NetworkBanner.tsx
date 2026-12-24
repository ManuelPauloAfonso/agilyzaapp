import { cn } from '@gluestack-ui/nativewind-utils/cn';
import { useNetInfo } from '@react-native-community/netinfo';
import { Wifi, WifiOff } from 'lucide-react-native';
import { useEffect, useRef, useState } from 'react';
import { StyleSheet, View } from 'react-native';
import Animated, { FadeInUp, FadeOutUp } from 'react-native-reanimated';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { HStack } from '@/components/ui/hstack';
import { Icon } from '@/components/ui/icon';
import { Text } from '@/components/ui/text';
import { t } from '@/i18n';
import { SHADOW } from '@/lib/shadows';

/** Quanto tempo fica o "Sem ligação" (não tapa o cabeçalho o tempo todo). */
const OFFLINE_FOR_MS = 4000;
/** Quanto tempo fica o "Ligação restabelecida". */
const RESTORED_FOR_MS = 2000;

type BannerState = 'offline' | 'restored' | null;

const STYLE: Record<Exclude<BannerState, null>, { box: string; text: string }> = {
  offline: { box: 'bg-error-600', text: 'text-typography-0' },
  restored: { box: 'bg-success-600', text: 'text-typography-0' },
};

/**
 * Faixa de estado da rede no topo (nunca bloqueia o ecrã):
 *  - sem rede → "Sem ligação à internet" durante 4 s (depois, os ecrãs sem dados
 *    dizem-no junto aos skeletons, ver `LoadFailedNotice`);
 *  - quando volta → "Ligação restabelecida" durante 2 s.
 */
export function NetworkBanner() {
  const insets = useSafeAreaInsets();
  const { isConnected } = useNetInfo();

  // `null` = ainda a determinar; só considera offline com certeza. Não usa
  // `isInternetReachable`: depende de um pedido a um servidor da Google que
  // pode falhar (bloqueios, web) e daria "sem ligação" com rede. É o mesmo
  // critério do `onlineManager` (que bloqueia as escritas).
  const offline = isConnected === false;

  const [restored, setRestored] = useState(false);
  const [announced, setAnnounced] = useState(false);
  const wasOffline = useRef(false);

  useEffect(() => {
    if (offline) {
      wasOffline.current = true;
      setRestored(false);
      setAnnounced(false);
      const timer = setTimeout(() => setAnnounced(true), OFFLINE_FOR_MS);
      return () => clearTimeout(timer);
    }
    if (!wasOffline.current) return;
    wasOffline.current = false;
    setRestored(true);
    const timer = setTimeout(() => setRestored(false), RESTORED_FOR_MS);
    return () => clearTimeout(timer);
  }, [offline]);

  const state: BannerState = offline
    ? announced
      ? null
      : 'offline'
    : restored
      ? 'restored'
      : null;
  if (!state) return null;

  return (
    <View pointerEvents="none" style={[styles.wrap, { paddingTop: insets.top + 4 }]}>
      <Animated.View
        key={state}
        entering={FadeInUp.duration(200)}
        exiting={FadeOutUp.duration(200)}
      >
        <HStack
          style={SHADOW.soft2}
          className={cn(
            'mx-4 items-center justify-center gap-2 rounded-2xl px-4 py-2.5',
            STYLE[state].box,
          )}
        >
          <Icon as={state === 'offline' ? WifiOff : Wifi} size="sm" className={STYLE[state].text} />
          <Text size="sm" className={cn('font-body-medium', STYLE[state].text)}>
            {state === 'offline' ? t('Sem ligação à internet') : t('Ligação restabelecida')}
          </Text>
        </HStack>
      </Animated.View>
    </View>
  );
}

const styles = StyleSheet.create({
  // Por cima de tudo, no topo (posição em `style` para ser igual no iOS).
  wrap: { position: 'absolute', top: 0, left: 0, right: 0, zIndex: 50, elevation: 50 },
});
