import { FlashList } from '@shopify/flash-list';
import { useLocalSearchParams, useRouter } from 'expo-router';
import { ChevronLeft, User, Users } from 'lucide-react-native';
import { useMemo } from 'react';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { AppImage } from '@/components/feedback/AppImage';
import { LoadFailedNotice } from '@/components/feedback/LoadFailedNotice';
import { RefetchIndicator } from '@/components/feedback/RefetchIndicator';
import { ConversationRowSkeleton } from '@/components/feedback/skeletons';
import { Box } from '@/components/ui/box';
import { Button, ButtonSpinner, ButtonText } from '@/components/ui/button';
import { HStack } from '@/components/ui/hstack';
import { Icon } from '@/components/ui/icon';
import { Pressable } from '@/components/ui/pressable';
import { Text } from '@/components/ui/text';
import { VStack } from '@/components/ui/vstack';
import { SectionCard } from '@/features/bookings/components/InfoCard';
import { MatchBadge, MatchReasons, MatchStatusBadge } from '@/features/match/components/MatchBadge';
import { useCandidates, useMyMatches } from '@/features/match/hooks';
import type { MatchStatus } from '@/features/match/schemas';
import type { MatchReason } from '@/features/match/score';
import { useInvite } from '@/features/match/useRoomInterest';
import { useRoom } from '@/features/rooms/hooks';
import { t } from '@/i18n';
import { isFinalError } from '@/lib/errors';

type StudentItem = {
  studentId: string;
  name: string;
  university: string;
  photoURL: string | null;
  score: number | null;
  reasons: MatchReason[];
  status: MatchStatus | null;
};

/** Quem espera resposta primeiro, depois matches, sugestões e convites enviados. */
const ORDER: Partial<Record<MatchStatus, number>> = { interested: 0, matched: 1, invited: 3 };
const rank = (item: StudentItem) => (item.status ? (ORDER[item.status] ?? 2) : 2);

function StudentCard({
  item,
  inviting,
  onInvite,
  onChat,
}: {
  item: StudentItem;
  inviting: boolean;
  onInvite: () => void;
  onChat: () => void;
}) {
  return (
    <SectionCard>
      <HStack className="items-center gap-3">
        <Box className="bg-primary-100 h-12 w-12 items-center justify-center overflow-hidden rounded-full">
          {item.photoURL ? (
            <AppImage source={item.photoURL} />
          ) : (
            <Icon as={User} size="lg" className="text-primary-600" />
          )}
        </Box>
        <VStack className="flex-1 gap-0.5">
          <Text bold className="text-typography-900">
            {item.name || t('Estudante')}
          </Text>
          {item.university ? (
            <Text size="sm" className="text-typography-500" numberOfLines={2}>
              {item.university}
            </Text>
          ) : null}
        </VStack>
      </HStack>
      <HStack className="flex-wrap items-center gap-2">
        {item.score != null ? <MatchBadge score={item.score} /> : null}
        {item.status ? <MatchStatusBadge status={item.status} side="landlord" /> : null}
      </HStack>
      <MatchReasons reasons={item.reasons} />
      {item.status === 'matched' ? (
        <Button onPress={onChat} className="h-12 rounded-2xl">
          <ButtonText>{t('Abrir conversa')}</ButtonText>
        </Button>
      ) : item.status === 'invited' ? (
        <Text size="sm" className="text-typography-500">
          {t('Se o estudante também tiver interesse, é um match e recebe uma notificação.')}
        </Text>
      ) : (
        <Button
          variant={item.status === 'interested' ? 'solid' : 'outline'}
          onPress={onInvite}
          disabled={inviting}
          className="h-12 rounded-2xl"
        >
          {inviting ? <ButtonSpinner /> : null}
          <ButtonText>
            {item.status === 'interested' ? t('Também tenho interesse') : t('Convidar')}
          </ButtonText>
        </Button>
      )}
    </SectionCard>
  );
}

