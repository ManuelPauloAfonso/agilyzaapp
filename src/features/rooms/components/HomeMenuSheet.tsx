import { type Href, useRouter } from 'expo-router';
import {
  Bookmark,
  Building2,
  FileText,
  HeartHandshake,
  Inbox,
  LogIn,
  LogOut,
  Mail,
  ScrollText,
  ShieldCheck,
  User,
  UserPlus,
} from 'lucide-react-native';
import type React from 'react';
import { Linking, ScrollView, useWindowDimensions } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { dialog } from '@/components/dialog';
import {
  Actionsheet,
  ActionsheetBackdrop,
  ActionsheetContent,
  ActionsheetDragIndicator,
  ActionsheetDragIndicatorWrapper,
} from '@/components/ui/actionsheet';
import { Icon } from '@/components/ui/icon';
import { Pressable } from '@/components/ui/pressable';
import { Text } from '@/components/ui/text';
import { VStack } from '@/components/ui/vstack';
import { useAuthUser, useSignOut } from '@/features/auth/hooks';
import { useMyProfile } from '@/features/users/hooks';
import { t } from '@/i18n';
import { CONTACT_EMAIL, openLegal } from '@/lib/legal';
import { afterModalClose } from '@/lib/modal';

type MenuItem = {
  key: string;
  label: string;
  icon: React.ElementType;
  destructive?: boolean;
  run: () => void;
};

function MenuRow({ item, onPress }: { item: MenuItem; onPress: () => void }) {
  return (
    <Pressable onPress={onPress} className="flex-row items-center gap-3 rounded-xl px-4 py-4">
      <Icon
        as={item.icon}
        size="md"
        className={item.destructive ? 'text-error-600' : 'text-typography-500'}
      />
      <Text
        className={item.destructive ? 'text-error-600 font-body-medium' : 'text-typography-700'}
      >
        {item.label}
      </Text>
    </Pressable>
  );
}

/** Menu ☰ da Home: atalhos por tipo de conta, documentos legais e sessão. */
export function HomeMenuSheet({ isOpen, onClose }: { isOpen: boolean; onClose: () => void }) {
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const { height } = useWindowDimensions();
  const { user } = useAuthUser();
  const { data: profile } = useMyProfile();
  const signOut = useSignOut();

  const accountType = user ? (profile?.accountType ?? null) : null;
  const go = (href: Href) => () => router.push(href);

  const handleSignOut = async () => {
    const r = await dialog.confirm({
      icon: LogOut,
      title: t('Terminar sessão?'),
      message: t('Para ver mensagens e propostas, terá de voltar a entrar.'),
      confirmLabel: t('Terminar sessão'),
      destructive: true,
    });
    if (!r.ok) return;
    signOut.mutate(undefined, {
      onError: (error) =>
        void dialog.fromError(error, { title: t('Não foi possível terminar a sessão') }),
    });
  };

  const handleContact = () => {
    Linking.openURL(`mailto:${CONTACT_EMAIL}`).catch(
      () =>
        void dialog.info({
          icon: Mail,
          title: t('Contacto'),
          message: t('Escreva-nos para {{CONTACT_EMAIL}}.', { CONTACT_EMAIL }),
        }),
    );
  };

  const items: MenuItem[] = [];
  if (user) {
    items.push({ key: 'profile', label: t('Perfil'), icon: User, run: go('/profile') });
    if (accountType === 'landlord') {
      items.push(
        { key: 'my-rooms', label: t('Os meus quartos'), icon: Building2, run: go('/my-rooms') },
        { key: 'requests', label: t('Propostas de reserva'), icon: Inbox, run: go('/requests') },
      );
    }
    if (accountType === 'student') {
      items.push(
        { key: 'match', label: 'Match', icon: HeartHandshake, run: go('/match') },
        {
          key: 'bookings',
          label: t('Propostas de reserva'),
          icon: FileText,
          run: go('/my-bookings'),
        },
        { key: 'saved', label: t('Guardados'), icon: Bookmark, run: go('/saved') },
      );
    }
  }
  items.push(
    {
      key: 'terms',
      label: t('Termos de Uso'),
      icon: ScrollText,
      run: () => void openLegal('terms'),
    },
    {
      key: 'privacy',
      label: t('Política de Privacidade'),
      icon: ShieldCheck,
      run: () => void openLegal('privacy'),
    },
    { key: 'contact', label: t('Contacto'), icon: Mail, run: handleContact },
  );
  if (user) {
    items.push({
      key: 'sign-out',
      label: t('Terminar sessão'),
      icon: LogOut,
      destructive: true,
      run: handleSignOut,
    });
  } else {
    items.push(
      { key: 'login', label: t('Entrar'), icon: LogIn, run: go('/login') },
      { key: 'register', label: t('Criar conta'), icon: UserPlus, run: go('/register') },
    );
  }

  const choose = (item: MenuItem) => {
    onClose();
    // A folha é um Modal: navegar enquanto desaparece fecha a app no iOS.
    afterModalClose(item.run);
  };

  return (
    <Actionsheet isOpen={isOpen} onClose={onClose} closeOnOverlayClick>
      <ActionsheetBackdrop />
      <ActionsheetContent>
        <ActionsheetDragIndicatorWrapper>
          <ActionsheetDragIndicator />
        </ActionsheetDragIndicatorWrapper>
        {/* Com letra grande o menu pode não caber: faz scroll em vez de cortar. */}
        <ScrollView style={{ maxHeight: height * 0.8 }} bounces={false}>
          <VStack className="w-full px-2" style={{ paddingBottom: insets.bottom + 8 }}>
            {items.map((item) => (
              <MenuRow key={item.key} item={item} onPress={() => choose(item)} />
            ))}
          </VStack>
        </ScrollView>
      </ActionsheetContent>
    </Actionsheet>
  );
}
