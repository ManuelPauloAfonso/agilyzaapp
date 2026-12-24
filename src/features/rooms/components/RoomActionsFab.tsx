import { cn } from '@gluestack-ui/nativewind-utils/cn';
import { useRouter } from 'expo-router';
import {
  Ban,
  CalendarCheck,
  CircleCheck,
  Flag,
  Heart,
  MessageCircle,
  MoreHorizontal,
  Pencil,
  RotateCcw,
  Send,
  Share2,
  Trash2,
  X,
} from 'lucide-react-native';
import type React from 'react';
import { useCallback, useEffect, useState } from 'react';
import { BackHandler, Pressable as RNPressable, Share, StyleSheet, View } from 'react-native';
import Animated, {
  useAnimatedStyle,
  useSharedValue,
  withDelay,
  withTiming,
} from 'react-native-reanimated';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { dialog } from '@/components/dialog';
import { useFeedbackToast } from '@/components/feedback/useFeedbackToast';
import { Icon } from '@/components/ui/icon';
import { Pressable } from '@/components/ui/pressable';
import { Text } from '@/components/ui/text';
import { useAuthUser } from '@/features/auth/hooks';
import { useRequireAuth } from '@/features/auth/useRequireAuth';
import { useMyActiveBooking } from '@/features/bookings/hooks';
import { useStartConversation } from '@/features/conversations/hooks';
import { useSaveRoom } from '@/features/favorites/hooks';
import { appUrl } from '@/features/linking/resolve';
import { formatPrice } from '@/features/rooms/format';
import { useDeleteRoom, useUpdateRoomStatus } from '@/features/rooms/hooks';
import type { Room } from '@/features/rooms/schemas';
import { ReportDialog, type ReportTarget } from '@/features/safety/components/ReportDialog';
import { useBlockUser } from '@/features/safety/hooks';
import { useMyProfile } from '@/features/users/hooks';
import { t } from '@/i18n';
import { SHADOW } from '@/lib/shadows';

/** Lado do FAB (56×56). O ecrã do quarto usa-o para reservar espaço em baixo. */
export const FAB_SIZE = 56;
/** Altura de cada opção do menu (todas iguais). */
const OPTION_HEIGHT = 48;
/** Distância do FAB à margem direita (right-4). */
const FAB_RIGHT = 16;
/**
 * Pequena pausa para o menu desaparecer antes da ação. O menu não é um Modal
 * (navegar enquanto um Modal desaparece fecha a app no iOS), por isso basta
 * um frame.
 */
const AFTER_CLOSE_MS = 16;

type Tone = 'default' | 'primary' | 'danger';

type FabAction = {
  key: string;
  label: string;
  icon: React.ElementType;
  tone?: Tone;
  /** Coração cheio quando o quarto está guardado. */
  filled?: boolean;
  run: () => void;
};

const TONE: Record<Tone, { box: string; text: string; icon: string }> = {
  default: { box: 'bg-background-0', text: 'text-typography-900', icon: 'text-primary-600' },
  primary: { box: 'bg-primary-500', text: 'text-typography-0', icon: 'text-typography-0' },
  danger: { box: 'bg-background-0', text: 'text-error-600', icon: 'text-error-600' },
};

/** Botão quadrado vermelho (⋮ / ✕). */
function FabButton({ open, onPress }: { open: boolean; onPress: () => void }) {
  return (
    <Pressable
      onPress={onPress}
      accessibilityRole="button"
      accessibilityLabel={open ? t('Fechar ações') : t('Abrir ações')}
      accessibilityState={{ expanded: open }}
      style={[SHADOW.soft2, styles.fab]}
      className="bg-primary-500 items-center justify-center rounded-2xl"
    >
      <Icon as={open ? X : MoreHorizontal} size="md" className="text-typography-0" />
    </Pressable>
  );
}

/** Uma opção do menu: 48 de altura, mesmo raio e padding, ícone 20 + texto 16. */
function OptionRow({
  action,
  index,
  onPress,
}: {
  action: FabAction;
  index: number;
  onPress: () => void;
}) {
  const progress = useSharedValue(0);

  useEffect(() => {
    // Entrada em cascata de baixo para cima (index 0 = a mais próxima do FAB).
    progress.value = withDelay(index * 30, withTiming(1, { duration: 180 }));
  }, [index, progress]);

  const animated = useAnimatedStyle(() => ({
    opacity: progress.value,
    transform: [{ translateY: (1 - progress.value) * 12 }],
  }));

  const tone = TONE[action.tone ?? 'default'];
  return (
    <Animated.View style={animated}>
      <Pressable
        onPress={onPress}
        accessibilityRole="button"
        style={[SHADOW.soft1, styles.option]}
        className={cn('flex-row items-center gap-2 rounded-2xl px-4', tone.box)}
      >
        <Icon
          as={action.icon}
          size={20}
          className={tone.icon}
          fill={action.filled ? 'currentColor' : 'none'}
        />
        <Text size="md" className={cn('font-body-medium', tone.text)}>
          {action.label}
        </Text>
      </Pressable>
    </Animated.View>
  );
}

