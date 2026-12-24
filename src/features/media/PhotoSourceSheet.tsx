import { Camera, Images } from 'lucide-react-native';
import type React from 'react';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import {
  Actionsheet,
  ActionsheetBackdrop,
  ActionsheetContent,
  ActionsheetDragIndicator,
  ActionsheetDragIndicatorWrapper,
} from '@/components/ui/actionsheet';
import { Icon } from '@/components/ui/icon';
import { Pressable } from '@/components/ui/pressable';
import { Text } from '@/components/ui/text';
import { VStack } from '@/components/ui/vstack';
import { t } from '@/i18n';
import { waitForModalClose } from '@/lib/modal';

import type { PhotoSource } from './pick-images';

function Row({
  icon,
  label,
  onPress,
}: {
  icon: React.ElementType;
  label: string;
  onPress: () => void;
}) {
  return (
    <Pressable onPress={onPress} className="flex-row items-center gap-3 rounded-xl px-4 py-4">
      <Icon as={icon} size="md" className="text-typography-700" />
      <Text className="text-typography-900">{label}</Text>
    </Pressable>
  );
}

/**
 * "Tirar foto" ou "Escolher da galeria" (como as ações de "Os meus quartos").
 * `onPick` corre depois de a folha desaparecer: abrir a câmara ou a galeria
 * com a folha ainda a fechar fecha a app no iOS.
 */
export function PhotoSourceSheet({
  isOpen,
  onClose,
  onPick,
  title,
}: {
  isOpen: boolean;
  onClose: () => void;
  onPick: (source: PhotoSource) => void;
  title: string;
}) {
  const insets = useSafeAreaInsets();

  const choose = async (source: PhotoSource) => {
    onClose();
    await waitForModalClose();
    onPick(source);
  };

  return (
    <Actionsheet isOpen={isOpen} onClose={onClose} closeOnOverlayClick>
      <ActionsheetBackdrop />
      <ActionsheetContent>
        <ActionsheetDragIndicatorWrapper>
          <ActionsheetDragIndicator />
        </ActionsheetDragIndicatorWrapper>
        <VStack className="w-full px-2" style={{ paddingBottom: insets.bottom + 8 }}>
          <Text bold size="lg" className="text-typography-900 px-4 pt-2 pb-1">
            {title}
          </Text>
          <Row icon={Camera} label={t('Tirar foto')} onPress={() => void choose('camera')} />
          <Row
            icon={Images}
            label={t('Escolher da galeria')}
            onPress={() => void choose('library')}
          />
        </VStack>
      </ActionsheetContent>
    </Actionsheet>
  );
}
