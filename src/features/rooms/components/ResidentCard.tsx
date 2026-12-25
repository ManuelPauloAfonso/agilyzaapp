import { BriefcaseBusiness, GraduationCap, User } from 'lucide-react-native';
import type React from 'react';
import { Box } from '@/components/ui/box';
import { HStack } from '@/components/ui/hstack';
import { Icon } from '@/components/ui/icon';
import { Text } from '@/components/ui/text';
import { VStack } from '@/components/ui/vstack';
import { SectionCard } from '@/features/bookings/components/InfoCard';
import { hobbyLabel } from '@/features/hobbies/hobbies';

import { occupationText, type Resident, residentTitle } from '../residents';

/** Etiqueta neutra (hobbies, hábitos). */
export function Tag({ children }: { children: string }) {
  return (
    <Box className="border-outline-100 bg-background-50 max-w-full rounded-lg border px-2 py-1">
      <Text size="sm" className="text-typography-500">
        {children}
      </Text>
    </Box>
  );
}

/** Residente anónimo. Os campos em falta não se mostram. */
export function ResidentCard({
  resident,
  header,
  children,
}: {
  resident: Resident;
  /** Por cima do perfil: o nome, só nos ecrãs do senhorio e do próprio. */
  header?: React.ReactNode;
  children?: React.ReactNode;
}) {
  const occupation = occupationText(resident);
  const works = resident.occupation === 'worker' || resident.occupation === 'retired';
  return (
    <SectionCard>
      {header}
      <HStack className="items-center gap-3">
        <Box className="bg-primary-100 h-12 w-12 items-center justify-center rounded-full">
          <Icon as={User} size="lg" className="text-primary-600" />
        </Box>
        <VStack className="flex-1 gap-0.5">
          <Text bold className="text-typography-900">
            {residentTitle(resident)}
          </Text>
          {occupation ? (
            <HStack className="items-center gap-1">
              <Icon
                as={works ? BriefcaseBusiness : GraduationCap}
                size="sm"
                className="text-typography-400"
              />
              <Text size="sm" className="text-typography-500 flex-1">
                {occupation}
              </Text>
            </HStack>
          ) : null}
        </VStack>
      </HStack>
      {resident.hobbies.length > 0 ? (
        <HStack space="sm" className="flex-wrap">
          {resident.hobbies.map((hobby) => (
            <Tag key={hobby}>{hobbyLabel(hobby)}</Tag>
          ))}
        </HStack>
      ) : null}
      {children}
    </SectionCard>
  );
}
