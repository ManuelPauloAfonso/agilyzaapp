import { Menu, User } from 'lucide-react-native';

import { Box } from '@/components/ui/box';
import { HStack } from '@/components/ui/hstack';
import { Icon } from '@/components/ui/icon';
import { Pressable } from '@/components/ui/pressable';
import { Text } from '@/components/ui/text';
import { useAuthUser } from '@/features/auth/hooks';

export function HomeHeader() {
  const { user } = useAuthUser();
  const firstName = user?.displayName?.split(' ')[0] ?? '';

  return (
    <HStack className="w-full items-center justify-between">
      <HStack className="items-center gap-3">
        <Box className="bg-primary-100 h-10 w-10 items-center justify-center rounded-xl">
          <Icon as={User} size="md" className="text-primary-600" />
        </Box>
        <Text className="text-typography-600 font-body-medium">
          {firstName ? `Olá, ${firstName}` : 'Olá!'}
        </Text>
      </HStack>
      <Pressable className="p-2">
        <Icon as={Menu} size="md" className="text-typography-700" />
      </Pressable>
    </HStack>
  );
}
