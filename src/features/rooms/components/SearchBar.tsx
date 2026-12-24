import { useRouter } from 'expo-router';
import { Search, SlidersHorizontal } from 'lucide-react-native';
import { HStack } from '@/components/ui/hstack';
import { Icon } from '@/components/ui/icon';
import { Pressable } from '@/components/ui/pressable';
import { Text } from '@/components/ui/text';
import { t } from '@/i18n';

export function SearchBar() {
  const router = useRouter();

  return (
    <HStack className="w-full items-center gap-4">
      <Pressable
        onPress={() => router.push('/search')}
        className="bg-background-200 flex-1 flex-row items-center gap-2 rounded-2xl px-4 py-5"
      >
        <Icon as={Search} size={20} className="text-typography-500" />
        <Text className="text-typography-500">{t('Pesquisar')}</Text>
      </Pressable>
      <Pressable
        onPress={() => router.push('/search?filters=1')}
        className="bg-primary-500 items-center justify-center rounded-2xl p-5"
      >
        <Icon as={SlidersHorizontal} size={20} className="text-typography-0" />
      </Pressable>
    </HStack>
  );
}
