import { z } from 'zod';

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
// NIF português (com dígito de controlo)
// ---------------------------------------------------------------------------

/**
 * Valida o NIF português (9 dígitos + dígito de controlo).
 * O primeiro dígito não pode ser 0.
 */
export function isValidPortugueseNif(nif: string): boolean {
  if (!/^\d{9}$/.test(nif)) return false;
  if (nif[0] === '0') return false;
  const weights = [9, 8, 7, 6, 5, 4, 3, 2];
  let sum = 0;
  for (let i = 0; i < 8; i += 1) {
    sum += Number(nif[i]) * weights[i];
  }
  const check = 11 - (sum % 11);
  const digit = check >= 10 ? 0 : check;
  return digit === Number(nif[8]);
}

// ---------------------------------------------------------------------------
// Campos comuns / por tipo de conta (perfil guardado em users/{uid})
// ---------------------------------------------------------------------------

const commonFields = {
  name: z.string().min(2, 'O nome deve ter pelo menos 2 caracteres'),
  email: z.string().email('Introduza um email válido'),
  photo: userPhotoSchema.nullable().optional(),
  photoURL: z.string().url().nullable().optional(),
  phone: z.string().optional(),
  city: z.string().optional(),
  onboardingCompleted: z.boolean(),
  acceptedTermsAt: z.date().optional(),
};

const aboutMeField = z.string().max(300, 'O texto não pode ter mais de 300 caracteres').optional();

const studentFields = {
  ...commonFields,
  accountType: z.literal('student'),
  studentType: z.enum(['national', 'international']),
  country: z.string().optional(),
  university: z.string().optional(),
  course: z.string().optional(),
  nationality: z.string().optional(),
  aboutMe: aboutMeField,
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
          message: 'Indique o nome da empresa',
          path: ['companyName'],
        });
      }
      if (!data.nif || !/^\d{9}$/.test(data.nif)) {
        ctx.addIssue({ code: 'custom', message: 'O NIF deve ter 9 dígitos', path: ['nif'] });
      }
    }
  });

/** Perfil completo, tal como é lido do Firestore (com createdAt). */
export const userProfileSchema = z.discriminatedUnion('accountType', [
  z.object({ ...studentFields, createdAt: z.date() }),
  z.object({ ...landlordFields, createdAt: z.date() }),
]);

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
  university?: string;
  course?: string;
  nationality?: string;
  aboutMe?: string;
  companyName?: string;
  nif?: string;
};

// Telemóvel opcional: vazio, "+" ou "+351" (valor por defeito) contam como
// "sem telemóvel"; caso contrário tem de ser um número internacional válido.
const editPhone = z.string().refine(
  (value) => {
    const v = value.trim();
    if (v === '' || v === '+' || v === '+351') return true;
    return /^\+[0-9]{7,15}$/.test(v.replace(/[\s-]/g, ''));
  },
  { message: 'Introduza um telemóvel válido (ex.: +351 912 345 678)' },
);

const editName = z.string().min(2, 'O nome deve ter pelo menos 2 caracteres');
const editCity = z.string().min(2, 'Indique a cidade');

export function makeProfileEditSchema(params: {
  accountType: 'student' | 'landlord';
  studentType?: 'national' | 'international';
  landlordType?: 'individual' | 'property_manager';
}) {
  return z
    .discriminatedUnion('accountType', [
      z.object({
        accountType: z.literal('student'),
        name: editName,
        phone: editPhone,
        city: editCity,
        university: z.string().min(2, 'Indique a universidade'),
        course: z.string().min(2, 'Indique o curso'),
        nationality: z.string().optional(),
        aboutMe: aboutMeField,
      }),
      z.object({
        accountType: z.literal('landlord'),
        name: editName,
        phone: editPhone,
        city: editCity,
        aboutMe: aboutMeField,
        companyName: z.string().optional(),
        nif: z.string().optional(),
      }),
    ])
    .superRefine((data, ctx) => {
      if (data.accountType === 'landlord' && params.landlordType === 'property_manager') {
        if (!data.companyName?.trim()) {
          ctx.addIssue({
            code: 'custom',
            message: 'Indique o nome da empresa',
            path: ['companyName'],
          });
        }
        const nif = data.nif?.trim();
        if (!nif) {
          ctx.addIssue({ code: 'custom', message: 'Indique o NIF', path: ['nif'] });
        } else if (!/^\d{9}$/.test(nif)) {
          ctx.addIssue({ code: 'custom', message: 'O NIF deve ter 9 dígitos', path: ['nif'] });
        } else if (!isValidPortugueseNif(nif)) {
          ctx.addIssue({ code: 'custom', message: 'NIF inválido', path: ['nif'] });
        }
      }

      if (data.accountType === 'student' && params.studentType === 'international') {
        if (!data.nationality?.trim()) {
          ctx.addIssue({
            code: 'custom',
            message: 'Indique a nacionalidade',
            path: ['nationality'],
          });
        }
      }
    });
}
