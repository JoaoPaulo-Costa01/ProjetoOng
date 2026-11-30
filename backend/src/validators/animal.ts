import { z } from 'zod';
import { isFutureDate, isValidCalendarDate } from '../utils/date';

const optionalTrimmedString = (max: number, maxMessage: string) =>
  z
    .string()
    .trim()
    .max(max, maxMessage)
    .optional()
    .transform((val) => (val && val.length > 0 ? val : null));

const optionalIntField = (min: number, max: number, label: string) =>
  z
    .union([z.string(), z.number()])
    .optional()
    .transform((val, ctx) => {
      if (val === undefined || val === null) return undefined;
      const str = String(val).trim();
      if (str === '') return undefined;
      const num = Number(str);
      if (!Number.isInteger(num) || num < min || num > max) {
        ctx.addIssue({
          code: z.ZodIssueCode.custom,
          message: `${label} deve ser um número inteiro entre ${min} e ${max}`,
        });
        return z.NEVER;
      }
      return num;
    });

export const createAnimalSchema = z
  .object({
    name: z
      .string({ required_error: 'Informe o nome (2 a 60 letras)' })
      .trim()
      .min(2, 'Informe o nome (2 a 60 letras)')
      .max(60, 'Informe o nome (2 a 60 letras)'),
    species: z.enum(['DOG', 'CAT', 'OTHER'], {
      errorMap: () => ({ message: 'Selecione a espécie' }),
    }),
    size: z.enum(['SMALL', 'MEDIUM', 'LARGE'], {
      errorMap: () => ({ message: 'Selecione o porte' }),
    }),
    sex: z.enum(['MALE', 'FEMALE'], {
      errorMap: () => ({ message: 'Selecione o sexo' }),
    }),
    breed: optionalTrimmedString(60, 'A raça deve ter no máximo 60 caracteres'),
    ageYears: optionalIntField(0, 30, 'Anos'),
    ageMonths: optionalIntField(0, 11, 'Meses'),
    entryDate: z
      .string({ required_error: 'Informe a data de entrada' })
      .trim()
      .refine(isValidCalendarDate, 'Informe uma data de entrada válida (AAAA-MM-DD)')
      .refine((d) => !isFutureDate(d), 'A data de entrada não pode ser futura'),
    notes: optionalTrimmedString(500, 'As observações devem ter no máximo 500 caracteres'),
  })
  .superRefine((data, ctx) => {
    if (data.ageYears === undefined && data.ageMonths === undefined) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        path: ['ageYears'],
        message: 'Informe a idade em anos e/ou meses',
      });
    }
  });
