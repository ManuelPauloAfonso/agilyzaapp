import { z } from 'zod';
import { isValidPortugueseNif } from '@/features/users/nif';
import { t } from '@/i18n';

export const loginSchema = z.object({
  email: z.string().email(t('Introduza um email válido')),
  password: z.string().min(8, t('A palavra-passe deve ter pelo menos 8 caracteres')),
});
export type LoginInput = z.infer<typeof loginSchema>;

const registerCommon = {
  name: z.string().min(2, t('O nome deve ter pelo menos 2 caracteres')),
  email: z.string().email(t('Introduza um email válido')),
  password: z
    .string()
    .min(8, t('A palavra-passe deve ter pelo menos 8 caracteres'))
    .regex(/[0-9]/, t('A palavra-passe deve conter pelo menos 1 número')),
  confirmPassword: z.string(),
  acceptTerms: z.boolean().refine((v) => v === true, {
    message: t('Tem de aceitar os Termos de Uso e a Política de Privacidade'),
  }),
};

export const registerSchema = z
  .discriminatedUnion('accountType', [
    z.object({
      ...registerCommon,
      accountType: z.literal('student'),
      studentType: z.enum(['national', 'international'], t('Selecione o tipo de estudante')),
      country: z.string().optional(),
    }),
    z.object({
      ...registerCommon,
      accountType: z.literal('landlord'),
      landlordType: z.enum(['individual', 'property_manager'], t('Selecione o tipo de senhorio')),
      companyName: z.string().optional(),
      nif: z.string().optional(),
    }),
  ])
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
      } else if (!isValidPortugueseNif(data.nif)) {
        ctx.addIssue({ code: 'custom', message: t('NIF inválido'), path: ['nif'] });
      }
    }

    if (data.password !== data.confirmPassword) {
      ctx.addIssue({
        code: 'custom',
        message: t('As palavras-passe não coincidem'),
        path: ['confirmPassword'],
      });
    }
  });

export type RegisterInput = z.infer<typeof registerSchema>;
export type AccountType = RegisterInput['accountType'];
export type StudentType = Extract<RegisterInput, { accountType: 'student' }>['studentType'];
export type LandlordType = Extract<RegisterInput, { accountType: 'landlord' }>['landlordType'];

/**
 * Forma "achatada" do formulário para o react-hook-form: o accountType e o
 * subtipo começam por preencher e só são preenchidos nos passos 1 e 2.
 */
export type RegisterFormValues = {
  accountType?: AccountType;
  studentType?: StudentType;
  country?: string;
  landlordType?: LandlordType;
  companyName?: string;
  nif?: string;
  name: string;
  email: string;
  password: string;
  confirmPassword: string;
  acceptTerms: boolean;
};

/** Nova palavra-passe (link de repor palavra-passe). Mesmas regras do registo. */
export const newPasswordSchema = z
  .object({ password: registerCommon.password, confirmPassword: z.string() })
  .refine((data) => data.password === data.confirmPassword, {
    message: t('As palavras-passe não coincidem'),
    path: ['confirmPassword'],
  });
export type NewPasswordInput = z.infer<typeof newPasswordSchema>;
