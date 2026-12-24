import { cn } from '@gluestack-ui/nativewind-utils/cn';
import { useRouter } from 'expo-router';
import { Bookmark, Building2, Home, Inbox, LogIn, MessageCircle, User } from 'lucide-react-native';
import type React from 'react';
import { useEffect, useState } from 'react';
import { Keyboard, View } from 'react-native';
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
import { useWidgetSync } from '@/features/widget/useWidgetSync';
import { t } from '@/i18n';
import { SHADOW } from '@/lib/shadows';
import { TEXT_SCALE } from '@/theme/text-scale';

// Altura total da barra (pill + margem inferior), usada para o paddingBottom
// do conteúdo de cada ecrã para nada ficar escondido atrás da barra flutuante.
export const TAB_BAR_HEIGHT = 80;

type TabName = 'index' | 'saved' | 'messages' | 'profile' | 'my-rooms' | 'requests' | 'login';

type TabBarProps = {
  state: { index: number; routes: { key: string; name: string }[] };
  navigateToTab: (routeKey: string) => void;
};

const TAB_CONFIG: Record<TabName, { label: string; icon: React.ElementType }> = {
  index: { label: t('Início'), icon: Home },
  saved: { label: t('Guardados'), icon: Bookmark },
  messages: { label: t('Mensagens'), icon: MessageCircle },
  profile: { label: t('Perfil'), icon: User },
  'my-rooms': { label: t('Os meus quartos'), icon: Building2 },
  requests: { label: t('Propostas'), icon: Inbox },
  login: { label: t('Entrar'), icon: LogIn },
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
  // O fundo da aba ativa fica no próprio Pressable (como nos SectionTabs), sem
  // camadas por trás do texto: no iOS essas camadas não apareciam e ficava
  // texto branco sobre branco.
  const color = focused ? 'text-typography-0' : 'text-typography-500';
  return (
    <Pressable
      onPress={onPress}
      accessibilityRole="tab"
      accessibilityState={{ selected: focused }}
      className={cn(
        'flex-1 items-center justify-center gap-1 rounded-full px-1 py-2',
        focused ? 'bg-primary-500' : 'bg-transparent',
      )}
    >
      <View className="relative">
        <Icon as={icon} size={20} className={color} />
        {badgeCount > 0 && (
          <Box className="bg-primary-500 border-background-0 absolute -top-1.5 -right-3 h-4 min-w-4 items-center justify-center rounded-full border-2 px-1">
            <Text
              size="2xs"
              maxFontSizeMultiplier={1}
              className="font-body-medium text-typography-0"
            >
              {badgeCount > 9 ? '9+' : badgeCount}
            </Text>
          </Box>
        )}
      </View>
      <Text
        size="xs"
        numberOfLines={1}
        maxFontSizeMultiplier={TEXT_SCALE.nav}
        className={cn(color, focused && 'font-body-medium')}
      >
        {label}
      </Text>
    </Pressable>
  );
}

export function TabBar({ state, navigateToTab }: TabBarProps) {
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const [keyboardVisible, setKeyboardVisible] = useState(false);
  const { user, loading: authLoading } = useAuthUser();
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

  // O widget do ecrã principal mostra os mesmos números.
  useWidgetSync(
    {
      signedIn: !!user,
      accountType,
      receivedRequests: requests,
      myBookings,
      unreadConversations: unreadMessages,
    },
    !authLoading && (!user || !!profile),
  );

  const badgeFor = (name: TabName): number => {
    if (name === 'messages') return unreadMessages;
    if (name === 'requests') return pendingRequests;
    // Para o estudante, as reservas (decisões por ver) ficam no Perfil, que é
    // onde mora "Propostas de reserva".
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
    // `box-none`: as margens à volta da cápsula deixam passar os toques para a lista.
    <View
      pointerEvents="box-none"
      className="absolute right-0 bottom-0 left-0"
      style={{ paddingBottom: insets.bottom + 8 }}
    >
      <View
        style={SHADOW.soft2}
        className="border-outline-100 bg-background-0 mx-4 flex-row items-center rounded-full border p-1"
      >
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
