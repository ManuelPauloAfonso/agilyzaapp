import { Text } from '@/components/ui/text';
import { VStack } from '@/components/ui/vstack';

export function StepHeading({ title, subtitle }: { title: string; subtitle?: string }) {
  return (
    <VStack className="gap-2">
      <Text size="2xl" bold className="text-typography-900">
        {title}
      </Text>
      {subtitle ? <Text className="text-typography-500">{subtitle}</Text> : null}
    </VStack>
  );
}
