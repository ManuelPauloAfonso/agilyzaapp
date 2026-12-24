import { cn } from '@gluestack-ui/nativewind-utils/cn';
import { HStack } from '@/components/ui/hstack';
import { Pressable } from '@/components/ui/pressable';
import { Text } from '@/components/ui/text';
import { t } from '@/i18n';
import { TEXT_SCALE } from '@/theme/text-scale';

export type SectionKey = 'featured' | 'nearby' | 'recommended';

const SECTIONS: { key: SectionKey; label: string }[] = [
  { key: 'featured', label: t('Destaques') },
  { key: 'nearby', label: t('Perto de si') },
  { key: 'recommended', label: t('Recomendados') },
];

/**
 * Separadores da Home. O vermelho do ativo fica no próprio botão, e não numa
 * pílula animada por trás: no iOS a pílula não aparecia e o texto branco do
 * separador ativo ficava invisível.
 */
export function SectionTabs({
  active,
  onChange,
}: {
  active: SectionKey;
  onChange: (key: SectionKey) => void;
}) {
  return (
    <HStack className="border-outline-200 bg-background-0 w-full items-center rounded-2xl border p-1">
      {SECTIONS.map((section) => {
        const isActive = active === section.key;
        return (
          <Pressable
            key={section.key}
            onPress={() => onChange(section.key)}
            accessibilityRole="tab"
            accessibilityState={{ selected: isActive }}
            className={cn(
              'flex-1 items-center justify-center rounded-xl px-1 py-3',
              isActive ? 'bg-primary-500' : 'bg-transparent',
            )}
          >
            <Text
              size="sm"
              numberOfLines={1}
              adjustsFontSizeToFit
              minimumFontScale={0.8}
              maxFontSizeMultiplier={TEXT_SCALE.nav}
              className={isActive ? 'text-typography-0 font-body-medium' : 'text-typography-500'}
            >
              {section.label}
            </Text>
          </Pressable>
        );
      })}
    </HStack>
  );
}
