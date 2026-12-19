import { cn } from '@gluestack-ui/nativewind-utils/cn';
import { Image, type ImageProps } from 'expo-image';
import { ImageOff } from 'lucide-react-native';
import { useEffect, useState } from 'react';

import { Box } from '@/components/ui/box';
import { Icon } from '@/components/ui/icon';

/**
 * Imagem da app (expo-image): fundo neutro enquanto carrega, transição de
 * 200 ms e, se falhar (ou não houver fonte), um ícone de imagem em vez de um
 * espaço vazio. Ocupa o contentor (h-full w-full por omissão).
 */
export function AppImage({
  source,
  className,
  contentFit = 'cover',
  ...props
}: Omit<ImageProps, 'transition'> & { className?: string }) {
  const [failed, setFailed] = useState(false);
  const sourceKey = typeof source === 'string' ? source : JSON.stringify(source ?? null);

  // biome-ignore lint/correctness/useExhaustiveDependencies: tenta de novo quando a fonte muda.
  useEffect(() => {
    setFailed(false);
  }, [sourceKey]);

  const missing = !source || (typeof source === 'string' && source.length === 0);

  if (failed || missing) {
    return (
      <Box className={cn('bg-background-100 h-full w-full items-center justify-center', className)}>
        <Icon as={ImageOff} size="xl" className="text-typography-400" />
      </Box>
    );
  }

  return (
    <Image
      {...props}
      source={source}
      contentFit={contentFit}
      transition={200}
      // Em listas recicladas (FlashList), não mostra a foto do item anterior.
      recyclingKey={sourceKey}
      className={cn('bg-background-100 h-full w-full', className)}
      onError={(event) => {
        setFailed(true);
        props.onError?.(event);
      }}
    />
  );
}
