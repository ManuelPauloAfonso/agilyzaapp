import { cn } from '@gluestack-ui/nativewind-utils/cn';
import Constants from 'expo-constants';
import { Image } from 'expo-image';
import { type Href, useRouter } from 'expo-router';
import {
  Ban,
  ChevronRight,
  Cookie,
  FileText,
  LogOut,
  Mail,
  Pencil,
  ScrollText,
  ShieldCheck,
  Trash2,
  User,
  UserRoundCheck,
} from 'lucide-react-native';
import type React from 'react';
import { useState } from 'react';
import { Linking, ScrollView } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { dialog } from '@/components/dialog';
import { ProfileSkeleton } from '@/components/feedback/skeletons';
import { useFeedbackToast } from '@/components/feedback/useFeedbackToast';
import { TAB_BAR_HEIGHT } from '@/components/navigation/TabBar';
import { Box } from '@/components/ui/box';
import { Button, ButtonText } from '@/components/ui/button';
import { HStack } from '@/components/ui/hstack';
import { Icon } from '@/components/ui/icon';
import { Pressable } from '@/components/ui/pressable';
import { Text } from '@/components/ui/text';
import { VStack } from '@/components/ui/vstack';
import { useAuthUser, useSignOut } from '@/features/auth/hooks';
import { useNotificationPrefs } from '@/features/notifications/hooks';
import { DeleteAccountDialog } from '@/features/safety/components/DeleteAccountDialog';
import { useBlockedUsers, useUnblockUser } from '@/features/safety/hooks';
import type { BlockedUser } from '@/features/safety/schemas';
import { avatarUrl } from '@/features/users/avatar-url';
import { useMyProfile } from '@/features/users/hooks';
import { CONTACT_EMAIL, openLegal } from '@/lib/legal';
import { SHADOW } from '@/lib/shadows';

function Section({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <VStack className="gap-2">
      <Text size="sm" className="text-typography-400 font-body-medium">
        {title}
      </Text>
      <VStack className="gap-2">{children}</VStack>
    </VStack>
  );
}

function MenuRow({
  icon,
  label,
  onPress,
  destructive,
}: {
  icon: React.ElementType;
  label: string;
  onPress: () => void;
  destructive?: boolean;
}) {
  return (
    <Pressable
      onPress={onPress}
      className="border-outline-100 bg-background-0 flex-row items-center justify-between rounded-2xl border px-4 py-4"
    >
      <HStack className="items-center gap-3">
        <Icon as={icon} size="md" className={destructive ? 'text-error-600' : 'text-primary-600'} />
        <Text className={destructive ? 'text-error-600 font-body-medium' : 'text-typography-700'}>
          {label}
        </Text>
      </HStack>
      <Icon as={ChevronRight} size="sm" className="text-typography-400" />
    </Pressable>
  );
}

function Toggle({
  value,
  onChange,
  disabled,
}: {
  value: boolean;
  onChange: (v: boolean) => void;
  disabled?: boolean;
}) {
  return (
    <Pressable
      onPress={() => {
        if (!disabled) onChange(!value);
      }}
      className={cn(
        'h-7 w-12 flex-row items-center rounded-full px-0.5',
        value ? 'bg-primary-500 justify-end' : 'bg-background-300 justify-start',
        disabled && 'opacity-50',
      )}
    >
      <Box style={SHADOW.soft1} className="bg-background-0 h-6 w-6 rounded-full" />
    </Pressable>
  );
}

function ToggleRow({
  label,
  description,
  value,
  onChange,
  disabled,
}: {
  label: string;
  description?: string;
  value: boolean;
  onChange: (v: boolean) => void;
  disabled?: boolean;
}) {
  return (
    <HStack className="border-outline-100 bg-background-0 items-center justify-between rounded-2xl border px-4 py-4">
      <VStack className="flex-1 gap-0.5 pr-4">
        <Text className="text-typography-700">{label}</Text>
        {description ? (
          <Text size="xs" className="text-typography-400">
            {description}
          </Text>
        ) : null}
      </VStack>
      <Toggle value={value} onChange={onChange} disabled={disabled} />
    </HStack>
  );
}

