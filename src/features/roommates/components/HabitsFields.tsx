import { Text } from '@/components/ui/text';
import { VStack } from '@/components/ui/vstack';
import { ChoiceChips } from '@/features/rooms/publish/components/chips';

import { type Answers, QUESTION_KEYS, QUESTIONS, type Question } from '../questions';

/**
 * Perguntas de hábitos. O estudante vê a pergunta; o senhorio, que responde por
 * outra pessoa, vê só o tema.
 */
export function HabitsFields({
  keys = QUESTION_KEYS,
  ask = 'label',
  answers,
  onChange,
}: {
  keys?: Question[];
  ask?: 'question' | 'label';
  answers: Answers;
  onChange: (answers: Answers) => void;
}) {
  return keys.map((key) => (
    <VStack key={key} className="gap-3">
      <Text className="text-typography-900 font-body-medium">{QUESTIONS[key][ask]}</Text>
      <ChoiceChips
        options={QUESTIONS[key].options.map((label, i) => ({ key: String(i), label }))}
        value={answers[key] === undefined ? '' : String(answers[key])}
        onChange={(value) => onChange({ ...answers, [key]: Number(value) })}
      />
    </VStack>
  ));
}
