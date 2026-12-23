import { BookOpen, Globe, GraduationCap } from 'lucide-react-native';

import { Text } from '@/components/ui/text';
import type { UserProfile } from '@/features/users/schemas';

import { InfoRow } from './InfoCard';

/** O que o senhorio vê do perfil do estudante. Só mostra o que está preenchido. */
export function StudentDetails({ profile }: { profile: UserProfile | null | undefined }) {
  if (profile?.accountType !== 'student') return null;
  const university = profile.university?.trim();
  const course = profile.course?.trim();
  const nationality = profile.nationality?.trim();
  const aboutMe = profile.aboutMe?.trim();
  return (
    <>
      {university ? <InfoRow icon={GraduationCap} label="Universidade" value={university} /> : null}
      {course ? <InfoRow icon={BookOpen} label="Curso" value={course} /> : null}
      {nationality ? <InfoRow icon={Globe} label="Nacionalidade" value={nationality} /> : null}
      {aboutMe ? <Text className="text-typography-700">{aboutMe}</Text> : null}
    </>
  );
}
