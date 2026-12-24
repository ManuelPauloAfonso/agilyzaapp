import { cn } from '@gluestack-ui/nativewind-utils/cn';
import { CalendarDays, Check, X } from 'lucide-react-native';
import { useEffect, useMemo, useRef, useState } from 'react';
import { KeyboardAvoidingView, Modal, Platform, ScrollView, StyleSheet, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Box } from '@/components/ui/box';
import { Button, ButtonText } from '@/components/ui/button';
import { Checkbox, CheckboxIcon, CheckboxIndicator, CheckboxLabel } from '@/components/ui/checkbox';
import {
  FormControl,
  FormControlError,
  FormControlErrorText,
  FormControlLabel,
  FormControlLabelText,
} from '@/components/ui/form-control';
import { HStack } from '@/components/ui/hstack';
import { Icon } from '@/components/ui/icon';
import { Input, InputField } from '@/components/ui/input';
import { PressableScale } from '@/components/ui/PressableScale';
import { Pressable } from '@/components/ui/pressable';
import { Text } from '@/components/ui/text';
import { VStack } from '@/components/ui/vstack';
import { DateField } from '@/features/bookings/components/DateField';
import type { Room, RoomType } from '@/features/rooms/schemas';
import { t } from '@/i18n';

import { QUICK_CITIES } from '../params';
import { filterRooms, type SearchFilters, type SortKey, searchFiltersSchema } from '../schemas';

type Draft = {
  city?: string;
  minPrice: string;
  maxPrice: string;
  roomType?: RoomType;
  furnished: boolean;
  privateBathroom: boolean;
  billsIncluded: boolean;
  availableFrom: Date | null;
  sort: SortKey;
};

type DraftErrors = {
  minPrice?: string;
  maxPrice?: string;
};

const ROOM_TYPE_OPTIONS: { key: RoomType; label: string }[] = [
  { key: 'single', label: t('Individual') },
  { key: 'double', label: t('Duplo') },
  { key: 'studio', label: t('Estúdio') },
  { key: 't1', label: 'T1' },
];

const SORT_OPTIONS: { key: SortKey; label: string }[] = [
  { key: 'recent', label: t('Mais recentes') },
  { key: 'price_asc', label: t('Preço ↑') },
  { key: 'price_desc', label: t('Preço ↓') },
];

function toDraft(filters: SearchFilters): Draft {
  return {
    city: filters.city,
    minPrice: filters.minPrice != null ? String(filters.minPrice) : '',
    maxPrice: filters.maxPrice != null ? String(filters.maxPrice) : '',
    roomType: filters.roomType,
    furnished: filters.furnished ?? false,
    privateBathroom: filters.privateBathroom ?? false,
    billsIncluded: filters.billsIncluded ?? false,
    availableFrom: filters.availableFrom ?? null,
    sort: filters.sort ?? 'recent',
  };
}

function parseDraft(draft: Draft): { filters?: SearchFilters; errors: DraftErrors } {
  const result = searchFiltersSchema.safeParse({
    city: draft.city,
    minPrice: draft.minPrice,
    maxPrice: draft.maxPrice,
    roomType: draft.roomType,
    furnished: draft.furnished || undefined,
    privateBathroom: draft.privateBathroom || undefined,
    billsIncluded: draft.billsIncluded || undefined,
    availableFrom: draft.availableFrom ?? undefined,
    sort: draft.sort,
  });

  if (result.success) return { filters: result.data, errors: {} };

  const errors: DraftErrors = {};
  for (const issue of result.error.issues) {
    const field = issue.path[0];
    if (field === 'minPrice' || field === 'maxPrice') {
      errors[field] ??= issue.message;
    }
  }
  return { errors };
}

function FilterChip({
  label,
  active,
  onPress,
}: {
  label: string;
  active: boolean;
  onPress: () => void;
}) {
  return (
    <PressableScale
      onPress={onPress}
      className={cn(
        'items-center justify-center rounded-2xl border px-4 py-3',
        active ? 'border-primary-500 bg-primary-50' : 'border-outline-200 bg-background-0',
      )}
    >
      <Text
        size="sm"
        className={active ? 'text-primary-600 font-body-medium' : 'text-typography-500'}
      >
        {label}
      </Text>
    </PressableScale>
  );
}

