import '@/global.css';
import '@/lib/nativewind-interop';

import {
  Outfit_400Regular,
  Outfit_500Medium,
  Outfit_600SemiBold,
  Outfit_700Bold,
  useFonts,
} from '@expo-google-fonts/outfit';
import { defaultShouldDehydrateQuery } from '@tanstack/react-query';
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
import { AnalyticsSetup } from '@/features/analytics/components/AnalyticsSetup';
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
        // Mudar o `buster` quando muda a forma dos dados guardados (4: perfis dos outros sem contactos).
        persistOptions={{
          persister,
          maxAge: PERSIST_MAX_AGE,
          buster: '4',
          dehydrateOptions: {
            shouldDehydrateQuery: (query) =>
              query.meta?.persist !== false && defaultShouldDehydrateQuery(query),
          },
        }}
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
  const { user, loading: authLoading, emailPending } = useAuthUser();
  const { data: profile, isPending: profileLoading, isPaused } = useMyProfile();

  // Sessão completa = email confirmado, documento users/{uid} e onboardingCompleted.
  const profileComplete = !!user && !emailPending && profile?.onboardingCompleted === true;
  // Sem rede (`isPaused`) não espera: a app abre com skeletons em vez de ficar presa.
  const waitingProfile = !!user && !emailPending && profileLoading && !isPaused;
  const blockedBy = useSessionBlock();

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
          {/* Visitante: acessível sem sessão. Com sessão por concluir (email por
              confirmar ou sem perfil), só se vê o ecrã que falta. */}
          <Stack.Protected guard={!blockedBy} redirectTo={blockedBy ?? undefined}>
            <Stack.Screen name="(tabs)" />
            <Stack.Screen name="room/[id]" />
            <Stack.Screen name="search" />
            <Stack.Screen name="map" />
          </Stack.Protected>

          {/* Links dos emails do Firebase (confirmar email, repor palavra-passe):
              sempre acessível, com ou sem sessão. */}
          <Stack.Screen name="email-action" />
          <Stack.Screen name="privacy-choices" />

          {/* Exige sessão, email confirmado e perfil completo. */}
          <Stack.Protected guard={profileComplete} redirectTo={blockedBy ?? '/(auth)/login'}>
            <Stack.Screen name="publish/index" />
            <Stack.Screen name="booking/[roomId]" />
            <Stack.Screen name="my-bookings" />
            <Stack.Screen name="match/index" />
            <Stack.Screen name="match/[roomId]" />
            <Stack.Screen name="profile/edit" />
            <Stack.Screen name="profile/[uid]" />
            <Stack.Screen name="conversations/[id]" />
            <Stack.Screen name="requests/[id]" />
            <Stack.Screen name="reservation/[id]" />
            <Stack.Screen name="notifications" />
            <Stack.Screen name="visit/[bookingId]" />
            <Stack.Screen name="report" />
            <Stack.Screen name="residents/[roomId]/index" />
            <Stack.Screen name="residents/[roomId]/add" />
            <Stack.Screen name="residents/[roomId]/edit" />
            <Stack.Screen name="my-home" />
            <Stack.Screen name="roommate-profile" />
            <Stack.Screen name="delete-account" />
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
      {ready ? <AnalyticsSetup /> : null}
    </>
  );
}

/**
 * Ecrã obrigatório antes de usar a app com sessão, ou `null`: confirmar o email
 * (conta com palavra-passe) e depois o account-type (sem `users/{uid}`, 1.º
 * login com Google/Apple).
 */
function useSessionBlock(): '/(auth)/verify-email' | '/(auth)/account-type' | null {
  const { user, emailPending } = useAuthUser();
  const { data: profile } = useMyProfile();
  const registering = useAuthStore((s) => s.registering);
  if (!user || registering) return null;
  if (emailPending) return '/(auth)/verify-email';
  return profile === null || profile?.onboardingCompleted === false ? '/(auth)/account-type' : null;
}

/**
 * Retoma a ação pendente depois do login/registo, da confirmação do email e do
 * account-type, e fecha o ecrã de autenticação quando a sessão fica completa sem
 * ação pendente. Com a sessão por concluir, leva ao ecrã que falta.
 */
function AuthFlowHandler() {
  const router = useRouter();
  const segments = useSegments();
  const { user, loading: authLoading, emailPending } = useAuthUser();
  const { data: profile, isPending: profileLoading } = useMyProfile();
  const pendingAction = useAuthStore((s) => s.pendingAction);
  const clearPendingAction = useAuthStore((s) => s.clearPendingAction);

  const profileComplete = !!user && !emailPending && profile?.onboardingCompleted === true;
  const inAuth = segments[0] === '(auth)';
  // O link do email aplica-se e sai sozinho (`email-action.tsx`): não interromper.
  const onEmailLink = segments[0] === 'email-action';
  const blockedBy = useSessionBlock();
  const onBlockScreen = inAuth && blockedBy === `/(auth)/${segments.at(1)}`;
  // Já saiu da autenticação, à espera de o ecrã mudar. Sem isto, limpar a ação
  // pendente voltava a correr o efeito e o "/" sobrepunha-se à ação retomada.
  const leaving = useRef(false);
  // O bloqueio tira os separadores do histórico: ao retomar, repõe-nos por baixo.
  const wasBlocked = useRef(false);

  useEffect(() => {
    if (!inAuth) leaving.current = false;
    if (authLoading || (!!user && !emailPending && profileLoading)) return;
    if (onEmailLink) return;
    if (blockedBy) {
      wasBlocked.current = true;
      if (!onBlockScreen) router.replace(blockedBy);
      return;
    }
    if (!user || !profileComplete) return;

    if (pendingAction) {
      leaving.current = inAuth;
      clearPendingAction();
      if (wasBlocked.current) {
        wasBlocked.current = false;
        router.dismissTo('/');
        router.push(pendingAction as Href);
        return;
      }
      // dismissTo: volta ao ecrã de onde veio, se ainda existir, sem o duplicar.
      router.dismissTo(pendingAction as Href);
      return;
    }

    // Sessão completa, sem ação pendente e ainda dentro da autenticação.
    wasBlocked.current = false;
    if (inAuth && !leaving.current) {
      leaving.current = true;
      router.dismissTo('/');
    }
  }, [
    authLoading,
    profileLoading,
    user,
    emailPending,
    profileComplete,
    pendingAction,
    inAuth,
    onEmailLink,
    blockedBy,
    onBlockScreen,
    clearPendingAction,
    router,
  ]);

  return null;
}
