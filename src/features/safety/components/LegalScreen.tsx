import { useRouter } from 'expo-router';
import { ChevronLeft, ExternalLink } from 'lucide-react-native';
import { useEffect } from 'react';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Box } from '@/components/ui/box';
import { Button, ButtonText } from '@/components/ui/button';
import { HStack } from '@/components/ui/hstack';
import { Icon } from '@/components/ui/icon';
import { Pressable } from '@/components/ui/pressable';
import { Text } from '@/components/ui/text';
import { VStack } from '@/components/ui/vstack';
import { t } from '@/i18n';
import { LEGAL_TITLES, type LegalKind, openLegal } from '@/lib/legal';

/**
 * Ecrã legal: abre o documento no navegador do sistema (expo-web-browser) e
 * mostra um estado de carregamento com botão para voltar a abrir (útil na web,
 * onde o popup pode ser bloqueado sem um gesto do utilizador).
 */
export function LegalScreen({ kind }: { kind: LegalKind }) {
  const router = useRouter();
  const insets = useSafeAreaInsets();

  useEffect(() => {
    void openLegal(kind);
  }, [kind]);

  return (
    <Box className="bg-background-0 flex-1">
      <HStack className="items-center gap-2 px-4 py-3" style={{ paddingTop: insets.top + 8 }}>
        <Pressable onPress={() => router.back()} className="-ml-2 p-2">
          <Icon as={ChevronLeft} size="xl" className="text-typography-700" />
        </Pressable>
        <Text className="text-typography-600 font-body-medium">{LEGAL_TITLES[kind]}</Text>
      </HStack>

      <VStack className="flex-1 items-center justify-center gap-4 px-8">
        <Icon as={ExternalLink} size="xl" className="text-primary-600" />
        <Text bold size="lg" className="text-typography-900 text-center">
          {t('A abrir no navegador...')}
        </Text>
        <Text size="sm" className="text-typography-500 text-center">
          {t('Se o navegador não abrir automaticamente, toque no botão abaixo.')}
        </Text>
        <Button onPress={() => void openLegal(kind)} className="mt-2 h-12 rounded-2xl px-6">
          <ButtonText>{t('Abrir no navegador')}</ButtonText>
        </Button>
      </VStack>
    </Box>
  );
}
