import { cn } from '@gluestack-ui/nativewind-utils/cn';
import { Overlay } from '@gluestack-ui/overlay';
import type React from 'react';
import { type ComponentRef, type RefObject, useEffect, useState } from 'react';
import { StyleSheet, useWindowDimensions, type View } from 'react-native';
import { Box } from '@/components/ui/box';
import { Icon } from '@/components/ui/icon';
import { Pressable } from '@/components/ui/pressable';
import { Text } from '@/components/ui/text';
import { t } from '@/i18n';
import { SHADOW } from '@/lib/shadows';

/** `ref` da `View` à volta do botão que abre o menu. */
export type MenuAnchor = ComponentRef<typeof View>;

export type MenuOption<T extends string | number> = {
  key: T;
  label: string;
  icon?: React.ElementType;
  destructive?: boolean;
};

/** Altura de cada linha, para abrir para cima quando não cabe em baixo. */
const ROW_HEIGHT = 48;

type Rect = { x: number; y: number; width: number; height: number };

/**
 * Menu de opções por baixo de um botão (filtros, duração). Desenhado no
 * `Overlay` do gluestack, por cima do ecrã: um menu `absolute` dentro de uma
 * lista ou ScrollView fica fora da caixa do pai e, no iOS, não recebe toques
 * (ou fica por baixo das linhas seguintes). Tocar fora fecha o menu.
 *
 * O ecrã mantém o seu botão e passa o `ref` de uma `View` à volta dele
 * (`collapsable={false}`) em `anchorRef`.
 */
export function DropdownMenu<T extends string | number>({
  isOpen,
  onClose,
  anchorRef,
  options,
  selected,
  onSelect,
  align = 'right',
  matchAnchorWidth = false,
}: {
  isOpen: boolean;
  onClose: () => void;
  anchorRef: RefObject<MenuAnchor | null>;
  options: readonly MenuOption<T>[];
  selected?: T;
  onSelect: (key: T) => void;
  /** `right`: alinha pela direita do botão (ícone de filtro); `left`: pela esquerda. */
  align?: 'left' | 'right';
  /** Mesma largura do botão (campos como "Duração"); senão 176 px (w-44). */
  matchAnchorWidth?: boolean;
}) {
  const { width: windowWidth, height: windowHeight } = useWindowDimensions();
  const [anchor, setAnchor] = useState<Rect | null>(null);

  useEffect(() => {
    if (!isOpen) {
      setAnchor(null);
      return;
    }
    anchorRef.current?.measureInWindow((x, y, width, height) => setAnchor({ x, y, width, height }));
  }, [isOpen, anchorRef]);

  const hasIcons = options.some((option) => option.icon);
  const below = anchor ? anchor.y + anchor.height + 4 : 0;
  const fits = below + options.length * ROW_HEIGHT < windowHeight - 32;
  const position = anchor
    ? {
        ...(fits ? { top: below } : { bottom: windowHeight - anchor.y + 4 }),
        ...(align === 'right'
          ? { right: windowWidth - (anchor.x + anchor.width) }
          : { left: anchor.x }),
        ...(matchAnchorWidth ? { width: anchor.width } : null),
      }
    : null;

  return (
    <Overlay isOpen={isOpen && !!position} onRequestClose={onClose} animationPreset="fade">
      <Pressable
        style={StyleSheet.absoluteFill}
        onPress={onClose}
        accessibilityLabel={t('Fechar menu')}
      />
      {position ? (
        <Box
          style={[SHADOW.soft2, styles.menu, position]}
          className={cn(
            'border-outline-100 bg-background-0 rounded-lg border',
            !matchAnchorWidth && (hasIcons ? 'w-60' : 'w-44'),
          )}
        >
          {options.map((option) => (
            <Pressable
              key={option.key}
              onPress={() => {
                onSelect(option.key);
                onClose();
              }}
              accessibilityRole="menuitem"
              accessibilityState={{ selected: option.key === selected }}
              className="flex-row items-center gap-3 px-4 py-3"
            >
              {option.icon ? (
                <Icon
                  as={option.icon}
                  size="sm"
                  className={option.destructive ? 'text-error-600' : 'text-typography-500'}
                />
              ) : null}
              <Text
                className={cn(
                  'text-typography-700',
                  option.destructive && 'text-error-600',
                  option.key === selected && 'font-body-bold text-primary-600',
                )}
              >
                {option.label}
              </Text>
            </Pressable>
          ))}
        </Box>
      ) : null}
    </Overlay>
  );
}

const styles = StyleSheet.create({ menu: { position: 'absolute' } });
