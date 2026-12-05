import { Tabs } from 'expo-router';

import { TabBar } from '@/components/navigation/TabBar';
import { useAuthUser } from '@/features/auth/hooks';
import { useMyProfile } from '@/features/users/hooks';

export default function TabsLayout() {
  const { user } = useAuthUser();
  const { data: profile } = useMyProfile();

  const accountType = user ? (profile?.accountType ?? null) : null;
  const isLandlord = accountType === 'landlord';
  const isStudent = accountType === 'student';
  const isVisitor = !accountType;

  // `href: null` esconde o separador (fica acessível por URL mas não aparece na
  // barra). A ordem de declaração importa: para o senhorio, "my-rooms" deve ser
  // o primeiro visível (é para lá que o router redireciona ao entrar).
  return (
    <Tabs
      tabBar={(props) => <TabBar {...props} />}
      screenOptions={{ headerShown: false, tabBarHideOnKeyboard: true }}
    >
      <Tabs.Screen name="index" options={{ ...(isLandlord ? { href: null } : {}) }} />
      <Tabs.Screen name="my-rooms" options={{ ...(isLandlord ? {} : { href: null }) }} />
      <Tabs.Screen name="requests" options={{ ...(isLandlord ? {} : { href: null }) }} />
      <Tabs.Screen name="saved" options={{ ...(isStudent ? {} : { href: null }) }} />
      <Tabs.Screen name="messages" options={{ ...(isVisitor ? { href: null } : {}) }} />
      <Tabs.Screen name="profile" options={{ ...(isVisitor ? { href: null } : {}) }} />
    </Tabs>
  );
}
