import { Easing } from 'react-native-reanimated';

/**
 * Sistema de movimento central da app.
 *
 * Todas as animações devem usar estas durações, easings e springs em vez de
 * valores soltos, para manter o movimento curto e coerente (150–350 ms) e
 * respeitar a regra de "Reduzir movimento" do iOS (que o Reanimated aplica
 * automaticamente a `withSpring`/`withTiming`).
 */

/** Durações curtas e coerentes (ms). */
export const durations = {
  /** Feedback de toque (press in/out). */
  press: 120,
  /** Transições rápidas (fade de chips, indicadores). */
  fast: 150,
  /** Duração padrão (entradas, folhas). */
  base: 200,
  /** Transições maiores (parallax a assentar, botões principais). */
  slow: 300,
} as const;

/** Easings partilhados. */
export const easings = {
  /** Acelera rápido e assenta suave no fim (default para entradas). */
  out: Easing.out(Easing.cubic),
  /** Simétrico (shimmer, transições reversíveis). */
  inOut: Easing.inOut(Easing.cubic),
} as const;

/** Springs suaves (passar a `withSpring`). */
export const springs = {
  /** Toque e pequenos "pop" (rápido, com ligeiro overshoot). */
  press: { damping: 18, stiffness: 320, mass: 0.7 },
  /** Entradas de cartões e folhas (suave, sem overshoot). */
  gentle: { damping: 20, stiffness: 200 },
  /** "Pop" do favorito (mais overshoot, mais vivo). */
  pop: { damping: 12, stiffness: 260 },
} as const;

/** Atraso entre itens em cascata (stagger), em ms. */
export const STAGGER = 60;