export function RoomActionsFab({ room }: { room: Room }) {
  const insets = useSafeAreaInsets();
  const router = useRouter();
  const toast = useFeedbackToast();
  const requireAuth = useRequireAuth();
  const { user } = useAuthUser();
  const { data: profile } = useMyProfile();
  const { saved, toggle: toggleSave } = useSaveRoom(room.id);
  const startConversation = useStartConversation();
  const blockUser = useBlockUser();
  const updateStatus = useUpdateRoomStatus();
  const deleteRoom = useDeleteRoom();

  const accountType = user ? (profile?.accountType ?? null) : null;
  const isLandlord = accountType === 'landlord';
  const isOwnRoom = !!user && room.ownerId === user.uid;

  const [open, setOpen] = useState(false);
  const [reportTarget, setReportTarget] = useState<ReportTarget | null>(null);

  const backdrop = useSharedValue(0);
  const backdropStyle = useAnimatedStyle(() => ({ opacity: backdrop.value }));

  const openMenu = () => {
    setOpen(true);
    backdrop.value = withTiming(1, { duration: 180 });
  };

  const closeMenu = useCallback(() => {
    backdrop.value = 0;
    setOpen(false);
  }, [backdrop]);

  // Botão "voltar" do Android fecha o menu em vez de sair do ecrã.
  useEffect(() => {
    if (!open) return;
    const sub = BackHandler.addEventListener('hardwareBackPress', () => {
      closeMenu();
      return true;
    });
    return () => sub.remove();
  }, [open, closeMenu]);

  /** Fecha o menu e só depois executa a ação. */
  const choose = (run: () => void) => {
    closeMenu();
    setTimeout(run, AFTER_CLOSE_MS);
  };

  // --- Ações --------------------------------------------------------------

  const share = async () => {
    const link = appUrl(`/quarto/${room.id}`);
    try {
      await Share.share({
        title: room.title,
        message: t('{{title}} — {{pricePerMonth}}/mês\n{{link}}', {
          title: room.title,
          pricePerMonth: formatPrice(room.pricePerMonth),
          link,
        }),
      });
    } catch {
      // Partilha cancelada: não é um erro.
    }
  };

  const save = () =>
    requireAuth(
      { pathname: '/room/[id]', params: { id: room.id } },
      { reason: t('Para guardares quartos, precisas de ter conta.'), onAuthorized: toggleSave },
    );

  const contact = () =>
    requireAuth(
      { pathname: '/room/[id]', params: { id: room.id } },
      {
        reason: t('Para contactares o senhorio, precisas de ter conta.'),
        onAuthorized: () => {
          startConversation.mutate(room, {
            onSuccess: (conversationId) => router.push(`/conversations/${conversationId}`),
            onError: (error) =>
              void dialog.fromError(error, { title: t('Não foi possível abrir a conversa') }),
          });
        },
      },
    );

  // Um pedido de cada vez por quarto: com um pendente ou aceite, só o pode ver
  // (e cancelar em "Propostas de reserva").
  const { booking: activeBooking } = useMyActiveBooking(isOwnRoom ? undefined : room.id);
  const viewMyBooking = () => router.push('/my-bookings');

  const book = () =>
    requireAuth(
      { pathname: '/booking/[roomId]', params: { roomId: room.id } },
      { reason: t('Para enviares uma proposta, precisas de ter conta.') },
    );

  const report = () =>
    requireAuth(
      { pathname: '/room/[id]', params: { id: room.id } },
      {
        reason: t('Para denunciares, precisas de ter conta.'),
        onAuthorized: () => setReportTarget({ type: 'room', id: room.id, title: room.title }),
      },
    );

  const block = () =>
    requireAuth(
      { pathname: '/room/[id]', params: { id: room.id } },
      {
        reason: t('Para bloqueares, precisas de ter conta.'),
        onAuthorized: async () => {
          const r = await dialog.confirm({
            icon: Ban,
            title: t('Bloquear senhorio?'),
            message: t('Deixará de ver os quartos deste senhorio e não poderão trocar mensagens.'),
            confirmLabel: t('Bloquear'),
            destructive: true,
          });
          if (!r.ok) return;
          blockUser.mutate(
            { uid: room.ownerId, name: room.ownerName, photoURL: room.ownerPhotoURL ?? null },
            {
              onSuccess: () => {
                toast.success(t('Senhorio bloqueado'));
                router.back();
              },
              onError: (error) =>
                void dialog.fromError(error, { title: t('Não foi possível bloquear') }),
            },
          );
        },
      },
    );

  const edit = () => router.push({ pathname: '/publish', params: { roomId: room.id } });

  const toggleRented = () => {
    const next = room.status === 'rented' ? 'available' : 'rented';
    updateStatus.mutate(
      { roomId: room.id, status: next },
      {
        onSuccess: () =>
          toast.success(
            next === 'rented' ? t('Marcado como arrendado') : t('Marcado como disponível'),
          ),
        onError: (error) =>
          void dialog.fromError(error, {
            title: t('Não foi possível atualizar o quarto'),
            onRetry: toggleRented,
          }),
      },
    );
  };

  const remove = async () => {
    const r = await dialog.confirm({
      icon: Trash2,
      title: t('Apagar quarto?'),
      message: t('Esta ação é permanente e não pode ser revertida.'),
      confirmLabel: t('Apagar'),
      destructive: true,
    });
    if (!r.ok) return;
    deleteRoom.mutate(room.id, {
      onSuccess: () => {
        toast.success(t('Quarto apagado'));
        router.back();
      },
      onError: (error) => void dialog.fromError(error, { title: t('Não foi possível apagar') }),
    });
  };

  // Lista de baixo para cima (a primeira fica junto ao FAB).
  const actions: FabAction[] = (() => {
    if (isOwnRoom) {
      return [
        { key: 'edit', label: t('Editar'), icon: Pencil, tone: 'primary', run: edit },
        room.status === 'rented'
          ? {
              key: 'status',
              label: t('Marcar como disponível'),
              icon: RotateCcw,
              run: toggleRented,
            }
          : {
              key: 'status',
              label: t('Marcar como arrendado'),
              icon: CircleCheck,
              run: toggleRented,
            },
        { key: 'share', label: t('Partilhar'), icon: Share2, run: share },
        { key: 'delete', label: t('Apagar'), icon: Trash2, tone: 'danger', run: remove },
      ];
    }
    if (isLandlord) {
      // Outro senhorio: não envia propostas, não guarda nem contacta.
      return [
        { key: 'share', label: t('Partilhar'), icon: Share2, run: share },
        { key: 'block', label: t('Bloquear senhorio'), icon: Ban, run: block },
        { key: 'report', label: t('Denunciar'), icon: Flag, tone: 'danger', run: report },
      ];
    }
    return [
      activeBooking
        ? {
            key: 'book',
            label: t('Ver a proposta'),
            icon: CalendarCheck,
            tone: 'primary',
            run: viewMyBooking,
          }
        : { key: 'book', label: t('Proposta de reserva'), icon: Send, tone: 'primary', run: book },
      { key: 'contact', label: t('Contactar senhorio'), icon: MessageCircle, run: contact },
      {
        key: 'save',
        label: saved ? t('Guardado') : t('Guardar'),
        icon: Heart,
        filled: saved,
        run: save,
      },
      { key: 'share', label: t('Partilhar'), icon: Share2, run: share },
      { key: 'block', label: t('Bloquear senhorio'), icon: Ban, run: block },
      { key: 'report', label: t('Denunciar'), icon: Flag, tone: 'danger', run: report },
    ];
  })();

  const fabBottom = insets.bottom + 16;

  return (
    <>
      {/* Menu aberto: camada por cima do ecrã (sem Modal). No iOS, abrir um
          ecrã logo a seguir a fechar um Modal fazia a app fechar ao tocar em
          "Proposta de reserva" ou "Contactar senhorio". */}
      {open ? (
        <View style={styles.overlay}>
          <Animated.View style={[StyleSheet.absoluteFill, backdropStyle]}>
            <RNPressable
              style={StyleSheet.absoluteFill}
              onPress={closeMenu}
              accessibilityLabel={t('Fechar ações')}
            >
              <View style={StyleSheet.absoluteFill} className="bg-background-0/80" />
            </RNPressable>
          </Animated.View>

          <View
            style={[styles.menu, { bottom: fabBottom + FAB_SIZE + 12 }]}
            pointerEvents="box-none"
          >
            {[...actions].reverse().map((action, i) => (
              <OptionRow
                key={action.key}
                action={action}
                index={actions.length - 1 - i}
                onPress={() => choose(action.run)}
              />
            ))}
          </View>
        </View>
      ) : null}

      {/* FAB no root do ecrã, sempre por cima (⋮ fechado / ✕ aberto). */}
      <View style={[styles.fabWrap, { bottom: fabBottom }]} pointerEvents="box-none">
        <FabButton open={open} onPress={open ? closeMenu : openMenu} />
      </View>

      <ReportDialog target={reportTarget} onClose={() => setReportTarget(null)} />
    </>
  );
}

// Layout em `style` (fiável no iOS); cores e raios em classes do tema.
const styles = StyleSheet.create({
  overlay: {
    position: 'absolute',
    top: 0,
    right: 0,
    bottom: 0,
    left: 0,
    zIndex: 15,
    elevation: 15,
  },
  fab: { width: FAB_SIZE, height: FAB_SIZE },
  fabWrap: { position: 'absolute', right: FAB_RIGHT, zIndex: 20, elevation: 20 },
  menu: {
    position: 'absolute',
    right: FAB_RIGHT,
    alignItems: 'flex-end',
    gap: 8,
    zIndex: 30,
    elevation: 30,
  },
  option: { height: OPTION_HEIGHT },
});
