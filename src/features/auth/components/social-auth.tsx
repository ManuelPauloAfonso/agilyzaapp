import { dialog } from '@/components/dialog';
import { Box } from '@/components/ui/box';
import { HStack } from '@/components/ui/hstack';
import { Pressable } from '@/components/ui/pressable';
import { Spinner } from '@/components/ui/spinner';
import { Text } from '@/components/ui/text';
import { authErrorMessage } from '@/features/auth/errors';
import { useGoogleSignIn } from '@/features/auth/hooks';

import { AppleSignInButton } from './apple-sign-in-button';
import { GoogleLogo } from './social-logos';

export function SocialAuth() {
  const google = useGoogleSignIn();

  const handleGoogle = () => {
    google.mutate(undefined, {
      onError: (error) => {
        const message = authErrorMessage(error);
        // Fechar a janela do Google/Apple não é um erro: não mostra nada.
        if (message.endsWith('cancelado')) return;
        void dialog.error({ title: 'Erro ao iniciar sessão', message });
      },
    });
  };

  return (
    <>
      <HStack className="w-full items-center gap-5">
        <Box className="bg-outline-200 h-px flex-1" />
        <Text className="text-typography-500">Ou continue com</Text>
        <Box className="bg-outline-200 h-px flex-1" />
      </HStack>

      <Pressable
        onPress={handleGoogle}
        disabled={google.isPending}
        accessibilityRole="button"
        className="border-outline-200 bg-background-0 h-14 flex-row items-center justify-center gap-3 rounded-2xl border"
      >
        {google.isPending ? <Spinner size="small" /> : <GoogleLogo />}
        <Text className="text-typography-700 font-body-medium">Continuar com Google</Text>
      </Pressable>

      <AppleSignInButton />
    </>
  );
}
