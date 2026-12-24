import { useRouter } from 'expo-router';
import { User, X } from 'lucide-react-native';
import type React from 'react';
import { ScrollView, useWindowDimensions } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import {
  Actionsheet,
  ActionsheetBackdrop,
  ActionsheetContent,
  ActionsheetDragIndicator,
  ActionsheetDragIndicatorWrapper,
} from '@/components/ui/actionsheet';
import { Box } from '@/components/ui/box';
import { HStack } from '@/components/ui/hstack';
import { Icon } from '@/components/ui/icon';
import { Pressable } from '@/components/ui/pressable';
import { Text } from '@/components/ui/text';
import { VStack } from '@/components/ui/vstack';
import { SectionCard } from '@/features/bookings/components/InfoCard';
import { hobbyLabel } from '@/features/hobbies/hobbies';
import { useMyProfile } from '@/features/users/hooks';
import { t } from '@/i18n';
import { afterModalClose } from '@/lib/modal';

import { commonText, occupationLabel, type Resident, residentTitle } from '../residents';

function Field({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <VStack className="gap-1">
      <Text size="xs" className="text-typography-400 uppercase">
        {label}
      </Text>
      {children}
    </VStack>
  );
}

/** Morador anónimo. Os campos em falta não se mostram. */
export function ResidentCard({
  resident,
  children,
}: {
  resident: Resident;
  children?: React.ReactNode;
}) {
  return (
    <SectionCard>
      <HStack className="items-center gap-3">
        <Box className="bg-primary-100 h-12 w-12 items-center justify-center rounded-full">
          <Icon as={User} size="lg" className="text-primary-600" />
        </Box>
        <Text bold className="text-typography-900 flex-1">
          {residentTitle(resident)}
        </Text>
      </HStack>
      {resident.occupation ? (
        <Field label={t('Ocupação')}>
          <Text className="text-typography-700">{occupationLabel(resident.occupation)}</Text>
        </Field>
      ) : null}
      {resident.hobbies.length > 0 ? (
        <Field label={t('Hobbies')}>
          <HStack space="sm" className="flex-wrap">
            {resident.hobbies.map((hobby) => (
              <Box
                key={hobby}
                className="border-outline-100 bg-background-50 max-w-full rounded-lg border px-2 py-1"
              >
                <Text size="sm" className="text-typography-500">
                  {hobbyLabel(hobby)}
                </Text>
              </Box>
            ))}
          </HStack>
        </Field>
      ) : null}
      {children}
    </SectionCard>
  );
}

/** O que o estudante tem em comum com a casa, ou o convite a preencher os hobbies. */
function CommonNote({ residents, onClose }: { residents: Resident[]; onClose: () => void }) {
  const router = useRouter();
  const { data: profile } = useMyProfile();
  // Visitantes e senhorios não têm hobbies no perfil.
  if (profile?.accountType !== 'student') return null;

  if (!profile.hobbies?.length) {
    return (
      <Pressable
        onPress={() => {
          onClose();
          afterModalClose(() => router.push('/profile/edit'));
        }}
        accessibilityRole="link"
        className="bg-primary-50 rounded-2xl p-4"
      >
        <Text size="sm" className="text-primary-600 font-body-medium">
          {t('Completa o teu perfil para veres o que têm em comum')}
        </Text>
      </Pressable>
    );
  }
  const text = commonText(profile.hobbies, residents);
  return text ? (
    <Box className="bg-primary-50 rounded-2xl p-4">
      <Text size="sm" className="text-primary-700 font-body-medium">
        {text}
      </Text>
    </Box>
  ) : null;
}

/** Painel "Quem vive nesta casa". */
export function ResidentsSheet({
  residents,
  isOpen,
  onClose,
}: {
  residents: Resident[];
  isOpen: boolean;
  onClose: () => void;
}) {
  const insets = useSafeAreaInsets();
  const { height } = useWindowDimensions();

  return (
    <Actionsheet isOpen={isOpen} onClose={onClose} closeOnOverlayClick>
      <ActionsheetBackdrop />
      <ActionsheetContent>
        <ActionsheetDragIndicatorWrapper className="mt-0 py-3">
          <ActionsheetDragIndicator />
        </ActionsheetDragIndicatorWrapper>
        <HStack className="items-start gap-2 px-6 pb-4">
          <VStack className="flex-1 gap-0.5">
            <Text bold size="xl" className="text-typography-900">
              {t('Quem vive nesta casa')}
            </Text>
            <Text size="sm" className="text-typography-500">
              {t('Perfis anónimos · sem nome nem foto')}
            </Text>
          </VStack>
          <Pressable
            onPress={onClose}
            accessibilityRole="button"
            accessibilityLabel={t('Fechar')}
            className="-mr-2 p-2"
          >
            <Icon as={X} size="lg" className="text-typography-700" />
          </Pressable>
        </HStack>
        <ScrollView style={{ maxHeight: height * 0.6 }} bounces={false}>
          <VStack className="gap-3 px-6" style={{ paddingBottom: insets.bottom + 16 }}>
            <CommonNote residents={residents} onClose={onClose} />
            {residents.map((resident, index) => (
              // Não têm id de propósito: são anónimos.
              // biome-ignore lint/suspicious/noArrayIndexKey: a lista não muda de ordem
              <ResidentCard key={index} resident={resident} />
            ))}
          </VStack>
        </ScrollView>
      </ActionsheetContent>
    </Actionsheet>
  );
}
