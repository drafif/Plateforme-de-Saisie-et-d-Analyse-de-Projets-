import { z } from 'zod';

export const ClientExportAuditSchema = z.object({
  projectId: z.string().uuid().nullable(),
  projectLabel: z.string().max(500).nullable(),
  description: z.string().min(1, 'Description obligatoire').max(5000),
});

export type ClientExportAuditInput = z.infer<typeof ClientExportAuditSchema>;
