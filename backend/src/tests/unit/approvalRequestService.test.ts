import { ApprovalRequestService } from '../../services/approvalRequestService';
import { ProjectService } from '../../services/projectService';

const tx = {
  project: { findUnique: jest.fn(), findMany: jest.fn(), create: jest.fn(), update: jest.fn(), delete: jest.fn() },
  activity: { create: jest.fn(), update: jest.fn() },
  material: { create: jest.fn() },
  projectApprovalRequest: { findUnique: jest.fn(), findFirst: jest.fn(), create: jest.fn(), update: jest.fn(), updateMany: jest.fn() },
};
const logAction = jest.fn();

jest.mock('../../config/database', () => ({
  prisma: {
    $transaction: (fn: (client: unknown) => unknown) => fn(tx),
    get projectApprovalRequest() {
      return tx.projectApprovalRequest;
    },
  },
}));
jest.mock('../../services/auditService', () => ({
  AuditService: jest.fn().mockImplementation(() => ({
    logAction: (...a: unknown[]) => logAction(...a),
  })),
}));
jest.mock('../../services/adminSettingsService', () => ({
  AdminSettingsService: jest.fn().mockImplementation(() => ({
    getSettings: jest.fn().mockResolvedValue({
      tunisianPartners: [],
      foreignPartners: [],
      implementationPartners: [],
      financialPartners: [],
      projectManagers: [],
      contactNames: [],
      responsibleDepartments: [],
      multilateralEmails: [],
    }),
  })),
}));

const service = new ApprovalRequestService();
const projectService = new ProjectService();

const createPayload = {
  type: 'bilateral',
  name: 'Projet',
  startDate: '2025-01-01T00:00:00.000Z',
  endDate: '2025-12-31T00:00:00.000Z',
  acronym: 'BIL',
  projectType: 'Coopération',
  continent: 'Afrique',
  country: 'Tunisie',
  tunisianPartner: 'TN',
  foreignPartner: 'FR',
  domains: ['Santé'],
};

function pending(actionType: string, payload: unknown, projectId: string | null = 'p1') {
  tx.projectApprovalRequest.findUnique.mockResolvedValue({
    id: 'r1', actionType, status: 'PENDING', projectId, projectName: 'Projet', requestedBy: 'u1', payload,
  });
}

const reviewedStatus = () => tx.projectApprovalRequest.update.mock.calls[0]?.[0].data.status;

beforeEach(() => {
  jest.clearAllMocks();
  tx.project.findMany.mockResolvedValue([]);
  tx.project.findUnique.mockResolvedValue({ id: 'p1', name: 'Projet', type: 'bilateral' });
  tx.project.create.mockResolvedValue({ id: 'p1', name: 'Projet' });
  tx.project.update.mockResolvedValue({ id: 'p1', name: 'Projet' });
});

