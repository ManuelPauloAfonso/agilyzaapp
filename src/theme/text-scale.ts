/**
 * Limites para o tamanho de letra do sistema (iOS: Definições > Acessibilidade
 * > Texto maior), a passar em `maxFontSizeMultiplier`.
 *
 * O texto cresce com a preferência do utilizador, mas só até onde o layout
 * aguenta: sem limite, os botões, separadores e diálogos cortavam o texto.
 */
export const TEXT_SCALE = {
  /** Texto corrido (default do `Text`). */
  body: 1.6,
  /** Dentro de altura fixa: botões e campos. */
  control: 1.4,
  /** Espaço muito limitado: barra de navegação e separadores. */
  nav: 1.2,
} as const;
