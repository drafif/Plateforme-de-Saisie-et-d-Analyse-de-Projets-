import type { Activity, Material, Project } from '@prisma/client';
import { Decimal } from '@prisma/client/runtime/library';
import { describeProjectChanges, type ProjectWithRelations } from '../../utils/projectChangesDescriptor';

const START = new Date('2025-01-01T00:00:00.000Z');
const END = new Date('2025-12-31T00:00:00.000Z');

function baseBilateral(overrides: Partial<ProjectWithRelations> = {}): ProjectWithRelations {
  const project: Project = {
    id: 'p-1',
    displayCode: 'BILL-1',
    type: 'bilateral',
    name: 'Nom projet',
    startDate: START,
    endDate: END,
    durationString: '364 jours',
    budgetTND: null,
    budgetDevise: null,
    budgetCurrencySymbol: null,
    createdAt: START,
    updatedAt: START,
    createdBy: 'user-1',
    acronym: 'BIL',
    description: null,
    projectTypeBilateral: 'Coopération',
    continent: 'Afrique',
    country: 'Tunisie',
    tunisianPartner: 'TN',
    foreignPartner: 'FR',
    domainsBilateral: ['Santé'],
    acronymMultilateral: null,
    programName: null,
    localizationType: null,
    governorate: null,
    delegation: null,
    municipality: null,
    locations: null,
    implementationPartner: null,
    financialPartner: null,
    projectManager: null,
    contactName: null,
    responsibleDepartment: null,
    emailMultilateral: null,
    projectTypeMultilateral: null,
    targetGroups: null,
    summary: null,
    objective: null,
    results: null,
    completionPercentage: null,
  };

  return {
    ...project,
    activities: [],
    materials: [],
    ...overrides,
  };
}

function makeActivity(id: string, label = 'Activité'): Activity {
  return {
    id,
    projectId: 'p-1',
    activityIndex: 1,
    label,
    status: 'planifiee',
    beneficiaries: [],
    result: 'R',
    startDate: START,
    endDate: END,
    createdAt: START,
    updatedAt: START,
  };
}

function makeMaterial(id: string, quantity = 1): Material {
  return {
    id,
    projectId: 'p-1',
    reference: 'REF',
    label: 'Matériel',
    quantity,
    price: new Decimal(10),
    beneficiary: 'Autre',
    createdAt: START,
    updatedAt: START,
  };
}

describe('describeProjectChanges', () => {
  test('signale l’absence de changement détecté', () => {
    const project = baseBilateral();
    expect(describeProjectChanges(project, project)).toBe(
      'Modification enregistrée (aucun changement détecté sur les champs principaux).'
    );
  });

  test('décrit un changement de nom', () => {
    const before = baseBilateral({ name: 'Avant' });
    const after = baseBilateral({ name: 'Après' });
    expect(describeProjectChanges(before, after)).toBe('nom (Avant → Après)');
  });

  test('formate le budget TND avec son unité', () => {
    const before = baseBilateral({ budgetTND: new Decimal(1000) });
    const after = baseBilateral({ budgetTND: new Decimal(2000) });
    const description = describeProjectChanges(before, after);
    expect(description).toContain('budget TND');
    expect(description).toContain('TND)');
  });

  test('compte les activités ajoutées', () => {
    const before = baseBilateral({ activities: [] });
    const after = baseBilateral({ activities: [makeActivity('act-1')] });
    expect(describeProjectChanges(before, after)).toContain('1 activité ajoutée');
  });

  test('compte les matériels modifiés', () => {
    const before = baseBilateral({
      materials: [makeMaterial('mat-1', 10)],
    });
    const after = baseBilateral({
      materials: [makeMaterial('mat-1', 12)],
    });
    expect(describeProjectChanges(before, after)).toContain('1 matériel modifié');
  });
});
