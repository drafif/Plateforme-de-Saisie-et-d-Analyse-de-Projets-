import { AuditActionType } from '@prisma/client';
import { z } from 'zod';

export const ClientExportAuditSchema = z.object({
  projectId: z.string().uuid().nullable(),
  projectLabel: z.string().max(500).nullable(),
  description: z.string().min(1, 'Description obligatoire').max(5000),
});

export type ClientExportAuditInput = z.infer<typeof ClientExportAuditSchema>;

export const AUDIT_SORT_FIELDS = [
  'timestamp',
  'userDisplayName',
  'actionType',
  'projectLabel',
  'description',
] as const;

/** Un paramètre vide (`?search=`) équivaut à l'absence de filtre. */
const optionalParam = <T extends z.ZodTypeAny>(schema: T) =>
  z.preprocess((value) => (value === '' ? undefined : value), schema.optional());

export const ListAuditLogsQuerySchema = z.object({
  page: z.coerce.number().int().min(1).max(1_000_000).default(1),
  pageSize: z.coerce.number().int().min(1).max(100).default(25),
  search: optionalParam(z.string().trim().max(200)),
  actionType: optionalParam(z.nativeEnum(AuditActionType)),
  projectId: optionalParam(z.string().uuid()),
  from: optionalParam(z.string().datetime()),
  to: optionalParam(z.string().datetime()),
  sortBy: z.enum(AUDIT_SORT_FIELDS).default('timestamp'),
  sortOrder: z.enum(['asc', 'desc']).default('desc'),
});

export type ListAuditLogsQuery = z.infer<typeof ListAuditLogsQuerySchema>;
