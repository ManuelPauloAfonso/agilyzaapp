import type { ViewStyle } from 'react-native';

/**
 * Sombras do tema (tailwind.config.js → boxShadow soft-1 / soft-2) em `style`.
 *
 * As classes `shadow-soft-*` dependem da conversão do NativeWind e não chegam
 * de forma fiável ao iOS. O React Native (New Architecture) aceita `boxShadow`
 * em iOS, Android e web, por isso usamos os mesmos valores diretamente.
 */
export const SHADOW = {
  soft1: { boxShadow: '0px 0px 10px rgba(38, 38, 38, 0.1)' },
  soft2: { boxShadow: '0px 0px 20px rgba(38, 38, 38, 0.2)' },
} satisfies Record<string, ViewStyle>;