describe('ApprovalRequestService.approveRequest', () => {
  test.each([
    ['overrides null', { overrides: null }],
    ['corps vide', {}],
  ])('approuve CREATE, UPDATE et DELETE avec %s', async (_label, body) => {
    for (const [action, payload] of [
      ['CREATE', createPayload],
      ['UPDATE', { previousValues: {}, proposedValues: { name: 'Nouveau' } }],
      ['DELETE', {}],
    ] as const) {
      tx.projectApprovalRequest.update.mockClear();
      pending(action, payload);
      await service.approveRequest('r1', 'admin', body);
      expect(reviewedStatus()).toBe('APPROVED');
    }
    expect(tx.project.create).toHaveBeenCalledTimes(1);
    expect(tx.project.update.mock.calls[0][0].data).toEqual({ name: 'Nouveau' });
    expect(tx.project.delete).toHaveBeenCalledTimes(1);
  });

  test('applique les corrections admin par-dessus les valeurs proposées', async () => {
    pending('UPDATE', { previousValues: {}, proposedValues: { name: 'Proposé', budgetTND: 100 } });
    await service.approveRequest('r1', 'admin', { overrides: { budgetTND: 250 } });
    expect(tx.project.update.mock.calls[0][0].data).toEqual({ name: 'Proposé', budgetTND: 250 });
  });

  test('refuse un budget transmis en texte', async () => {
    pending('UPDATE', { proposedValues: { name: 'Proposé' } });
    await expect(
      service.approveRequest('r1', 'admin', { overrides: { budgetTND: '250' } })
    ).rejects.toThrow();
    expect(tx.project.update).not.toHaveBeenCalled();
  });

  test('approuve la création d’un bilatéral sans acronyme', async () => {
    const { acronym: _acronym, ...withoutAcronym } = createPayload;
    tx.project.findMany.mockResolvedValue([]);
    tx.project.create.mockResolvedValue({ id: 'p1', name: 'Projet' });
    pending('CREATE', withoutAcronym, null);
    await service.approveRequest('r1', 'admin', {});
    expect(tx.project.create.mock.calls[0][0].data.acronym).toBeUndefined();
    expect(tx.projectApprovalRequest.update.mock.calls[0][0].data.status).toBe('APPROVED');
  });

  test('approuve le vidage de l’acronyme bilatéral', async () => {
    tx.project.findUnique.mockResolvedValue({ id: 'p1', type: 'bilateral' });
    tx.project.update.mockResolvedValue({ name: 'Projet' });
    pending('UPDATE', { previousValues: { acronym: 'BIL' }, proposedValues: { acronym: null } });
    await service.approveRequest('r1', 'admin', {});
    expect(tx.project.update.mock.calls[0][0].data).toEqual({ acronym: null });
  });

  test('enregistre l’acronyme multilatéral dans la bonne colonne', async () => {
    tx.project.findUnique.mockResolvedValue({ id: 'p1', name: 'Projet', type: 'multilateral' });
    pending('UPDATE', { proposedValues: { acronym: 'NEW' } });
    await service.approveRequest('r1', 'admin', {});
    expect(tx.project.update.mock.calls[0][0].data).toEqual({ acronymMultilateral: 'NEW' });
  });
});

describe('ApprovalRequestService.rejectRequest', () => {
  test('rejette avec une note valide', async () => {
    pending('UPDATE', {});
    await service.rejectRequest('r1', 'admin', { globalNote: 'Non' });
    expect(reviewedStatus()).toBe('REJECTED');
  });

  test.each(['no', '  a  '])('refuse la note trop courte « %s »', async (globalNote) => {
    await expect(service.rejectRequest('r1', 'admin', { globalNote })).rejects.toThrow('min 3 caractères');
  });
});

describe('ProjectService.updateProject — champs sensibles (profil user)', () => {
  // Reproduit la sérialisation JSON d'un Prisma.Decimal
  const decimal = (n: number) => ({ valueOf: () => n, toJSON: () => String(n) });
  const existing = (extra: Record<string, unknown>) => ({
    id: 'p1', name: 'Projet', displayCode: 'MULT-1', type: 'multilateral',
    acronymMultilateral: 'OLD', budgetTND: decimal(1000), activities: [], materials: [], ...extra,
  });
  const update = (data: Record<string, unknown>) =>
    projectService.updateProject('p1', { type: 'multilateral', ...data }, 'u1', false, 'user');

  test('un budget inchangé ne crée pas de demande', async () => {
    tx.project.findUnique.mockResolvedValue(existing({}));
    tx.project.update.mockResolvedValue(existing({}));
    await update({ budgetTND: 1000 });
    expect(tx.projectApprovalRequest.create).not.toHaveBeenCalled();
  });

  test('un budget modifié crée une demande avec des nombres', async () => {
    tx.project.findUnique.mockResolvedValue(existing({}));
    await update({ budgetTND: 2000 });
    expect(tx.projectApprovalRequest.create.mock.calls[0][0].data.payload).toEqual({
      previousValues: { budgetTND: 1000 },
      proposedValues: { budgetTND: 2000 },
    });
  });

  test('un acronyme multilatéral modifié attend la validation admin', async () => {
    tx.project.findUnique.mockResolvedValue(existing({}));
    await update({ acronym: 'NEW' });
    expect(tx.project.update).not.toHaveBeenCalled();
    expect(tx.projectApprovalRequest.create.mock.calls[0][0].data.payload).toEqual({
      previousValues: { acronym: 'OLD' },
      proposedValues: { acronym: 'NEW' },
    });
  });

  test('un acronyme vide équivaut à un acronyme absent', async () => {
    tx.project.findUnique.mockResolvedValue(existing({ acronymMultilateral: null }));
    tx.project.update.mockResolvedValue(existing({ acronymMultilateral: '' }));
    await update({ acronym: '' });
    expect(tx.projectApprovalRequest.create).not.toHaveBeenCalled();
  });
});

