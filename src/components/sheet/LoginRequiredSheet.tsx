import { LogIn } from 'lucide-react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Box } from '@/components/ui/box';
import { Button, ButtonText } from '@/components/ui/button';
import { Icon } from '@/components/ui/icon';
import { Pressable } from '@/components/ui/pressable';
import { Text } from '@/components/ui/text';
import { VStack } from '@/components/ui/vstack';

import { BottomSheet } from './BottomSheet';

/**
 * Folha "Inicie sessão para continuar" (modo convidado): motivo + "Entrar" +
 * "Agora não". Reutilizada pelo `useRequireAuth` (favorito, FAB do quarto, ...).
 */
export function LoginRequiredSheet({
  visible,
  reason,
  onEnter,
  onDismiss,
}: {
  visible: boolean;
  reason: string;
  onEnter: () => void;
  onDismiss: () => void;
}) {
  const insets = useSafeAreaInsets();

  return (
    <BottomSheet visible={visible} onClose={(result) => (result ? onEnter() : onDismiss())}>
      {(requestClose) => (
        <VStack
          className="items-center gap-5 px-6 pt-3"
          style={{ paddingBottom: insets.bottom + 16 }}
        >
          <Box className="bg-background-200 h-1 w-14 rounded-full" />

          <Box className="bg-primary-50 h-14 w-14 items-center justify-center rounded-full">
            <Icon as={LogIn} size="xl" className="text-primary-600" />
          </Box>

          <VStack className="items-center gap-1">
            <Text bold size="2xl" className="text-typography-900 text-center">
              Inicie sessão para continuar
            </Text>
            <Text className="text-typography-500 text-center">{reason}</Text>
          </VStack>

          <Button onPress={() => requestClose(true)} className="h-14 w-full rounded-2xl">
            <ButtonText>Entrar</ButtonText>
          </Button>

          <Pressable onPress={() => requestClose(false)} className="py-1">
            <Text className="text-primary-600 font-body-medium">Agora não</Text>
          </Pressable>
        </VStack>
      )}
    </BottomSheet>
  );
}
