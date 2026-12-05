import { BlurView } from 'expo-blur';
import { useRouter } from 'expo-router';
import {
  Ban,
  CalendarCheck,
  Flag,
  Heart,
  MessageCircle,
  MoreVertical,
  Pencil,
  Share2,
  X,
} from 'lucide-react-native';
import type React from 'react';
import { useCallback, useEffect, useState } from 'react';
import { BackHandler, Platform, Share, StyleSheet, View } from 'react-native';
import Animated, {
  useAnimatedStyle,
  useSharedValue,
  withDelay,
  withSpring,
  withTiming,
} from 'react-native-reanimated';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { dialog } from '@/components/dialog';
import { useFeedbackToast } from '@/components/feedback/useFeedbackToast';
import { Box } from '@/components/ui/box';
import { Icon } from '@/components/ui/icon';
import { Pressable } from '@/components/ui/pressable';
import { Text } from '@/components/ui/text';
import { useAuthUser } from '@/features/auth/hooks';
import { useRequireAuth } from '@/features/auth/useRequireAuth';
import { useStartConversation } from '@/features/conversations/hooks';
import { useSaveRoom } from '@/features/favorites/hooks';
import type { Room } from '@/features/rooms/schemas';
import { ReportDialog, type ReportTarget } from '@/features/safety/components/ReportDialog';
import { useBlockUser } from '@/features/safety/hooks';
import { useMyProfile } from '@/features/users/hooks';
import { SHADOW } from '@/lib/shadows';

/** Lado do FAB (h-14). O ecrã do quarto usa-o para reservar espaço em baixo. */
export const FAB_SIZE = 56;

function ActionCard({
  label,
  icon,
  iconClassName = 'text-primary-600',
  fill,
  onPress,
  index,
}: {
  label: string;
  icon: React.ElementType;
  iconClassName?: string;
  fill?: string;
  onPress: () => void;
  index: number;
}) {
  const progress = useSharedValue(0);

  useEffect(() => {
    progress.value = withDelay(index * 40, withSpring(1, { damping: 18, stiffness: 200 }));
  }, [index, progress]);

  const style = useAnimatedStyle(() => ({
    opacity: progress.value,
    transform: [{ translateY: (1 - progress.value) * 12 }, { scale: 0.9 + progress.value * 0.1 }],
  }));

  return (
    <Animated.View style={style}>
      <Pressable
        onPress={onPress}
        accessibilityRole="button"
        style={SHADOW.soft2}
        className="bg-background-0 flex-row items-center gap-2 rounded-xl px-4 py-3"
      >
        <Icon as={icon} size="md" fill={fill} className={iconClassName} />
        <Text className="text-typography-900">{label}</Text>
      </Pressable>
    </Animated.View>
  );
}

