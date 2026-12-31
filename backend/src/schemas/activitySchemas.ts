import { z } from 'zod';
import { resolveBeneficiaries } from '../utils/activityBeneficiaries';
import { getActivityIssues } from '../utils/activityRules';

const headcount = z
  .number()
  .int('Effectif entier attendu')
  .min(0, 'Effectif négatif interdit')
  .nullable()
  .optional();

/** `count` : ancien format, encore accepté (demandes en attente, écrans actuels). */
export const ActivityBeneficiarySchema = z
  .object({
    label: z.string().trim().min(1, 'Label bénéficiaire obligatoire'),
    planned: headcount,
    actual: headcount,
    count: z.number().int().positive('Nombre doit être positif').optional(),
  })
  .refine((b) => b.planned !== undefined || b.actual !== undefined || b.count !== undefined, {
    message: 'Effectif obligatoire',
    path: ['planned'],
  });

const activityDate = z
  .string()
  .datetime({ message: 'Format date invalide' })
  .nullable()
  .optional();

const ActivityObjectSchema = z.object({
  label: z.string().trim().min(1, 'Label activité obligatoire').max(1000),
  status: z.enum(['planifiee', 'realisee']).default('planifiee'),
  beneficiaries: z.array(ActivityBeneficiarySchema).default([]),
  /** Une chaîne vide vaut « non renseigné ». */
  result: z
    .string()
    .nullable()
    .transform((value) => value?.trim() || null)
    .optional(),
  startDate: activityDate,
  endDate: activityDate,
});

export const CreateActivitySchema = ActivityObjectSchema.superRefine((data, ctx) => {
  const beneficiaries = resolveBeneficiaries(data.beneficiaries, data.status);
  for (const { path, message } of getActivityIssues({ ...data, beneficiaries })) {
    ctx.addIssue({ code: z.ZodIssueCode.custom, message, path: [path] });
  }
});

/** Patch partiel : les règles sur l'état final sont appliquées par `ActivityService`. */
export const UpdateActivitySchema = ActivityObjectSchema.partial();

export type CreateActivityInput = z.infer<typeof CreateActivitySchema>;
export type UpdateActivityInput = z.infer<typeof UpdateActivitySchema>;
