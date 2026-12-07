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
import { useEffect } from 'react';
import { GestureHandlerRootView } from 'react-native-gesture-handler';
import { AnimatedSplashOverlay } from '@/components/animated-icon';
import { DialogHost } from '@/components/dialog';
import { NetworkBanner } from '@/components/feedback/NetworkBanner';
import { LoginSheetHost } from '@/components/sheet';
import { GluestackUIProvider } from '@/components/ui/gluestack-ui-provider';
import { useAuthUser } from '@/features/auth/hooks';
import { useAuthStore } from '@/features/auth/store';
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

// Tema claro do React Navigation com as cores dos nossos tokens (fundo claro
// do Figma #F0F4F7, texto slate-900, primária vermelha #E30A14).
const lightTheme = {
  ...DefaultTheme,
  colors: {
    ...DefaultTheme.colors,
    primary: '#E30A14',
    background: '#F0F4F7',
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
  useNotificationObserver();

  // Perfil "completo" = existe o documento users/{uid} e onboardingCompleted.
  const profileComplete = !!user && profile?.onboardingCompleted === true;
  const waitingProfile = !!user && profileLoading;

  // O splash só termina quando já se sabe a sessão E o perfil (sem piscar).
  const ready = fontsLoaded && !authLoading && !waitingProfile;

  return (
    <>
      <AnimatedSplashOverlay ready={ready} />
      {ready && (
        <Stack screenOptions={{ headerShown: false }}>
          {/* Visitante: acessível sem sessão. Perfil incompleto: forçar account-type. */}
          <Stack.Protected guard={!user || profileComplete} redirectTo="/(auth)/account-type">
            <Stack.Screen name="(tabs)" />
            <Stack.Screen name="room/[id]" />
            <Stack.Screen name="search" />
          </Stack.Protected>

          {/* Exige sessão e perfil completo. */}
          <Stack.Protected
            guard={profileComplete}
            redirectTo={user ? '/(auth)/account-type' : '/(auth)/login'}
          >
            <Stack.Screen name="publish/index" />
            <Stack.Screen name="booking/[roomId]" />
            <Stack.Screen name="my-bookings" />
            <Stack.Screen name="profile/edit" />
            <Stack.Screen name="conversations/[id]" />
            <Stack.Screen name="requests/[id]" />
          </Stack.Protected>

          {/* Catálogo de diálogos/skeletons: só em desenvolvimento. */}
          <Stack.Protected guard={__DEV__}>
            <Stack.Screen name="dev/dialogs" />
          </Stack.Protected>

          {/* Login/registo/account-type abrem por cima, como modal. */}
          <Stack.Screen name="(auth)" options={{ presentation: 'modal' }} />
        </Stack>
      )}
      <AuthFlowHandler />
    </>
  );
}

/**
 * Retoma a ação pendente depois do login/registo e do account-type, e fecha o
 * modal de autenticação quando a sessão fica completa sem ação pendente.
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

  useEffect(() => {
    if (authLoading || (!!user && profileLoading)) return;
    if (!user || !profileComplete) return;

    if (pendingAction) {
      clearPendingAction();
      router.replace(pendingAction as Href);
      return;
    }

    // Sessão completa, sem ação pendente e ainda dentro do modal de auth.
    if (inAuth) {
      router.replace('/');
    }
  }, [
    authLoading,
    profileLoading,
    user,
    profileComplete,
    pendingAction,
    inAuth,
    clearPendingAction,
    router,
  ]);

  return null;
}
