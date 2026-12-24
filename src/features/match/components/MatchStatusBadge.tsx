import { cn } from '@gluestack-ui/nativewind-utils/cn';
import { Box } from '@/components/ui/box';
import { Text } from '@/components/ui/text';
import { t } from '@/i18n';

import type { MatchStatus } from '../schemas';

function Badge({ label, bg, text }: { label: string; bg: string; text: string }) {
  return (
    <Box className={cn('self-start rounded-lg px-2 py-1', bg)}>
      <Text size="sm" className={cn('font-body-medium', text)}>
        {label}
      </Text>
    </Box>
  );
}

const STATUS: Partial<
  Record<MatchStatus, { student: string; landlord: string; bg: string; text: string }>
> = {
  matched: {
    student: 'Match',
    landlord: 'Match',
    bg: 'bg-success-100',
    text: 'text-success-700',
  },
  invited: {
    student: t('Convite recebido'),
    landlord: t('Convite enviado'),
    bg: 'bg-primary-50',
    text: 'text-primary-700',
  },
  interested: {
    student: t('Interesse enviado'),
    landlord: t('Tem interesse'),
    bg: 'bg-warning-100',
    text: 'text-warning-700',
  },
};

/** Etiqueta de estado, na perspetiva de quem está a ver. */
export function MatchStatusBadge({
  status,
  side,
}: {
  status: MatchStatus;
  side: 'student' | 'landlord';
}) {
  const config = STATUS[status];
  return config ? <Badge label={config[side]} bg={config.bg} text={config.text} /> : null;
}
