import { z } from 'zod';
import { t } from '@/i18n';

import type { ResidentDraft } from '../residents';
import { roomFormSchema } from '../schemas';

/**
 * Foto no formulário de publicação. `uri` é a pré-visualização local (ou o URL
 * já publicado); `url`/`thumbUrl` só existem depois de enviada (Firebase
 * Storage). `publicId` é das fotos antigas do Cloudinary.
 */
export const publishPhotoSchema = z.object({
  id: z.string(),
  uri: z.string().min(1),
  publicId: z.string().nullable(),
  url: z.string().nullable(),
  // Opcional: os rascunhos guardados antes desta versão não o têm.
  thumbUrl: z.string().nullable().optional(),
});
export type PublishPhoto = z.infer<typeof publishPhotoSchema>;

/** O formulário de publicação = campos do quarto + fotos + regras. */
export const publishFormSchema = roomFormSchema.extend({
  photos: z
    .array(publishPhotoSchema)
    .min(3, t('Adicione pelo menos 3 fotos'))
    .max(8, t('Pode adicionar no máximo 8 fotos')),
  /** Regra que está a ser escrita e ainda não foi adicionada. Não vai para o quarto. */
  ruleDraft: z.string().optional(),
  /** Morador que está a ser escrito. Só fica no ecrã até ser autorizado e guardado. */
  residentDraft: z.custom<ResidentDraft>().optional(),
});
export type PublishFormValues = z.infer<typeof publishFormSchema>;

/** Valores tal como ficam guardados no rascunho local (datas em ISO). */
export type PublishDraftValues = Omit<
  PublishFormValues,
  'availableFrom' | 'residents' | 'residentDraft'
> & {
  availableFrom: string;
  // Opcional: os rascunhos guardados antes desta versão não o têm.
  residents?: PublishFormValues['residents'];
};

export function toDraftValues({
  residentDraft: _notAuthorized,
  ...values
}: PublishFormValues): PublishDraftValues {
  return {
    ...values,
    availableFrom:
      values.availableFrom instanceof Date
        ? values.availableFrom.toISOString()
        : new Date().toISOString(),
  };
}

export function fromDraftValues(values: PublishDraftValues): PublishFormValues {
  return {
    ...values,
    residents: values.residents ?? [],
    availableFrom: new Date(values.availableFrom),
  };
}
