import { cn } from '@gluestack-ui/nativewind-utils/cn';
import type React from 'react';
import { useEffect } from 'react';
import {
  KeyboardAvoidingView,
  Modal,
  Platform,
  ScrollView,
  StyleSheet,
  useWindowDimensions,
  View,
} from 'react-native';
import Animated, {
  useAnimatedStyle,
  useSharedValue,
  withDelay,
  withSpring,
} from 'react-native-reanimated';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { Box } from '@/components/ui/box';
import { HStack } from '@/components/ui/hstack';
import { Icon } from '@/components/ui/icon';
import { Pressable } from '@/components/ui/pressable';
import { Spinner } from '@/components/ui/spinner';
import { Text } from '@/components/ui/text';
import { VStack } from '@/components/ui/vstack';
import { t } from '@/i18n';
import { SHADOW } from '@/lib/shadows';
import { TEXT_SCALE } from '@/theme/text-scale';

import { DialogButton } from './DialogButton';

export type AppDialogTone = 'success' | 'info' | 'warning' | 'danger';

export type AppDialogAction = {
  label: string;
  onPress: () => void;
  /** `negative` para ações destrutivas (apagar, recusar, bloquear...). */
  action?: 'primary' | 'negative';
  disabled?: boolean;
  loading?: boolean;
};

export type AppDialogDetail = { icon?: React.ElementType; text: string };

export type AppDialogProps = {
  visible: boolean;
  /** "Voltar" do Android / gesto de fechar. */
  onRequestClose?: () => void;
  icon?: React.ElementType;
  /**
   * success → verde (concluído); info → rosa claro com ícone vermelho (convites
   * e perguntas); warning → âmbar (atenção); danger → vermelho escuro (erros e
   * ações destrutivas). Sempre com um halo claro da mesma cor à volta.
   */
  tone?: AppDialogTone;
  /** Mostra um spinner no círculo em vez do ícone (diálogo de carregamento). */
  busy?: boolean;
  /** Barra de progresso (0–1) por baixo da mensagem (ex.: envio de fotos). */
  progress?: number | null;
  title: string;
  message?: string;
  /** Dado em destaque por baixo da mensagem (ex.: o email para onde enviámos). */
  detail?: AppDialogDetail;
  /** Conteúdo extra (campos, listas) entre a mensagem e os botões. */
  children?: React.ReactNode;
  primary?: AppDialogAction;
  /** Ação secundária em link por baixo (ex.: "Cancelar", "Agora não"). */
  secondary?: { label: string; onPress: () => void; disabled?: boolean };
  /** Muda quando o conteúdo é outro diálogo (repete a animação de entrada). */
  animationKey?: string | number;
};

/** Espaço mínimo entre o cartão e as margens seguras do ecrã. */
const MARGIN = 16;
/** Margem lateral do cartão (o `px-7` do tema no iOS/Android). */
const SIDE_MARGIN = 24.5;
const MAX_WIDTH = 340;
/** Todos os diálogos têm a mesma altura; só crescem se o texto não couber (letra grande). */
const CARD_HEIGHT = 408;

const ICON_STYLE: Record<AppDialogTone, { halo: string; circle: string; icon: string }> = {
  success: { halo: 'bg-success-50', circle: 'bg-success-500', icon: 'text-typography-0' },
  info: { halo: 'bg-primary-50', circle: 'bg-primary-100', icon: 'text-primary-600' },
  warning: { halo: 'bg-warning-100', circle: 'bg-warning-500', icon: 'text-typography-0' },
  danger: { halo: 'bg-error-50', circle: 'bg-error-500', icon: 'text-typography-0' },
};

