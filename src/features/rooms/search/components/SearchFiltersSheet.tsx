import { cn } from '@gluestack-ui/nativewind-utils/cn';
import { CalendarDays, Check, X } from 'lucide-react-native';
import { useEffect, useMemo, useRef, useState } from 'react';
import { KeyboardAvoidingView, Platform, ScrollView, useWindowDimensions } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import {
  Actionsheet,
  ActionsheetBackdrop,
  ActionsheetContent,
  ActionsheetDragIndicator,
  ActionsheetDragIndicatorWrapper,
} from '@/components/ui/actionsheet';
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
import { Pressable } from '@/components/ui/pressable';
import { Text } from '@/components/ui/text';
import { VStack } from '@/components/ui/vstack';
import { DateField } from '@/features/bookings/components/DateField';
import type { Room, RoomType } from '@/features/rooms/schemas';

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
  { key: 'single', label: 'Individual' },
  { key: 'double', label: 'Duplo' },
  { key: 'studio', label: 'Estúdio' },
  { key: 't1', label: 'T1' },
];

const SORT_OPTIONS: { key: SortKey; label: string }[] = [
  { key: 'recent', label: 'Mais recentes' },
  { key: 'price_asc', label: 'Preço ↑' },
  { key: 'price_desc', label: 'Preço ↓' },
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
    <Pressable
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
    </Pressable>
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
  const { height } = useWindowDimensions();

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
      ? '1 quarto'
      : `${previewRooms.length}${hasNextPage ? '+' : ''} quartos`;
  const applyLabel = cityChanged ? 'Ver quartos' : `Ver ${countText}`;

  const apply = () => {
    if (!parsedDraft.filters) return;
    onApply(parsedDraft.filters);
    onClose();
  };

  return (
    <Actionsheet isOpen={isOpen} onClose={onClose} closeOnOverlayClick>
      <ActionsheetBackdrop />
      <ActionsheetContent style={{ height: Math.min(height * 0.9, 760) }}>
        <ActionsheetDragIndicatorWrapper>
          <ActionsheetDragIndicator />
        </ActionsheetDragIndicatorWrapper>

        <KeyboardAvoidingView
          className="flex-1"
          behavior={Platform.OS === 'ios' ? 'padding' : undefined}
        >
          <VStack className="flex-1 gap-4 px-6 pt-2" style={{ paddingBottom: insets.bottom + 16 }}>
            <HStack className="items-center justify-between">
              <Text size="2xl" bold className="text-typography-900">
                Filtros
              </Text>
              <Pressable onPress={() => setDraft(toDraft({}))} className="p-1">
                <Text className="text-primary-600 font-body-medium">Limpar</Text>
              </Pressable>
            </HStack>

            <ScrollView
              className="flex-1"
              keyboardShouldPersistTaps="handled"
              showsVerticalScrollIndicator={false}
              contentContainerStyle={{ paddingBottom: 8 }}
            >
              <VStack className="gap-6">
                <VStack className="gap-2">
                  <Text size="sm" className="text-typography-400">
                    Cidade
                  </Text>
                  <HStack className="flex-wrap gap-2">
                    <FilterChip
                      label="Todas"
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
                    Preço (€/mês)
                  </Text>
                  <HStack className="gap-3">
                    <FormControl isInvalid={!!parsedDraft.errors.minPrice} className="flex-1">
                      <FormControlLabel>
                        <FormControlLabelText className="text-typography-400 font-body text-sm">
                          Mínimo
                        </FormControlLabelText>
                      </FormControlLabel>
                      <Input
                        size="md"
                        className="border-outline-100 bg-background-0 h-14 rounded-lg"
                      >
                        <InputField
                          value={draft.minPrice}
                          onChangeText={(value) =>
                            patchDraft({ minPrice: value.replace(/\D/g, '') })
                          }
                          placeholder="ex: 250"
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
                          Máximo
                        </FormControlLabelText>
                      </FormControlLabel>
                      <Input
                        size="md"
                        className="border-outline-100 bg-background-0 h-14 rounded-lg"
                      >
                        <InputField
                          value={draft.maxPrice}
                          onChangeText={(value) =>
                            patchDraft({ maxPrice: value.replace(/\D/g, '') })
                          }
                          placeholder="ex: 600"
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
                    Tipo de quarto
                  </Text>
                  <HStack className="flex-wrap gap-2">
                    <FilterChip
                      label="Todos"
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
                    Comodidades
                  </Text>
                  <Checkbox
                    value="furnished"
                    isChecked={draft.furnished}
                    onChange={(checked) => patchDraft({ furnished: checked })}
                  >
                    <CheckboxIndicator>
                      <CheckboxIcon as={Check} />
                    </CheckboxIndicator>
                    <CheckboxLabel className="text-typography-600">Mobilado</CheckboxLabel>
                  </Checkbox>
                  <Checkbox
                    value="private-bathroom"
                    isChecked={draft.privateBathroom}
                    onChange={(checked) => patchDraft({ privateBathroom: checked })}
                  >
                    <CheckboxIndicator>
                      <CheckboxIcon as={Check} />
                    </CheckboxIndicator>
                    <CheckboxLabel className="text-typography-600">WC privativo</CheckboxLabel>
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
                      Despesas incluídas
                    </CheckboxLabel>
                  </Checkbox>
                </VStack>

                <VStack className="gap-2">
                  <Text size="sm" className="text-typography-400">
                    Disponível a partir de
                  </Text>
                  {draft.availableFrom ? (
                    <HStack className="items-center gap-2">
                      <Box className="flex-1">
                        <DateField
                          value={draft.availableFrom}
                          onChange={(date) => patchDraft({ availableFrom: date })}
                        />
                      </Box>
                      <Pressable
                        onPress={() => patchDraft({ availableFrom: null })}
                        className="p-2"
                      >
                        <Icon as={X} size="md" className="text-typography-400" />
                      </Pressable>
                    </HStack>
                  ) : (
                    <Pressable
                      onPress={() => patchDraft({ availableFrom: new Date() })}
                      className="border-outline-100 bg-background-0 h-14 flex-row items-center gap-2 rounded-lg border px-4"
                    >
                      <Icon as={CalendarDays} size="sm" className="text-typography-400" />
                      <Text className="text-typography-400">Qualquer data</Text>
                    </Pressable>
                  )}
                </VStack>

                <VStack className="gap-2">
                  <Text size="sm" className="text-typography-400">
                    Ordenar por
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

            <Button onPress={apply} disabled={!parsedDraft.filters} className="h-14 rounded-2xl">
              <ButtonText>{applyLabel}</ButtonText>
            </Button>
          </VStack>
        </KeyboardAvoidingView>
      </ActionsheetContent>
    </Actionsheet>
  );
}
