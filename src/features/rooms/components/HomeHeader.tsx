import { Image } from 'expo-image';
import { useRouter } from 'expo-router';
import { Menu, User } from 'lucide-react-native';
import { useState } from 'react';

import { Box } from '@/components/ui/box';
import { HStack } from '@/components/ui/hstack';
import { Icon } from '@/components/ui/icon';
import { Pressable } from '@/components/ui/pressable';
import { Text } from '@/components/ui/text';
import { useAuthUser } from '@/features/auth/hooks';
import { useMyProfile } from '@/features/users/hooks';
import { imageUrl } from '@/lib/cloudinary';

import { HomeMenuSheet } from './HomeMenuSheet';

export function HomeHeader() {
  const router = useRouter();
  const { user } = useAuthUser();
  const { data: profile } = useMyProfile();
  const [menuOpen, setMenuOpen] = useState(false);

  const fullName = profile?.name ?? user?.displayName ?? '';
  const firstName = user ? (fullName.trim().split(/\s+/)[0] ?? '') : '';
  const photoURL = profile?.photo
    ? imageUrl(profile.photo.publicId, 'avatar')
    : (profile?.photoURL ?? user?.photoURL ?? '');

  return (
    <HStack className="w-full items-center justify-between">
      {/* Avatar + saudação → Perfil (visitante → Entrar). */}
      <Pressable
        onPress={() => router.push(user ? '/profile' : '/login')}
        accessibilityRole="button"
        accessibilityLabel={user ? 'Abrir perfil' : 'Entrar'}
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
          {firstName ? `Olá, ${firstName}` : 'Olá!'}
        </Text>
      </Pressable>

      <Pressable
        onPress={() => setMenuOpen(true)}
        accessibilityRole="button"
        accessibilityLabel="Abrir menu"
        className="-mr-2 p-2"
      >
        <Icon as={Menu} size="md" className="text-typography-700" />
      </Pressable>

      <HomeMenuSheet isOpen={menuOpen} onClose={() => setMenuOpen(false)} />
    </HStack>
  );
}
