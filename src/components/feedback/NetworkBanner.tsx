import { cn } from '@gluestack-ui/nativewind-utils/cn';
import { useNetInfo } from '@react-native-community/netinfo';
import { useIsFetching, useIsMutating } from '@tanstack/react-query';
import { Wifi, WifiOff } from 'lucide-react-native';
import type React from 'react';
import { useEffect, useRef, useState } from 'react';
import { StyleSheet, View } from 'react-native';
import Animated, { FadeInUp, FadeOutUp } from 'react-native-reanimated';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { HStack } from '@/components/ui/hstack';
import { Icon } from '@/components/ui/icon';
import { Spinner } from '@/components/ui/spinner';
import { Text } from '@/components/ui/text';
import { VStack } from '@/components/ui/vstack';
import { SHADOW } from '@/lib/shadows';

/** Um pedido em curso há mais do que isto = "ligação lenta". */
const SLOW_AFTER_MS = 4000;
/** Quanto tempo fica o "Ligação restabelecida". */
const RESTORED_FOR_MS = 2000;

type BannerState = 'offline' | 'restored' | 'slow' | null;

const STYLE: Record<Exclude<BannerState, null>, { box: string; text: string }> = {
  offline: { box: 'bg-error-600', text: 'text-typography-0' },
  restored: { box: 'bg-success-600', text: 'text-typography-0' },
  slow: { box: 'border-warning-200 bg-warning-50 border', text: 'text-warning-700' },
};

/**
 * Faixa de estado da rede no topo (nunca bloqueia o ecrã):
 *  - sem rede → "Sem ligação à internet · A mostrar dados guardados";
 *  - quando volta → "Ligação restabelecida" durante 2 s;
 *  - pedido (query/mutação) a demorar mais de 4 s → "A ligação está lenta…".
 */
export function NetworkBanner() {
  const insets = useSafeAreaInsets();
  const { isConnected } = useNetInfo();
  const fetching = useIsFetching();
  const mutating = useIsMutating();

  // `null` = ainda a determinar; só considera offline com certeza. Não usa
  // `isInternetReachable`: depende de um pedido a um servidor da Google que
  // pode falhar (bloqueios, web) e daria "sem ligação" com rede. É o mesmo
  // critério do `onlineManager` (que bloqueia as escritas).
  const offline = isConnected === false;
  const busy = fetching + mutating > 0;

  const [restored, setRestored] = useState(false);
  const [slow, setSlow] = useState(false);
  const wasOffline = useRef(false);

  useEffect(() => {
    if (offline) {
      wasOffline.current = true;
      setRestored(false);
      return;
    }
    if (!wasOffline.current) return;
    wasOffline.current = false;
    setRestored(true);
    const timer = setTimeout(() => setRestored(false), RESTORED_FOR_MS);
    return () => clearTimeout(timer);
  }, [offline]);

  useEffect(() => {
    if (!busy || offline) {
      setSlow(false);
      return;
    }
    const timer = setTimeout(() => setSlow(true), SLOW_AFTER_MS);
    return () => clearTimeout(timer);
  }, [busy, offline]);

  const state: BannerState = offline ? 'offline' : restored ? 'restored' : slow ? 'slow' : null;
  if (!state) return null;

  let icon: React.ReactNode;
  if (state === 'slow') {
    icon = <Spinner size="small" color="#B45309" />;
  } else {
    icon = (
      <Icon as={state === 'offline' ? WifiOff : Wifi} size="sm" className={STYLE[state].text} />
    );
  }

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
          {icon}
          <VStack className="items-center">
            <Text size="sm" className={cn('font-body-medium', STYLE[state].text)}>
              {state === 'offline'
                ? 'Sem ligação à internet'
                : state === 'restored'
                  ? 'Ligação restabelecida'
                  : 'A ligação está lenta…'}
            </Text>
            {state === 'offline' ? (
              <Text size="xs" className={STYLE.offline.text}>
                A mostrar dados guardados
              </Text>
            ) : null}
          </VStack>
        </HStack>
      </Animated.View>
    </View>
  );
}

const styles = StyleSheet.create({
  // Por cima de tudo, no topo (posição em `style` para ser igual no iOS).
  wrap: { position: 'absolute', top: 0, left: 0, right: 0, zIndex: 50, elevation: 50 },
});
