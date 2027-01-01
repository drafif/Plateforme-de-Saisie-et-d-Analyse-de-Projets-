import { AdminSettingsSchema } from '../schemas/adminSettingsSchemas';
import { CreateActivitySchema } from '../schemas/activitySchemas';
import { CreateMaterialSchema } from '../schemas/materialSchemas';
import {
  CreateProjectBilateralSchema,
  CreateProjectMultilateralSchema,
  CreateProjectSchema,
} from '../schemas/projectSchemas';

function expectFail(schema: { safeParse: (v: unknown) => { success: boolean } }, data: unknown, label: string) {
  const result = schema.safeParse(data);
  if (result.success) {
    throw new Error(`${label}: validation aurait dû échouer`);
  }
  console.log(`OK: rejet — ${label}`);
}

function expectOk<T>(schema: { parse: (v: unknown) => T }, data: unknown, label: string) {
  schema.parse(data);
  console.log(`OK: accepté — ${label}`);
}

const dates = {
  start: '2025-01-01T00:00:00.000Z',
  end: '2025-12-31T00:00:00.000Z',
};

function main() {
  const bilateral = {
    type: 'bilateral' as const,
    name: 'Projet bilateral test',
    startDate: dates.start,
    endDate: dates.end,
    acronym: 'BIL',
    projectType: 'Coopération',
    continent: 'Afrique',
    country: 'Tunisie',
    tunisianPartner: 'Partenaire TN',
    foreignPartner: 'Partenaire FR',
    domains: ['Santé'],
  };

  expectOk(CreateProjectBilateralSchema, bilateral, 'projet bilateral valide');
  expectOk(CreateProjectSchema, bilateral, 'union create bilateral');

  expectOk(
    CreateProjectBilateralSchema,
    { ...bilateral, acronym: undefined },
    'bilateral sans acronyme'
  );

  const multilateral = {
    type: 'multilateral' as const,
    name: 'Projet multilateral test',
    startDate: dates.start,
    endDate: dates.end,
    budgetTND: 100000,
    localizationType: 'local' as const,
    locations: [
      { governorate: 'Tunis', delegation: 'Carthage', municipality: 'Municipalité de Carthage' },
    ],
    implementationPartner: 'ONU',
    financialPartner: 'Banque',
    projectManager: 'Manager',
    contactName: 'Contact',
    responsibleDepartment: 'Dept',
    email: 'projet@example.com',
    projectType: 'Programme',
    targetGroups: ['Jeunes'],
    summary: 'Résumé du projet multilateral suffisamment long',
    objective: 'Objectifs du projet multilateral suffisamment longs',
    results: ['Résultat 1'],
  };

  expectOk(CreateProjectMultilateralSchema, multilateral, 'projet multilateral valide');

  expectFail(
    CreateProjectMultilateralSchema,
    { ...multilateral, localizationType: 'local', locations: [] },
    'multilateral local sans municipalité'
  );

  expectOk(
    CreateActivitySchema,
    {
      label: 'Activité 1',
      status: 'planifiee',
      beneficiaries: [{ label: 'Femmes', count: 10 }],
      result: 'Résultat obtenu',
      startDate: dates.start,
      endDate: dates.end,
    },
    'activité valide'
  );

  expectFail(
    CreateActivitySchema,
    {
      label: 'Activité',
      status: 'planifiee',
      beneficiaries: [],
      result: 'R',
      startDate: dates.end,
      endDate: dates.start,
    },
    'activité dates incohérentes'
  );

  expectOk(
    CreateMaterialSchema,
    {
      reference: 'REF-01',
      label: 'Matériel informatique',
      quantity: 5,
      price: 1200.5,
    },
    'matériel valide'
  );

  expectFail(
    CreateMaterialSchema,
    {
      reference: 'REF-01',
      label: 'X',
      quantity: 0,
      price: 10,
    },
    'matériel quantité invalide'
  );

  expectOk(
    AdminSettingsSchema,
    {
      bilateralTypes: ['Type A'],
      bilateralDomains: ['Domaine A'],
      multilateralTypes: ['Type M'],
      multilateralTargetGroups: ['Groupe M'],
    },
    'admin settings valides'
  );

  expectFail(
    AdminSettingsSchema,
    {
      bilateralTypes: [],
      bilateralDomains: ['Domaine A'],
      multilateralTypes: ['Type M'],
      multilateralTargetGroups: ['Groupe M'],
    },
    'admin settings listes vides'
  );
}

try {
  main();
} catch (error) {
  console.error('Échec vérification schémas:', error);
  process.exit(1);
}
