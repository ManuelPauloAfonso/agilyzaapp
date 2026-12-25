import { BookOpen, Globe, GraduationCap } from 'lucide-react-native';
import { Text } from '@/components/ui/text';
import type { PublicProfile } from '@/features/users/schemas';
import { t } from '@/i18n';

import { InfoRow } from './InfoCard';

/** O que o senhorio vê do perfil do estudante. Só mostra o que está preenchido. */
export function StudentDetails({ profile }: { profile: PublicProfile | null | undefined }) {
  if (profile?.accountType !== 'student') return null;
  const university = profile.university?.trim();
  const course = profile.course?.trim();
  const nationality = profile.nationality?.trim();
  const aboutMe = profile.aboutMe?.trim();
  return (
    <>
      {university ? (
        <InfoRow icon={GraduationCap} label={t('Universidade')} value={university} />
      ) : null}
      {course ? <InfoRow icon={BookOpen} label={t('Curso')} value={course} /> : null}
      {nationality ? <InfoRow icon={Globe} label={t('Nacionalidade')} value={nationality} /> : null}
      {aboutMe ? <Text className="text-typography-700">{aboutMe}</Text> : null}
    </>
  );
}
