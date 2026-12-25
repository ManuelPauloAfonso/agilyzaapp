import { X } from 'lucide-react-native';
import type React from 'react';
import { useWindowDimensions, View } from 'react-native';
import {
  Actionsheet,
  ActionsheetBackdrop,
  ActionsheetContent,
  ActionsheetDragIndicator,
  ActionsheetDragIndicatorWrapper,
} from '@/components/ui/actionsheet';
import { HStack } from '@/components/ui/hstack';
import { Icon } from '@/components/ui/icon';
import { Pressable } from '@/components/ui/pressable';
import { Text } from '@/components/ui/text';
import { VStack } from '@/components/ui/vstack';
import { t } from '@/i18n';

/** Altura de todas as folhas com listas: não muda com o conteúdo. */
const LIST_HEIGHT = 0.8;

/**
 * Folha de baixo única da app. `list` (listas e leitura) tem sempre a mesma
 * altura e o conteúdo faz scroll; `menu` é só para duas ou três opções.
 */
export function AppSheet({
  isOpen,
  onClose,
  title,
  subtitle,
  size = 'list',
  children,
}: {
  isOpen: boolean;
  onClose: () => void;
  title: string;
  subtitle?: string;
  size?: 'list' | 'menu';
  children: React.ReactNode;
}) {
  const { height } = useWindowDimensions();
  return (
    <Actionsheet isOpen={isOpen} onClose={onClose} closeOnOverlayClick>
      <ActionsheetBackdrop />
      <ActionsheetContent>
        <View style={size === 'list' ? { height: height * LIST_HEIGHT } : undefined}>
          <ActionsheetDragIndicatorWrapper className="mt-0 py-3">
            <ActionsheetDragIndicator />
          </ActionsheetDragIndicatorWrapper>
          <HStack className="items-start gap-2 px-6 pb-4">
            <VStack className="flex-1 gap-0.5">
              <Text bold size="xl" className="text-typography-900">
                {title}
              </Text>
              {subtitle ? (
                <Text size="sm" className="text-typography-500">
                  {subtitle}
                </Text>
              ) : null}
            </VStack>
            <Pressable
              onPress={onClose}
              accessibilityRole="button"
              accessibilityLabel={t('Fechar')}
              className="-mr-2 p-2"
            >
              <Icon as={X} size="lg" className="text-typography-700" />
            </Pressable>
          </HStack>
          {children}
        </View>
      </ActionsheetContent>
    </Actionsheet>
  );
}
