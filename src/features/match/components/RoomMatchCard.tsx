import { useRouter } from 'expo-router';
import { Button, ButtonSpinner, ButtonText } from '@/components/ui/button';
import { HStack } from '@/components/ui/hstack';
import { Pressable } from '@/components/ui/pressable';
import { Text } from '@/components/ui/text';
import { useAuthUser } from '@/features/auth/hooks';
import { SectionCard } from '@/features/bookings/components/InfoCard';
import { useMyActiveBooking } from '@/features/bookings/hooks';
import type { Room } from '@/features/rooms/schemas';
import { useMyProfile } from '@/features/users/hooks';
import { t } from '@/i18n';

import { useMyMatches } from '../hooks';
import { useRoomInterest } from '../useRoomInterest';
import { MatchStatusBadge } from './MatchStatusBadge';

function LinkButton({ label, onPress }: { label: string; onPress: () => void }) {
  return (
    <Pressable onPress={onPress} accessibilityRole="button" className="self-center py-1">
      <Text size="sm" className="text-primary-600 font-body-medium">
        {label}
      </Text>
    </Pressable>
  );
}

/**
 * Match no detalhe do quarto, só para estudantes: "Tenho interesse" (ou a resposta ao convite do senhorio).
 */
export function RoomMatchCard({ room }: { room: Room }) {
  const router = useRouter();
  const { user } = useAuthUser();
  const { data: profile } = useMyProfile();
  const isStudent = !!user && profile?.accountType === 'student';
  const { data: matches } = useMyMatches();
  const { booking, isPending: bookingPending } = useMyActiveBooking(
    isStudent ? room.id : undefined,
  );
  const interest = useRoomInterest(room.id, user?.uid);

  if (!isStudent || !matches || bookingPending) return null;

  const match = matches.find((m) => m.roomId === room.id);
  const status = match?.status;
  const invited = status === 'invited';
  const canShow = room.status === 'available' && !booking;
  // Com proposta enviada, só interessa o match.
  if (!canShow && status !== 'matched') return null;

  return (
    <SectionCard>
      <HStack className="flex-wrap items-center justify-between gap-2">
        <Text bold className="text-typography-900">
          {invited ? t('O senhorio convidou-o') : t('Interesse no quarto')}
        </Text>
        {status ? <MatchStatusBadge status={status} side="student" /> : null}
      </HStack>

      {status === 'matched' && match ? (
        <Button
          onPress={() => router.push(`/conversations/${match.id}`)}
          className="h-12 rounded-2xl"
        >
          <ButtonText>{t('Abrir conversa')}</ButtonText>
        </Button>
      ) : !canShow ? null : status === 'interested' ? (
        <>
          <Text size="sm" className="text-typography-500">
            {t(
              'O senhorio já sabe do seu interesse. Se também tiver, é um match e recebe uma notificação.',
            )}
          </Text>
          <LinkButton
            label={t('Retirar interesse')}
            onPress={() => void interest.withdraw(false)}
          />
        </>
      ) : (
        <>
          <Text size="sm" className="text-typography-500">
            {t(
              'O senhorio vê o seu primeiro nome, a foto e a universidade. Se também tiver interesse, é um match e a conversa abre logo.',
            )}
          </Text>
          <Button
            variant={invited ? 'solid' : 'outline'}
            onPress={interest.show}
            disabled={interest.isPending}
            className="h-12 rounded-2xl"
          >
            {interest.isPending ? <ButtonSpinner /> : null}
            <ButtonText>{t('Tenho interesse')}</ButtonText>
          </Button>
          {invited ? (
            <LinkButton label={t('Recusar convite')} onPress={() => void interest.withdraw(true)} />
          ) : null}
        </>
      )}
    </SectionCard>
  );
}
