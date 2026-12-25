import { cn } from '@gluestack-ui/nativewind-utils/cn';
import { FlashList } from '@shopify/flash-list';
import { Image } from 'expo-image';
import { useLocalSearchParams, useRouter } from 'expo-router';
import {
  Ban,
  Check,
  CheckCheck,
  ChevronLeft,
  Flag,
  MoreHorizontal,
  Send,
  User,
} from 'lucide-react-native';
import { useEffect, useRef, useState } from 'react';
import { AppState, KeyboardAvoidingView, Platform, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { dialog } from '@/components/dialog';
import { LoadFailedNotice } from '@/components/feedback/LoadFailedNotice';
import { MessageSkeleton } from '@/components/feedback/skeletons';
import { useFeedbackToast } from '@/components/feedback/useFeedbackToast';
import { DropdownMenu, type MenuAnchor, type MenuOption } from '@/components/menu/DropdownMenu';
import { Box } from '@/components/ui/box';
import { HStack } from '@/components/ui/hstack';
import { Icon } from '@/components/ui/icon';
import { Input, InputField } from '@/components/ui/input';
import { Pressable } from '@/components/ui/pressable';
import { Text } from '@/components/ui/text';
import { VStack } from '@/components/ui/vstack';
import { useAuthUser } from '@/features/auth/hooks';
import { newMessageId } from '@/features/conversations/api';
import {
  useConversation,
  useMarkAsRead,
  useMessages,
  useSendMessage,
} from '@/features/conversations/hooks';
import { messageReceipts, type Receipt } from '@/features/conversations/receipts';
import { type Message, otherParticipant } from '@/features/conversations/schemas';
import { systemMessageText } from '@/features/conversations/system-messages';
import { useBlockedUserIds, useBlockUser } from '@/features/safety/hooks';
import { t } from '@/i18n';
import { sharesContact } from '@/lib/contact';
import { useKeyboardVisible } from '@/lib/useKeyboardVisible';

type OutboxStatus = 'sending' | 'failed';
type OutboxItem = { id: string; text: string; status: OutboxStatus };

function MessageBubble({
  message,
  isMine,
  status,
  receipt,
  onRetry,
}: {
  message: Message;
  isMine: boolean;
  /** Só para mensagens minhas ainda não confirmadas pelo servidor. */
  status?: OutboxStatus;
  /** Recibo por baixo da mensagem (só em mensagens minhas). */
  receipt?: Receipt;
  onRetry?: () => void;
}) {
  if (message.type === 'system') {
    return (
      <Box className="items-center px-6 py-2">
        <Text size="xs" className="text-typography-400 text-center">
          {systemMessageText(message.text)}
        </Text>
      </Box>
    );
  }
  const failed = status === 'failed';
  const className = cn('gap-1 px-6 py-1', isMine ? 'items-end' : 'items-start');
  const content = (
    <>
      <Box
        className={cn(
          'max-w-[80%] rounded-2xl px-4 py-2.5',
          isMine ? 'bg-primary-500' : 'bg-background-100',
          failed && 'opacity-60',
        )}
      >
        <Text className={isMine ? 'text-typography-0' : 'text-typography-700'}>{message.text}</Text>
      </Box>
      {failed ? (
        <Text size="xs" className="text-error-600 font-body-medium">
          {t('Falhou — tocar para reenviar')}
        </Text>
      ) : null}
      {receipt ? (
        <HStack className="items-center gap-1">
          <Icon
            as={receipt === 'read' ? CheckCheck : Check}
            size="xs"
            className={receipt === 'read' ? 'text-primary-600' : 'text-typography-400'}
          />
          <Text size="xs" className="text-typography-500">
            {receipt === 'read' ? t('Lida') : t('Enviada')}
          </Text>
        </HStack>
      ) : null}
    </>
  );
  // Só as falhadas são tocáveis. Um Pressable desativado fica a 40 % de
  // opacidade (estilo base) e deixava todas as mensagens sem cor.
  return failed ? (
    <Pressable onPress={onRetry} className={className}>
      {content}
    </Pressable>
  ) : (
    <Box className={className}>{content}</Box>
  );
}

const MENU: MenuOption<'profile' | 'report' | 'block'>[] = [
  { key: 'profile', label: t('Ver perfil'), icon: User },
  { key: 'report', label: t('Denunciar utilizador'), icon: Flag },
  { key: 'block', label: t('Bloquear utilizador'), icon: Ban, destructive: true },
];

export default function ConversationScreen() {
  const router = useRouter();
  const toast = useFeedbackToast();
  const insets = useSafeAreaInsets();
  const { id } = useLocalSearchParams<{ id: string }>();
  const { user } = useAuthUser();
  const uid = user?.uid ?? '';

  const { data: conversation } = useConversation(id);
  const messagesQuery = useMessages(id);
  const { data, hasNextPage, isFetchingNextPage, fetchNextPage } = messagesQuery;
  const sendMessage = useSendMessage(id ?? '');
  const markAsRead = useMarkAsRead(id ?? '');
  const blockUser = useBlockUser();
  const { data: blockedIds } = useBlockedUserIds();

  const keyboardVisible = useKeyboardVisible();
  const [text, setText] = useState('');
  const [outbox, setOutbox] = useState<OutboxItem[]>([]);
  const [menuOpen, setMenuOpen] = useState(false);
  const menuAnchor = useRef<MenuAnchor>(null);

  const messages = data?.pages.flatMap((p) => p.messages) ?? [];
  const other = conversation ? otherParticipant(conversation, uid) : undefined;
  const isBlocked = !!other && (blockedIds?.has(other.uid) ?? false);

  // Marca como lida ao abrir a conversa e sempre que chega uma mensagem nova
  // com o ecrã aberto (o badge de "Mensagens" não volta a acender).
  // Só com a app à frente: em segundo plano, a mensagem ainda não foi vista.
  const latestMessageId = messages[0]?.id;
  // biome-ignore lint/correctness/useExhaustiveDependencies: latestMessageId repete a marcação a cada mensagem nova.
  useEffect(() => {
    if (!id) return;
    if (AppState.currentState !== 'background') markAsRead.mutate();
    const subscription = AppState.addEventListener('change', (state) => {
      if (state === 'active') markAsRead.mutate();
    });
    return () => subscription.remove();
  }, [id, latestMessageId, markAsRead.mutate]);

  // Envia (ou reenvia) uma mensagem da caixa de saída. Usa a promessa do
  // `mutateAsync` (os callbacks do `mutate` só correm para a última chamada).
  const deliver = (item: { id: string; text: string }) => {
    if (!other) return;
    setOutbox((current) => [
      ...current.filter((o) => o.id !== item.id),
      { ...item, status: 'sending' },
    ]);
    sendMessage
      .mutateAsync(item)
      .then(() => {
        setOutbox((current) => current.filter((o) => o.id !== item.id));
        // A push ao destinatário é enviada pela Cloud Function `onMessageCreated`.
      })
      .catch(() => {
        setOutbox((current) =>
          current.map((o) => (o.id === item.id ? { ...o, status: 'failed' } : o)),
        );
      });
  };

  const handleSend = () => {
    const value = text.trim();
    if (!value || !other || isBlocked || !id) return;
    deliver({ id: newMessageId(id), text: value });
    setText('');
  };

  // Mensagens do servidor + as da caixa de saída que ainda não chegaram
  // (offline ou falhadas), mais recentes primeiro (lista invertida).
  const outboxById = new Map(outbox.map((o) => [o.id, o]));
  const serverIds = new Set(messages.map((m) => m.id));
  const pendingOnly: Message[] = outbox
    .filter((o) => !serverIds.has(o.id))
    .reverse()
    .map((o) => ({ id: o.id, senderId: uid, text: o.text, type: 'text', createdAt: new Date() }));
  const listData = [...pendingOnly, ...messages];
  const receipts = messageReceipts(
    messages.filter((m) => !outboxById.has(m.id)),
    uid,
    other ? conversation?.lastReadAt[other.uid] : undefined,
  );

  const openProfile = () => {
    if (other) router.push({ pathname: '/profile/[uid]', params: { uid: other.uid } });
  };

  const handleReport = () => {
    if (!other) return;
    router.push({
      pathname: '/report',
      params: { type: 'user', id: other.uid, title: other.name },
    });
  };

  const handleBlock = async () => {
    if (!other) return;
    const r = await dialog.confirm({
      icon: Ban,
      title: t('Bloquear utilizador?'),
      message: t('Deixará de ver as mensagens deste utilizador e não poderão voltar a falar.'),
      confirmLabel: t('Bloquear'),
      destructive: true,
    });
    if (!r.ok) return;
    blockUser.mutate(
      { uid: other.uid, name: other.name, photoURL: other.photoURL },
      {
        onSuccess: () => toast.success(t('Utilizador bloqueado')),
        onError: (error) => void dialog.fromError(error, { title: t('Não foi possível bloquear') }),
      },
    );
  };

  return (
    <Box className="bg-background-0 flex-1">
      <HStack
        className="border-outline-100 items-center gap-2 border-b px-4 py-3"
        style={{ paddingTop: insets.top + 8 }}
      >
        <Pressable onPress={() => router.back()} className="-ml-2 p-2">
          <Icon as={ChevronLeft} size="xl" className="text-typography-700" />
        </Pressable>
        {/* Tocar no nome abre o perfil. Sem `disabled`: ficaria a 40 % de opacidade. */}
        <Pressable
          onPress={openProfile}
          accessibilityRole="button"
          accessibilityLabel={other ? t('Ver perfil de {{name}}', { name: other.name }) : undefined}
          className="flex-1 flex-row items-center gap-3"
        >
          {other?.photoURL ? (
            <Image
              source={{ uri: other.photoURL }}
              className="bg-primary-100 h-10 w-10 rounded-full"
              contentFit="cover"
            />
          ) : (
            <Box className="bg-primary-100 h-10 w-10 items-center justify-center rounded-full">
              <Icon as={User} size="md" className="text-primary-600" />
            </Box>
          )}
          <VStack className="flex-1 gap-0.5">
            <Text bold className="text-typography-700" numberOfLines={1}>
              {other?.name ?? t('Conversa')}
            </Text>
            {conversation && (
              <Text size="xs" className="text-typography-400" numberOfLines={1}>
                {conversation.room.title}
              </Text>
            )}
          </VStack>
        </Pressable>
        {other ? (
          <View ref={menuAnchor} collapsable={false}>
            <Pressable
              onPress={() => setMenuOpen(true)}
              accessibilityRole="button"
              accessibilityLabel={t('Mais opções')}
              className="-mr-2 p-2"
            >
              <Icon as={MoreHorizontal} size="md" className="text-typography-700" />
            </Pressable>
          </View>
        ) : null}
      </HStack>

      <KeyboardAvoidingView
        className="flex-1"
        behavior={Platform.OS === 'ios' ? 'padding' : undefined}
      >
        {!data ? (
          <Box className="flex-1 justify-end">
            <LoadFailedNotice queries={[messagesQuery]} className="mx-4" />
            <MessageSkeleton />
          </Box>
        ) : (
          <FlashList
            data={listData}
            inverted
            renderItem={({ item }) => {
              const pending = outboxById.get(item.id);
              return (
                <MessageBubble
                  message={item}
                  isMine={item.senderId === uid}
                  status={pending?.status}
                  receipt={receipts.get(item.id)}
                  onRetry={pending ? () => deliver(pending) : undefined}
                />
              );
            }}
            keyExtractor={(item) => item.id}
            onEndReached={() => {
              if (hasNextPage && !isFetchingNextPage) fetchNextPage();
            }}
            onEndReachedThreshold={0.5}
            contentContainerStyle={{ paddingVertical: 8 }}
            // Como no iMessage: arrastar a conversa para baixo fecha o teclado.
            keyboardDismissMode="interactive"
            keyboardShouldPersistTaps="handled"
            showsVerticalScrollIndicator={false}
          />
        )}

        {isBlocked ? (
          <Box
            className="border-outline-100 items-center border-t px-4 py-4"
            style={{ paddingBottom: insets.bottom + 8 }}
          >
            <Text className="text-typography-500 text-center">
              {t('Utilizador bloqueado. Desbloqueie-o no Perfil para voltar a falar.')}
            </Text>
          </Box>
        ) : (
          <>
            {sharesContact(text) ? (
              <Text size="sm" className="bg-warning-50 text-warning-700 px-4 py-2">
                {t(
                  'Por segurança, combine tudo aqui no chat e não partilhe contactos nem pagamentos.',
                )}
              </Text>
            ) : null}
            <HStack
              className="border-outline-100 items-end gap-3 border-t px-4 py-3"
              // Com o teclado aberto a área segura de baixo fica por trás dele.
              style={{ paddingBottom: keyboardVisible ? 12 : insets.bottom + 8 }}
            >
              <Input
                size="md"
                className="bg-background-200 h-auto min-h-12 flex-1 rounded-2xl px-4"
              >
                <InputField
                  value={text}
                  onChangeText={setText}
                  placeholder={t('Escreva uma mensagem...')}
                  multiline
                  maxLength={2000}
                  textAlignVertical="center"
                  className="placeholder:text-typography-500 max-h-32 py-3"
                />
              </Input>
              <Pressable
                onPress={handleSend}
                disabled={!text.trim()}
                accessibilityLabel={t('Enviar')}
                className={cn(
                  'bg-primary-500 h-12 w-12 items-center justify-center rounded-2xl',
                  !text.trim() && 'opacity-40',
                )}
              >
                <Icon as={Send} size="md" className="text-typography-0" />
              </Pressable>
            </HStack>
          </>
        )}
      </KeyboardAvoidingView>

      <DropdownMenu
        isOpen={menuOpen}
        onClose={() => setMenuOpen(false)}
        anchorRef={menuAnchor}
        options={MENU}
        onSelect={(key) => {
          if (key === 'profile') openProfile();
          else if (key === 'report') handleReport();
          else void handleBlock();
        }}
      />
    </Box>
  );
}
