import { cn } from '@gluestack-ui/nativewind-utils/cn';
import { Check, X } from 'lucide-react-native';
import { Box } from '@/components/ui/box';
import { HStack } from '@/components/ui/hstack';
import { Icon } from '@/components/ui/icon';
import { Text } from '@/components/ui/text';
import { t } from '@/i18n';

import type { MatchStatus } from '../schemas';
import type { MatchReason } from '../score';

function Badge({ label, bg, text }: { label: string; bg: string; text: string }) {
  return (
    <Box className={cn('self-start rounded-lg px-2 py-1', bg)}>
      <Text size="sm" className={cn('font-body-medium', text)}>
        {label}
      </Text>
    </Box>
  );
}

/** "92% compatível": verde quando combina bem, âmbar quando falha alguma coisa. */
export function MatchBadge({ score }: { score: number }) {
  return score >= 80 ? (
    <Badge
      label={t('{{score}}% compatível', { score })}
      bg="bg-success-100"
      text="text-success-700"
    />
  ) : (
    <Badge
      label={t('{{score}}% compatível', { score })}
      bg="bg-warning-100"
      text="text-warning-700"
    />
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

/** Porquê: o que combina (visto) e o que não combina (cruz). */
export function MatchReasons({ reasons }: { reasons: MatchReason[] }) {
  if (reasons.length === 0) return null;
  return (
    <HStack className="flex-wrap gap-x-4 gap-y-2">
      {reasons.map((reason) => (
        <HStack key={reason.label} className="items-center gap-1">
          <Icon
            as={reason.ok ? Check : X}
            size="sm"
            className={reason.ok ? 'text-success-700' : 'text-typography-400'}
          />
          <Text size="sm" className={reason.ok ? 'text-typography-700' : 'text-typography-400'}>
            {t(reason.label)}
          </Text>
        </HStack>
      ))}
    </HStack>
  );
}