describe("ApprovalRequestService — activités et matériels d'une création", () => {
  const activity = {
    label: 'Atelier', status: 'planifiee', beneficiaries: [], result: 'OK',
    startDate: '2025-02-01T00:00:00.000Z', endDate: '2025-03-01T00:00:00.000Z',
  };
  const material = { reference: 'R1', label: 'PC', quantity: 4, price: 10, beneficiary: 'Autre' };

  test("les crée à l'approbation, activités numérotées dans l'ordre", async () => {
    pending('CREATE', { ...createPayload, activities: [activity, activity], materials: [material] }, null);
    await service.approveRequest('r1', 'admin', {});

    expect(tx.activity.create.mock.calls.map((c) => c[0].data.activityIndex)).toEqual([1, 2]);
    expect(tx.material.create).toHaveBeenCalledWith({ data: { projectId: 'p1', ...material } });
  });

  test("refuse une activité hors de la période du projet", async () => {
    pending('CREATE', { ...createPayload, activities: [{ label: 'Tard', endDate: '2999-01-01T00:00:00.000Z' }] }, null);
    await expect(service.approveRequest('r1', 'admin', {})).rejects.toThrow('« Tard »');
    expect(tx.activity.create).not.toHaveBeenCalled();
  });

  test('refuse un matériel invalide', async () => {
    pending('CREATE', { ...createPayload, materials: [{ ...material, quantity: 0 }] }, null);
    await expect(service.approveRequest('r1', 'admin', {})).rejects.toThrow();
    expect(reviewedStatus()).toBeUndefined();
  });
});

describe('ApprovalRequestService — corrections admin', () => {
  const requestUpdate = () => tx.projectApprovalRequest.update.mock.calls[0][0].data;
  const auditText = () => logAction.mock.calls[0][4] as string;

  test('conserve demandé → retenu et la note, dans la demande et le journal', async () => {
    pending('UPDATE', { previousValues: { budgetTND: 50 }, proposedValues: { budgetTND: 100 } });
    await service.approveRequest('r1', 'admin', { overrides: { budgetTND: 250 }, note: ' Plafond ' });

    expect(requestUpdate()).toMatchObject({
      requesterSeenAt: null,
      reviewNotes: { globalNote: 'Plafond', adminChanges: { budgetTND: { requested: 100, final: 250 } } },
    });
    expect(auditText()).toContain('budget TND (100 → 250)');
    expect(auditText()).toContain('Plafond');
  });

  test('ne signale pas une correction identique à la demande', async () => {
    pending('UPDATE', { proposedValues: { name: 'A' } });
    await service.approveRequest('r1', 'admin', { overrides: { name: 'A' } });
    expect(requestUpdate()).not.toHaveProperty('reviewNotes');
  });

  test('refuse de corriger un champ non prévu', async () => {
    pending('CREATE', createPayload, null);
    await expect(
      service.approveRequest('r1', 'admin', { overrides: { type: 'multilateral' } })
    ).rejects.toThrow('ne peut pas être corrigé');
  });

  test('applique une correction sur une création et rattache la demande au projet', async () => {
    pending('CREATE', createPayload, null);
    await service.approveRequest('r1', 'admin', { overrides: { name: 'Corrigé' } });
    expect(tx.project.create.mock.calls[0][0].data.name).toBe('Corrigé');
    expect(requestUpdate()).toMatchObject({ projectId: 'p1', projectDisplayCode: 'BILL-1' });
  });

  test("n'écrase pas les champs que l'utilisateur n'a pas modifiés", async () => {
    pending('UPDATE', {
      previousValues: { name: 'Ancien', budgetTND: 10 },
      proposedValues: { name: 'Ancien', budgetTND: 20 },
    });
    await service.approveRequest('r1', 'admin', {});
    expect(tx.project.update.mock.calls[0][0].data).toEqual({ budgetTND: 20 });
  });

  test('vide un budget facultatif', async () => {
    pending('UPDATE', { previousValues: { budgetDevise: 5 }, proposedValues: { budgetDevise: null } });
    await service.approveRequest('r1', 'admin', {});
    expect(tx.project.update.mock.calls[0][0].data).toEqual({ budgetDevise: null });
  });

  test('clôt les autres demandes en attente avant de supprimer le projet', async () => {
    pending('DELETE', {});
    await service.approveRequest('r1', 'admin', {});
    const call = tx.projectApprovalRequest.updateMany.mock.calls[0][0];
    expect(call.where).toEqual({ projectId: 'p1', status: 'PENDING', id: { not: 'r1' } });
    expect(call.data.status).toBe('REJECTED');
    expect(tx.projectApprovalRequest.updateMany.mock.invocationCallOrder[0]).toBeLessThan(
      tx.project.delete.mock.invocationCallOrder[0]
    );
  });

  test('ne marque comme vues que les décisions du demandeur', async () => {
    tx.projectApprovalRequest.updateMany.mockResolvedValue({ count: 2 });
    await expect(service.markDecisionsSeen('u1')).resolves.toBe(2);
    expect(tx.projectApprovalRequest.updateMany.mock.calls[0][0].where).toEqual({
      requestedBy: 'u1', status: { not: 'PENDING' }, requesterSeenAt: null,
    });
  });

  test('refuse de re-soumettre la modification d’un projet supprimé', async () => {
    tx.projectApprovalRequest.findUnique.mockResolvedValue({
      requestedBy: 'u1', status: 'REJECTED', actionType: 'UPDATE', projectId: null,
    });
    await expect(service.resubmitRequest('r1', 'u1', { payload: {} })).rejects.toThrow('supprimé');
  });
});

