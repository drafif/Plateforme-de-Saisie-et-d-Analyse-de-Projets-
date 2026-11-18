import { Prisma } from '@prisma/client';
import { prisma } from '../config/database';
import { AdminSettingsSchema, type ReferentialField } from '../schemas/adminSettingsSchemas';
import {
  buildDefaultDashboardVisibility,
  mergeDashboardVisibility,
} from '../dashboard/dashboardVisibilityDefaults';

const defaultBudgetCurrencies = ['EUR', 'USD', 'GBP', 'CHF', 'JPY', 'CAD'];

const defaultSettings = {
  bilateralTypes: ['Coopération technique'],
  bilateralDomains: ['Santé'],
  multilateralTypes: ['Programme'],
  multilateralTargetGroups: ['Jeunes'],
  budgetCurrencies: defaultBudgetCurrencies,
  tunisianPartners: [] as string[],
  foreignPartners: [] as string[],
  implementationPartners: [] as string[],
  financialPartners: [] as string[],
  projectManagers: [] as string[],
  contactNames: [] as string[],
  responsibleDepartments: [] as string[],
  multilateralEmails: [] as string[],
  materialBeneficiaries: ['Autre'] as string[],
  dashboardVisibility: buildDefaultDashboardVisibility(),
};

function toInputJson(value: unknown): Prisma.InputJsonValue {
  return JSON.parse(JSON.stringify(value)) as Prisma.InputJsonValue;
}

function mergeBudgetCurrencies(raw: unknown): string[] {
  if (!Array.isArray(raw) || raw.length === 0) {
    return [...defaultBudgetCurrencies];
  }
  const filtered = raw.filter(
    (item): item is string => typeof item === 'string' && /^[A-Z]{3}$/.test(item)
  );
  return filtered.length > 0 ? filtered : [...defaultBudgetCurrencies];
}

function mergeStringArray(raw: unknown): string[] {
  if (!Array.isArray(raw)) return [];
  return raw.filter((item): item is string => typeof item === 'string' && item.trim().length > 0);
}

/** Clé canonique : trim, espaces multiples → un, minuscules, sans diacritiques. */
function toCanonicalKey(s: string): string {
  return s
    .trim()
    .replace(/\s+/g, ' ')
    .toLowerCase()
    .normalize('NFD')
    .replace(/[̀-ͯ]/g, '');
}

/** Déduplique un tableau de strings par clé canonique (garde le premier). */
function deduplicateByCanonical(arr: string[]): string[] {
  const seen = new Set<string>();
  return arr.filter((item) => {
    const key = toCanonicalKey(item);
    if (seen.has(key)) return false;
    seen.add(key);
    return true;
  });
}

export class AdminSettingsService {
  async getSettings() {
    const settings = await prisma.adminSettings.findFirst({
      orderBy: { updatedAt: 'desc' },
    });

    if (!settings) {
      return defaultSettings;
    }

    return {
      bilateralTypes: settings.bilateralTypes as string[],
      bilateralDomains: settings.bilateralDomains as string[],
      multilateralTypes: settings.multilateralTypes as string[],
      multilateralTargetGroups: settings.multilateralTargetGroups as string[],
      budgetCurrencies: mergeBudgetCurrencies(settings.budgetCurrencies),
      tunisianPartners: mergeStringArray(settings.tunisianPartners),
      foreignPartners: mergeStringArray(settings.foreignPartners),
      implementationPartners: mergeStringArray(settings.implementationPartners),
      financialPartners: mergeStringArray(settings.financialPartners),
      projectManagers: mergeStringArray(settings.projectManagers),
      contactNames: mergeStringArray(settings.contactNames),
      responsibleDepartments: mergeStringArray(settings.responsibleDepartments),
      multilateralEmails: mergeStringArray(settings.multilateralEmails),
      materialBeneficiaries: mergeStringArray(settings.materialBeneficiaries),
      dashboardVisibility: mergeDashboardVisibility(settings.dashboardVisibility),
    };
  }

