import { Image } from 'expo-image';
import { useLocalSearchParams, useRouter } from 'expo-router';
import { Building2, ChevronLeft, MapPin, User } from 'lucide-react-native';
import { ScrollView } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { DetailLoading } from '@/components/feedback/LoadFailedNotice';
import { Skeleton } from '@/components/feedback/Skeleton';
import { Box } from '@/components/ui/box';
import { HStack } from '@/components/ui/hstack';
import { Icon } from '@/components/ui/icon';
import { Pressable } from '@/components/ui/pressable';
import { Text } from '@/components/ui/text';
import { VStack } from '@/components/ui/vstack';
import { InfoRow, SectionCard } from '@/features/bookings/components/InfoCard';
import { StudentDetails } from '@/features/bookings/components/StudentDetails';
import { locationLabel } from '@/features/location/country';
import { avatarUrl } from '@/features/users/avatar-url';
import { useUserProfile } from '@/features/users/hooks';
import { accountTypeLabel } from '@/features/users/labels';
import { t } from '@/i18n';
import { isFinalError } from '@/lib/errors';

/**
 * Perfil da outra pessoa (aberto da conversa). Só o que é para mostrar: nunca o
 * email, o telemóvel nem o NIF.
 */
export default function UserProfileScreen() {
  const { uid } = useLocalSearchParams<{ uid: string }>();
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const profileQuery = useUserProfile(uid);
  const { data: profile, error } = profileQuery;

  if (profile === undefined && !isFinalError(error)) {
    return (
      <DetailLoading queries={[profileQuery]}>
        <VStack className="items-center gap-6 px-6" style={{ paddingTop: insets.top + 80 }}>
          <Skeleton className="h-20 w-20 rounded-full" />
          <Skeleton className="h-6 w-40 rounded-lg" />
          <Skeleton className="h-48 w-full rounded-2xl" />
        </VStack>
      </DetailLoading>
    );
  }

  if (!profile) {
    return (
      <Box className="bg-background-0 flex-1 items-center justify-center gap-3 px-8">
        <Text bold size="lg" className="text-typography-900">
          {t('Perfil não encontrado')}
        </Text>
        <Text size="sm" className="text-typography-500 text-center">
          {t('Esta conta já não existe.')}
        </Text>
        <Pressable
          onPress={() => router.back()}
          className="bg-primary-500 mt-2 rounded-2xl px-6 py-3"
        >
          <Text bold className="text-typography-0">
            {t('Voltar')}
          </Text>
        </Pressable>
      </Box>
    );
  }

  const photoURL = avatarUrl(profile.photo, profile.photoURL);
  const country = profile.accountType === 'student' ? profile.country?.trim() : undefined;
  const location = locationLabel(profile.city, country);
  const company = profile.accountType === 'landlord' ? profile.companyName?.trim() : undefined;
  const aboutMe = profile.aboutMe?.trim();
  const hasDetails =
    !!company ||
    !!aboutMe ||
    (profile.accountType === 'student' &&
      [profile.university, profile.course, profile.nationality].some((v) => v?.trim()));

  return (
    <Box className="bg-background-0 flex-1">
      <HStack
        className="border-outline-100 items-center gap-2 border-b px-4 py-3"
        style={{ paddingTop: insets.top + 8 }}
      >
        <Pressable
          onPress={() => router.back()}
          accessibilityLabel={t('Voltar')}
          className="-ml-2 p-2"
        >
          <Icon as={ChevronLeft} size="xl" className="text-typography-700" />
        </Pressable>
        <Text className="text-typography-600 font-body-medium">{t('Perfil')}</Text>
      </HStack>

      <ScrollView
        contentContainerStyle={{ paddingBottom: insets.bottom + 24 }}
        showsVerticalScrollIndicator={false}
      >
        <VStack className="gap-6 px-6 pt-6">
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
            <Text bold size="xl" className="text-typography-900 text-center">
              {profile.name}
            </Text>
            {location ? (
              <HStack className="items-center gap-1">
                <Icon as={MapPin} size="sm" className="text-typography-400" />
                <Text size="sm" className="text-typography-500 shrink">
                  {location}
                </Text>
              </HStack>
            ) : null}
            <Box className="bg-primary-50 rounded-full px-4 py-1">
              <Text size="sm" className="text-primary-600 font-body-medium">
                {accountTypeLabel(profile)}
              </Text>
            </Box>
          </VStack>

          {hasDetails ? (
            <SectionCard>
              <StudentDetails profile={profile} />
              {company ? <InfoRow icon={Building2} label={t('Empresa')} value={company} /> : null}
              {profile.accountType === 'landlord' && aboutMe ? (
                <Text className="text-typography-700">{aboutMe}</Text>
              ) : null}
            </SectionCard>
          ) : (
            <Text size="sm" className="text-typography-500 text-center">
              {t('Esta pessoa ainda não preencheu mais dados do perfil.')}
            </Text>
          )}
        </VStack>
      </ScrollView>
    </Box>
  );
}