type FabAction = {
  key: string;
  label: string;
  icon: React.ElementType;
  iconClassName?: string;
  fill?: string;
  onPress: () => void;
};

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

  const accountType = user ? (profile?.accountType ?? null) : null;
  const isLandlord = accountType === 'landlord';
  const isOwnRoom = isLandlord && !!user && room.ownerId === user.uid;

  const [open, setOpen] = useState(false);
  const [visible, setVisible] = useState(false);
  const [reportTarget, setReportTarget] = useState<ReportTarget | null>(null);
  const progress = useSharedValue(0);

  const openMenu = () => {
    setVisible(true);
    setOpen(true);
    progress.value = withTiming(1, { duration: 200 });
  };

  const closeMenu = useCallback(() => {
    setOpen(false);
    progress.value = withTiming(0, { duration: 150 }, (finished) => {
      if (finished) setVisible(false);
    });
  }, [progress]);

  const toggle = () => {
    if (open) {
      closeMenu();
    } else {
      openMenu();
    }
  };

  // Fechar com o botão voltar (Android) ou a tecla Escape (web).
  useEffect(() => {
    if (!open) return;
    const back = BackHandler.addEventListener('hardwareBackPress', () => {
      closeMenu();
      return true;
    });
    if (Platform.OS === 'web') {
      const onKeyDown = (e: KeyboardEvent) => {
        if (e.key === 'Escape') closeMenu();
      };
      window.addEventListener('keydown', onKeyDown);
      return () => {
        back.remove();
        window.removeEventListener('keydown', onKeyDown);
      };
    }
    return () => back.remove();
  }, [open, closeMenu]);

  const handleShare = async () => {
    closeMenu();
    try {
      await Share.share({
        title: room.title,
        message: `Vê este quarto na Agyliza: agylizaapp://room/${room.id}`,
      });
    } catch {
      // partilha cancelada — ignorar
    }
  };

  const handleSave = () => {
    closeMenu();
    toggleSave();
  };

  const handleContact = () => {
    closeMenu();
    requireAuth(
      { pathname: '/messages' },
      {
        reason: 'Para contactar o senhorio precisa de uma conta',
        onAuthorized: () => {
          startConversation.mutate(room, {
            onSuccess: (conversationId) => router.push(`/conversations/${conversationId}`),
            onError: (error) =>
              void dialog.fromError(error, { title: 'Não foi possível abrir a conversa' }),
          });
        },
      },
    );
  };

  const handleBook = () => {
    closeMenu();
    requireAuth(
      { pathname: '/booking/[roomId]', params: { roomId: room.id } },
      { reason: 'Para pedir reserva precisa de uma conta' },
    );
  };

  const handleEdit = () => {
    closeMenu();
    router.push({ pathname: '/publish', params: { roomId: room.id } });
  };

  const handleReport = () => {
    closeMenu();
    requireAuth(
      { pathname: '/room/[id]', params: { id: room.id } },
      {
        reason: 'Para denunciar precisa de uma conta',
        onAuthorized: () => setReportTarget({ type: 'room', id: room.id, title: room.title }),
      },
    );
  };

  const handleBlock = () => {
    closeMenu();
    requireAuth(
      { pathname: '/room/[id]', params: { id: room.id } },
      {
        reason: 'Para bloquear precisa de uma conta',
        onAuthorized: async () => {
          const r = await dialog.confirm({
            title: 'Bloquear senhorio?',
            message: 'Deixará de ver os quartos deste senhorio e não poderão trocar mensagens.',
            confirmLabel: 'Bloquear',
            destructive: true,
          });
          if (!r.ok) return;
          blockUser.mutate(
            { uid: room.ownerId, name: room.ownerName, photoURL: room.ownerPhotoURL ?? null },
            {
              onSuccess: () => toast.success('Senhorio bloqueado'),
              onError: (error) =>
                void dialog.fromError(error, { title: 'Não foi possível bloquear' }),
            },
          );
        },
      },
    );
  };

  // Senhorio: no próprio quarto vê "Editar"; nos outros não vê "Pedir reserva"
  // nem "Guardar". Estudante/visitante: vê as quatro ações habituais.
  const actions: FabAction[] = (() => {
    if (isOwnRoom) {
      return [
        { key: 'share', label: 'Partilhar', icon: Share2, onPress: handleShare },
        { key: 'edit', label: 'Editar', icon: Pencil, onPress: handleEdit },
      ];
    }

    const list: FabAction[] = [
      { key: 'report', label: 'Denunciar', icon: Flag, onPress: handleReport },
      { key: 'block', label: 'Bloquear senhorio', icon: Ban, onPress: handleBlock },
      { key: 'share', label: 'Partilhar', icon: Share2, onPress: handleShare },
    ];

    if (isLandlord) {
      list.push({
        key: 'contact',
        label: 'Contactar senhorio',
        icon: MessageCircle,
        onPress: handleContact,
      });
    } else {
      list.push(
        {
          key: 'save',
          label: 'Guardar',
          icon: Heart,
          iconClassName: 'text-error-500',
          fill: saved ? 'currentColor' : 'none',
          onPress: handleSave,
        },
        {
          key: 'contact',
          label: 'Contactar senhorio',
          icon: MessageCircle,
          onPress: handleContact,
        },
        {
          key: 'book',
          label: 'Pedir reserva',
          icon: CalendarCheck,
          onPress: handleBook,
        },
      );
    }

    return list;
  })();

  const veilStyle = useAnimatedStyle(() => ({ opacity: progress.value }));
  const actionsStyle = useAnimatedStyle(() => ({ opacity: progress.value }));
  const fabStyle = useAnimatedStyle(() => ({
    transform: [{ rotate: `${progress.value * 90}deg` }],
  }));
  const moreIconStyle = useAnimatedStyle(() => ({ opacity: 1 - progress.value }));
  const closeIconStyle = useAnimatedStyle(() => ({ opacity: progress.value }));

  return (
    <>
      {/* Véu sobre o ecrã */}
      {visible && (
        <Animated.View style={[styles.veil, veilStyle]}>
          <BlurView intensity={20} tint="light" style={StyleSheet.absoluteFill} />
          <Pressable onPress={closeMenu} style={StyleSheet.absoluteFill}>
            <View style={StyleSheet.absoluteFill} className="bg-background-0/60" />
          </Pressable>
        </Animated.View>
      )}

      {/* FAB + ações */}
      <Box className="absolute right-6 z-20 items-end" style={{ bottom: insets.bottom + 16 }}>
        {visible && (
          <Animated.View style={[styles.actions, actionsStyle]}>
            {actions.map((action, i) => (
              <ActionCard
                key={action.key}
                index={actions.length - 1 - i}
                label={action.label}
                icon={action.icon}
                iconClassName={action.iconClassName}
                fill={action.fill}
                onPress={action.onPress}
              />
            ))}
          </Animated.View>
        )}

        <Animated.View style={fabStyle}>
          <Pressable
            onPress={toggle}
            accessibilityLabel={open ? 'Fechar ações' : 'Abrir ações'}
            accessibilityState={{ expanded: open }}
            style={SHADOW.soft2}
            className="bg-primary-500 h-14 w-14 items-center justify-center rounded-2xl"
          >
            <Animated.View style={[styles.iconLayer, moreIconStyle]}>
              <Icon as={MoreVertical} size="md" className="text-typography-0" />
            </Animated.View>
            <Animated.View style={[styles.iconLayer, closeIconStyle]}>
              <Icon as={X} size="md" className="text-typography-0" />
            </Animated.View>
          </Pressable>
        </Animated.View>
      </Box>

      <ReportDialog target={reportTarget} onClose={() => setReportTarget(null)} />
    </>
  );
}

// Layout dos Animated.View em `style` (o NativeWind não aplica className neles
// de forma fiável no iOS).
const styles = StyleSheet.create({
  veil: { position: 'absolute', top: 0, right: 0, bottom: 0, left: 0, zIndex: 10 },
  actions: { marginBottom: 12, alignItems: 'flex-end', gap: 8 },
  iconLayer: {
    position: 'absolute',
    top: 0,
    right: 0,
    bottom: 0,
    left: 0,
    alignItems: 'center',
    justifyContent: 'center',
  },
});
