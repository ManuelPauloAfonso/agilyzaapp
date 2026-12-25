import { t } from '@/i18n';

/**
 * Questionário de hábitos. As respostas guardam-se de 0 a 2 (posição da opção), para
 * o servidor medir a distância: mudar a ordem das opções muda o significado das
 * respostas já guardadas. As chaves são as de `functions/src/roommates-core.ts`.
 */
export const QUESTIONS = {
  tidy: {
    question: t('Preferes viver numa casa muito organizada?'),
    options: [t('Sim, tudo no lugar'), t('Mais ou menos'), t('Não me preocupa')],
    label: t('Organização da casa'),
  },
  cleaning: {
    question: t('Com que frequência gostas de limpar as zonas comuns?'),
    options: [t('Várias vezes por semana'), t('Uma vez por semana'), t('Só quando é preciso')],
    label: t('Limpeza das zonas comuns'),
  },
  chores: {
    question: t('Como vês a divisão das tarefas?'),
    options: [t('Escala fixa'), t('Combinamos entre todos'), t('Cada um limpa o que usa')],
    label: t('Divisão das tarefas'),
  },
  sleep: {
    question: t('Acordas cedo ou dormes tarde?'),
    options: [t('Acordo cedo'), t('Depende dos dias'), t('Durmo tarde')],
    label: t('Horas de dormir'),
  },
  night: {
    question: t('Costumas estudar ou trabalhar à noite?'),
    options: [t('Raramente'), t('Às vezes'), t('Quase sempre')],
    label: t('Estudar ou trabalhar à noite'),
  },
  schedule: {
    question: t('Tens horários regulares ou variáveis?'),
    options: [t('Regulares'), t('Um pouco dos dois'), t('Variáveis')],
    label: t('Regularidade dos horários'),
  },
  noise: {
    question: t('Preferes uma casa sossegada ou com muita interação?'),
    options: [t('Sossegada'), t('Um equilíbrio'), t('Muita interação')],
    label: t('Ambiente em casa'),
  },
  social: {
    question: t('Gostas de conviver com os colegas de casa?'),
    options: [t('Prefiro o meu espaço'), t('De vez em quando'), t('Sim, muito')],
    label: t('Convívio com os colegas'),
  },
  visits: {
    question: t('Costumas receber visitas?'),
    options: [t('Raramente'), t('Às vezes'), t('Muitas vezes')],
    label: t('Visitas em casa'),
  },
} as const;

export type Question = keyof typeof QUESTIONS;
export type Answers = Partial<Record<Question, number>>;

export const QUESTION_KEYS = Object.keys(QUESTIONS) as Question[];

export const QUESTION_GROUPS: { title: string; keys: Question[] }[] = [
  { title: t('Limpeza e organização'), keys: ['tidy', 'cleaning', 'chores'] },
  { title: t('Rotina e horários'), keys: ['sleep', 'night', 'schedule'] },
  { title: t('Convivência e ambiente'), keys: ['noise', 'social', 'visits'] },
];