export default function ProfileScreen() {
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const toast = useFeedbackToast();
  const { user } = useAuthUser();
  const { data: profile } = useMyProfile();
  const signOut = useSignOut();
  const { data: blocked = [] } = useBlockedUsers();
  const unblock = useUnblockUser();
  const { prefs, isPending: prefsPending, setPrefs } = useNotificationPrefs();
  const [deleteOpen, setDeleteOpen] = useState(false);

  const name = profile?.name ?? user?.displayName ?? '';
  const email = user?.email ?? profile?.email ?? '';
  const photoURL = avatarUrl(profile?.photo, profile?.photoURL ?? user?.photoURL) ?? '';
  const version = Constants.expoConfig?.version ?? '1.0.0';

  const accountLabel =
    profile?.accountType === 'landlord'
      ? `Senhorio · ${profile.landlordType === 'property_manager' ? 'Gestor de imóveis' : 'Em nome individual'}`
      : profile?.accountType === 'student'
        ? `Estudante · ${profile.studentType === 'international' ? 'Internacional' : 'Nacional'}`
        : '';

  const handleSignOut = async () => {
    const ok = await dialog.confirm({
      icon: LogOut,
      title: 'Terminar sessão?',
      message: 'Para ver mensagens e propostas, terá de voltar a entrar.',
      confirmLabel: 'Terminar sessão',
      destructive: true,
    });
    if (!ok.ok) return;
    signOut.mutate(undefined, {
      onError: (error) =>
        void dialog.fromError(error, { title: 'Não foi possível terminar a sessão' }),
    });
  };

  const handleContact = () => {
    Linking.openURL(`mailto:${CONTACT_EMAIL}`).catch(
      () =>
        void dialog.info({
          icon: Mail,
          title: 'Contacto',
          message: `Escreva-nos para ${CONTACT_EMAIL}.`,
        }),
    );
  };

  const handleUnblock = async (u: BlockedUser) => {
    const r = await dialog.confirm({
      icon: UserRoundCheck,
      title: 'Desbloquear utilizador?',
      message: `Voltará a ver os quartos e mensagens de ${u.name}.`,
      confirmLabel: 'Desbloquear',
    });
    if (!r.ok) return;
    unblock.mutate(u.blockedUid, {
      onSuccess: () => toast.success('Utilizador desbloqueado'),
      onError: (error) => void dialog.fromError(error, { title: 'Não foi possível desbloquear' }),
    });
  };

  if (user && !profile) {
    return (
      <Box className="flex-1" style={{ paddingTop: insets.top }}>
        <VStack className="gap-8 px-6 pt-3">
          <Text size="2xl" bold className="text-typography-900">
            Perfil
          </Text>
          <ProfileSkeleton />
        </VStack>
      </Box>
    );
  }

  return (
    <Box className="flex-1" style={{ paddingTop: insets.top }}>
      {/* Título fixo, como nos outros separadores. */}
      <Text size="2xl" bold className="text-typography-900 px-6 pt-3 pb-2">
        Perfil
      </Text>
      <ScrollView
        contentContainerStyle={{ paddingBottom: TAB_BAR_HEIGHT + insets.bottom + 16 }}
        showsVerticalScrollIndicator={false}
      >
        <VStack className="gap-8 px-6 pt-4">
          <VStack className="items-center gap-3">
            {photoURL ? (
              <Image
                source={{ uri: photoURL }}
                className="bg-primary-100 h-20 w-20 rounded-full"
                contentFit="cover"
              />
            ) : (
              <Box className="bg-primary-100 h-20 w-20 items-center justify-center rounded-full">
                <Icon as={User} size="xl" className="text-primary-600" />
              </Box>
            )}
            <Text bold size="xl" className="text-typography-900">
              {name}
            </Text>
            <Text size="sm" className="text-typography-500">
              {email}
            </Text>
            {accountLabel ? (
              <Box className="bg-primary-50 rounded-full px-4 py-1">
                <Text size="sm" className="text-primary-600 font-body-medium">
                  {accountLabel}
                </Text>
              </Box>
            ) : null}
          </VStack>

          <MenuRow
            icon={Pencil}
            label="Editar perfil"
            onPress={() => router.push('/profile/edit')}
          />

          <MenuRow
            icon={FileText}
            label="Propostas de reserva"
            onPress={() => router.push('/my-bookings')}
          />

          <Section title="Notificações">
            <ToggleRow
              label="Mensagens"
              description="Avisos de novas mensagens"
              value={prefs.messages}
              onChange={(v) => setPrefs({ ...prefs, messages: v })}
              disabled={prefsPending}
            />
            <ToggleRow
              label="Propostas"
              description="Avisos de propostas novas, decisões e visitas"
              value={prefs.bookings}
              onChange={(v) => setPrefs({ ...prefs, bookings: v })}
              disabled={prefsPending}
            />
          </Section>

          <Section title="Conta">
            <VStack className="gap-2">
              {blocked.length > 0 ? (
                <VStack className="border-outline-100 bg-background-0 rounded-2xl border p-3">
                  <HStack className="items-center gap-2 px-1 pb-2">
                    <Icon as={Ban} size="sm" className="text-typography-500" />
                    <Text size="sm" className="text-typography-500 font-body-medium">
                      Utilizadores bloqueados
                    </Text>
                  </HStack>
                  {blocked.map((u) => (
                    <HStack key={u.blockedUid} className="items-center justify-between px-1 py-2">
                      <HStack className="items-center gap-3">
                        {u.photoURL ? (
                          <Image
                            source={{ uri: u.photoURL }}
                            className="bg-primary-100 h-9 w-9 rounded-full"
                            contentFit="cover"
                          />
                        ) : (
                          <Box className="bg-primary-100 h-9 w-9 items-center justify-center rounded-full">
                            <Icon as={User} size="sm" className="text-primary-600" />
                          </Box>
                        )}
                        <Text className="text-typography-700">{u.name}</Text>
                      </HStack>
                      <Pressable onPress={() => handleUnblock(u)}>
                        <Text size="sm" className="text-primary-600 font-body-medium">
                          Desbloquear
                        </Text>
                      </Pressable>
                    </HStack>
                  ))}
                </VStack>
              ) : null}

              <MenuRow
                icon={Trash2}
                label="Apagar conta"
                onPress={() => setDeleteOpen(true)}
                destructive
              />
            </VStack>
          </Section>

          <Section title="Sobre">
            <MenuRow
              icon={ScrollText}
              label="Termos de Uso"
              onPress={() => void openLegal('terms')}
            />
            <MenuRow
              icon={ShieldCheck}
              label="Política de Privacidade"
              onPress={() => void openLegal('privacy')}
            />
            <MenuRow
              icon={Cookie}
              label="Política de Cookies"
              onPress={() => void openLegal('cookies')}
            />
            <MenuRow icon={Mail} label="Contacto" onPress={handleContact} />
            <Text size="xs" className="text-typography-400 pt-1">
              Versão {version}
            </Text>
            {__DEV__ ? (
              <Pressable onPress={() => router.push('/dev/dialogs' as Href)} className="py-1">
                <Text size="xs" className="text-primary-600 font-body-medium">
                  Dev · diálogos e skeletons
                </Text>
              </Pressable>
            ) : null}
          </Section>

          <Button
            onPress={handleSignOut}
            action="negative"
            variant="outline"
            disabled={signOut.isPending}
            className="h-14 rounded-2xl"
          >
            <ButtonText>Terminar sessão</ButtonText>
          </Button>
        </VStack>
      </ScrollView>

      <DeleteAccountDialog open={deleteOpen} onClose={() => setDeleteOpen(false)} />
    </Box>
  );
}
