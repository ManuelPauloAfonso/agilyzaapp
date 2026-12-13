import { cn } from '@gluestack-ui/nativewind-utils/cn';
import type React from 'react';
import { useEffect } from 'react';
import { KeyboardAvoidingView, Modal, Platform, StyleSheet, View } from 'react-native';
import Animated, {
  useAnimatedStyle,
  useSharedValue,
  withDelay,
  withSpring,
} from 'react-native-reanimated';

import { Box } from '@/components/ui/box';
import { Button, ButtonSpinner, ButtonText } from '@/components/ui/button';
import { HStack } from '@/components/ui/hstack';
import { Icon } from '@/components/ui/icon';
import { Pressable } from '@/components/ui/pressable';
import { Spinner } from '@/components/ui/spinner';
import { Text } from '@/components/ui/text';
import { VStack } from '@/components/ui/vstack';
import { SHADOW } from '@/lib/shadows';

export type AppDialogTone = 'success' | 'info' | 'warning' | 'danger';

export type AppDialogAction = {
  label: string;
  onPress: () => void;
  /** `negative` para ações destrutivas (apagar, recusar, bloquear...). */
  action?: 'primary' | 'negative';
  disabled?: boolean;
  loading?: boolean;
};

export type AppDialogProps = {
  visible: boolean;
  /** "Voltar" do Android / gesto de fechar. */
  onRequestClose?: () => void;
  icon?: React.ElementType;
  /**
   * success → círculo vermelho cheio com ícone branco (como "Pedido enviado");
   * info → círculo claro com ícone vermelho; warning → círculo de aviso;
   * danger → círculo de erro (erros e ações destrutivas).
   */
  tone?: AppDialogTone;
  /** Mostra um spinner no círculo em vez do ícone (diálogo de carregamento). */
  busy?: boolean;
  /** Barra de progresso (0–1) por baixo da mensagem (ex.: envio de fotos). */
  progress?: number | null;
  title: string;
  message?: string;
  /** Conteúdo extra (campos, listas) entre a mensagem e os botões. */
  children?: React.ReactNode;
  primary?: AppDialogAction;
  /** Botões extra por baixo do principal (ex.: "Confirmar com Google"). */
  footer?: React.ReactNode;
  /** Ação secundária em link por baixo (ex.: "Cancelar", "Agora não"). */
  secondary?: { label: string; onPress: () => void; disabled?: boolean };
  /** Muda quando o conteúdo é outro diálogo (repete a animação de entrada). */
  animationKey?: string | number;
};

const ICON_STYLE: Record<AppDialogTone, { circle: string; icon: string }> = {
  success: { circle: 'bg-primary-500', icon: 'text-typography-0' },
  info: { circle: 'bg-primary-50', icon: 'text-primary-600' },
  warning: { circle: 'bg-warning-50', icon: 'text-warning-600' },
  danger: { circle: 'bg-error-50', icon: 'text-error-600' },
};

/**
 * Diálogo único da app (o visual do "Pedido enviado"): fundo escuro a 50 %,
 * cartão branco centrado (máx. 340) com animação, ícone num círculo, título, mensagem, botão
 * principal a toda a largura e ação secundária em link.
 *
 * Para mensagens e confirmações usa a API imperativa `dialog.*` (./index.ts),
 * que desenha este componente no `DialogHost`. Usa `<AppDialog>` diretamente só
 * para diálogos com conteúdo próprio (ex.: Denunciar, Apagar conta).
 */
