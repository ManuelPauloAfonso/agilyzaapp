import { FlashList } from '@shopify/flash-list';
import { useLocalSearchParams, useRouter } from 'expo-router';
import { ChevronLeft, User, Users } from 'lucide-react-native';
import { useMemo } from 'react';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { AppImage } from '@/components/feedback/AppImage';
import { LoadFailedNotice } from '@/components/feedback/LoadFailedNotice';
import { ConversationRowSkeleton } from '@/components/feedback/skeletons';
import { Box } from '@/components/ui/box';
import { Button, ButtonSpinner, ButtonText } from '@/components/ui/button';
import { HStack } from '@/components/ui/hstack';
import { Icon } from '@/components/ui/icon';
import { Pressable } from '@/components/ui/pressable';
import { Text } from '@/components/ui/text';
import { VStack } from '@/components/ui/vstack';
import { SectionCard } from '@/features/bookings/components/InfoCard';
import { MatchStatusBadge } from '@/features/match/components/MatchStatusBadge';
import { useMyMatches } from '@/features/match/hooks';
import type { Match, MatchStatus } from '@/features/match/schemas';
import { useInvite } from '@/features/match/useRoomInterest';
import { useRoom } from '@/features/rooms/hooks';
import { t } from '@/i18n';

/** Quem espera resposta primeiro, depois matches e convites antigos. */
const ORDER: Partial<Record<MatchStatus, number>> = { interested: 0, matched: 1, invited: 2 };
const rank = (item: Match) => ORDER[item.status] ?? 3;

function StudentCard({
  item,
  inviting,
  onInvite,
  onChat,
}: {
  item: Match;
  inviting: boolean;
  onInvite: () => void;
  onChat: () => void;
}) {
  return (
    <SectionCard>
      <HStack className="items-center gap-3">
        <Box className="bg-primary-100 h-12 w-12 items-center justify-center overflow-hidden rounded-full">
          {item.student.photoURL ? (
            <AppImage source={item.student.photoURL} />
          ) : (
            <Icon as={User} size="lg" className="text-primary-600" />
          )}
        </Box>
        <VStack className="flex-1 gap-0.5">
          <Text bold className="text-typography-900">
            {item.student.name || t('Estudante')}
          </Text>
          {item.student.university ? (
            <Text size="sm" className="text-typography-500" numberOfLines={2}>
              {item.student.university}
            </Text>
          ) : null}
        </VStack>
      </HStack>
      <MatchStatusBadge status={item.status} side="landlord" />
      {item.status === 'matched' ? (
        <Button onPress={onChat} className="h-12 rounded-2xl">
          <ButtonText>{t('Abrir conversa')}</ButtonText>
        </Button>
      ) : item.status === 'invited' ? (
        <Text size="sm" className="text-typography-500">
          {t('Se o estudante também tiver interesse, é um match e recebe uma notificação.')}
        </Text>
      ) : (
        <Button onPress={onInvite} disabled={inviting} className="h-12 rounded-2xl">
          {inviting ? <ButtonSpinner /> : null}
          <ButtonText>{t('Também tenho interesse')}</ButtonText>
        </Button>
      )}
    </SectionCard>
  );
}

/** Senhorio: estudantes com interesse num quarto. */
export default function RoomStudentsScreen() {
  const { roomId } = useLocalSearchParams<{ roomId: string }>();
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const { data: room } = useRoom(roomId);
  const mine = useMyMatches();
  const { invite, pendingId } = useInvite(roomId ?? '');

  const list = useMemo(
    () =>
      (mine.data ?? [])
        .filter((m) => m.roomId === roomId && m.status in ORDER)
        .sort((a, b) => rank(a) - rank(b)),
    [mine.data, roomId],
  );
  const loading = !mine.data;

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
          {t('Estudantes interessados')}
        </Text>
      </HStack>

      {loading ? (
        <VStack>
          <LoadFailedNotice queries={[mine]} />
          {[0, 1, 2].map((i) => (
            <ConversationRowSkeleton key={i} />
          ))}
        </VStack>
      ) : list.length === 0 ? (
        <VStack className="flex-1 items-center justify-center gap-3 px-8">
          <Box className="bg-primary-50 h-16 w-16 items-center justify-center rounded-full">
            <Icon as={Users} size="xl" className="text-primary-600" />
          </Box>
          <Text bold size="lg" className="text-typography-900 text-center">
            {t('Ainda não há estudantes interessados')}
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
