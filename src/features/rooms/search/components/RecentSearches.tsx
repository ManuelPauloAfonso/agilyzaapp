import { History } from 'lucide-react-native';
import { HStack } from '@/components/ui/hstack';
import { Icon } from '@/components/ui/icon';
import { Pressable } from '@/components/ui/pressable';
import { Text } from '@/components/ui/text';
import { VStack } from '@/components/ui/vstack';
import { t } from '@/i18n';

export function RecentSearches({
  searches,
  onSelect,
  onClear,
}: {
  searches: string[];
  onSelect: (query: string) => void;
  onClear: () => void;
}) {
  if (searches.length === 0) return null;

  return (
    <VStack className="gap-2">
      <HStack className="items-center justify-between">
        <Text bold size="lg" className="text-typography-900">
          {t('Pesquisas recentes')}
        </Text>
        <Pressable onPress={onClear} className="p-1">
          <Text size="sm" className="text-primary-600 font-body-medium">
            {t('Limpar')}
          </Text>
        </Pressable>
      </HStack>

      {searches.map((term) => (
        <Pressable
          key={term}
          onPress={() => onSelect(term)}
          className="flex-row items-center gap-3 py-2"
        >
          <Icon as={History} size="sm" className="text-typography-400" />
          <Text className="text-typography-700 flex-1" numberOfLines={1}>
            {term}
          </Text>
        </Pressable>
      ))}
    </VStack>
  );
}
