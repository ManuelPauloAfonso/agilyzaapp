import { useRouter } from 'expo-router';
import { Heart, HeartOff, PartyPopper } from 'lucide-react-native';
import { dialog } from '@/components/dialog';
import { useFeedbackToast } from '@/components/feedback/useFeedbackToast';
import { t } from '@/i18n';

import { useInviteStudent, useSetRoomInterest } from './hooks';

/** "É um match!": leva à conversa já aberta (o outro lado recebe a notificação). */
function useCelebrate() {
  const router = useRouter();
  return async (matchId: string, message: string) => {
    const open = await dialog.success({
      icon: PartyPopper,
      title: t('É um match!'),
      message,
      primaryLabel: t('Abrir conversa'),
      secondaryLabel: t('Agora não'),
    });
    if (open) router.push(`/conversations/${matchId}`);
  };
}

/** Estudante: mostrar ou retirar o interesse num quarto. */
export function useRoomInterest(roomId: string, studentId: string | undefined) {
  const toast = useFeedbackToast();
  const celebrate = useCelebrate();
  const { mutate, isPending } = useSetRoomInterest();

  const send = () =>
    mutate(
      { roomId, interested: true },
      {
        onSuccess: (status) => {
          if (status === 'matched') {
            void celebrate(
              `${roomId}_${studentId}`,
              t('O senhorio também tem interesse em si. A conversa já está aberta.'),
            );
          } else {
            toast.success(t('Interesse enviado'));
          }
        },
        onError: (error) =>
          void dialog.fromError(error, {
            title: t('Não foi possível enviar o interesse'),
            onRetry: send,
          }),
      },
    );

  const show = async () => {
    const r = await dialog.confirm({
      icon: Heart,
      title: t('Mostrar interesse?'),
      message: t(
        'O senhorio vê o seu primeiro nome, a foto e a universidade. Se também tiver interesse, é um match e a conversa abre logo.',
      ),
      confirmLabel: t('Tenho interesse'),
    });
    if (r.ok) send();
  };

  const withdraw = async (invited: boolean) => {
    const r = await dialog.confirm({
      icon: HeartOff,
      title: invited ? t('Recusar convite?') : t('Retirar interesse?'),
      message: invited
        ? t('O senhorio não o volta a convidar para este quarto. Pode mudar de ideias mais tarde.')
        : t('O senhorio deixa de o ver na lista de interessados.'),
      confirmLabel: invited ? t('Recusar convite') : t('Retirar interesse'),
      destructive: true,
    });
    if (!r.ok) return;
    mutate(
      { roomId, interested: false },
      {
        onSuccess: () => toast.success(invited ? t('Convite recusado') : t('Interesse retirado')),
        onError: (error) =>
          void dialog.fromError(error, { title: t('Não foi possível guardar a resposta') }),
      },
    );
  };

  return { show, accept: send, withdraw, isPending };
}

/** Senhorio: convidar um estudante (ou aceitar o interesse dele). */
export function useInvite(roomId: string) {
  const toast = useFeedbackToast();
  const celebrate = useCelebrate();
  const { mutate, isPending, variables } = useInviteStudent();

  const invite = (studentId: string) =>
    mutate(
      { roomId, studentId },
      {
        onSuccess: (status) => {
          if (status === 'matched') {
            void celebrate(
              `${roomId}_${studentId}`,
              t('O estudante também tem interesse no quarto. A conversa já está aberta.'),
            );
          } else {
            toast.success(t('Convite enviado'));
          }
        },
        onError: (error) =>
          void dialog.fromError(error, {
            title: t('Não foi possível enviar o convite'),
            onRetry: () => invite(studentId),
          }),
      },
    );

  return { invite, pendingId: isPending ? variables?.studentId : undefined };
}
