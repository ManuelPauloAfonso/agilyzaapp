import type { UseFormReturn } from 'react-hook-form';
import { useWatch } from 'react-hook-form';

import { HStack } from '@/components/ui/hstack';
import { Text } from '@/components/ui/text';
import { VStack } from '@/components/ui/vstack';

import type { PublishFormValues } from '../schemas';
import { PhotoGrid } from './PhotoGrid';
import { StepHeading } from './StepHeading';

function arrayError(error: unknown): string | undefined {
  const field = error as { message?: string; root?: { message?: string } } | undefined;
  return field?.root?.message ?? field?.message;
}

export function PhotosStep({ form }: { form: UseFormReturn<PublishFormValues> }) {
  const photos = useWatch({ control: form.control, name: 'photos' }) ?? [];
  const message = arrayError(form.formState.errors.photos);

  return (
    <VStack className="gap-6">
      <StepHeading
        title="Fotos do quarto"
        subtitle="Adicione entre 3 e 8 fotos. A primeira é a capa do anúncio."
      />

      <PhotoGrid
        photos={photos}
        onChange={(next) =>
          form.setValue('photos', next, { shouldValidate: true, shouldDirty: true })
        }
      />

      <HStack className="items-center justify-between">
        <Text size="sm" className="text-typography-500">
          {photos.length} de 8 fotos
        </Text>
        <Text size="sm" className="text-typography-400">
          Mínimo 3
        </Text>
      </HStack>

      {message ? (
        <Text size="sm" className="text-error-600">
          {message}
        </Text>
      ) : null}
    </VStack>
  );
}
