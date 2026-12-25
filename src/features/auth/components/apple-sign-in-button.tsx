import { useMutation } from '@tanstack/react-query';
import * as AppleAuthentication from 'expo-apple-authentication';
import { useEffect, useState } from 'react';
import { Box } from '@/components/ui/box';
import { Spinner } from '@/components/ui/spinner';
import { tracked } from '@/features/analytics/track';
import { isAppleSignInAvailable, signInWithApple } from '@/features/auth/apple';
import { showAuthError } from '@/features/auth/auth-dialogs';
import { authErrorMessage } from '@/features/auth/errors';
import { t } from '@/i18n';

/**
 * Mesma altura (h-14) e raio (rounded-2xl) do botão "Continuar com Google". No
 * nativo o NativeWind usa 1rem = 14, por isso são 49 e 14 (e não 56 e 16).
 */
const BUTTON_HEIGHT = 49;
const BUTTON_RADIUS = 14;

/**
 * Botão oficial "Continuar com Apple" (preto). Só aparece no iOS quando o
 * Sign in with Apple está disponível; noutros casos não ocupa espaço.
 */
export function AppleSignInButton({ onSuccess }: { onSuccess?: () => void }) {
  const [available, setAvailable] = useState(false);
  const apple = useMutation({
    meta: tracked('login', () => ({ method: 'apple' })),
    mutationFn: signInWithApple,
  });

  useEffect(() => {
    let active = true;
    void isAppleSignInAvailable().then((ok) => {
      if (active) setAvailable(ok);
    });
    return () => {
      active = false;
    };
  }, []);

  if (!available) return null;

  const handlePress = () => {
    if (apple.isPending) return;
    apple.mutate(undefined, {
      onSuccess: () => onSuccess?.(),
      onError: (error) => {
        // Fechar a janela do Google/Apple não é um erro: não mostra nada.
        if (authErrorMessage(error).endsWith('cancelado')) return;
        void showAuthError(error, { title: t('Não foi possível entrar') });
      },
    });
  };

  return (
    <Box className="relative w-full">
      <AppleAuthentication.AppleAuthenticationButton
        buttonType={AppleAuthentication.AppleAuthenticationButtonType.CONTINUE}
        buttonStyle={AppleAuthentication.AppleAuthenticationButtonStyle.BLACK}
        cornerRadius={BUTTON_RADIUS}
        style={{ width: '100%', height: BUTTON_HEIGHT }}
        onPress={handlePress}
      />
      {apple.isPending ? (
        <Box className="bg-background-0/60 absolute inset-0 items-center justify-center rounded-2xl">
          <Spinner size="small" />
        </Box>
      ) : null}
    </Box>
  );
}
