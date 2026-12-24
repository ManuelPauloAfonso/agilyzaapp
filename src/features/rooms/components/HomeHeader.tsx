import { Image } from 'expo-image';
import { useRouter } from 'expo-router';
import { Bell, Menu, User } from 'lucide-react-native';
import { useState } from 'react';
import { Box } from '@/components/ui/box';
import { HStack } from '@/components/ui/hstack';
import { Icon } from '@/components/ui/icon';
import { Pressable } from '@/components/ui/pressable';
import { Text } from '@/components/ui/text';
import { useAuthUser } from '@/features/auth/hooks';
import { useUnreadNotificationsCount } from '@/features/notifications/useInbox';
import { avatarUrl } from '@/features/users/avatar-url';
import { useMyProfile } from '@/features/users/hooks';
import { t } from '@/i18n';

import { HomeMenuSheet } from './HomeMenuSheet';

export function HomeHeader() {
  const router = useRouter();
  const { user } = useAuthUser();
  const { data: profile } = useMyProfile();
  const [menuOpen, setMenuOpen] = useState(false);
  const unread = useUnreadNotificationsCount();

  const fullName = profile?.name ?? user?.displayName ?? '';
  const firstName = user ? (fullName.trim().split(/\s+/)[0] ?? '') : '';
  const photoURL = avatarUrl(profile?.photo, profile?.photoURL ?? user?.photoURL) ?? '';

  return (
    <HStack className="w-full items-center justify-between">
      {/* Avatar + saudação → Perfil (visitante → Entrar). */}
      <Pressable
        onPress={() => router.push(user ? '/profile' : '/login')}
        accessibilityRole="button"
        accessibilityLabel={user ? t('Abrir perfil') : t('Entrar')}
        className="flex-row items-center gap-3 py-1"
      >
        {user && photoURL ? (
          <Image
            source={{ uri: photoURL }}
            className="bg-primary-100 h-10 w-10 rounded-xl"
            contentFit="cover"
          />
        ) : (
          <Box className="bg-primary-100 h-10 w-10 items-center justify-center rounded-xl">
            <Icon as={User} size="md" className="text-primary-600" />
          </Box>
        )}
        <Text className="text-typography-600 font-body-medium">
          {firstName ? t('Olá, {{firstName}}', { firstName }) : t('Olá!')}
        </Text>
      </Pressable>

      <HStack className="-mr-2 items-center">
        {user ? (
          <Pressable
            onPress={() => router.push('/notifications')}
            accessibilityRole="button"
            accessibilityLabel={
              unread > 0 ? t('Notificações, {{unread}} por ler', { unread }) : t('Notificações')
            }
            className="relative p-2"
          >
            <Icon as={Bell} size="md" className="text-typography-700" />
            {unread > 0 ? (
              <Box className="bg-primary-500 absolute top-0.5 right-0.5 h-4 min-w-4 items-center justify-center rounded-full px-1">
                <Text size="2xs" className="text-typography-0 font-body-medium">
                  {unread > 9 ? '9+' : unread}
                </Text>
              </Box>
            ) : null}
          </Pressable>
        ) : null}
        <Pressable
          onPress={() => setMenuOpen(true)}
          accessibilityRole="button"
          accessibilityLabel={t('Abrir menu')}
          className="p-2"
        >
          <Icon as={Menu} size="md" className="text-typography-700" />
        </Pressable>
      </HStack>

      <HomeMenuSheet isOpen={menuOpen} onClose={() => setMenuOpen(false)} />
    </HStack>
  );
}