  async checkValueUsage(field: ReferentialField, value: string): Promise<number> {
    switch (field) {
      case 'bilateralTypes':
        return prisma.project.count({ where: { projectTypeBilateral: value } });

      case 'multilateralTypes':
        return prisma.project.count({ where: { projectTypeMultilateral: value } });

      case 'budgetCurrencies':
        return prisma.project.count({ where: { budgetCurrencySymbol: value } });

      case 'bilateralDomains':
        return prisma.project.count({
          where: { domainsBilateral: { string_contains: value } },
        });

      case 'multilateralTargetGroups':
        return prisma.project.count({
          where: { targetGroups: { string_contains: value } },
        });

      case 'tunisianPartners':
        return prisma.project.count({ where: { tunisianPartner: value } });

      case 'foreignPartners':
        return prisma.project.count({ where: { foreignPartner: value } });

      case 'implementationPartners':
        return prisma.project.count({ where: { implementationPartner: value } });

      case 'financialPartners':
        return prisma.project.count({ where: { financialPartner: value } });

      case 'projectManagers':
        return prisma.project.count({ where: { projectManager: value } });

      case 'contactNames':
        return prisma.project.count({ where: { contactName: value } });

      case 'responsibleDepartments':
        return prisma.project.count({ where: { responsibleDepartment: value } });

      case 'multilateralEmails':
        return prisma.project.count({ where: { emailMultilateral: value } });

      case 'materialBeneficiaries':
        return prisma.material.count({ where: { beneficiary: value } });
    }
  }

  async updateSettings(data: unknown, userId: string) {
    const validated = AdminSettingsSchema.parse(data);

    // Déduplication canonique sur tous les référentiels textuels
    const dedupedMaterialBeneficiaries = deduplicateByCanonical(validated.materialBeneficiaries);
    // Protection de "Autre" : toujours présent dans le référentiel
    if (!dedupedMaterialBeneficiaries.some((v) => toCanonicalKey(v) === 'autre')) {
      dedupedMaterialBeneficiaries.push('Autre');
    }

    const deduped = {
      ...validated,
      bilateralTypes: deduplicateByCanonical(validated.bilateralTypes),
      bilateralDomains: deduplicateByCanonical(validated.bilateralDomains),
      multilateralTypes: deduplicateByCanonical(validated.multilateralTypes),
      multilateralTargetGroups: deduplicateByCanonical(validated.multilateralTargetGroups),
      tunisianPartners: deduplicateByCanonical(validated.tunisianPartners),
      foreignPartners: deduplicateByCanonical(validated.foreignPartners),
      implementationPartners: deduplicateByCanonical(validated.implementationPartners),
      financialPartners: deduplicateByCanonical(validated.financialPartners),
      projectManagers: deduplicateByCanonical(validated.projectManagers),
      contactNames: deduplicateByCanonical(validated.contactNames),
      responsibleDepartments: deduplicateByCanonical(validated.responsibleDepartments),
      multilateralEmails: [...new Set(validated.multilateralEmails.map((e) => e.toLowerCase()))],
      materialBeneficiaries: dedupedMaterialBeneficiaries,
    };

    return prisma.$transaction(async (tx) => {
      const existing = await tx.adminSettings.findFirst({
        orderBy: { updatedAt: 'desc' },
      });

      // Migration : matériels orphelins (bénéficiaire supprimé) → "Autre"
      if (existing) {
        const previousBeneficiaries = mergeStringArray(existing.materialBeneficiaries);
        const newCanonicalSet = new Set(deduped.materialBeneficiaries.map(toCanonicalKey));
        const removedValues = previousBeneficiaries.filter(
          (v) => !newCanonicalSet.has(toCanonicalKey(v))
        );
        for (const removed of removedValues) {
          await tx.material.updateMany({
            where: { beneficiary: removed },
            data: { beneficiary: 'Autre' },
          });
        }
      }

      const settingsData = {
        bilateralTypes: toInputJson(deduped.bilateralTypes),
        bilateralDomains: toInputJson(deduped.bilateralDomains),
        multilateralTypes: toInputJson(deduped.multilateralTypes),
        multilateralTargetGroups: toInputJson(deduped.multilateralTargetGroups),
        budgetCurrencies: toInputJson(deduped.budgetCurrencies),
        tunisianPartners: toInputJson(deduped.tunisianPartners),
        foreignPartners: toInputJson(deduped.foreignPartners),
        implementationPartners: toInputJson(deduped.implementationPartners),
        financialPartners: toInputJson(deduped.financialPartners),
        projectManagers: toInputJson(deduped.projectManagers),
        contactNames: toInputJson(deduped.contactNames),
        responsibleDepartments: toInputJson(deduped.responsibleDepartments),
        multilateralEmails: toInputJson(deduped.multilateralEmails),
        materialBeneficiaries: toInputJson(deduped.materialBeneficiaries),
        dashboardVisibility: toInputJson(deduped.dashboardVisibility),
        updatedBy: userId,
      };

      if (existing) {
        return tx.adminSettings.update({
          where: { id: existing.id },
          data: settingsData,
        });
      }

      return tx.adminSettings.create({ data: settingsData });
    });
  }
}
