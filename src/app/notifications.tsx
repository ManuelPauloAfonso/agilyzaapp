import { FlashList, type FlashListRef } from '@shopify/flash-list';
import { type Href, useLocalSearchParams, useRouter } from 'expo-router';
import { Bell, ChevronLeft } from 'lucide-react-native';
import { useEffect, useRef, useState } from 'react';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { dialog } from '@/components/dialog';
import { LoadFailedNotice } from '@/components/feedback/LoadFailedNotice';
import { ConversationRowSkeleton } from '@/components/feedback/skeletons';
import { Box } from '@/components/ui/box';
import { Button, ButtonText } from '@/components/ui/button';
import { HStack } from '@/components/ui/hstack';
import { Icon } from '@/components/ui/icon';
import { Pressable } from '@/components/ui/pressable';
import { Text } from '@/components/ui/text';
import { VStack } from '@/components/ui/vstack';
import { NotificationRow } from '@/features/notifications/components/NotificationRow';
import type { InboxNotification } from '@/features/notifications/inbox';
import {
  useInbox,
  useMarkAllNotificationsRead,
  useMarkNotificationRead,
} from '@/features/notifications/useInbox';
import { t } from '@/i18n';

/**
 * Notificações recebidas (reservas, match e avisos para todos), com o texto completo: a push
 * no ecrã bloqueado é cortada. Tocar abre a notificação e marca-a como lida.
 * `open` (id) vem do toque na push: abre já essa notificação.
 */
export default function NotificationsScreen() {
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const inbox = useInbox();
  const { data: notifications } = inbox;
  const { mutate: markRead } = useMarkNotificationRead();
  const markAll = useMarkAllNotificationsRead();
  const [expandedId, setExpandedId] = useState<string | null>(null);

  const { open } = useLocalSearchParams<{ open?: string }>();
  const listRef = useRef<FlashListRef<InboxNotification>>(null);
  const openedRef = useRef<string | null>(null);

  // Uma vez por `open`: a lista muda em tempo real e o utilizador pode fechá-la.
  useEffect(() => {
    if (!open || openedRef.current === open) return;
    const index = notifications?.findIndex((n) => n.id === open) ?? -1;
    const target = notifications?.[index];
    if (!target) return;
    openedRef.current = open;
    setExpandedId(open);
    if (!target.read) markRead(open);
    if (index > 0) void listRef.current?.scrollToIndex({ index, animated: false });
  }, [open, notifications, markRead]);

  const list = notifications ?? [];
  const hasUnread = list.some((n) => !n.read);

  const handlePress = (id: string, read: boolean) => {
    setExpandedId((current) => (current === id ? null : id));
    if (!read) markRead(id);
  };

  const handleMarkAll = () => {
    markAll.mutate(undefined, {
      onError: (error) => {
        void dialog.fromError(error, {
          title: t('Não foi possível marcar como lidas'),
          onRetry: handleMarkAll,
        });
      },
    });
  };

  return (
    <Box className="bg-background-0 flex-1">
      <HStack className="items-center gap-2 px-4 py-3" style={{ paddingTop: insets.top + 8 }}>
        <Pressable
          onPress={() => router.back()}
          accessibilityLabel={t('Voltar')}
          className="-ml-2 p-2"
        >
          <Icon as={ChevronLeft} size="xl" className="text-typography-700" />
        </Pressable>
        <Text className="text-typography-600 font-body-medium flex-1">{t('Notificações')}</Text>
        {hasUnread ? (
          <Pressable
            onPress={handleMarkAll}
            disabled={markAll.isPending}
            accessibilityRole="button"
            className="py-2"
          >
            <Text size="sm" className="text-primary-600 font-body-medium">
              {t('Marcar todas como lidas')}
            </Text>
          </Pressable>
        ) : null}
      </HStack>

      {!notifications ? (
        <VStack>
          <LoadFailedNotice queries={[inbox]} />
          {[0, 1, 2, 3, 4].map((i) => (
            <ConversationRowSkeleton key={i} />
          ))}
        </VStack>
      ) : list.length === 0 ? (
        <VStack className="flex-1 items-center justify-center gap-3 px-8">
          <Box className="bg-primary-50 h-16 w-16 items-center justify-center rounded-full">
            <Icon as={Bell} size="xl" className="text-primary-600" />
          </Box>
          <Text bold size="lg" className="text-typography-900 text-center">
            {t('Sem notificações')}
          </Text>
          <Text size="sm" className="text-typography-500 text-center">
            {t('Os avisos da Agilyza e das suas propostas aparecem aqui.')}
          </Text>
          <Button onPress={() => router.back()} className="mt-2 h-12 rounded-2xl px-6">
            <ButtonText>{t('Voltar')}</ButtonText>
          </Button>
        </VStack>
      ) : (
        <FlashList
          ref={listRef}
          data={list}
          extraData={expandedId}
          renderItem={({ item }) => (
            <NotificationRow
              notification={item}
              expanded={expandedId === item.id}
              onPress={() => handlePress(item.id, item.read)}
              onOpen={(href) => router.push(href as Href)}
            />
          )}
          keyExtractor={(item) => item.id}
          contentContainerStyle={{ paddingBottom: insets.bottom + 16 }}
          showsVerticalScrollIndicator={false}
        />
      )}
    </Box>
  );
}
