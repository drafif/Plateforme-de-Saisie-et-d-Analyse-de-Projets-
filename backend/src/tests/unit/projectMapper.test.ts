import type { Prisma } from '@prisma/client';
import {
  CreateProjectSchema,
  UpdateProjectSchema,
  type CreateProjectInput,
  type UpdateProjectInput,
} from '../../schemas/projectSchemas';
import {
  applyProjectDateUpdate,
  mapCreateProjectToDb,
  mapUpdateProjectToDb,
} from '../../services/projectMapper';

const USER_ID = 'user-42';
const START = '2025-01-01T00:00:00.000Z';
const END = '2025-12-31T00:00:00.000Z';

function bilateralInput(
  overrides: Partial<Record<string, unknown>> = {}
): CreateProjectInput {
  return CreateProjectSchema.parse({
    type: 'bilateral',
    name: 'Projet bilatéral',
    startDate: START,
    endDate: END,
    acronym: 'BIL',
    description: 'Description',
    projectType: 'Coopération technique',
    continent: 'Afrique',
    country: 'Tunisie',
    tunisianPartner: 'Partenaire TN',
    foreignPartner: 'Partenaire FR',
    domains: ['Santé', 'Éducation'],
    ...overrides,
  });
}

function multilateralInput(
  overrides: Partial<Record<string, unknown>> = {}
): CreateProjectInput {
  return CreateProjectSchema.parse({
    type: 'multilateral',
    name: 'Projet multilatéral',
    startDate: START,
    endDate: END,
    budgetTND: 500000,
    acronym: 'MUL',
    programName: 'Programme',
    localizationType: 'national',
    implementationPartner: 'Partenaire exécution',
    financialPartner: 'Bailleur',
    projectManager: 'Chef de projet',
    contactName: 'Contact',
    responsibleDepartment: 'Direction',
    email: 'contact@example.tn',
    projectType: 'Programme',
    targetGroups: ['Jeunes'],
    summary: 'Résumé suffisamment long',
    objective: 'Objectif suffisamment long',
    results: ['Résultat 1'],
    ...overrides,
  });
}

function bilateralUpdate(
  overrides: Record<string, unknown> = {}
): UpdateProjectInput {
  return UpdateProjectSchema.parse({ type: 'bilateral', ...overrides });
}

function multilateralUpdate(
  overrides: Record<string, unknown> = {}
): UpdateProjectInput {
  return UpdateProjectSchema.parse({ type: 'multilateral', ...overrides });
}

describe('mapCreateProjectToDb — bilatéral', () => {
  test('mappe les champs bilatéraux vers leurs colonnes dédiées', () => {
    const result = mapCreateProjectToDb(bilateralInput(), USER_ID);

    expect(result).toMatchObject({
      type: 'bilateral',
      name: 'Projet bilatéral',
      acronym: 'BIL',
      projectTypeBilateral: 'Coopération technique',
      domainsBilateral: ['Santé', 'Éducation'],
      user: { connect: { id: USER_ID } },
    });
  });

  test('convertit les dates ISO en objets Date et précalcule la durée', () => {
    const result = mapCreateProjectToDb(bilateralInput(), USER_ID);

    expect(result.startDate).toEqual(new Date(START));
    expect(result.endDate).toEqual(new Date(END));
    expect(result.durationString).toBe('364 jours');
  });

  test('omet budgetTND quand il n’est pas fourni', () => {
    const result = mapCreateProjectToDb(bilateralInput(), USER_ID);

    expect('budgetTND' in result).toBe(false);
  });

  test('conserve budgetTND quand il est fourni', () => {
    const result = mapCreateProjectToDb(
      bilateralInput({ budgetTND: 250000 }),
      USER_ID
    );

    expect(result.budgetTND).toBe(250000);
  });

  test('n’écrit aucune colonne multilatérale', () => {
    const result = mapCreateProjectToDb(bilateralInput(), USER_ID);

    expect('acronymMultilateral' in result).toBe(false);
    expect('emailMultilateral' in result).toBe(false);
    expect('targetGroups' in result).toBe(false);
  });
});

