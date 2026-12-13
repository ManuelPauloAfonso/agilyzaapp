import { Redirect, useRouter } from 'expo-router';
import { ArrowLeft } from 'lucide-react-native';
import { useState } from 'react';
import { ScrollView } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { dialog } from '@/components/dialog';
import { AppImage } from '@/components/feedback/AppImage';
import {
  BookingCardSkeleton,
  ConversationRowSkeleton,
  MessageSkeleton,
  ProfileSkeleton,
  RecentRoomItemSkeleton,
  RoomCardSkeleton,
} from '@/components/feedback/skeletons';
import { useFeedbackToast } from '@/components/feedback/useFeedbackToast';
import { Box } from '@/components/ui/box';
import { Button, ButtonText } from '@/components/ui/button';
import { HStack } from '@/components/ui/hstack';
import { Icon } from '@/components/ui/icon';
import { Pressable } from '@/components/ui/pressable';
import { Text } from '@/components/ui/text';
import { VStack } from '@/components/ui/vstack';
import { OfflineError } from '@/lib/errors';

function DemoButton({ label, onPress }: { label: string; onPress: () => void }) {
  return (
    <Button onPress={onPress} action="secondary" variant="outline" className="h-12 rounded-2xl">
      <ButtonText>{label}</ButtonText>
    </Button>
  );
}

function Section({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <VStack className="gap-3">
      <Text bold size="lg" className="text-typography-900">
        {title}
      </Text>
      {children}
    </VStack>
  );
}

/** Catálogo de feedback ao utilizador (só em desenvolvimento). */
export default function DevDialogsScreen() {
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const toast = useFeedbackToast();
  const [result, setResult] = useState('—');

  if (!__DEV__) return <Redirect href="/" />;

  const runLoading = (withProgress: boolean) => {
    let progress = 0;
    let timer: ReturnType<typeof setInterval> | undefined;
    const loading = dialog.loading({
      title: withProgress ? 'A publicar quarto…' : 'A apagar conta…',
      message: withProgress ? 'A enviar fotos…' : 'Isto pode demorar alguns segundos.',
      progress: withProgress ? 0 : null,
      ...(withProgress
        ? {
            cancelLabel: 'Cancelar envio',
            onCancel: () => {
              if (timer) clearInterval(timer);
              setResult('loading: cancelado');
            },
          }
        : {}),
    });
    timer = setInterval(() => {
      progress += 0.1;
      if (withProgress) loading.update({ progress });
      if (progress >= 1) {
        if (timer) clearInterval(timer);
        loading.close();
        setResult('loading: concluído');
      }
    }, 300);
  };

  return (
    <Box className="bg-background-0 flex-1">
      <HStack className="items-center gap-2 px-4 py-3" style={{ paddingTop: insets.top + 8 }}>
        <Pressable onPress={() => router.back()} className="-ml-2 p-2">
          <Icon as={ArrowLeft} size="md" className="text-typography-700" />
        </Pressable>
        <Text className="text-typography-600 font-body-medium">Dev · Feedback</Text>
      </HStack>

      <ScrollView contentContainerStyle={{ paddingBottom: insets.bottom + 32 }}>
        <VStack className="gap-8 px-6 pt-4">
          <Text size="sm" className="text-typography-500">
            Último resultado: {result}
          </Text>

          <Section title="Diálogos">
            <DemoButton
              label="success"
              onPress={async () => {
                const ok = await dialog.success({
                  title: 'Pedido enviado',
                  message: 'O seu pedido foi enviado ao senhorio.',
                  primaryLabel: 'Ver as minhas reservas',
                  secondaryLabel: 'Voltar ao início',
                });
                setResult(`success: ${ok}`);
              }}
            />
            <DemoButton
              label="error"
              onPress={async () =>
                setResult(
                  `error: ${await dialog.error({ title: 'Não foi possível publicar', message: 'Ocorreu um erro. Tente de novo.' })}`,
                )
              }
            />
            <DemoButton
              label="warning"
              onPress={async () =>
                setResult(
                  `warning: ${await dialog.warning({ title: 'Email por verificar', message: 'Abra o link que lhe enviámos.', primaryLabel: 'Reenviar email', secondaryLabel: 'Agora não' })}`,
                )
              }
            />
            <DemoButton
              label="info"
              onPress={async () =>
                setResult(
                  `info: ${await dialog.info({ title: 'Inicia sessão para continuar', message: 'Para pedires reserva, precisas de ter conta.', primaryLabel: 'Entrar', secondaryLabel: 'Agora não' })}`,
                )
              }
            />
            <DemoButton
              label="confirm"
              onPress={async () => {
                const r = await dialog.confirm({
                  title: 'Aceitar pedido?',
                  message: 'Aceitar o pedido de Ana para Quarto em Arroios?',
                  confirmLabel: 'Aceitar',
                });
                setResult(`confirm: ${r.ok}`);
              }}
            />
            <DemoButton
              label="confirm (destrutivo)"
              onPress={async () => {
                const r = await dialog.confirm({
                  title: 'Apagar quarto?',
                  message: 'Esta ação é permanente e não pode ser revertida.',
                  confirmLabel: 'Apagar',
                  destructive: true,
                });
                setResult(`confirm destrutivo: ${r.ok}`);
              }}
            />
            <DemoButton
              label="confirm com campo"
              onPress={async () => {
                const r = await dialog.confirm({
                  title: 'Recusar pedido?',
                  confirmLabel: 'Recusar',
                  destructive: true,
                  input: { placeholder: 'Motivo da recusa (opcional)' },
                });
                setResult(`confirm campo: ${r.ok} "${r.text ?? ''}"`);
              }}
            />
            <DemoButton label="loading (indeterminado)" onPress={() => runLoading(false)} />
            <DemoButton label="loading (progresso + cancelar)" onPress={() => runLoading(true)} />
            <DemoButton
              label="sem ligação"
              onPress={() => void dialog.offline(() => setResult('offline: tentar de novo'))}
            />
            <DemoButton
              label="fromError (offline)"
              onPress={() => void dialog.fromError(new OfflineError(), { onRetry: () => {} })}
            />
            <DemoButton
              label="fila (3 seguidos)"
              onPress={() => {
                void dialog.info({ title: 'Primeiro' });
                void dialog.warning({ title: 'Segundo' });
                void dialog.success({ title: 'Terceiro' });
              }}
            />
          </Section>

          <Section title="Toasts leves">
            <DemoButton label="Guardado" onPress={() => toast.success('Guardado')} />
            <DemoButton
              label="Removido dos guardados"
              onPress={() => toast.success('Removido dos guardados')}
            />
            <DemoButton
              label="Perfil atualizado"
              onPress={() => toast.success('Perfil atualizado')}
            />
          </Section>

          <Section title="Imagens">
            <HStack className="gap-3">
              <Box className="h-24 flex-1 overflow-hidden rounded-2xl">
                <AppImage source="https://picsum.photos/400/300" />
              </Box>
              <Box className="h-24 flex-1 overflow-hidden rounded-2xl">
                <AppImage source="https://invalid.agyliza.test/broken.jpg" />
              </Box>
            </HStack>
          </Section>

          <Section title="Skeletons">
            <RoomCardSkeleton />
            <RecentRoomItemSkeleton />
            <BookingCardSkeleton />
            <ConversationRowSkeleton />
            <MessageSkeleton />
            <ProfileSkeleton />
          </Section>
        </VStack>
      </ScrollView>
    </Box>
  );
}
