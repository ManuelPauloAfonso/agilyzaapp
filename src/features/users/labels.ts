import { t } from '@/i18n';
import type { UserProfile } from './schemas';

/** "Estudante", "Senhorio · Em nome individual". */
export function accountTypeLabel(profile: UserProfile): string {
  return profile.accountType === 'landlord'
    ? t('Senhorio · {{unit}}', {
        unit:
          profile.landlordType === 'property_manager'
            ? t('Gestor de imóveis')
            : t('Em nome individual'),
      })
    : t('Estudante');
}
