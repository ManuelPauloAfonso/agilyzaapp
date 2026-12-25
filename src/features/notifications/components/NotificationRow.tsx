import { cn } from '@gluestack-ui/nativewind-utils/cn';
import {
  Bell,
  CalendarCheck,
  CalendarPlus,
  CalendarX,
  ChevronRight,
  Heart,
  HeartHandshake,
  House,
  type LucideIcon,
  Megaphone,
  MessageCircle,
} from 'lucide-react-native';
import { Box } from '@/components/ui/box';
import { HStack } from '@/components/ui/hstack';
import { Icon } from '@/components/ui/icon';
import { Pressable } from '@/components/ui/pressable';
import { Text } from '@/components/ui/text';
import { VStack } from '@/components/ui/vstack';
import { t } from '@/i18n';
import { formatTimestamp } from '@/lib/format-time';

import { type InboxNotification, inboxAction } from '../inbox';

const ICONS: Record<string, LucideIcon> = {
  booking_request: CalendarPlus,
  booking_decision: CalendarCheck,
  booking_cancelled: CalendarX,
  message: MessageCircle,
  match: HeartHandshake,
  match_interest: Heart,
  match_invite: Heart,
  resident_added: House,
  resident_confirmed: House,
  announcement: Megaphone,
};

/**
 * Linha do ecrã Notificações (mesmo visual da lista de conversas). Fechada
 * mostra 2 linhas; ao tocar abre o texto completo e o botão para o ecrã certo.
 */
export function NotificationRow({
  notification,
  expanded,
  onPress,
  onOpen,
}: {
  notification: InboxNotification;
  expanded: boolean;
  onPress: () => void;
  onOpen: (href: string) => void;
}) {
  const unread = !notification.read;
  const action = inboxAction(notification);

  return (
    <Pressable
      onPress={onPress}
      accessibilityRole="button"
      accessibilityState={{ expanded }}
      accessibilityHint={expanded ? undefined : t('Mostra o texto completo')}
      className={cn('flex-row items-start gap-3 px-6 py-4', unread && 'bg-primary-50')}
    >
      <Box className="bg-primary-100 h-10 w-10 items-center justify-center rounded-full">
        <Icon as={ICONS[notification.type] ?? Bell} size="md" className="text-primary-600" />
      </Box>

      <VStack className="flex-1 gap-0.5">
        <HStack className="items-center justify-between gap-2">
          <Text
            bold={unread}
            className={cn('text-typography-600 flex-1', unread && 'text-typography-900')}
            numberOfLines={expanded ? undefined : 1}
          >
            {notification.title}
          </Text>
          <Text size="xs" className="text-typography-400">
            {formatTimestamp(notification.createdAt)}
          </Text>
        </HStack>
        <Text
          size="sm"
          className={cn('text-typography-500', unread && 'text-typography-700')}
          numberOfLines={expanded ? undefined : 2}
        >
          {notification.body}
        </Text>

        {expanded && action ? (
          <Pressable
            onPress={() => onOpen(action.href)}
            accessibilityRole="link"
            className="mt-2 flex-row items-center gap-1 self-start py-1"
          >
            <Text size="sm" className="text-primary-600 font-body-medium">
              {action.label}
            </Text>
            <Icon as={ChevronRight} size="sm" className="text-primary-600" />
          </Pressable>
        ) : null}
      </VStack>

      {unread ? <Box className="bg-primary-500 mt-2 h-2.5 w-2.5 rounded-full" /> : null}
    </Pressable>
  );
}