/**
 * Diálogo único da app: fundo escuro a 50 %, cartão branco centrado (máx. 340)
 * com animação, ícone num círculo com halo da cor do tom, título, mensagem, botão
 * principal a toda a largura e ação secundária em link. O tamanho é sempre o
 * mesmo, com os botões no fundo. Se não couber no ecrã
 * (letra grande, teclado aberto), o conteúdo faz scroll e os botões ficam fixos.
 *
 * Para mensagens e confirmações usa a API imperativa `dialog.*` (./index.ts),
 * que desenha este componente no `DialogHost`. Formulários não vão em diálogos: são
 * ecrãs (`FormScreen`).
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
  detail,
  children,
  primary,
  secondary,
  animationKey,
}: AppDialogProps) {
  const insets = useSafeAreaInsets();
  // Largura em pontos, e filhos com `self-stretch` em vez de `w-full`: no iOS,
  // as percentagens encadeadas dentro do cartão davam larguras erradas e
  // desalinhavam o texto dos botões.
  const cardWidth = Math.min(MAX_WIDTH, useWindowDimensions().width - SIDE_MARGIN * 2);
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
        <View
          style={[
            styles.center,
            { paddingTop: insets.top + MARGIN, paddingBottom: insets.bottom + MARGIN },
          ]}
        >
          {/* Tocar fora fecha, como "Cancelar". */}
          <Pressable
            onPress={onRequestClose}
            accessibilityLabel={t('Fechar')}
            style={StyleSheet.absoluteFill}
            className="bg-black/50"
          />

          <Animated.View style={[styles.cardWrap, { width: cardWidth }, cardStyle]}>
            <View
              style={[SHADOW.soft2, styles.card]}
              className="bg-background-0 gap-4 rounded-3xl px-6 pt-6 pb-6"
            >
              <ScrollView
                style={styles.scroll}
                contentContainerStyle={styles.scrollContent}
                bounces={false}
                keyboardShouldPersistTaps="handled"
              >
                <VStack className="items-center gap-4">
                  {busy ? (
                    <Box className="bg-primary-50 h-16 w-16 items-center justify-center rounded-full">
                      <Spinner size="large" color="#E30A14" />
                    </Box>
                  ) : icon ? (
                    <Animated.View style={checkStyle}>
                      <View
                        className={cn(
                          'h-16 w-16 items-center justify-center rounded-full',
                          iconStyle.halo,
                        )}
                      >
                        <View
                          className={cn(
                            'h-12 w-12 items-center justify-center rounded-full',
                            iconStyle.circle,
                          )}
                        >
                          <Icon as={icon} size="lg" className={iconStyle.icon} />
                        </View>
                      </View>
                    </Animated.View>
                  ) : null}

                  <VStack className="gap-2 self-stretch">
                    <Text
                      bold
                      size="xl"
                      maxFontSizeMultiplier={TEXT_SCALE.nav}
                      className="text-typography-900 text-center"
                    >
                      {title}
                    </Text>
                    {message ? (
                      <Text className="text-typography-500 text-center">{message}</Text>
                    ) : null}
                  </VStack>

                  {detail ? (
                    <HStack className="bg-background-100 items-center justify-center gap-2 self-stretch rounded-xl px-4 py-3">
                      {detail.icon ? (
                        <Icon as={detail.icon} size="sm" className="text-typography-500" />
                      ) : null}
                      <Text
                        numberOfLines={1}
                        ellipsizeMode="middle"
                        className="text-typography-700 font-body-medium shrink"
                      >
                        {detail.text}
                      </Text>
                    </HStack>
                  ) : null}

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
                </VStack>
              </ScrollView>

              {primary || secondary ? (
                <VStack className="gap-1 self-stretch">
                  {primary ? (
                    <DialogButton
                      label={primary.label}
                      onPress={primary.onPress}
                      action={primary.action ?? 'primary'}
                      disabled={primary.disabled}
                      loading={primary.loading}
                    />
                  ) : null}
                  {secondary ? (
                    <Pressable
                      onPress={secondary.onPress}
                      disabled={secondary.disabled}
                      accessibilityRole="button"
                      className="items-center justify-center self-stretch py-3"
                    >
                      <Text className="text-primary-600 font-body-medium text-center">
                        {secondary.label}
                      </Text>
                    </Pressable>
                  ) : null}
                </VStack>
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
  cardWrap: { flexShrink: 1 },
  card: { flexShrink: 1, minHeight: CARD_HEIGHT },
  // Ocupa o espaço livre: os botões ficam sempre no fundo do cartão.
  scroll: { flexGrow: 1, flexShrink: 1 },
  // Folga para o "pop" do ícone não ser cortado em cima pelo ScrollView.
  scrollContent: { paddingTop: 8 },
});
