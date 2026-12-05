import { Toast, ToastDescription, ToastTitle, useToast } from '@/components/ui/toast';

/**
 * Toast leve (sem botões, 2,5 s) para confirmações pequenas: "Guardado",
 * "Removido dos guardados", "Perfil atualizado". Para erros e decisões usa
 * `dialog.*`.
 */
export function useFeedbackToast() {
  const toast = useToast();

  const show = (action: 'success' | 'info', title: string, description?: string) => {
    toast.show({
      placement: 'top',
      duration: 2500,
      render: ({ id }) => (
        <Toast nativeID={id} action={action} variant="solid">
          <ToastTitle>{title}</ToastTitle>
          {description ? <ToastDescription>{description}</ToastDescription> : null}
        </Toast>
      ),
    });
  };

  return {
    success: (title: string, description?: string) => show('success', title, description),
    info: (title: string, description?: string) => show('info', title, description),
  };
}
