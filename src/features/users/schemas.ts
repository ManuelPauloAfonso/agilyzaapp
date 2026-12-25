import { z } from 'zod';
import { hasContact } from '@/features/hobbies/hobbies';
import { isValidPhone } from '@/features/phone/phone';
import { t } from '@/i18n';
import { sharesContact } from '@/lib/contact';
import { isValidPortugueseNif } from './nif';

// ---------------------------------------------------------------------------
// Foto de perfil: Firebase Storage `{ publicId: null, url }` ou, nas antigas,
// Cloudinary `{ publicId, url }`.
// ---------------------------------------------------------------------------

export const userPhotoSchema = z.object({
  publicId: z.string().nullable().catch(null),
  url: z.string().url(),
});
export type UserPhoto = z.infer<typeof userPhotoSchema>;

// ---------------------------------------------------------------------------
// Campos comuns / por tipo de conta (perfil guardado em users/{uid})
// ---------------------------------------------------------------------------

const commonFields = {
  name: z.string().min(2, t('O nome deve ter pelo menos 2 caracteres')),
  email: z.string().email(t('Introduza um email válido')),
  photo: userPhotoSchema.nullable().optional(),
  photoURL: z.string().url().nullable().optional(),
  phone: z.string().optional(),
  city: z.string().optional(),
  onboardingCompleted: z.boolean(),
  acceptedTermsAt: z.date().optional(),
};

const aboutMeField = z
  .string()
  .max(300, t('O texto não pode ter mais de 300 caracteres'))
  .optional();

/** No formulário: o perfil é visto por outras pessoas. */
const editAboutMe = z
  .string()
  .max(300, t('O texto não pode ter mais de 300 caracteres'))
  .refine((text) => !sharesContact(text), t('Não escreva contactos'))
  .optional();

const studentFields = {
  ...commonFields,
  accountType: z.literal('student'),
  studentType: z.enum(['national', 'international']),
  /** Onde está atualmente (nas contas antigas, o país de origem). */
  country: z.string().optional(),
  university: z.string().optional(),
  course: z.string().optional(),
  nationality: z.string().optional(),
  aboutMe: aboutMeField,
  /** Chaves ou texto (ver `features/hobbies`): o que têm em comum com uma casa. */
  hobbies: z.array(z.string()).optional(),
};

const landlordFields = {
  ...commonFields,
  accountType: z.literal('landlord'),
  landlordType: z.enum(['individual', 'property_manager']),
  companyName: z.string().optional(),
  nif: z.string().optional(),
  aboutMe: aboutMeField,
};

/** Perfil que se grava/atualiza (sem createdAt, gerido pelo servidor). */
export const userProfileInputSchema = z
  .discriminatedUnion('accountType', [z.object(studentFields), z.object(landlordFields)])
  .superRefine((data, ctx) => {
    if (data.accountType === 'landlord' && data.landlordType === 'property_manager') {
      if (!data.companyName?.trim()) {
        ctx.addIssue({
          code: 'custom',
          message: t('Indique o nome da empresa'),
          path: ['companyName'],
        });
      }
      if (!data.nif || !/^\d{9}$/.test(data.nif)) {
        ctx.addIssue({ code: 'custom', message: t('O NIF deve ter 9 dígitos'), path: ['nif'] });
      }
    }
  });

/** Perfil completo, tal como é lido do Firestore (com createdAt). */
export const userProfileSchema = z.discriminatedUnion('accountType', [
  z.object({ ...studentFields, createdAt: z.date() }),
  z.object({ ...landlordFields, createdAt: z.date() }),
]);

/** Perfil de outra pessoa, como o servidor o devolve: sem email, telemóvel nem NIF. */
const privateFields = {
  email: true,
  phone: true,
  onboardingCompleted: true,
  acceptedTermsAt: true,
} as const;
export const publicProfileSchema = z.discriminatedUnion('accountType', [
  z.object(studentFields).omit({ ...privateFields, hobbies: true }),
  z.object(landlordFields).omit({ ...privateFields, nif: true }),
]);
export type PublicProfile = z.infer<typeof publicProfileSchema>;

export type UserProfile = z.infer<typeof userProfileSchema>;
export type UserProfileInput = z.infer<typeof userProfileInputSchema>;
export type StudentProfile = Extract<UserProfile, { accountType: 'student' }>;
export type LandlordProfile = Extract<UserProfile, { accountType: 'landlord' }>;

// ---------------------------------------------------------------------------
// Formulário "Editar perfil" (react-hook-form + Zod discriminatedUnion)
// ---------------------------------------------------------------------------

/**
 * Forma "achatada" do formulário: o `accountType` é fixo (não se pode mudar) e
 * os campos específicos de cada tipo são opcionais no tipo, sendo a sua
 * obrigatoriedade aplicada pelo schema conforme o subtipo real do perfil.
 */
export type ProfileEditValues = {
  accountType: 'student' | 'landlord';
  name: string;
  phone: string;
  city: string;
  /** Só estudantes: o país onde estão. */
  country?: string;
  university?: string;
  course?: string;
  nationality?: string;
  aboutMe?: string;
  hobbies?: string[];
  /** Hobby que está a ser escrito e ainda não foi adicionado. */
  hobbyDraft?: string;
  companyName?: string;
  nif?: string;
};

// Telemóvel opcional: vazio conta como "sem telemóvel"; caso contrário tem de
// ser válido para o país escolhido (PhoneField emite E.164).
const editPhone = z.string().refine((value) => value.trim() === '' || isValidPhone(value), {
  message: t('Número inválido para o país escolhido'),
});

const editName = z.string().min(2, t('O nome deve ter pelo menos 2 caracteres'));
const editCity = z.string().min(2, t('Indique a cidade'));

export function makeProfileEditSchema(params: {
  accountType: 'student' | 'landlord';
  landlordType?: 'individual' | 'property_manager';
}) {
  return z
    .discriminatedUnion('accountType', [
      z.object({
        accountType: z.literal('student'),
        name: editName,
        phone: editPhone,
        city: editCity,
        country: z.string().min(1, t('Indique o país')),
        university: z.string().min(2, t('Indique a universidade')),
        course: z.string().min(2, t('Indique o curso')),
        nationality: z.string().optional(),
        aboutMe: editAboutMe,
        hobbies: z.array(z.string()).optional(),
        hobbyDraft: z
          .string()
          .refine((text) => !hasContact(text), t('Não escreva contactos'))
          .optional(),
      }),
      z.object({
        accountType: z.literal('landlord'),
        name: editName,
        phone: editPhone,
        city: editCity,
        aboutMe: editAboutMe,
        companyName: z.string().optional(),
        nif: z.string().optional(),
      }),
    ])
    .superRefine((data, ctx) => {
      if (data.accountType === 'landlord' && params.landlordType === 'property_manager') {
        if (!data.companyName?.trim()) {
          ctx.addIssue({
            code: 'custom',
            message: t('Indique o nome da empresa'),
            path: ['companyName'],
          });
        }
        const nif = data.nif?.trim();
        if (!nif) {
          ctx.addIssue({ code: 'custom', message: t('Indique o NIF'), path: ['nif'] });
        } else if (!/^\d{9}$/.test(nif)) {
          ctx.addIssue({ code: 'custom', message: t('O NIF deve ter 9 dígitos'), path: ['nif'] });
        } else if (!isValidPortugueseNif(nif)) {
          ctx.addIssue({ code: 'custom', message: t('NIF inválido'), path: ['nif'] });
        }
      }
    });
}
