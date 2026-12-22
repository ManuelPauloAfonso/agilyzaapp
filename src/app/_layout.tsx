import '@/global.css';
import '@/lib/nativewind-interop';

import {
  Outfit_400Regular,
  Outfit_500Medium,
  Outfit_600SemiBold,
  Outfit_700Bold,
  useFonts,
} from '@expo-google-fonts/outfit';
import { PersistQueryClientProvider } from '@tanstack/react-query-persist-client';
import { DefaultTheme, type Href, Stack, ThemeProvider, useRouter, useSegments } from 'expo-router';
import * as SplashScreen from 'expo-splash-screen';
import { StatusBar } from 'expo-status-bar';
import { colorScheme } from 'nativewind';
import { useEffect, useRef, useState } from 'react';
import { GestureHandlerRootView } from 'react-native-gesture-handler';
import { AnimatedSplashOverlay } from '@/components/animated-icon';
import { DialogHost } from '@/components/dialog';
import { NetworkBanner } from '@/components/feedback/NetworkBanner';
import { LoginSheetHost } from '@/components/sheet';
import { GluestackUIProvider } from '@/components/ui/gluestack-ui-provider';
import { useAuthUser } from '@/features/auth/hooks';
import { useAuthStore } from '@/features/auth/store';
import { useDeepLinkAuth } from '@/features/linking/useDeepLinkAuth';
import { NotificationBanner } from '@/features/notifications/components/NotificationBanner';
import { NotificationSetup } from '@/features/notifications/components/NotificationSetup';
import { useNotificationObserver } from '@/features/notifications/useNotificationObserver';
import { useMyProfile } from '@/features/users/hooks';
import { persister } from '@/lib/persister';
import { PERSIST_MAX_AGE, queryClient } from '@/lib/query-client';

SplashScreen.preventAutoHideAsync();

// Força sempre modo claro (no browser, impede que o tema escuro do sistema
// ative as variantes dark:). No nativo, o GluestackUIProvider trata disso.
if (typeof window !== 'undefined') {
  colorScheme.set('light');
}

// Tema claro do React Navigation com as cores dos nossos tokens (fundo branco
// background-0, como os ecrãs, texto slate-900, primária vermelha #E30A14).
const lightTheme = {
  ...DefaultTheme,
  colors: {
    ...DefaultTheme.colors,
    primary: '#E30A14',
    background: '#FFFFFF',
    card: '#FFFFFF',
    text: '#0F172A',
    border: '#E2E8F0',
    notification: '#E30A14',
  },
};

export default function RootLayout() {
  const [fontsLoaded] = useFonts({
    Outfit_400Regular,
    Outfit_500Medium,
    Outfit_600SemiBold,
    Outfit_700Bold,
  });

  return (
    <GestureHandlerRootView style={{ flex: 1 }}>
      <PersistQueryClientProvider
        client={queryClient}
        persistOptions={{ persister, maxAge: PERSIST_MAX_AGE }}
      >
        <ThemeProvider value={lightTheme}>
          <GluestackUIProvider mode="light">
            <AppNavigator fontsLoaded={fontsLoaded} />
            <NotificationSetup />
            {/* Texto escuro: a app é só em modo claro (o detalhe do quarto muda-o
                para claro sobre a foto). */}
            <StatusBar style="dark" />
            <DialogHost />
            <LoginSheetHost />
            <NotificationBanner />
            <NetworkBanner />
          </GluestackUIProvider>
        </ThemeProvider>
      </PersistQueryClientProvider>
    </GestureHandlerRootView>
  );
}

