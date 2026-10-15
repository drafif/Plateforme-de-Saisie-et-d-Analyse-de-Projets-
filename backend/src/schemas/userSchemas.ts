import { z } from 'zod';

export const CreateUserSchema = z.object({
  lastName: z.string().min(1, 'Nom obligatoire'),
  firstName: z.string().min(1, 'Prénom obligatoire'),
  position: z.string().min(1, 'Poste obligatoire'),
  profile: z.enum(['admin', 'user']),
  email: z.string().email('Email invalide'),
  password: z.string().min(4, 'Mot de passe trop court'),
  active: z.boolean().default(true),
});

export const UpdateUserSchema = z.object({
  lastName: z.string().min(1).optional(),
  firstName: z.string().min(1).optional(),
  position: z.string().min(1).optional(),
  profile: z.enum(['admin', 'user']).optional(),
  email: z.string().email().optional(),
  password: z.string().min(4).optional(),
  active: z.boolean().optional(),
});

export type CreateUserInput = z.infer<typeof CreateUserSchema>;
export type UpdateUserInput = z.infer<typeof UpdateUserSchema>;
