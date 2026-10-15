import { z } from 'zod';

export const ActivityBeneficiarySchema = z.object({
  label: z.string().min(1, 'Label bénéficiaire obligatoire'),
  count: z.number().int().positive('Nombre doit être positif'),
});

const ActivityObjectSchema = z.object({
  label: z.string().min(1, 'Label activité obligatoire').max(1000),
  status: z.enum(['planifiee', 'realisee']),
  beneficiaries: z.array(ActivityBeneficiarySchema).default([]),
  result: z.string().min(1, 'Résultat obligatoire'),
  startDate: z.string().datetime({ message: 'Format date invalide' }),
  endDate: z.string().datetime({ message: 'Format date invalide' }),
});

export const CreateActivitySchema = ActivityObjectSchema.refine(
  (data) => new Date(data.startDate) <= new Date(data.endDate),
  {
    message: 'Date fin doit être après date début',
    path: ['endDate'],
  }
);

export const UpdateActivitySchema = ActivityObjectSchema.partial();

export type CreateActivityInput = z.infer<typeof CreateActivitySchema>;
export type UpdateActivityInput = z.infer<typeof UpdateActivitySchema>;