describe('mapCreateProjectToDb — multilatéral', () => {
  test('mappe les champs multilatéraux vers leurs colonnes suffixées', () => {
    const result = mapCreateProjectToDb(multilateralInput(), USER_ID);

    expect(result).toMatchObject({
      type: 'multilateral',
      acronymMultilateral: 'MUL',
      emailMultilateral: 'contact@example.tn',
      projectTypeMultilateral: 'Programme',
      localizationType: 'national',
      budgetTND: 500000,
    });
  });

  test('n’enregistre aucun taux de réalisation saisi', () => {
    const result = mapCreateProjectToDb(
      multilateralInput({ completionPercentage: 65 }),
      USER_ID
    );

    expect('completionPercentage' in result).toBe(false);
  });

  test('n’écrit aucune colonne bilatérale', () => {
    const result = mapCreateProjectToDb(multilateralInput(), USER_ID);

    expect('acronym' in result).toBe(false);
    expect('domainsBilateral' in result).toBe(false);
    expect('projectTypeBilateral' in result).toBe(false);
  });

  test('enregistre toutes les municipalités et recopie la première', () => {
    const locations = [
      { governorate: 'Sousse', delegation: 'Akouda', municipality: "Municipalité d'Akouda" },
      { governorate: 'Sfax', delegation: 'Thyna', municipality: 'Municipalité de Thyna' },
    ];
    const result = mapCreateProjectToDb(
      multilateralInput({ localizationType: 'local', locations }),
      USER_ID
    );

    expect(result).toMatchObject({ locations, ...locations[0] });
  });

  test('convertit l’ancien format à une seule localisation', () => {
    const location = { governorate: 'Sousse', delegation: 'Akouda', municipality: "Municipalité d'Akouda" };
    const result = mapCreateProjectToDb(
      multilateralInput({ localizationType: 'local', ...location }),
      USER_ID
    );

    expect(result.locations).toEqual([location]);
  });
});

