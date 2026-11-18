import { z } from 'zod';
import {
  DASHBOARD_BLOCK_IDS,
  DASHBOARD_KPI_IDS,
  DASHBOARD_SECTION_IDS,
  atLeastOneDashboardSectionVisible,
  mergeDashboardVisibility,
  type DashboardVisibility,
} from '../dashboard/dashboardVisibilityDefaults';

const nonEmptyStringArray = (label: string) =>
  z.array(z.string().min(1)).min(1, `${label} : au moins une valeur requise`);

const currencyCode = z
  .string()
  .regex(/^[A-Z]{3}$/, 'Format devise invalide (ex: EUR, USD)');

const budgetCurrenciesArray = z
  .array(currencyCode)
  .min(1, 'Devises : au moins une valeur requise');

const sectionShape = Object.fromEntries(
  DASHBOARD_SECTION_IDS.map((id) => [id, z.boolean()])
) as Record<(typeof DASHBOARD_SECTION_IDS)[number], z.ZodBoolean>;

const blockShape = Object.fromEntries(
  DASHBOARD_BLOCK_IDS.map((id) => [id, z.boolean()])
) as Record<(typeof DASHBOARD_BLOCK_IDS)[number], z.ZodBoolean>;

const kpiShape = Object.fromEntries(
  DASHBOARD_KPI_IDS.map((id) => [id, z.boolean()])
) as Record<(typeof DASHBOARD_KPI_IDS)[number], z.ZodBoolean>;

const dashboardVisibilityShape = z.object({
  sections: z.object(sectionShape),
  blocks: z.object(blockShape),
  kpis: z.object(kpiShape),
});

export const DashboardVisibilitySchema = z
  .preprocess((val) => mergeDashboardVisibility(val), dashboardVisibilityShape)
  .refine(atLeastOneDashboardSectionVisible, {
    message: 'Au moins une section du tableau de bord doit rester visible',
  });

export const REFERENTIAL_FIELDS = [
  'bilateralTypes',
  'bilateralDomains',
  'multilateralTypes',
  'multilateralTargetGroups',
  'budgetCurrencies',
  'tunisianPartners',
  'foreignPartners',
  'implementationPartners',
  'financialPartners',
  'projectManagers',
  'contactNames',
  'responsibleDepartments',
  'multilateralEmails',
  'materialBeneficiaries',
] as const;

export type ReferentialField = (typeof REFERENTIAL_FIELDS)[number];

export const checkValueUsageSchema = z.object({
  field: z.enum(REFERENTIAL_FIELDS),
  value: z.string().min(1, 'La valeur ne peut pas être vide'),
});

const emailArray = z.array(z.string().email('Email invalide')).default([]);

export const AdminSettingsSchema = z
  .object({
    bilateralTypes: nonEmptyStringArray('Types bilatéraux'),
    bilateralDomains: nonEmptyStringArray('Domaines bilatéraux'),
    multilateralTypes: nonEmptyStringArray('Types multilatéraux'),
    multilateralTargetGroups: nonEmptyStringArray('Groupes cibles multilatéraux'),
    budgetCurrencies: budgetCurrenciesArray,
    tunisianPartners: z.array(z.string().min(1)).default([]),
    foreignPartners: z.array(z.string().min(1)).default([]),
    implementationPartners: z.array(z.string().min(1)).default([]),
    financialPartners: z.array(z.string().min(1)).default([]),
    projectManagers: z.array(z.string().min(1)).default([]),
    contactNames: z.array(z.string().min(1)).default([]),
    responsibleDepartments: z.array(z.string().min(1)).default([]),
    multilateralEmails: emailArray,
    materialBeneficiaries: z.array(z.string().min(1)).default([]),
    dashboardVisibility: DashboardVisibilitySchema,
  });

export const UpdateAdminSettingsSchema = AdminSettingsSchema;

export type AdminSettingsInput = z.infer<typeof AdminSettingsSchema>;
export type { DashboardVisibility };