export function SearchFiltersSheet({
  isOpen,
  onClose,
  filters,
  rooms,
  query,
  hasNextPage,
  onApply,
}: {
  isOpen: boolean;
  onClose: () => void;
  filters: SearchFilters;
  rooms: Room[];
  query: string;
  hasNextPage: boolean;
  onApply: (filters: SearchFilters) => void;
}) {
  const insets = useSafeAreaInsets();

  const [draft, setDraft] = useState<Draft>(() => toDraft(filters));
  const filtersRef = useRef(filters);

  useEffect(() => {
    filtersRef.current = filters;
  }, [filters]);

  // Ao abrir, o painel parte sempre dos filtros aplicados (e não dos últimos
  // valores editados e não confirmados).
  useEffect(() => {
    if (isOpen) setDraft(toDraft(filtersRef.current));
  }, [isOpen]);

  const patchDraft = (patch: Partial<Draft>) => {
    setDraft((current) => ({ ...current, ...patch }));
  };

  const parsedDraft = useMemo(() => parseDraft(draft), [draft]);
  const previewFilters = parsedDraft.filters ?? filters;
  const previewRooms = useMemo(
    () => filterRooms(rooms, previewFilters, query),
    [rooms, previewFilters, query],
  );

  // Se a cidade mudou, os quartos carregados ainda são os da cidade anterior:
  // nesse caso não mostramos um número (só é conhecido depois de aplicar).
  const cityChanged = (draft.city ?? undefined) !== filters.city;
  const countText =
    previewRooms.length === 1 && !hasNextPage
      ? t('1 quarto')
      : t('{{count}} quartos', { count: `${previewRooms.length}${hasNextPage ? '+' : ''}` });
  const applyLabel = cityChanged ? t('Ver quartos') : t('Ver {{countText}}', { countText });

  const apply = () => {
    if (!parsedDraft.filters) return;
    onApply(parsedDraft.filters);
    onClose();
  };

  // Ecrã modal a ocupar tudo (fundo branco, sem zonas transparentes): no iOS a
  // folha de baixo ficava por baixo da status bar e deixava uma faixa preta.
  return (
    <Modal
      visible={isOpen}
      animationType="slide"
      presentationStyle="fullScreen"
      statusBarTranslucent
      onRequestClose={onClose}
    >
      <View style={styles.fill} className="bg-background-0">
        <HStack
          className="border-outline-100 items-center justify-between border-b px-4 pb-3"
          style={{ paddingTop: insets.top + 8 }}
        >
          <Pressable
            onPress={onClose}
            className="-ml-2 p-2"
            accessibilityLabel={t('Fechar filtros')}
          >
            <Icon as={X} size="md" className="text-typography-700" />
          </Pressable>
          <Text bold size="lg" className="text-typography-900">
            {t('Filtros')}
          </Text>
          <Pressable onPress={() => setDraft(toDraft({}))} className="-mr-2 p-2">
            <Text className="text-primary-600 font-body-medium">{t('Limpar')}</Text>
          </Pressable>
        </HStack>

        <KeyboardAvoidingView
          style={styles.fill}
          behavior={Platform.OS === 'ios' ? 'padding' : undefined}
        >
          <ScrollView
            style={styles.fill}
            keyboardShouldPersistTaps="handled"
            showsVerticalScrollIndicator={false}
            contentContainerStyle={{ paddingHorizontal: 24, paddingTop: 16, paddingBottom: 24 }}
          >
            <VStack className="gap-6">
              <VStack className="gap-2">
                <Text size="sm" className="text-typography-400">
                  {t('Cidade')}
                </Text>
                <HStack className="flex-wrap gap-2">
                  <FilterChip
                    label={t('Todas')}
                    active={!draft.city}
                    onPress={() => patchDraft({ city: undefined })}
                  />
                  {QUICK_CITIES.map((city) => (
                    <FilterChip
                      key={city}
                      label={city}
                      active={draft.city === city}
                      onPress={() => patchDraft({ city })}
                    />
                  ))}
                </HStack>
              </VStack>

              <VStack className="gap-2">
                <Text size="sm" className="text-typography-400">
                  {t('Preço (€/mês)')}
                </Text>
                <HStack className="gap-3">
                  <FormControl isInvalid={!!parsedDraft.errors.minPrice} className="flex-1">
                    <FormControlLabel>
                      <FormControlLabelText className="text-typography-400 font-body text-sm">
                        {t('Mínimo')}
                      </FormControlLabelText>
                    </FormControlLabel>
                    <Input size="md" className="border-outline-100 bg-background-0 h-14 rounded-lg">
                      <InputField
                        value={draft.minPrice}
                        onChangeText={(value) => patchDraft({ minPrice: value.replace(/\D/g, '') })}
                        placeholder={t('ex: 250')}
                        keyboardType="number-pad"
                        maxLength={5}
                        className="placeholder:text-typography-400"
                      />
                    </Input>
                    <FormControlError>
                      <FormControlErrorText>{parsedDraft.errors.minPrice}</FormControlErrorText>
                    </FormControlError>
                  </FormControl>

                  <FormControl isInvalid={!!parsedDraft.errors.maxPrice} className="flex-1">
                    <FormControlLabel>
                      <FormControlLabelText className="text-typography-400 font-body text-sm">
                        {t('Máximo')}
                      </FormControlLabelText>
                    </FormControlLabel>
                    <Input size="md" className="border-outline-100 bg-background-0 h-14 rounded-lg">
                      <InputField
                        value={draft.maxPrice}
                        onChangeText={(value) => patchDraft({ maxPrice: value.replace(/\D/g, '') })}
                        placeholder={t('ex: 600')}
                        keyboardType="number-pad"
                        maxLength={5}
                        className="placeholder:text-typography-400"
                      />
                    </Input>
                    <FormControlError>
                      <FormControlErrorText>{parsedDraft.errors.maxPrice}</FormControlErrorText>
                    </FormControlError>
                  </FormControl>
                </HStack>
              </VStack>

              <VStack className="gap-2">
                <Text size="sm" className="text-typography-400">
                  {t('Tipo de quarto')}
                </Text>
                <HStack className="flex-wrap gap-2">
                  <FilterChip
                    label={t('Todos')}
                    active={!draft.roomType}
                    onPress={() => patchDraft({ roomType: undefined })}
                  />
                  {ROOM_TYPE_OPTIONS.map((option) => (
                    <FilterChip
                      key={option.key}
                      label={option.label}
                      active={draft.roomType === option.key}
                      onPress={() => patchDraft({ roomType: option.key })}
                    />
                  ))}
                </HStack>
              </VStack>

              <VStack className="gap-3">
                <Text size="sm" className="text-typography-400">
                  {t('Comodidades')}
                </Text>
                <Checkbox
                  value="furnished"
                  isChecked={draft.furnished}
                  onChange={(checked) => patchDraft({ furnished: checked })}
                >
                  <CheckboxIndicator>
                    <CheckboxIcon as={Check} />
                  </CheckboxIndicator>
                  <CheckboxLabel className="text-typography-600">{t('Mobilado')}</CheckboxLabel>
                </Checkbox>
                <Checkbox
                  value="private-bathroom"
                  isChecked={draft.privateBathroom}
                  onChange={(checked) => patchDraft({ privateBathroom: checked })}
                >
                  <CheckboxIndicator>
                    <CheckboxIcon as={Check} />
                  </CheckboxIndicator>
                  <CheckboxLabel className="text-typography-600">{t('WC privativo')}</CheckboxLabel>
                </Checkbox>
                <Checkbox
                  value="bills-included"
                  isChecked={draft.billsIncluded}
                  onChange={(checked) => patchDraft({ billsIncluded: checked })}
                >
                  <CheckboxIndicator>
                    <CheckboxIcon as={Check} />
                  </CheckboxIndicator>
                  <CheckboxLabel className="text-typography-600">
                    {t('Despesas incluídas')}
                  </CheckboxLabel>
                </Checkbox>
              </VStack>

              <VStack className="gap-2">
                <Text size="sm" className="text-typography-400">
                  {t('Disponível a partir de')}
                </Text>
                {draft.availableFrom ? (
                  <HStack className="items-center gap-2">
                    <Box className="flex-1">
                      <DateField
                        value={draft.availableFrom}
                        onChange={(date) => patchDraft({ availableFrom: date })}
                      />
                    </Box>
                    <Pressable onPress={() => patchDraft({ availableFrom: null })} className="p-2">
                      <Icon as={X} size="md" className="text-typography-400" />
                    </Pressable>
                  </HStack>
                ) : (
                  <Pressable
                    onPress={() => patchDraft({ availableFrom: new Date() })}
                    className="border-outline-100 bg-background-0 h-14 flex-row items-center gap-2 rounded-lg border px-4"
                  >
                    <Icon as={CalendarDays} size="sm" className="text-typography-400" />
                    <Text className="text-typography-400">{t('Qualquer data')}</Text>
                  </Pressable>
                )}
              </VStack>

              <VStack className="gap-2">
                <Text size="sm" className="text-typography-400">
                  {t('Ordenar por')}
                </Text>
                <HStack className="flex-wrap gap-2">
                  {SORT_OPTIONS.map((option) => (
                    <FilterChip
                      key={option.key}
                      label={option.label}
                      active={draft.sort === option.key}
                      onPress={() => patchDraft({ sort: option.key })}
                    />
                  ))}
                </HStack>
              </VStack>
            </VStack>
          </ScrollView>

          {/* Botão fixo em baixo, acima do home indicator. */}
          <View
            className="border-outline-100 bg-background-0 border-t px-6 pt-3"
            style={{ paddingBottom: insets.bottom + 12 }}
          >
            <Button onPress={apply} disabled={!parsedDraft.filters} className="h-14 rounded-2xl">
              <ButtonText>{applyLabel}</ButtonText>
            </Button>
          </View>
        </KeyboardAvoidingView>
      </View>
    </Modal>
  );
}

const styles = StyleSheet.create({ fill: { flex: 1 } });
