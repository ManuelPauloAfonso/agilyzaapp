import { useRouter } from 'expo-router';
import { Bookmark, Building2, Home, Inbox, LogIn, MessageCircle, User } from 'lucide-react-native';
import type React from 'react';
import { useEffect, useState } from 'react';
import { Keyboard, View } from 'react-native';
import Animated, { useAnimatedStyle, useSharedValue, withTiming } from 'react-native-reanimated';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { Box } from '@/components/ui/box';
import { Icon } from '@/components/ui/icon';
import { Pressable } from '@/components/ui/pressable';
import { Text } from '@/components/ui/text';
import { useAuthUser } from '@/features/auth/hooks';
import { useMyBookings, useReceivedRequests } from '@/features/bookings/hooks';
import { useConversations } from '@/features/conversations/hooks';
import { isConversationUnread } from '@/features/conversations/schemas';
import { useMyProfile } from '@/features/users/hooks';

// Altura total da barra (pill + margem inferior), usada para o paddingBottom
// do conteúdo de cada ecrã para nada ficar escondido atrás da barra flutuante.
export const TAB_BAR_HEIGHT = 80;

type TabName = 'index' | 'saved' | 'messages' | 'profile' | 'my-rooms' | 'requests' | 'login';

type TabBarProps = {
  state: { index: number; routes: { key: string; name: string }[] };
  navigateToTab: (routeKey: string) => void;
};

const TAB_CONFIG: Record<TabName, { label: string; icon: React.ElementType }> = {
  index: { label: 'Início', icon: Home },
  saved: { label: 'Guardados', icon: Bookmark },
  messages: { label: 'Mensagens', icon: MessageCircle },
  profile: { label: 'Perfil', icon: User },
  'my-rooms': { label: 'Os meus quartos', icon: Building2 },
  requests: { label: 'Pedidos recebidos', icon: Inbox },
  login: { label: 'Entrar', icon: LogIn },
};

function tabsFor(accountType: 'student' | 'landlord' | null): TabName[] {
  if (accountType === 'landlord') return ['my-rooms', 'requests', 'messages', 'profile'];
  if (accountType === 'student') return ['index', 'saved', 'messages', 'profile'];
  return ['index', 'login'];
}

function TabButton({
  label,
  icon,
  focused,
  badgeCount = 0,
  onPress,
}: {
  label: string;
  icon: React.ElementType;
  focused: boolean;
  badgeCount?: number;
  onPress: () => void;
}) {
  const progress = useSharedValue(focused ? 1 : 0);

  useEffect(() => {
    progress.value = withTiming(focused ? 1 : 0, { duration: 160 });
  }, [focused, progress]);

  const capsuleStyle = useAnimatedStyle(() => ({ opacity: progress.value }));

  return (
    <Pressable
      onPress={onPress}
      className="relative flex-1 items-center justify-center gap-1 overflow-hidden rounded-2xl py-2"
    >
      <Animated.View style={capsuleStyle} className="bg-primary-500 absolute inset-0 rounded-2xl" />
      <Box className="relative">
        <Icon
          as={icon}
          size={20}
          className={focused ? 'text-typography-0' : 'text-typography-500'}
        />
        {badgeCount > 0 && (
          <Box className="bg-primary-500 border-background-0 absolute -top-1.5 -right-3 h-4 min-w-4 items-center justify-center rounded-full border-2 px-1">
            <Text size="2xs" className="font-body-medium text-typography-0">
              {badgeCount > 9 ? '9+' : badgeCount}
            </Text>
          </Box>
        )}
      </Box>
      <Text size="xs" className={focused ? 'text-typography-0' : 'text-typography-500'}>
        {label}
      </Text>
    </Pressable>
  );
}

export function TabBar({ state, navigateToTab }: TabBarProps) {
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const [keyboardVisible, setKeyboardVisible] = useState(false);
  const { user } = useAuthUser();
  const { data: profile } = useMyProfile();
  const { data: requests } = useReceivedRequests();
  const { data: conversations } = useConversations();
  const { data: myBookings } = useMyBookings();

  const uid = user?.uid ?? '';
  const accountType = user ? (profile?.accountType ?? null) : null;
  const tabs = tabsFor(accountType);
  const focusedName = state.routes[state.index]?.name;

  const unreadMessages = (conversations ?? []).filter((c) => isConversationUnread(c, uid)).length;
  const pendingRequests =
    requests?.filter((r) => r.status === 'pending' && !r.seenByLandlord).length ?? 0;
  const unseenBookings = (myBookings ?? []).filter((b) => !b.seenByStudent).length;

  const badgeFor = (name: TabName): number => {
    if (name === 'messages') return unreadMessages;
    if (name === 'requests') return pendingRequests;
    // Para o estudante, as reservas (decisões por ver) ficam no Perfil, que é
    // onde mora "Os meus pedidos".
    if (name === 'profile' && accountType === 'student') return unseenBookings;
    return 0;
  };

  useEffect(() => {
    const show = Keyboard.addListener('keyboardDidShow', () => setKeyboardVisible(true));
    const hide = Keyboard.addListener('keyboardDidHide', () => setKeyboardVisible(false));
    return () => {
      show.remove();
      hide.remove();
    };
  }, []);

  if (keyboardVisible) {
    return null;
  }

  const handlePress = (name: TabName) => {
    if (name === 'login') {
      router.push('/login');
      return;
    }
    const route = state.routes.find((r) => r.name === name);
    if (route) navigateToTab(route.key);
  };

  return (
    <View className="absolute right-0 bottom-0 left-0" style={{ paddingBottom: insets.bottom + 8 }}>
      <View className="border-outline-100 bg-background-0 shadow-soft-2 mx-4 flex-row items-center rounded-3xl border p-1">
        {tabs.map((name) => {
          const config = TAB_CONFIG[name];
          return (
            <TabButton
              key={name}
              label={config.label}
              icon={config.icon}
              focused={name === focusedName}
              badgeCount={badgeFor(name)}
              onPress={() => handlePress(name)}
            />
          );
        })}
      </View>
    </View>
  );
}
