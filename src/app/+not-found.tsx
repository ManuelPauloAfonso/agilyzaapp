import { useRouter } from 'expo-router';
import { SearchX } from 'lucide-react-native';
import { Box } from '@/components/ui/box';
import { Button, ButtonText } from '@/components/ui/button';
import { Icon } from '@/components/ui/icon';
import { Text } from '@/components/ui/text';
import { t } from '@/i18n';

/** Link inválido ou antigo (ex.: https://agilyza.pt/app/… de um quarto apagado). */
export default function NotFoundScreen() {
  const router = useRouter();
  return (
    <Box className="bg-background-0 flex-1 items-center justify-center gap-3 px-8">
      <Box className="bg-primary-50 h-14 w-14 items-center justify-center rounded-full">
        <Icon as={SearchX} size="xl" className="text-primary-600" />
      </Box>
      <Text bold size="lg" className="text-typography-900 text-center">
        {t('Página não encontrada')}
      </Text>
      <Text size="sm" className="text-typography-500 text-center">
        {t('Este link já não existe ou está incorreto.')}
      </Text>
      <Button onPress={() => router.replace('/')} className="mt-2 h-12 rounded-2xl px-6">
        <ButtonText>{t('Voltar ao início')}</ButtonText>
      </Button>
    </Box>
  );
}
