import type React from 'react';
import type { UseFormReturn } from 'react-hook-form';

import { HStack } from '@/components/ui/hstack';
import { Pressable } from '@/components/ui/pressable';
import { Text } from '@/components/ui/text';
import { VStack } from '@/components/ui/vstack';
import { RoomCard } from '@/features/rooms/components/RoomCard';
import {
  bathroomLabel,
  floorLabel,
  formatAvailableFrom,
  formatPrice,
  roomTypeLabels,
} from '@/features/rooms/format';
import { roomRuleLabel } from '@/features/rooms/rules';
import type { Room } from '@/features/rooms/schemas';

import type { PublishFormValues } from '../schemas';
import { StepHeading } from './StepHeading';

type Owner = {
  uid: string;
  name: string;
  photoURL: string | null;
  ownerType: Room['ownerType'];
};

function Section({
  title,
  onEdit,
  children,
}: {
  title: string;
  onEdit: () => void;
  children: React.ReactNode;
}) {
  return (
    <VStack className="border-outline-100 gap-2 rounded-2xl border p-4">
      <HStack className="items-center justify-between">
        <Text bold className="text-typography-900">
          {title}
        </Text>
        <Pressable onPress={onEdit}>
          <Text className="text-primary-600 font-body-medium">Editar</Text>
        </Pressable>
      </HStack>
      {children}
    </VStack>
  );
}

export function ReviewStep({
  form,
  room,
  owner,
  onEdit,
}: {
  form: UseFormReturn<PublishFormValues>;
  room?: Room;
  owner: Owner;
  onEdit: (step: number) => void;
}) {
  const values = form.getValues();
  const price = Number(values.pricePerMonth) || 0;
  const floor = Number(values.floor) || 0;
  const availableFrom = values.availableFrom instanceof Date ? values.availableFrom : new Date();

  const preview: Room = {
    id: room?.id ?? 'preview',
    ownerId: owner.uid,
    ownerName: owner.name,
    ownerPhotoURL: owner.photoURL,
    ownerType: owner.ownerType,
    title: values.title,
    description: values.description,
    city: values.city,
    area: values.area,
    approxLocation: values.approxLocation,
    pricePerMonth: price,
    billsIncluded: values.billsIncluded,
    roomType: values.roomType,
    furnished: values.furnished,
    privateBathroom: values.privateBathroom,
    floor,
    availableFrom,
    photos: values.photos.map((photo) => ({
      publicId: photo.publicId,
      url: photo.url ?? photo.uri,
      thumbUrl: photo.thumbUrl ?? null,
    })),
    rules: values.rules,
    status: room?.status ?? 'available',
    reservedPeriods: room?.reservedPeriods ?? [],
    createdAt: room?.createdAt ?? new Date(),
  };

  const rulesLabel =
    values.rules.length > 0 ? values.rules.map(roomRuleLabel).join(' · ') : 'Sem regras definidas';

  return (
    <VStack className="gap-6">
      <StepHeading
        title="Rever anúncio"
        subtitle="É assim que o seu quarto vai aparecer nos cartões."
      />

      <RoomCard room={preview} variant="preview" />

      <VStack className="gap-3">
        <Section title="Fotos" onEdit={() => onEdit(1)}>
          <Text size="sm" className="text-typography-500">
            {values.photos.length} fotos · a primeira é a capa
          </Text>
        </Section>

        <Section title="Informação" onEdit={() => onEdit(2)}>
          <Text size="sm" className="text-typography-700">
            {values.title}
          </Text>
          <Text size="sm" className="text-typography-500">
            {roomTypeLabels[values.roomType]} · {formatPrice(price)}
          </Text>
          <Text size="sm" className="text-typography-500">
            {values.billsIncluded ? 'Despesas incluídas' : 'Despesas não incluídas'}
          </Text>
          <Text size="sm" className="text-typography-500">
            Disponível a partir de {formatAvailableFrom(availableFrom)}
          </Text>
        </Section>

        <Section title="Localização" onEdit={() => onEdit(3)}>
          <Text size="sm" className="text-typography-500">
            {values.city} · {values.area}
          </Text>
          <Text size="sm" className="text-typography-400">
            Localização aproximada (~100 m)
          </Text>
        </Section>

        <Section title="Detalhes" onEdit={() => onEdit(4)}>
          <Text size="sm" className="text-typography-500">
            {values.furnished ? 'Mobilado' : 'Não mobilado'} ·{' '}
            {bathroomLabel(values.privateBathroom)} · {floorLabel(floor)}
          </Text>
          <Text size="sm" className="text-typography-500" numberOfLines={3}>
            {values.description}
          </Text>
          <Text size="sm" className="text-typography-500">
            {rulesLabel}
          </Text>
        </Section>
      </VStack>
    </VStack>
  );
}
