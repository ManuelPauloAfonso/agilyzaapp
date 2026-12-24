import { useRouter } from 'expo-router';
import { ChevronLeft, CloudOff } from 'lucide-react-native';
import type { ReactNode } from 'react';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Box } from '@/components/ui/box';
import { HStack } from '@/components/ui/hstack';
import { Icon } from '@/components/ui/icon';
import { Pressable } from '@/components/ui/pressable';
import { Text } from '@/components/ui/text';
import { VStack } from '@/components/ui/vstack';
import { t } from '@/i18n';
import { restartFirestore } from '@/lib/firestore-connection';
import { SHADOW } from '@/lib/shadows';

/** O que o aviso precisa de um `useQuery`/`useInfiniteQuery`. */
export type LoadableQuery = {
  data: unknown;
  errorUpdateCount: number;
  fetchStatus: 'fetching' | 'paused' | 'idle';
  refetch: () => unknown;
};

/**
 * Aviso por cima dos skeletons quando o primeiro carregamento falhou. Os
 * skeletons ficam no ecrã e a app volta a tentar sozinha (`query-client.ts`).
 * Sem rede diz isso mesmo, sem botão: carrega quando a ligação voltar.
 */
export function LoadFailedNotice({
  queries,
  className = 'mx-6',
}: {
  queries: LoadableQuery[];
  className?: string;
}) {
  // `errorUpdateCount` e não `isError`: ao tentar de novo volta a "pendente" e o
  // aviso ficaria a piscar.
  const failed = queries.filter(
    (q) => q.data === undefined && (q.errorUpdateCount > 0 || q.fetchStatus === 'paused'),
  );
  if (failed.length === 0) return null;
  const offline = failed.some((q) => q.fetchStatus === 'paused');
  const retrying = failed.some((q) => q.fetchStatus === 'fetching');

  return (
    <HStack
      style={SHADOW.soft2}
      className={`bg-background-0 items-center gap-3 rounded-2xl px-4 py-3 ${className}`}
    >
      <Icon as={CloudOff} size="sm" className="text-typography-500" />
      <Text size="sm" className="text-typography-700 flex-1">
        {offline
          ? t('Sem ligação à internet')
          : retrying
            ? t('A tentar de novo…')
            : t('Não foi possível carregar')}
      </Text>
      {offline || retrying ? null : (
        <Pressable
          onPress={async () => {
            await restartFirestore();
            for (const q of failed) void q.refetch();
          }}
          accessibilityRole="button"
          className="-my-2 py-2"
        >
          <Text size="sm" className="text-primary-600 font-body-medium">
            {t('Tentar de novo')}
          </Text>
        </Pressable>
      )}
    </HStack>
  );
}

/**
 * Ecrã de detalhe a carregar: o skeleton (`children`) com o botão voltar e o
 * aviso por cima, para nunca ficar preso sem saída.
 */
export function DetailLoading({
  queries,
  children,
}: {
  queries: LoadableQuery[];
  children: ReactNode;
}) {
  const router = useRouter();
  const insets = useSafeAreaInsets();
  return (
    <Box className="bg-background-0 flex-1">
      {children}
      <VStack
        pointerEvents="box-none"
        className="absolute inset-x-0 top-0 gap-3 px-4"
        style={{ paddingTop: insets.top + 8 }}
      >
        <Pressable
          onPress={() => (router.canGoBack() ? router.back() : router.replace('/'))}
          accessibilityRole="button"
          accessibilityLabel={t('Voltar')}
          style={SHADOW.soft2}
          className="bg-background-0 self-start rounded-full p-3"
        >
          <Icon as={ChevronLeft} size="xl" className="text-typography-700" />
        </Pressable>
        <LoadFailedNotice queries={queries} className="" />
      </VStack>
    </Box>
  );
}
