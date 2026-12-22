import { cn } from '@gluestack-ui/nativewind-utils/cn';
import { FlashList } from '@shopify/flash-list';
import { useRouter } from 'expo-router';
import { MessageCircle, Search } from 'lucide-react-native';
import { useState } from 'react';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { ConversationRowSkeleton } from '@/components/feedback/skeletons';
import { TAB_BAR_HEIGHT } from '@/components/navigation/TabBar';
import { Box } from '@/components/ui/box';
import { Button, ButtonText } from '@/components/ui/button';
import { HStack } from '@/components/ui/hstack';
import { Icon } from '@/components/ui/icon';
import { Input, InputField, InputIcon } from '@/components/ui/input';
import { Pressable } from '@/components/ui/pressable';
import { Text } from '@/components/ui/text';
import { VStack } from '@/components/ui/vstack';
import { useAuthUser } from '@/features/auth/hooks';
import { useConversations } from '@/features/conversations/hooks';
import { type Conversation, myUnread, otherParticipant } from '@/features/conversations/schemas';
import { useMyProfile } from '@/features/users/hooks';

function formatTimestamp(date: Date): string {
  const now = new Date();
  const today = new Date(now.getFullYear(), now.getMonth(), now.getDate());
  const day = new Date(date.getFullYear(), date.getMonth(), date.getDate());
  const diffDays = Math.round((today.getTime() - day.getTime()) / 86_400_000);
  if (diffDays === 0) {
    return date.toLocaleTimeString('pt-PT', { hour: '2-digit', minute: '2-digit' });
  }
  if (diffDays === 1) return 'Ontem';
  return date.toLocaleDateString('pt-PT');
}

function ConversationRow({
  conversation,
  uid,
  onPress,
}: {
  conversation: Conversation;
  uid: string;
  onPress: () => void;
}) {
  const unreadCount = myUnread(conversation, uid);
  const otherName = otherParticipant(conversation, uid)?.name ?? 'Conversa';
  const unread = unreadCount > 0;
  return (
    <Pressable
      onPress={onPress}
      className={cn('flex-row items-start gap-3 px-6 py-4', unread && 'bg-primary-50')}
    >
      <Box className="bg-primary-100 h-10 w-10 items-center justify-center rounded-full">
        <Text bold className="text-primary-600">
          {otherName.charAt(0).toUpperCase()}
        </Text>
      </Box>

      <VStack className="flex-1 gap-0.5">
        <HStack className="items-center justify-between gap-2">
          <Text
            bold={unread}
            className={cn('text-typography-600 flex-1', unread && 'text-typography-900')}
            numberOfLines={1}
          >
            {otherName}
          </Text>
          <Text size="xs" className="text-typography-400">
            {formatTimestamp(conversation.updatedAt)}
          </Text>
        </HStack>
        <Text size="xs" className="text-typography-400" numberOfLines={1}>
          {conversation.room.title}
        </Text>
        <Text
          size="sm"
          className={cn('text-typography-500', unread && 'text-typography-700')}
          numberOfLines={2}
        >
          {conversation.lastMessage?.text ?? ''}
        </Text>
      </VStack>

      {unread && (
        <Box className="bg-primary-500 mt-1 h-5 min-w-5 items-center justify-center rounded-full px-1.5">
          <Text size="xs" className="text-typography-0 font-body-medium">
            {unreadCount}
          </Text>
        </Box>
      )}
    </Pressable>
  );
}

export default function MessagesScreen() {
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const { user } = useAuthUser();
  const uid = user?.uid ?? '';
  const { data: conversations, isPending, isError, refetch } = useConversations();
  const { data: profile } = useMyProfile();
  const isLandlord = profile?.accountType === 'landlord';
  const [search, setSearch] = useState('');

  const list = conversations ?? [];
  const filtered = list.filter((c) => {
    const q = search.trim().toLowerCase();
    const otherName = otherParticipant(c, uid)?.name ?? '';
    return !q || otherName.toLowerCase().includes(q) || c.room.title.toLowerCase().includes(q);
  });

  const header = (
    <VStack className="gap-4 px-6 pb-2" style={{ paddingTop: insets.top + 12 }}>
      <Text size="2xl" bold className="text-typography-900">
        Mensagens
      </Text>
      <Input size="md" className="bg-background-200 h-12 rounded-2xl px-4">
        <InputIcon as={Search} className="text-typography-500" />
        <InputField
          value={search}
          onChangeText={setSearch}
          placeholder="Pesquisar"
          className="placeholder:text-typography-500"
        />
      </Input>
    </VStack>
  );

  if (isPending) {
    return (
      <Box className="flex-1">
        {header}
        <VStack className="pt-2">
          {[0, 1, 2, 3, 4].map((i) => (
            <ConversationRowSkeleton key={i} />
          ))}
        </VStack>
      </Box>
    );
  }

  if (isError && !conversations) {
    return (
      <Box className="flex-1">
        {header}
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
      </Box>
    );
  }

  if (list.length === 0) {
    return (
      <Box className="flex-1">
        {header}
        <VStack className="flex-1 items-center justify-center gap-3 px-8">
          <Box className="bg-primary-50 h-16 w-16 items-center justify-center rounded-full">
            <Icon as={MessageCircle} size="xl" className="text-primary-600" />
          </Box>
          <Text bold size="lg" className="text-typography-900 text-center">
            Ainda não tem conversas
          </Text>
          <Text size="sm" className="text-typography-500 text-center">
            {isLandlord
              ? 'As conversas com estudantes interessados nos seus quartos aparecem aqui.'
              : 'Fale com um senhorio a partir de um quarto.'}
          </Text>
          {isLandlord ? (
            <Button
              onPress={() => router.push('/(tabs)/requests')}
              className="mt-2 h-12 rounded-2xl px-6"
            >
              <ButtonText>Ver pedidos recebidos</ButtonText>
            </Button>
          ) : (
            <Button onPress={() => router.push('/')} className="mt-2 h-12 rounded-2xl px-6">
              <ButtonText>Procurar quartos</ButtonText>
            </Button>
          )}
        </VStack>
      </Box>
    );
  }

  return (
    <Box className="flex-1">
      {header}
      <FlashList
        data={filtered}
        renderItem={({ item }) => (
          <ConversationRow
            conversation={item}
            uid={uid}
            onPress={() => router.push(`/conversations/${item.id}`)}
          />
        )}
        keyExtractor={(item) => item.id}
        ItemSeparatorComponent={() => <Box className="bg-background-100 h-px" />}
        ListEmptyComponent={
          <VStack className="items-center gap-2 px-8 pt-12">
            <Text bold className="text-typography-900 text-center">
              Sem resultados
            </Text>
            <Text size="sm" className="text-typography-500 text-center">
              Não há conversas que correspondam à pesquisa.
            </Text>
          </VStack>
        }
        contentContainerStyle={{ paddingBottom: TAB_BAR_HEIGHT + insets.bottom + 16 }}
        keyboardDismissMode="on-drag"
        showsVerticalScrollIndicator={false}
      />
    </Box>
  );
}