describe('ProjectService.updateProject — contenu de la demande', () => {
  const existing = {
    id: 'p1', name: 'Projet', displayCode: 'BILL-1', type: 'bilateral', acronym: 'BIL',
    budgetDevise: 100, budgetCurrencySymbol: 'EUR', description: 'Texte',
    startDate: new Date(), endDate: new Date(), activities: [], materials: [],
  };
  const update = (data: Record<string, unknown>) =>
    projectService.updateProject('p1', { type: 'bilateral', ...data }, 'u1', false, 'user');

  beforeEach(() => tx.project.findUnique.mockResolvedValue(existing));

  test('ne contient que les champs modifiés, la devise suivant son montant', async () => {
    await update({ name: 'Projet', acronym: 'BIL', budgetDevise: null, budgetCurrencySymbol: null });
    expect(tx.project.update).not.toHaveBeenCalled();
    expect(tx.projectApprovalRequest.create.mock.calls[0][0].data.payload).toEqual({
      previousValues: { budgetDevise: 100, budgetCurrencySymbol: 'EUR' },
      proposedValues: { budgetDevise: null, budgetCurrencySymbol: null },
    });
  });

  test('vider l’acronyme bilatéral attend la validation admin', async () => {
    await update({ acronym: null });
    expect(tx.project.update).not.toHaveBeenCalled();
    expect(tx.projectApprovalRequest.create.mock.calls[0][0].data.payload).toEqual({
      previousValues: { acronym: 'BIL' },
      proposedValues: { acronym: null },
    });
  });

  test('complète la demande en attente du même utilisateur', async () => {
    tx.projectApprovalRequest.findFirst.mockResolvedValueOnce({
      id: 'r9', payload: { previousValues: { name: 'Projet' }, proposedValues: { name: 'Neuf' } },
    });
    await update({ name: 'Projet', acronym: 'NEW' });
    expect(tx.projectApprovalRequest.findFirst.mock.calls[0][0].where.requestedBy).toBe('u1');
    expect(tx.projectApprovalRequest.update.mock.calls[0][0].data.payload).toEqual({
      previousValues: { name: 'Projet', acronym: 'BIL' },
      proposedValues: { name: 'Neuf', acronym: 'NEW' },
    });
  });

  test('journalise les champs directs appliqués avant la validation', async () => {
    tx.project.update.mockResolvedValue({ ...existing, country: 'France' });
    await update({ name: 'Neuf', country: 'France' });
    expect(logAction.mock.calls[0][4]).toContain('France');
  });
});
