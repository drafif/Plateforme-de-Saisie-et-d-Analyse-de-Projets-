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
    }
  }

  async updateSettings(data: unknown, userId: string) {
    const validated = AdminSettingsSchema.parse(data);

    return prisma.$transaction(async (tx) => {
      const existing = await tx.adminSettings.findFirst({
        orderBy: { updatedAt: 'desc' },
      });

      if (existing) {
        return tx.adminSettings.update({
          where: { id: existing.id },
          data: {
            bilateralTypes: toInputJson(validated.bilateralTypes),
            bilateralDomains: toInputJson(validated.bilateralDomains),
            multilateralTypes: toInputJson(validated.multilateralTypes),
            multilateralTargetGroups: toInputJson(validated.multilateralTargetGroups),
            budgetCurrencies: toInputJson(validated.budgetCurrencies),
            dashboardVisibility: toInputJson(validated.dashboardVisibility),
            updatedBy: userId,
          },
        });
      }

      return tx.adminSettings.create({
        data: {
          bilateralTypes: toInputJson(validated.bilateralTypes),
          bilateralDomains: toInputJson(validated.bilateralDomains),
          multilateralTypes: toInputJson(validated.multilateralTypes),
          multilateralTargetGroups: toInputJson(validated.multilateralTargetGroups),
          budgetCurrencies: toInputJson(validated.budgetCurrencies),
          dashboardVisibility: toInputJson(validated.dashboardVisibility),
          updatedBy: userId,
        },
      });
    });
  }
}