describe('mapUpdateProjectToDb', () => {
  test('refuse un changement de type de projet', () => {
    expect(() =>
      mapUpdateProjectToDb(bilateralUpdate({ name: 'X' }), 'multilateral')
    ).toThrow('Le type de projet ne peut pas être modifié');
  });

  test('ne renvoie que les champs explicitement fournis', () => {
    const result = mapUpdateProjectToDb(
      bilateralUpdate({ name: 'Nouveau nom' }),
      'bilateral'
    );

    expect(result).toEqual({ name: 'Nouveau nom' });
  });

  test('renvoie un patch vide quand seul le type est fourni', () => {
    expect(mapUpdateProjectToDb(bilateralUpdate(), 'bilateral')).toEqual({});
  });

  test('mappe les domaines bilatéraux vers domainsBilateral', () => {
    const result = mapUpdateProjectToDb(
      bilateralUpdate({ domains: ['Eau'] }),
      'bilateral'
    );

    expect(result).toEqual({ domainsBilateral: ['Eau'] });
  });

  test('mappe plusieurs champs bilatéraux en un seul patch', () => {
    const result = mapUpdateProjectToDb(
      bilateralUpdate({ country: 'Maroc', foreignPartner: 'Nouveau partenaire' }),
      'bilateral'
    );

    expect(result).toEqual({
      country: 'Maroc',
      foreignPartner: 'Nouveau partenaire',
    });
  });

  test('mappe l’email et l’acronyme multilatéraux vers leurs colonnes suffixées', () => {
    const result = mapUpdateProjectToDb(
      multilateralUpdate({ acronym: 'NEW', email: 'new@example.tn' }),
      'multilateral'
    );

    expect(result).toEqual({
      acronymMultilateral: 'NEW',
      emailMultilateral: 'new@example.tn',
    });
  });

  test('vide les municipalités quand le projet devient national', () => {
    const result = mapUpdateProjectToDb(
      multilateralUpdate({ localizationType: 'national' }),
      'multilateral'
    );

    expect(result).toEqual({
      localizationType: 'national',
      locations: [],
      governorate: null,
      delegation: null,
      municipality: null,
    });
  });

  test('ignore un taux de réalisation saisi', () => {
    const result = mapUpdateProjectToDb(
      multilateralUpdate({ completionPercentage: 75 }),
      'multilateral'
    );

    expect(result).toEqual({});
  });

  test('ignore les champs bilatéraux lors d’un update multilatéral', () => {
    const result = mapUpdateProjectToDb(
      multilateralUpdate({ name: 'Nom', programName: 'Prog' }),
      'multilateral'
    );

    expect('domainsBilateral' in result).toBe(false);
    expect(result).toEqual({ name: 'Nom', programName: 'Prog' });
  });

  test.each([
    ['budgetTND', 42, 'budgetTND'],
    ['budgetDevise', 43, 'budgetDevise'],
    ['budgetCurrencySymbol', 'USD', 'budgetCurrencySymbol'],
    ['acronym', 'NEW', 'acronym'],
    ['description', 'Nouvelle description', 'description'],
    ['projectType', 'Nouveau type', 'projectTypeBilateral'],
    ['continent', 'Asie', 'continent'],
    ['country', 'Japon', 'country'],
    ['tunisianPartner', 'SONEDE', 'tunisianPartner'],
    ['foreignPartner', 'JICA', 'foreignPartner'],
  ])(
    'mappe le champ bilatéral %s vers la colonne %s',
    (field, value, column) => {
      const result = mapUpdateProjectToDb(
        bilateralUpdate({ [field]: value }),
        'bilateral'
      );

      expect(result).toEqual({ [column]: value });
    }
  );

  test.each([
    ['programName', 'Nouveau programme', 'programName'],
    ['localizationType', 'local', 'localizationType'],
    ['implementationPartner', 'ANPE', 'implementationPartner'],
    ['financialPartner', 'BEI', 'financialPartner'],
    ['projectManager', 'Nouveau chef', 'projectManager'],
    ['contactName', 'Nouveau contact', 'contactName'],
    ['responsibleDepartment', 'Nouvelle direction', 'responsibleDepartment'],
    ['projectType', 'Nouveau type', 'projectTypeMultilateral'],
    ['targetGroups', ['PME'], 'targetGroups'],
    ['summary', 'Nouveau résumé assez long', 'summary'],
    ['objective', 'Nouvel objectif assez long', 'objective'],
    ['results', ['R1', 'R2'], 'results'],
  ])(
    'mappe le champ multilatéral %s vers la colonne %s',
    (field, value, column) => {
      const result = mapUpdateProjectToDb(
        multilateralUpdate({ [field]: value }),
        'multilateral'
      );

      expect(result).toEqual({ [column]: value });
    }
  );

  test('accepte une liste de résultats vide en update', () => {
    const result = mapUpdateProjectToDb(
      multilateralUpdate({ results: [] }),
      'multilateral'
    );

    expect(result).toEqual({ results: [] });
  });

  test('ne laisse jamais passer les dates (gérées par applyProjectDateUpdate)', () => {
    const result = mapUpdateProjectToDb(
      bilateralUpdate({ startDate: START, endDate: END }),
      'bilateral'
    );

    expect('startDate' in result).toBe(false);
    expect('endDate' in result).toBe(false);
  });
});

describe('applyProjectDateUpdate', () => {
  const existing: Prisma.ProjectUpdateInput = { name: 'Inchangé' };

  test('ajoute les dates converties et la durée recalculée', () => {
    const result = applyProjectDateUpdate(existing, START, END);

    expect(result).toEqual({
      name: 'Inchangé',
      startDate: new Date(START),
      endDate: new Date(END),
      durationString: '364 jours',
    });
  });

  test('ne mute pas le patch reçu', () => {
    applyProjectDateUpdate(existing, START, END);

    expect(existing).toEqual({ name: 'Inchangé' });
  });

  test('accepte une période d’un seul jour', () => {
    const result = applyProjectDateUpdate(existing, START, START);

    expect(result.durationString).toBe('0 jours');
  });

  test('refuse une date de fin antérieure à la date de début', () => {
    expect(() => applyProjectDateUpdate(existing, END, START)).toThrow(
      'Date fin doit être après date début'
    );
  });
});
