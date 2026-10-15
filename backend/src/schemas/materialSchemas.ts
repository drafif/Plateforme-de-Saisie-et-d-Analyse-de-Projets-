import { z } from 'zod';

export const CreateMaterialSchema = z.object({
  reference: z.string().min(1, 'Référence obligatoire').max(100),
  label: z.string().min(1, 'Label obligatoire').max(500),
  quantity: z.number().int().positive('Quantité doit être positive'),
  price: z.number().positive('Prix doit être positif'),
});

export const UpdateMaterialSchema = CreateMaterialSchema.partial();

export type CreateMaterialInput = z.infer<typeof CreateMaterialSchema>;
export type UpdateMaterialInput = z.infer<typeof UpdateMaterialSchema>;
