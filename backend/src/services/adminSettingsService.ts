import { prisma } from '../config/database';
import { AdminSettingsSchema } from '../schemas/adminSettingsSchemas';

const defaultSettings = {
  bilateralTypes: ['Coopération technique'],
  bilateralDomains: ['Santé'],
  multilateralTypes: ['Programme'],
  multilateralTargetGroups: ['Jeunes'],
};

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
    };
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
            bilateralTypes: validated.bilateralTypes,
            bilateralDomains: validated.bilateralDomains,
            multilateralTypes: validated.multilateralTypes,
            multilateralTargetGroups: validated.multilateralTargetGroups,
            updatedBy: userId,
          },
        });
      }

      return tx.adminSettings.create({
        data: {
          bilateralTypes: validated.bilateralTypes,
          bilateralDomains: validated.bilateralDomains,
          multilateralTypes: validated.multilateralTypes,
          multilateralTargetGroups: validated.multilateralTargetGroups,
          updatedBy: userId,
        },
      });
    });
  }
}
