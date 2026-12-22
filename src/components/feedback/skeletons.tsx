import { Box } from '@/components/ui/box';
import { HStack } from '@/components/ui/hstack';
import { VStack } from '@/components/ui/vstack';

import { Skeleton } from './Skeleton';

/**
 * Skeletons com o mesmo tamanho e forma do conteúdo real. Mostrar só no
 * primeiro carregamento (`isPending`); em refetch manter os dados.
 */

/** `RoomCard` (Home, Pesquisa: w-72; Os meus quartos: `fullWidth`). */
export function RoomCardSkeleton({ fullWidth = false }: { fullWidth?: boolean }) {
  return (
    <Box className={fullWidth ? 'w-full' : 'w-72'}>
      <VStack className="gap-4">
        <Skeleton className="h-56 w-full rounded-2xl" />
        <VStack className="gap-4 px-2">
          <Skeleton className="h-6 w-3/4" />
          <Skeleton className="h-4 w-1/2" />
          <HStack className="gap-6">
            <Skeleton className="h-4 w-20" />
            <Skeleton className="h-4 w-24" />
          </HStack>
        </VStack>
      </VStack>
    </Box>
  );
}

/** `RecentRoomItem compact` (Guardados). */
export function CompactRoomItemSkeleton() {
  return (
    <HStack className="items-center gap-4">
      <Skeleton className="h-24 w-24 rounded-2xl" />
      <VStack className="flex-1 gap-2">
        <Skeleton className="h-5 w-3/4" />
        <Skeleton className="h-4 w-1/2" />
        <Skeleton className="h-4 w-1/4" />
      </VStack>
    </HStack>
  );
}

/** `RecentRoomItem` (lista "Recentes" da Home e Guardados). */
export function RecentRoomItemSkeleton() {
  return (
    <VStack className="gap-4">
      <Skeleton className="h-52 w-full rounded-2xl" />
      <VStack className="gap-4">
        <Skeleton className="h-6 w-2/3" />
        <Skeleton className="h-4 w-1/2" />
        <HStack className="gap-2">
          <Skeleton className="h-7 w-20 rounded-lg" />
          <Skeleton className="h-7 w-24 rounded-lg" />
        </HStack>
      </VStack>
    </VStack>
  );
}

/** Detalhe do quarto: galeria, título, preço, características e anfitrião. */
export function RoomDetailSkeleton() {
  return (
    <Box className="bg-background-0 flex-1">
      <Skeleton className="h-96 w-full rounded-none" />
      <VStack className="gap-6 px-6 pt-6">
        <Skeleton className="h-7 w-3/4" />
        <Skeleton className="h-4 w-1/2" />
        <HStack className="gap-2">
          <Skeleton className="h-8 w-24 rounded-lg" />
          <Skeleton className="h-8 w-24 rounded-lg" />
          <Skeleton className="h-8 w-24 rounded-lg" />
        </HStack>
        <VStack className="gap-2">
          <Skeleton className="h-4 w-full" />
          <Skeleton className="h-4 w-full" />
          <Skeleton className="h-4 w-2/3" />
        </VStack>
        <Skeleton className="h-48 w-full rounded-2xl" />
      </VStack>
    </Box>
  );
}

/** Linha da lista de Mensagens (avatar 40, nome, quarto, última mensagem). */
export function ConversationRowSkeleton() {
  return (
    <HStack className="items-start gap-3 px-6 py-4">
      <Skeleton className="h-10 w-10 rounded-full" />
      <VStack className="flex-1 gap-1.5">
        <HStack className="items-center justify-between gap-2">
          <Skeleton className="h-4 w-1/2" />
          <Skeleton className="h-3 w-10" />
        </HStack>
        <Skeleton className="h-3 w-1/3" />
        <Skeleton className="h-4 w-5/6" />
      </VStack>
    </HStack>
  );
}

/** Balões de mensagem alternados (conversa aberta). */
export function MessageSkeleton() {
  return (
    <VStack className="gap-3 px-4 py-4">
      <Skeleton className="h-10 w-2/3 self-start rounded-2xl" />
      <Skeleton className="h-14 w-3/5 self-end rounded-2xl" />
      <Skeleton className="h-10 w-1/2 self-start rounded-2xl" />
      <Skeleton className="h-10 w-2/5 self-end rounded-2xl" />
      <Skeleton className="h-14 w-2/3 self-start rounded-2xl" />
    </VStack>
  );
}

/** Cartão de pedido (As minhas reservas e Pedidos recebidos). */
export function BookingCardSkeleton() {
  return (
    <VStack className="gap-4">
      <Skeleton className="h-52 w-full rounded-2xl" />
      <VStack className="gap-2">
        <Skeleton className="h-6 w-3/4" />
        <Skeleton className="h-4 w-1/2" />
        <HStack className="items-center justify-between">
          <Skeleton className="h-4 w-1/3" />
          <Skeleton className="h-7 w-20 rounded-lg" />
        </HStack>
      </VStack>
    </VStack>
  );
}

/** Perfil: avatar centrado, nome, email, tipo de conta e secções. */
export function ProfileSkeleton() {
  return (
    <VStack className="gap-8">
      <VStack className="items-center gap-3">
        <Skeleton className="h-20 w-20 rounded-full" />
        <Skeleton className="h-6 w-1/2" />
        <Skeleton className="h-4 w-2/3" />
        <Skeleton className="h-4 w-1/3" />
      </VStack>
      <Skeleton className="h-14 w-full rounded-2xl" />
      <Skeleton className="h-36 w-full rounded-2xl" />
      <Skeleton className="h-28 w-full rounded-2xl" />
    </VStack>
  );
}