/** Senhorio: estudantes com interesse e compatíveis com um quarto. */
export default function RoomStudentsScreen() {
  const { roomId } = useLocalSearchParams<{ roomId: string }>();
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const { data: room } = useRoom(roomId);
  const candidates = useCandidates(roomId);
  const mine = useMyMatches();
  const { invite, pendingId } = useInvite(roomId ?? '');

  const list = useMemo<StudentItem[]>(() => {
    const all = (mine.data ?? []).filter((m) => m.roomId === roomId);
    // `matches` é em tempo real: quem já lá está não se repete nas sugestões.
    const known = new Set(all.filter((m) => m.status !== 'withdrawn').map((m) => m.studentId));
    return [
      ...all
        .filter((m) => m.status in ORDER)
        .map((m) => ({
          studentId: m.studentId,
          ...m.student,
          score: m.score,
          reasons: m.reasons,
          status: m.status,
        })),
      ...(candidates.data ?? [])
        .filter((c) => !known.has(c.studentId))
        .map((c) => ({ ...c, photoURL: null, status: null })),
    ].sort((a, b) => rank(a) - rank(b) || (b.score ?? 0) - (a.score ?? 0));
  }, [mine.data, candidates.data, roomId]);

  // Recusado pelo servidor (ex.: demasiados pedidos): mostra o motivo.
  const refused = isFinalError(candidates.error) ? candidates.error : null;
  const loading = list.length === 0 && !refused && (!candidates.data || !mine.data);

  return (
    <Box className="bg-background-0 flex-1">
      <HStack className="items-center gap-2 px-4 py-3" style={{ paddingTop: insets.top + 8 }}>
        <Pressable
          onPress={() => router.back()}
          accessibilityLabel={t('Voltar')}
          accessibilityRole="button"
          className="-ml-2 p-2"
        >
          <Icon as={ChevronLeft} size="xl" className="text-typography-700" />
        </Pressable>
        <Text className="text-typography-600 font-body-medium flex-1">
          {t('Estudantes compatíveis')}
        </Text>
        <RefetchIndicator visible={candidates.isRefetching} />
      </HStack>

      {loading ? (
        <VStack>
          <LoadFailedNotice queries={[candidates, mine]} />
          {[0, 1, 2].map((i) => (
            <ConversationRowSkeleton key={i} />
          ))}
        </VStack>
      ) : list.length === 0 && refused ? (
        <VStack className="flex-1 items-center justify-center gap-3 px-8">
          <Text bold size="lg" className="text-typography-900 text-center">
            {t('Não foi possível carregar')}
          </Text>
          <Text size="sm" className="text-typography-500 text-center">
            {refused.message}
          </Text>
          <Button
            onPress={() => {
              void candidates.refetch();
              void mine.refetch();
            }}
            className="mt-2 h-12 rounded-2xl px-6"
          >
            <ButtonText>{t('Tentar de novo')}</ButtonText>
          </Button>
        </VStack>
      ) : list.length === 0 ? (
        <VStack className="flex-1 items-center justify-center gap-3 px-8">
          <Box className="bg-primary-50 h-16 w-16 items-center justify-center rounded-full">
            <Icon as={Users} size="xl" className="text-primary-600" />
          </Box>
          <Text bold size="lg" className="text-typography-900 text-center">
            {t('Ainda não há estudantes compatíveis')}
          </Text>
          <Text size="sm" className="text-typography-500 text-center">
            {t('Quando um estudante mostrar interesse, recebe uma notificação.')}
          </Text>
        </VStack>
      ) : (
        <FlashList
          data={list}
          renderItem={({ item }) => (
            <Box className="px-6 pb-4">
              <StudentCard
                item={item}
                inviting={pendingId === item.studentId}
                onInvite={() => invite(item.studentId)}
                onChat={() => router.push(`/conversations/${roomId}_${item.studentId}`)}
              />
            </Box>
          )}
          keyExtractor={(item) => item.studentId}
          extraData={pendingId}
          ListHeaderComponent={
            room ? (
              <Text className="text-typography-500 px-6 pb-4">
                {t('Para "{{title}}"', { title: room.title })}
              </Text>
            ) : null
          }
          contentContainerStyle={{ paddingTop: 8, paddingBottom: insets.bottom + 16 }}
          showsVerticalScrollIndicator={false}
        />
      )}
    </Box>
  );
}
