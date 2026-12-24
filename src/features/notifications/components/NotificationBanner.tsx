import { type Href, usePathname, useRouter } from 'expo-router';
import { BellRing, CalendarCheck, MessageCircle, X } from 'lucide-react-native';
import type React from 'react';
import { useEffect } from 'react';
import { StyleSheet, View } from 'react-native';
import Animated, { FadeInUp, FadeOutUp } from 'react-native-reanimated';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Box } from '@/components/ui/box';
import { HStack } from '@/components/ui/hstack';
import { Icon } from '@/components/ui/icon';
import { Pressable } from '@/components/ui/pressable';
import { Text } from '@/components/ui/text';
import { VStack } from '@/components/ui/vstack';
import { t } from '@/i18n';
import { SHADOW } from '@/lib/shadows';

import { useNotificationBannerStore } from '../banner-store';

const VISIBLE_MS = 5000;

function iconFor(url?: string): React.ElementType {
  if (url?.startsWith('/conversations') || url?.startsWith('/messages')) return MessageCircle;
  if (
    url?.startsWith('/requests') ||
    url?.startsWith('/my-bookings') ||
    url?.startsWith('/reservation')
  ) {
    return CalendarCheck;
  }
  return BellRing;
}

/**
 * Notificação com a app aberta, no nosso estilo (o aviso do sistema só aparece
 * com a app fechada ou em segundo plano). Tocar abre o ecrã de destino.
 */
export function NotificationBanner() {
  const insets = useSafeAreaInsets();
  const router = useRouter();
  const pathname = usePathname();
  const current = useNotificationBannerStore((s) => s.current);
  const hide = useNotificationBannerStore((s) => s.hide);

  // Já está a ver essa conversa, esse pedido ou a lista de notificações: não há nada para avisar.
  const alreadyOpen = !!current?.url && current.url.split('?')[0] === pathname;

  useEffect(() => {
    if (!current) return;
    if (alreadyOpen) {
      hide();
      return;
    }
    const timer = setTimeout(hide, VISIBLE_MS);
    return () => clearTimeout(timer);
  }, [current, alreadyOpen, hide]);

  if (!current || alreadyOpen) return null;

  const open = () => {
    hide();
    if (current.url) router.push(current.url as Href);
  };

  return (
    <View pointerEvents="box-none" style={[styles.wrap, { paddingTop: insets.top + 4 }]}>
      <Animated.View
        key={current.id}
        entering={FadeInUp.duration(200)}
        exiting={FadeOutUp.duration(200)}
      >
        <HStack
          style={SHADOW.soft2}
          className="bg-background-0 mx-4 items-center gap-3 rounded-2xl p-4"
        >
          <Pressable
            onPress={open}
            accessibilityRole="button"
            accessibilityLabel={[current.title, current.body].filter(Boolean).join('. ')}
            className="flex-1 flex-row items-center gap-3"
          >
            <Box className="bg-primary-50 h-12 w-12 items-center justify-center rounded-full">
              <Icon as={iconFor(current.url)} size="lg" className="text-primary-600" />
            </Box>
            <VStack className="flex-1 gap-0.5">
              <Text numberOfLines={1} className="text-typography-900 font-body-semibold">
                {current.title}
              </Text>
              {current.body ? (
                <Text size="sm" numberOfLines={2} className="text-typography-500">
                  {current.body}
                </Text>
              ) : null}
            </VStack>
          </Pressable>
          <Pressable
            onPress={hide}
            accessibilityRole="button"
            accessibilityLabel={t('Fechar')}
            className="-m-2 p-2"
          >
            <Icon as={X} size="sm" className="text-typography-400" />
          </Pressable>
        </HStack>
      </Animated.View>
    </View>
  );
}

const styles = StyleSheet.create({
  // Por cima de tudo, no topo (igual ao NetworkBanner).
  wrap: { position: 'absolute', top: 0, left: 0, right: 0, zIndex: 50, elevation: 50 },
});
