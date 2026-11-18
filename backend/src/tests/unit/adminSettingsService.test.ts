import { AdminSettingsService } from '../../services/adminSettingsService';
import { buildDefaultDashboardVisibility } from '../../dashboard/dashboardVisibilityDefaults';

const tx = {
  adminSettings: {
    findFirst: jest.fn(),
    create: jest.fn(),
    update: jest.fn(),
  },
  material: {
    updateMany: jest.fn(),
  },
};

const prismaAdminSettings = { findFirst: jest.fn() };

jest.mock('../../config/database', () => ({
  prisma: {
    adminSettings: {
      findFirst: (...a: unknown[]) => prismaAdminSettings.findFirst(...a),
    },
    $transaction: (fn: (client: unknown) => unknown) => fn(tx),
  },
}));

const service = new AdminSettingsService();

const validSettings = {
  bilateralTypes: ['Type A'],
  bilateralDomains: ['Domaine A'],
  multilateralTypes: ['Programme A'],
  multilateralTargetGroups: ['Groupe A'],
  budgetCurrencies: ['EUR', 'USD'],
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

beforeEach(() => {
  tx.adminSettings.create.mockResolvedValue({ id: 'settings-1' });
  tx.adminSettings.update.mockResolvedValue({ id: 'settings-1' });
  tx.material.updateMany.mockResolvedValue({ count: 0 });
});

describe('AdminSettingsService.getSettings', () => {
  test('retourne la configuration enregistrée', async () => {
    prismaAdminSettings.findFirst.mockResolvedValue({
      id: 'settings-1',
      ...validSettings,
    });

    await expect(service.getSettings()).resolves.toEqual(validSettings);
  });

  test("retourne des valeurs par défaut non vides quand rien n'est enregistré", async () => {
    prismaAdminSettings.findFirst.mockResolvedValue(null);

    const settings = await service.getSettings();

    expect(settings.bilateralTypes.length).toBeGreaterThan(0);
    expect(settings.bilateralDomains.length).toBeGreaterThan(0);
    expect(settings.multilateralTypes.length).toBeGreaterThan(0);
    expect(settings.multilateralTargetGroups.length).toBeGreaterThan(0);
    expect(settings.dashboardVisibility.sections.common).toBe(true);
  });

  test('fusionne dashboardVisibility null avec les défauts', async () => {
    prismaAdminSettings.findFirst.mockResolvedValue({
      id: 'settings-1',
      ...validSettings,
      dashboardVisibility: null,
    });

    const settings = await service.getSettings();
    expect(settings.dashboardVisibility.blocks['common.financial']).toBe(true);
  });

  test("retourne tous les référentiels et rien d'autre", async () => {
    prismaAdminSettings.findFirst.mockResolvedValue({
      id: 'settings-1',
      updatedBy: 'user-1',
      ...validSettings,
    });

    expect(Object.keys(await service.getSettings()).sort()).toEqual([
      'bilateralDomains',
      'bilateralTypes',
      'budgetCurrencies',
      'contactNames',
      'dashboardVisibility',
      'financialPartners',
      'foreignPartners',
      'implementationPartners',
      'materialBeneficiaries',
      'multilateralEmails',
      'multilateralTargetGroups',
      'multilateralTypes',
      'projectManagers',
      'responsibleDepartments',
      'tunisianPartners',
    ]);
  });

  test('lit la configuration la plus récemment modifiée', async () => {
    prismaAdminSettings.findFirst.mockResolvedValue(null);

    await service.getSettings();

    expect(prismaAdminSettings.findFirst).toHaveBeenCalledWith({
      orderBy: { updatedAt: 'desc' },
    });
  });
});

describe('AdminSettingsService.updateSettings', () => {
  test('met à jour la configuration existante', async () => {
    tx.adminSettings.findFirst.mockResolvedValue({ id: 'settings-1' });

    await service.updateSettings(validSettings, 'user-1');

    expect(tx.adminSettings.update).toHaveBeenCalledWith({
      where: { id: 'settings-1' },
      data: { ...validSettings, updatedBy: 'user-1' },
    });
    expect(tx.adminSettings.create).not.toHaveBeenCalled();
  });

  test('crée la configuration au premier enregistrement', async () => {
    tx.adminSettings.findFirst.mockResolvedValue(null);

    await service.updateSettings(validSettings, 'user-1');

    expect(tx.adminSettings.create).toHaveBeenCalledWith({
      data: { ...validSettings, updatedBy: 'user-1' },
    });
    expect(tx.adminSettings.update).not.toHaveBeenCalled();
  });

  test("trace l'auteur de la modification", async () => {
    tx.adminSettings.findFirst.mockResolvedValue({ id: 'settings-1' });

    await service.updateSettings(validSettings, 'user-9');

    expect(tx.adminSettings.update.mock.calls[0][0].data.updatedBy).toBe('user-9');
  });

  test('rejette une configuration incomplète sans rien écrire', async () => {
    await expect(
      service.updateSettings({ bilateralTypes: ['A'] }, 'user-1')
    ).rejects.toThrow();
    expect(tx.adminSettings.create).not.toHaveBeenCalled();
    expect(tx.adminSettings.update).not.toHaveBeenCalled();
  });

  test('rejette un référentiel vidé', async () => {
    await expect(
      service.updateSettings({ ...validSettings, bilateralDomains: [] }, 'user-1')
    ).rejects.toThrow();
  });

  test("valide avant d'ouvrir la transaction", async () => {
    await expect(service.updateSettings(null, 'user-1')).rejects.toThrow();
    expect(tx.adminSettings.findFirst).not.toHaveBeenCalled();
  });

  test('ignore les référentiels non déclarés au schéma', async () => {
    tx.adminSettings.findFirst.mockResolvedValue({ id: 'settings-1' });

    await service.updateSettings(
      { ...validSettings, unknownReferential: ['X'] },
      'user-1'
    );

    expect(
      'unknownReferential' in tx.adminSettings.update.mock.calls[0][0].data
    ).toBe(false);
  });
});