export function AppDialog({
  visible,
  onRequestClose,
  icon,
  tone = 'info',
  busy = false,
  progress = null,
  title,
  message,
  children,
  primary,
  footer,
  secondary,
  animationKey,
}: AppDialogProps) {
  const card = useSharedValue(0);
  const check = useSharedValue(0);

  // biome-ignore lint/correctness/useExhaustiveDependencies: animationKey repete a animação de entrada.
  useEffect(() => {
    if (visible) {
      card.value = 0;
      check.value = 0;
      card.value = withSpring(1, { damping: 18, stiffness: 200 });
      check.value = withDelay(140, withSpring(1, { damping: 10, stiffness: 220 }));
    }
  }, [visible, animationKey, card, check]);

  const cardStyle = useAnimatedStyle(() => ({
    opacity: card.value,
    transform: [{ scale: 0.9 + card.value * 0.1 }],
  }));
  const checkStyle = useAnimatedStyle(() => ({
    transform: [{ scale: 0.3 + check.value * 0.7 }],
  }));

  const iconStyle = ICON_STYLE[tone];
  const percent = progress == null ? null : Math.round(Math.min(Math.max(progress, 0), 1) * 100);

  return (
    <Modal
      visible={visible}
      transparent
      animationType="fade"
      statusBarTranslucent
      onRequestClose={onRequestClose}
    >
      <KeyboardAvoidingView
        style={styles.fill}
        behavior={Platform.OS === 'ios' ? 'padding' : undefined}
      >
        {/* Animated.View só recebe `style` (animação); as classes ficam em View
            normais por dentro, para o NativeWind as aplicar no iOS/Android. */}
        <View style={styles.center} className="px-7">
          <View style={StyleSheet.absoluteFill} className="bg-black/50" />

          <Animated.View style={[styles.cardWrap, cardStyle]}>
            <View
              style={SHADOW.soft2}
              className="bg-background-0 items-center gap-8 rounded-3xl px-8 py-12"
            >
              {busy ? (
                <Box className="bg-primary-50 h-14 w-14 items-center justify-center rounded-full">
                  <Spinner size="small" color="#E30A14" />
                </Box>
              ) : icon ? (
                <Animated.View style={checkStyle}>
                  <View
                    className={cn(
                      'h-14 w-14 items-center justify-center rounded-full',
                      iconStyle.circle,
                    )}
                  >
                    <Icon as={icon} size="xl" className={iconStyle.icon} />
                  </View>
                </Animated.View>
              ) : null}

              <Text bold size="2xl" className="text-typography-900 text-center">
                {title}
              </Text>
              {message ? <Text className="text-typography-500 text-center">{message}</Text> : null}

              {percent != null ? (
                <VStack className="gap-2 self-stretch">
                  <HStack className="items-center justify-end">
                    <Text size="sm" className="text-typography-700 font-body-medium">
                      {percent}%
                    </Text>
                  </HStack>
                  <Box className="bg-background-100 h-2 overflow-hidden rounded-full">
                    <Box
                      className="bg-primary-500 h-full rounded-full"
                      style={{ width: `${percent}%` }}
                    />
                  </Box>
                </VStack>
              ) : null}

              {children ? <VStack className="gap-4 self-stretch">{children}</VStack> : null}

              {primary || footer ? (
                <VStack className="gap-3 self-stretch">
                  {primary ? (
                    <Button
                      onPress={primary.onPress}
                      action={primary.action ?? 'primary'}
                      disabled={primary.disabled || primary.loading}
                      className="h-14 rounded-2xl"
                    >
                      {primary.loading ? <ButtonSpinner color="white" /> : null}
                      <ButtonText>{primary.label}</ButtonText>
                    </Button>
                  ) : null}
                  {footer}
                </VStack>
              ) : null}

              {secondary ? (
                <Pressable
                  onPress={secondary.onPress}
                  disabled={secondary.disabled}
                  className="py-1"
                >
                  <Text className="text-primary-600 font-body-medium">{secondary.label}</Text>
                </Pressable>
              ) : null}
            </View>
          </Animated.View>
        </View>
      </KeyboardAvoidingView>
    </Modal>
  );
}

const styles = StyleSheet.create({
  fill: { flex: 1 },
  center: { flex: 1, alignItems: 'center', justifyContent: 'center' },
  cardWrap: { width: '100%', maxWidth: 340 },
});
