import { z } from 'zod';

export const ApproveRequestSchema = z.object({
  overrides: z.record(z.unknown()).nullish(),
  note: z.string().trim().max(2000, 'Note trop longue (max 2000 caractères)').nullish(),
});

export const RejectRequestSchema = z.object({
  globalNote: z.string().trim().min(3, 'Note de rejet obligatoire (min 3 caractères)'),
  fieldNotes: z.record(z.string()).optional(),
});

export const ResubmitRequestSchema = z.object({
  payload: z.record(z.unknown()),
});

export type ApproveRequestInput = z.infer<typeof ApproveRequestSchema>;
export type RejectRequestInput = z.infer<typeof RejectRequestSchema>;
export type ResubmitRequestInput = z.infer<typeof ResubmitRequestSchema>;