function AppNavigator({ fontsLoaded }: { fontsLoaded: boolean }) {
  const { user, loading: authLoading } = useAuthUser();
  const { data: profile, isPending: profileLoading } = useMyProfile();

  // Perfil "completo" = existe o documento users/{uid} e onboardingCompleted.
  const profileComplete = !!user && profile?.onboardingCompleted === true;
  const waitingProfile = !!user && profileLoading;
  const needsAccountType = useNeedsAccountType();

  // O splash só termina quando já se sabe a sessão E o perfil (sem piscar).
  // Depois de pronto fica pronto: desmontar o Stack quando a sessão começa a
  // meio (login/registo) destruía o ecrã aberto e escondia os erros.
  const loaded = fontsLoaded && !authLoading && !waitingProfile;
  const [ready, setReady] = useState(loaded);
  if (loaded && !ready) setReady(true);

  useNotificationObserver(ready && profileComplete);
  useDeepLinkAuth(ready, profileComplete);

  return (
    <>
      <AnimatedSplashOverlay ready={ready} />
      {ready && (
        <Stack screenOptions={{ headerShown: false }}>
          {/* Visitante: acessível sem sessão. Perfil incompleto: forçar account-type. */}
          <Stack.Protected guard={!needsAccountType} redirectTo="/(auth)/account-type">
            <Stack.Screen name="(tabs)" />
            <Stack.Screen name="room/[id]" />
            <Stack.Screen name="search" />
            <Stack.Screen name="map" />
          </Stack.Protected>

          {/* Links dos emails do Firebase (confirmar email, repor palavra-passe):
              sempre acessível, com ou sem sessão. */}
          <Stack.Screen name="email-action" />

          {/* Exige sessão e perfil completo. */}
          <Stack.Protected
            guard={profileComplete}
            redirectTo={needsAccountType ? '/(auth)/account-type' : '/(auth)/login'}
          >
            <Stack.Screen name="publish/index" />
            <Stack.Screen name="booking/[roomId]" />
            <Stack.Screen name="my-bookings" />
            <Stack.Screen name="profile/edit" />
            <Stack.Screen name="conversations/[id]" />
            <Stack.Screen name="requests/[id]" />
            <Stack.Screen name="reservation/[id]" />
            <Stack.Screen name="notifications" />
          </Stack.Protected>

          {/* Catálogo de diálogos/skeletons: só em desenvolvimento. */}
          <Stack.Protected guard={__DEV__}>
            <Stack.Screen name="dev/dialogs" />
          </Stack.Protected>

          {/* Sobe de baixo, mas não é `presentation: 'modal'`: no iOS um modal
              nativo aberto impede o DialogHost de mostrar os diálogos (erros de
              login e registo ficavam invisíveis). */}
          <Stack.Screen name="(auth)" options={{ animation: 'slide_from_bottom' }} />
        </Stack>
      )}
      <AuthFlowHandler />
    </>
  );
}

/** Sessão iniciada mas sem `users/{uid}` (1.º login com Google/Apple). */
function useNeedsAccountType(): boolean {
  const { user } = useAuthUser();
  const { data: profile } = useMyProfile();
  const registering = useAuthStore((s) => s.registering);
  if (!user || registering) return false;
  return profile === null || profile?.onboardingCompleted === false;
}

/**
 * Retoma a ação pendente depois do login/registo e do account-type, e fecha o
 * ecrã de autenticação quando a sessão fica completa sem ação pendente. Sem
 * perfil, leva ao account-type.
 */
function AuthFlowHandler() {
  const router = useRouter();
  const segments = useSegments();
  const { user, loading: authLoading } = useAuthUser();
  const { data: profile, isPending: profileLoading } = useMyProfile();
  const pendingAction = useAuthStore((s) => s.pendingAction);
  const clearPendingAction = useAuthStore((s) => s.clearPendingAction);

  const profileComplete = !!user && profile?.onboardingCompleted === true;
  const inAuth = segments[0] === '(auth)';
  const onAccountType = inAuth && segments.at(1) === 'account-type';
  const needsAccountType = useNeedsAccountType();
  // Já saiu da autenticação, à espera de o ecrã mudar. Sem isto, limpar a ação
  // pendente voltava a correr o efeito e o "/" sobrepunha-se à ação retomada.
  const leaving = useRef(false);

  useEffect(() => {
    if (!inAuth) leaving.current = false;
    if (authLoading || (!!user && profileLoading)) return;
    if (needsAccountType) {
      if (!onAccountType) router.replace('/(auth)/account-type');
      return;
    }
    if (!user || !profileComplete) return;

    if (pendingAction) {
      leaving.current = inAuth;
      clearPendingAction();
      // dismissTo: volta ao ecrã de onde veio, se ainda existir, sem o duplicar.
      router.dismissTo(pendingAction as Href);
      return;
    }

    // Sessão completa, sem ação pendente e ainda dentro da autenticação.
    if (inAuth && !leaving.current) {
      leaving.current = true;
      router.dismissTo('/');
    }
  }, [
    authLoading,
    profileLoading,
    user,
    profileComplete,
    pendingAction,
    inAuth,
    onAccountType,
    needsAccountType,
    clearPendingAction,
    router,
  ]);

  return null;
}
