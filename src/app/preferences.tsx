import { zodResolver } from '@hookform/resolvers/zod';
import { useRouter } from 'expo-router';
import { CalendarClock, ChevronDown, ChevronLeft } from 'lucide-react-native';
import { useRef, useState } from 'react';
import { Controller, useForm } from 'react-hook-form';
import { KeyboardAvoidingView, Platform, ScrollView, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { dialog } from '@/components/dialog';
import { Skeleton } from '@/components/feedback/Skeleton';
import { useFeedbackToast } from '@/components/feedback/useFeedbackToast';
import { DropdownMenu, type MenuAnchor } from '@/components/menu/DropdownMenu';
import { Box } from '@/components/ui/box';
import { Button, ButtonSpinner, ButtonText } from '@/components/ui/button';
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
import { ToggleRow } from '@/components/ui/ToggleRow';
import { Text } from '@/components/ui/text';
import { VStack } from '@/components/ui/vstack';
import { DateField } from '@/features/bookings/components/DateField';
import { DURATION_OPTIONS } from '@/features/bookings/schemas';
import { usePreferences, useSavePreferences } from '@/features/match/hooks';
import {
  type Preferences,
  type PreferencesForm,
  preferencesFormSchema,
} from '@/features/match/schemas';
import { roomTypeLabels } from '@/features/rooms/format';
import { ChoiceChips, MultiChips } from '@/features/rooms/publish/components/chips';
import type { RoomType } from '@/features/rooms/schemas';
import { QUICK_CITIES } from '@/features/rooms/search/params';
import { useMyProfile } from '@/features/users/hooks';

const CITY_OPTIONS = QUICK_CITIES.map((city) => ({ key: city as string, label: city }));
const TYPE_OPTIONS = (Object.keys(roomTypeLabels) as RoomType[]).map((key) => ({
  key,
  label: roomTypeLabels[key],
}));

type Comfort = 'privateBathroom' | 'billsIncluded' | 'furnished';
const COMFORTS: { key: Comfort; label: string }[] = [
  { key: 'privateBathroom', label: 'WC privativo' },
  { key: 'billsIncluded', label: 'Despesas incluídas' },
  { key: 'furnished', label: 'Mobilado' },
];

function FieldLabel({ text }: { text: string }) {
  return (
    <Text size="sm" className="text-typography-400 mb-2">
      {text}
    </Text>
  );
}

/** O que o estudante procura: base da compatibilidade com os quartos. */
export default function PreferencesScreen() {
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const { data: profile } = useMyProfile();
  const { data: prefs, isPending, isError, refetch } = usePreferences();

  const isLandlord = profile?.accountType === 'landlord';

  return (
    <Box className="bg-background-0 flex-1">
      <HStack className="items-center gap-2 px-4 py-3" style={{ paddingTop: insets.top + 8 }}>
        <Pressable
          onPress={() => router.back()}
          accessibilityLabel="Voltar"
          accessibilityRole="button"
          className="-ml-2 p-2"
        >
          <Icon as={ChevronLeft} size="xl" className="text-typography-700" />
        </Pressable>
        <Text className="text-typography-600 font-body-medium">O que procuro</Text>
      </HStack>

      {isLandlord ? (
        <VStack className="flex-1 items-center justify-center gap-3 px-8">
          <Text bold size="lg" className="text-typography-900 text-center">
            Só para estudantes
          </Text>
          <Text size="sm" className="text-typography-500 text-center">
            Veja os estudantes compatíveis em "Os meus quartos".
          </Text>
        </VStack>
      ) : isPending ? (
        <VStack className="gap-6 px-6 pt-4">
          {[0, 1, 2, 3].map((i) => (
            <Skeleton key={i} className="h-14 w-full rounded-lg" />
          ))}
        </VStack>
      ) : isError ? (
        <VStack className="flex-1 items-center justify-center gap-3 px-8">
          <Text bold size="lg" className="text-typography-900 text-center">
            Não foi possível carregar
          </Text>
          <Text size="sm" className="text-typography-500 text-center">
            Verifique a sua ligação e tente de novo.
          </Text>
          <Button onPress={() => refetch()} className="mt-2 h-12 rounded-2xl px-6">
            <ButtonText>Tentar de novo</ButtonText>
          </Button>
        </VStack>
      ) : (
        <PreferencesFields prefs={prefs ?? null} defaultCity={profile?.city ?? ''} />
      )}
    </Box>
  );
}

function PreferencesFields({
  prefs,
  defaultCity,
}: {
  prefs: Preferences | null;
  defaultCity: string;
}) {
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const toast = useFeedbackToast();
  const save = useSavePreferences();
  const [durationOpen, setDurationOpen] = useState(false);
  const durationAnchor = useRef<MenuAnchor>(null);

  const {
    control,
    handleSubmit,
    setValue,
    watch,
    formState: { errors },
  } = useForm<PreferencesForm>({
    resolver: zodResolver(preferencesFormSchema),
    defaultValues: {
      city: prefs?.city ?? defaultCity,
      maxBudget: prefs ? String(prefs.maxBudget) : '',
      // Uma data guardada que já passou volta a "hoje".
      moveInDate: prefs && prefs.moveInDate > new Date() ? prefs.moveInDate : new Date(),
      durationMonths: prefs?.durationMonths ?? 6,
      roomTypes: prefs?.roomTypes ?? [],
      privateBathroom: prefs?.privateBathroom ?? false,
      billsIncluded: prefs?.billsIncluded ?? false,
      furnished: prefs?.furnished ?? false,
      // Aparecer aos senhorios é sempre uma escolha do estudante.
      discoverable: prefs?.discoverable ?? false,
    },
  });

  const comforts = COMFORTS.filter(({ key }) => watch(key)).map(({ key }) => key);

  const onSubmit = (data: PreferencesForm) =>
    save.mutate(
      { ...data, maxBudget: Number(data.maxBudget) },
      {
        onSuccess: () => {
          toast.success('Preferências guardadas');
          // Da primeira vez mostra logo o resultado; depois volta ao ecrã de onde veio.
          if (prefs && router.canGoBack()) router.back();
          else router.replace('/match');
        },
        onError: (error) =>
          void dialog.fromError(error, {
            title: 'Não foi possível guardar',
            onRetry: () => onSubmit(data),
          }),
      },
    );

  return (
    <KeyboardAvoidingView
      className="flex-1"
      behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
    >
      <ScrollView
        className="flex-1"
        keyboardShouldPersistTaps="handled"
        keyboardDismissMode="interactive"
        showsVerticalScrollIndicator={false}
        contentContainerStyle={{ paddingBottom: 24 }}
      >
        <VStack className="gap-6 px-6 pt-4">
          <Text className="text-typography-500">
            Com estas respostas, cada quarto mostra quanto combina consigo.
          </Text>

          <Controller
            control={control}
            name="city"
            render={({ field: { onChange, onBlur, value } }) => (
              <VStack className="gap-3">
                <FormControl isInvalid={!!errors.city}>
                  <FormControlLabel>
                    <FormControlLabelText className="text-typography-400 font-body text-sm">
                      Cidade
                    </FormControlLabelText>
                  </FormControlLabel>
                  <Input size="md" className="border-outline-100 bg-background-0 h-14 rounded-lg">
                    <InputField
                      value={value}
                      onChangeText={onChange}
                      onBlur={onBlur}
                      placeholder="ex: Lisboa"
                      autoCapitalize="words"
                      className="placeholder:text-typography-400"
                    />
                  </Input>
                  <FormControlError>
                    <FormControlErrorText>{errors.city?.message}</FormControlErrorText>
                  </FormControlError>
                </FormControl>
                <ChoiceChips options={CITY_OPTIONS} value={value} onChange={onChange} />
              </VStack>
            )}
          />

          <Controller
            control={control}
            name="maxBudget"
            render={({ field: { onChange, onBlur, value } }) => (
              <FormControl isInvalid={!!errors.maxBudget}>
                <FormControlLabel>
                  <FormControlLabelText className="text-typography-400 font-body text-sm">
                    Orçamento máximo por mês (€)
                  </FormControlLabelText>
                </FormControlLabel>
                <Input size="md" className="border-outline-100 bg-background-0 h-14 rounded-lg">
                  <InputField
                    value={value}
                    onChangeText={onChange}
                    onBlur={onBlur}
                    placeholder="ex: 400"
                    keyboardType="number-pad"
                    maxLength={4}
                    className="placeholder:text-typography-400"
                  />
                </Input>
                <FormControlError>
                  <FormControlErrorText>{errors.maxBudget?.message}</FormControlErrorText>
                </FormControlError>
                <Text size="xs" className="text-typography-400 mt-2">
                  Os senhorios nunca veem este valor.
                </Text>
              </FormControl>
            )}
          />

          <HStack className="items-start gap-4">
            <Controller
              control={control}
              name="moveInDate"
              render={({ field }) => (
                <Box className="flex-1">
                  <FieldLabel text="Data de entrada" />
                  <DateField value={field.value} onChange={field.onChange} />
                </Box>
              )}
            />
            <Controller
              control={control}
              name="durationMonths"
              render={({ field }) => (
                <Box className="flex-1">
                  <FieldLabel text="Duração" />
                  <View ref={durationAnchor} collapsable={false}>
                    <Pressable
                      onPress={() => setDurationOpen((v) => !v)}
                      className="border-outline-100 bg-background-0 h-14 flex-row items-center justify-between rounded-lg border px-4"
                    >
                      <HStack className="items-center gap-2">
                        <Icon as={CalendarClock} size="sm" className="text-typography-400" />
                        <Text className="text-typography-700">{`${field.value} meses`}</Text>
                      </HStack>
                      <Icon as={ChevronDown} size="sm" className="text-typography-400" />
                    </Pressable>
                  </View>
                  <DropdownMenu
                    isOpen={durationOpen}
                    onClose={() => setDurationOpen(false)}
                    anchorRef={durationAnchor}
                    options={DURATION_OPTIONS.map((m) => ({ key: m, label: `${m} meses` }))}
                    selected={field.value}
                    onSelect={field.onChange}
                    align="left"
                    matchAnchorWidth
                  />
                </Box>
              )}
            />
          </HStack>

          <Controller
            control={control}
            name="roomTypes"
            render={({ field: { onChange, value } }) => (
              <Box>
                <FieldLabel text="Tipo de quarto (opcional)" />
                <MultiChips
                  options={TYPE_OPTIONS}
                  values={value}
                  onToggle={(key) =>
                    onChange(value.includes(key) ? value.filter((v) => v !== key) : [...value, key])
                  }
                />
              </Box>
            )}
          />

          <Box>
            <FieldLabel text="Gostava de ter (opcional)" />
            <MultiChips
              options={COMFORTS}
              values={comforts}
              onToggle={(key) => setValue(key, !comforts.includes(key), { shouldDirty: true })}
            />
          </Box>

          <Controller
            control={control}
            name="discoverable"
            render={({ field: { onChange, value } }) => (
              <ToggleRow
                label="Aparecer aos senhorios"
                description="Senhorios de quartos compatíveis veem o seu primeiro nome, a universidade e a compatibilidade, e podem convidá-lo. Nunca veem o orçamento nem o contacto."
                value={value}
                onChange={onChange}
              />
            )}
          />
        </VStack>
      </ScrollView>

      <Box
        className="border-outline-100 border-t px-6 pt-4"
        style={{ paddingBottom: insets.bottom + 16 }}
      >
        <Button
          onPress={() => void handleSubmit(onSubmit)()}
          disabled={save.isPending}
          className="h-14 rounded-2xl"
        >
          {save.isPending ? <ButtonSpinner color="white" /> : null}
          <ButtonText>Guardar</ButtonText>
        </Button>
      </Box>
    </KeyboardAvoidingView>
  );
}
