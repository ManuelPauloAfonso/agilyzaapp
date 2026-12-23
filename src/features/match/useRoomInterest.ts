import { useRouter } from 'expo-router';
import { Heart, HeartOff, PartyPopper } from 'lucide-react-native';

import { dialog } from '@/components/dialog';
import { useFeedbackToast } from '@/components/feedback/useFeedbackToast';

import { useInviteStudent, useSetRoomInterest } from './hooks';

/** "É um match!": leva à conversa já aberta (o outro lado recebe a notificação). */
function useCelebrate() {
  const router = useRouter();
  return async (matchId: string, message: string) => {
    const open = await dialog.success({
      icon: PartyPopper,
      title: 'É um match!',
      message,
      primaryLabel: 'Abrir conversa',
      secondaryLabel: 'Agora não',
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
              'O senhorio também tem interesse em si. A conversa já está aberta.',
            );
          } else {
            toast.success('Interesse enviado');
          }
        },
        onError: (error) =>
          void dialog.fromError(error, {
            title: 'Não foi possível enviar o interesse',
            onRetry: send,
          }),
      },
    );

  const show = async () => {
    const r = await dialog.confirm({
      icon: Heart,
      title: 'Mostrar interesse?',
      message:
        'O senhorio vê o seu primeiro nome, a foto e a universidade. Se também tiver interesse, é um match e a conversa abre logo.',
      confirmLabel: 'Tenho interesse',
    });
    if (r.ok) send();
  };

  const withdraw = async (invited: boolean) => {
    const r = await dialog.confirm({
      icon: HeartOff,
      title: invited ? 'Recusar convite?' : 'Retirar interesse?',
      message: invited
        ? 'O senhorio não o volta a convidar para este quarto. Pode mudar de ideias mais tarde.'
        : 'O senhorio deixa de o ver na lista de interessados.',
      confirmLabel: invited ? 'Recusar convite' : 'Retirar interesse',
      destructive: true,
    });
    if (!r.ok) return;
    mutate(
      { roomId, interested: false },
      {
        onSuccess: () => toast.success(invited ? 'Convite recusado' : 'Interesse retirado'),
        onError: (error) =>
          void dialog.fromError(error, { title: 'Não foi possível guardar a resposta' }),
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
              'O estudante também tem interesse no quarto. A conversa já está aberta.',
            );
          } else {
            toast.success('Convite enviado');
          }
        },
        onError: (error) =>
          void dialog.fromError(error, {
            title: 'Não foi possível enviar o convite',
            onRetry: () => invite(studentId),
          }),
      },
    );

  return { invite, pendingId: isPending ? variables?.studentId : undefined };
}
