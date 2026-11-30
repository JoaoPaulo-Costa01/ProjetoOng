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

const nameSchema = z
  .string({ required_error: 'Informe o nome (2 a 60 letras)' })
  .trim()
  .min(2, 'Informe o nome (2 a 60 letras)')
  .max(60, 'Informe o nome (2 a 60 letras)');
const speciesSchema = z.enum(['DOG', 'CAT', 'OTHER'], {
  errorMap: () => ({ message: 'Selecione a espécie' }),
});
const sizeSchema = z.enum(['SMALL', 'MEDIUM', 'LARGE'], {
  errorMap: () => ({ message: 'Selecione o porte' }),
});
const sexSchema = z.enum(['MALE', 'FEMALE'], {
  errorMap: () => ({ message: 'Selecione o sexo' }),
});
const entryDateSchema = z
  .string({ required_error: 'Informe a data de entrada' })
  .trim()
  .refine(isValidCalendarDate, 'Informe uma data de entrada válida (AAAA-MM-DD)')
  .refine((d) => !isFutureDate(d), 'A data de entrada não pode ser futura');
const animalFields = {
  name: nameSchema,
  species: speciesSchema,
  size: sizeSchema,
  sex: sexSchema,
  breed: optionalTrimmedString(60, 'A raça deve ter no máximo 60 caracteres'),
  ageYears: optionalIntField(0, 30, 'Anos'),
  ageMonths: optionalIntField(0, 11, 'Meses'),
  entryDate: entryDateSchema,
  notes: optionalTrimmedString(500, 'As observações devem ter no máximo 500 caracteres'),
};

export const createAnimalSchema = z
  .object(animalFields)
  .superRefine((data, ctx) => {
    if (data.ageYears === undefined && data.ageMonths === undefined) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        path: ['ageYears'],
        message: 'Informe a idade em anos e/ou meses',
      });
    }
  });

const optionalNullableText = (max: number, maxMessage: string) =>
  z
    .string()
    .trim()
    .max(max, maxMessage)
    .optional()
    .transform((value) =>
      value === undefined ? undefined : value.length > 0 ? value : null
    );

const adoptionDateSchema = z
  .string({ required_error: 'Informe a data de adoção' })
  .trim()
  .refine(isValidCalendarDate, 'Informe uma data de adoção válida (AAAA-MM-DD)')
  .refine((date) => !isFutureDate(date), 'A data de adoção não pode ser futura');

export const updateAnimalSchema = z.object({
  name: animalFields.name.optional(),
  species: animalFields.species.optional(),
  size: animalFields.size.optional(),
  sex: animalFields.sex.optional(),
  breed: optionalNullableText(60, 'A raça deve ter no máximo 60 caracteres'),
  ageYears: animalFields.ageYears,
  ageMonths: animalFields.ageMonths,
  entryDate: animalFields.entryDate.optional(),
  notes: optionalNullableText(500, 'As observações devem ter no máximo 500 caracteres'),
  status: z.enum(['AVAILABLE', 'IN_TREATMENT', 'ADOPTED']).optional(),
  statusNote: optionalNullableText(
    300,
    'O motivo da mudança deve ter no máximo 300 caracteres'
  ),
});

export const adoptAnimalSchema = z.object({
  adoptionDate: adoptionDateSchema,
  notes: optionalNullableText(
    300,
    'As observações devem ter no máximo 300 caracteres'
  ),
});

export const reactivateAnimalSchema = z.object({
  notes: optionalNullableText(
    300,
    'O motivo da devolução deve ter no máximo 300 caracteres'
  ),
});

const optionalQueryEnum = <T extends [string, ...string[]]>(
  values: T,
  message: string
) =>
  z.preprocess(
    (val) => (val === '' || val === undefined ? undefined : val),
    z.enum(values, { errorMap: () => ({ message }) }).optional()
  );

export const listAnimalsQuerySchema = z.object({
  status: optionalQueryEnum(
    ['AVAILABLE', 'IN_TREATMENT', 'ADOPTED'],
    'Status inválido'
  ),
  species: optionalQueryEnum(['DOG', 'CAT', 'OTHER'], 'Espécie inválida'),
  q: z
    .string()
    .trim()
    .max(60, 'A busca deve ter no máximo 60 caracteres')
    .optional()
    .transform((val) => (val && val.length > 0 ? val : undefined)),
  page: z.preprocess(
    (val) => (val === '' || val === undefined ? 1 : Number(val)),
    z
      .number({ invalid_type_error: 'Página inválida' })
      .int('Página inválida')
      .min(1, 'Página deve ser no mínimo 1')
  ),
  pageSize: z.preprocess(
    (val) => (val === '' || val === undefined ? 20 : Number(val)),
    z
      .number({ invalid_type_error: 'Tamanho de página inválido' })
      .int('Tamanho de página inválido')
      .min(1, 'Tamanho de página deve ser entre 1 e 50')
      .max(50, 'Tamanho de página deve ser entre 1 e 50')
  ),
});
