import Constants from 'expo-constants';
import { Image } from 'expo-image';
import { type Href, useRouter } from 'expo-router';
import {
  Ban,
  ChevronRight,
  Cookie,
  FileText,
  HeartHandshake,
  LogOut,
  Mail,
  Pencil,
  ScrollText,
  ShieldCheck,
  SlidersHorizontal,
  Trash2,
  User,
  UserRoundCheck,
} from 'lucide-react-native';
import type React from 'react';
import { useState } from 'react';
import { Linking, ScrollView } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { dialog } from '@/components/dialog';
import { LoadFailedNotice } from '@/components/feedback/LoadFailedNotice';
import { ProfileSkeleton } from '@/components/feedback/skeletons';
import { useFeedbackToast } from '@/components/feedback/useFeedbackToast';
import { TAB_BAR_HEIGHT } from '@/components/navigation/TabBar';
import { Box } from '@/components/ui/box';
import { Button, ButtonText } from '@/components/ui/button';
import { HStack } from '@/components/ui/hstack';
import { Icon } from '@/components/ui/icon';
import { Pressable } from '@/components/ui/pressable';
import { ToggleRow } from '@/components/ui/ToggleRow';
import { Text } from '@/components/ui/text';
import { VStack } from '@/components/ui/vstack';
import { useAuthUser, useSignOut } from '@/features/auth/hooks';
import { useNotificationPrefs } from '@/features/notifications/hooks';
import { DeleteAccountDialog } from '@/features/safety/components/DeleteAccountDialog';
import { useBlockedUsers, useUnblockUser } from '@/features/safety/hooks';
import type { BlockedUser } from '@/features/safety/schemas';
import { avatarUrl } from '@/features/users/avatar-url';
import { useMyProfile } from '@/features/users/hooks';
import { t } from '@/i18n';
import { CONTACT_EMAIL, openLegal } from '@/lib/legal';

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

export default function ProfileScreen() {
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const toast = useFeedbackToast();
  const { user } = useAuthUser();
  const profileQuery = useMyProfile();
  const { data: profile } = profileQuery;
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
      ? t('Senhorio · {{unit}}', {
          unit:
            profile.landlordType === 'property_manager'
              ? t('Gestor de imóveis')
              : t('Em nome individual'),
        })
      : profile?.accountType === 'student'
        ? t('Estudante · {{unit}}', {
            unit: profile.studentType === 'international' ? t('Internacional') : t('Nacional'),
          })
        : '';

  const handleSignOut = async () => {
    const ok = await dialog.confirm({
      icon: LogOut,
      title: t('Terminar sessão?'),
      message: t('Para ver mensagens e propostas, terá de voltar a entrar.'),
      confirmLabel: t('Terminar sessão'),
      destructive: true,
    });
    if (!ok.ok) return;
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

  const handleUnblock = async (u: BlockedUser) => {
    const r = await dialog.confirm({
      icon: UserRoundCheck,
      title: t('Desbloquear utilizador?'),
      message: t('Voltará a ver os quartos e mensagens de {{name}}.', { name: u.name }),
      confirmLabel: t('Desbloquear'),
    });
    if (!r.ok) return;
    unblock.mutate(u.blockedUid, {
      onSuccess: () => toast.success(t('Utilizador desbloqueado')),
      onError: (error) =>
        void dialog.fromError(error, { title: t('Não foi possível desbloquear') }),
    });
  };

  if (user && !profile) {
    return (
      <Box className="flex-1" style={{ paddingTop: insets.top }}>
        <VStack className="gap-8 px-6 pt-3">
          <Text size="2xl" bold className="text-typography-900">
            {t('Perfil')}
          </Text>
          <LoadFailedNotice queries={[profileQuery]} className="" />
          <ProfileSkeleton />
        </VStack>
      </Box>
    );
  }

  return (
    <Box className="flex-1" style={{ paddingTop: insets.top }}>
      {/* Título fixo, como nos outros separadores. */}
      <Text size="2xl" bold className="text-typography-900 px-6 pt-3 pb-2">
        {t('Perfil')}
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
            label={t('Editar perfil')}
            onPress={() => router.push('/profile/edit')}
          />

          <MenuRow
            icon={FileText}
            label={t('Propostas de reserva')}
            onPress={() => router.push('/my-bookings')}
          />

          {profile?.accountType === 'student' ? (
            <>
              <MenuRow icon={HeartHandshake} label="Match" onPress={() => router.push('/match')} />
              <MenuRow
                icon={SlidersHorizontal}
                label={t('O que procuro')}
                onPress={() => router.push('/preferences')}
              />
            </>
          ) : null}

          <Section title={t('Notificações')}>
            <ToggleRow
              label={t('Mensagens')}
              description={t('Avisos de novas mensagens')}
              value={prefs.messages}
              onChange={(v) => setPrefs({ ...prefs, messages: v })}
              disabled={prefsPending}
            />
            <ToggleRow
              label={t('Propostas e matches')}
              description={t('Avisos de propostas, visitas e matches')}
              value={prefs.bookings}
              onChange={(v) => setPrefs({ ...prefs, bookings: v })}
              disabled={prefsPending}
            />
          </Section>

          <Section title={t('Conta')}>
            <VStack className="gap-2">
              {blocked.length > 0 ? (
                <VStack className="border-outline-100 bg-background-0 rounded-2xl border p-3">
                  <HStack className="items-center gap-2 px-1 pb-2">
                    <Icon as={Ban} size="sm" className="text-typography-500" />
                    <Text size="sm" className="text-typography-500 font-body-medium">
                      {t('Utilizadores bloqueados')}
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
                          {t('Desbloquear')}
                        </Text>
                      </Pressable>
                    </HStack>
                  ))}
                </VStack>
              ) : null}

              <MenuRow
                icon={Trash2}
                label={t('Apagar conta')}
                onPress={() => setDeleteOpen(true)}
                destructive
              />
            </VStack>
          </Section>

          <Section title={t('Sobre')}>
            <MenuRow
              icon={ScrollText}
              label={t('Termos de Uso')}
              onPress={() => void openLegal('terms')}
            />
            <MenuRow
              icon={ShieldCheck}
              label={t('Política de Privacidade')}
              onPress={() => void openLegal('privacy')}
            />
            <MenuRow
              icon={Cookie}
              label={t('Política de Cookies')}
              onPress={() => void openLegal('cookies')}
            />
            <MenuRow icon={Mail} label={t('Contacto')} onPress={handleContact} />
            <Text size="xs" className="text-typography-400 pt-1">
              {t('Versão {{version}}', { version })}
            </Text>
            {__DEV__ ? (
              <Pressable onPress={() => router.push('/dev/dialogs' as Href)} className="py-1">
                <Text size="xs" className="text-primary-600 font-body-medium">
                  {t('Dev · diálogos e skeletons')}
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
            <ButtonText>{t('Terminar sessão')}</ButtonText>
          </Button>
        </VStack>
      </ScrollView>

      <DeleteAccountDialog open={deleteOpen} onClose={() => setDeleteOpen(false)} />
    </Box>
  );
}
