import { z } from 'zod';

const nonEmptyStringArray = (label: string) =>
  z.array(z.string().min(1)).min(1, `${label} : au moins une valeur requise`);

export const AdminSettingsSchema = z.object({
  bilateralTypes: nonEmptyStringArray('Types bilatéraux'),
  bilateralDomains: nonEmptyStringArray('Domaines bilatéraux'),
  multilateralTypes: nonEmptyStringArray('Types multilatéraux'),
  multilateralTargetGroups: nonEmptyStringArray('Groupes cibles multilatéraux'),
});

export const UpdateAdminSettingsSchema = AdminSettingsSchema;

export type AdminSettingsInput = z.infer<typeof AdminSettingsSchema>;
