import type { ZodError } from 'zod';
import {
  CreateProjectSchema,
  UpdateProjectSchema,
} from '../../schemas/projectSchemas';
import { mapUpdateProjectToDb } from '../../services/projectMapper';

const START = '2025-01-01T00:00:00.000Z';
const END = '2025-12-31T00:00:00.000Z';

const validBilateral = {
  type: 'bilateral',
  name: 'Projet bilatéral',
  startDate: START,
  endDate: END,
  acronym: 'BIL',
  projectType: 'Coopération technique',
  continent: 'Afrique',
  country: 'Tunisie',
  tunisianPartner: 'Partenaire TN',
  foreignPartner: 'Partenaire FR',
  domains: ['Santé'],
};

const validMultilateral = {
  type: 'multilateral',
  name: 'Projet multilatéral',
  startDate: START,
  endDate: END,
  budgetTND: 500000,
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
  results: [],
};

/** Chemins (champ) des erreurs Zod, pour des assertions lisibles. */
function issuePaths(error: ZodError): string[] {
  return error.issues.map((issue) => issue.path.join('.'));
}

function expectInvalid(input: unknown): ZodError {
  const result = CreateProjectSchema.safeParse(input);
  if (result.success) {
    throw new Error('La validation aurait dû échouer');
  }
  return result.error;
}

const akouda = { governorate: 'Sousse', delegation: 'Akouda', municipality: "Municipalité d'Akouda" };

describe('CreateProjectSchema — cas nominaux', () => {
  test('accepte un projet bilatéral complet', () => {
    expect(CreateProjectSchema.safeParse(validBilateral).success).toBe(true);
  });

  test('accepte un projet multilatéral complet', () => {
    expect(CreateProjectSchema.safeParse(validMultilateral).success).toBe(true);
  });

  test('écarte un taux de réalisation saisi', () => {
    const parsed = CreateProjectSchema.parse({
      ...validMultilateral,
      completionPercentage: 150,
    });

    expect('completionPercentage' in parsed).toBe(false);
  });

  test('accepte plusieurs municipalités de gouvernorats différents', () => {
    const result = CreateProjectSchema.safeParse({
      ...validMultilateral,
      localizationType: 'local',
      locations: [akouda, { ...akouda, governorate: 'Sfax' }],
    });

    expect(result.success).toBe(true);
  });
});

describe('CreateProjectSchema — discriminant type', () => {
  test('rejette un type inconnu', () => {
    const error = expectInvalid({ ...validBilateral, type: 'trilateral' });

    expect(issuePaths(error)).toContain('type');
  });

  test('rejette un type absent', () => {
    const { type: _type, ...withoutType } = validBilateral;
    const error = expectInvalid(withoutType);

    expect(issuePaths(error)).toContain('type');
  });
});

describe('CreateProjectSchema — cohérence des dates', () => {
  test('rejette une date de fin antérieure au début, sur le champ endDate', () => {
    const error = expectInvalid({
      ...validBilateral,
      startDate: END,
      endDate: START,
    });

    expect(issuePaths(error)).toContain('endDate');
    expect(error.issues[0]?.message).toBe('Date fin doit être après date début');
  });

  test('accepte des dates de début et de fin identiques', () => {
    const result = CreateProjectSchema.safeParse({
      ...validBilateral,
      startDate: START,
      endDate: START,
    });

    expect(result.success).toBe(true);
  });

  test('rejette une date non ISO 8601', () => {
    const error = expectInvalid({ ...validBilateral, startDate: '2025-01-01' });

    expect(error.issues[0]?.message).toBe('Format date invalide (ISO 8601)');
  });

  test('rejette une chaîne de date vide', () => {
    const error = expectInvalid({ ...validBilateral, endDate: '' });

    expect(issuePaths(error)).toContain('endDate');
  });
});

describe('CreateProjectSchema — bornes sur le nom et les budgets', () => {
  test('rejette un nom vide', () => {
    const error = expectInvalid({ ...validBilateral, name: '' });

    expect(error.issues[0]?.message).toBe('Nom obligatoire');
  });

  test('accepte un nom de 500 caractères', () => {
    const result = CreateProjectSchema.safeParse({
      ...validBilateral,
      name: 'a'.repeat(500),
    });

    expect(result.success).toBe(true);
  });

  test('rejette un nom de 501 caractères', () => {
    const error = expectInvalid({ ...validBilateral, name: 'a'.repeat(501) });

    expect(issuePaths(error)).toContain('name');
  });

  test('rejette un budget nul', () => {
    const error = expectInvalid({ ...validBilateral, budgetTND: 0 });

    expect(issuePaths(error)).toContain('budgetTND');
  });

  test('rejette un budget négatif', () => {
    const error = expectInvalid({ ...validBilateral, budgetDevise: -1 });

    expect(issuePaths(error)).toContain('budgetDevise');
  });

  test('accepte un très grand budget', () => {
    const result = CreateProjectSchema.safeParse({
      ...validBilateral,
      budgetTND: Number.MAX_SAFE_INTEGER,
    });

    expect(result.success).toBe(true);
  });

  test('rejette un budget transmis sous forme de chaîne', () => {
    const error = expectInvalid({ ...validBilateral, budgetTND: '1000' });

    expect(issuePaths(error)).toContain('budgetTND');
  });

  test.each(['EUR', 'USD', 'TND'])('accepte la devise %s', (symbol) => {
    const result = CreateProjectSchema.safeParse({
      ...validBilateral,
      budgetCurrencySymbol: symbol,
    });

    expect(result.success).toBe(true);
  });

  test.each(['eur', 'EURO', 'EU', '€', ''])(
    'rejette la devise invalide "%s"',
    (symbol) => {
      const error = expectInvalid({
        ...validBilateral,
        budgetCurrencySymbol: symbol,
      });

      expect(error.issues[0]?.message).toBe('Format devise invalide (ex: EUR, USD)');
    }
  );
});

describe('CreateProjectSchema — règles bilatérales', () => {
  test.each([undefined, ''])('accepte un acronyme absent ou vide (%p)', (acronym) => {
    expect(CreateProjectSchema.safeParse({ ...validBilateral, acronym }).success).toBe(true);
  });

  test('accepte `null` en modification pour vider l’acronyme', () => {
    const validated = UpdateProjectSchema.parse({ type: 'bilateral', acronym: null });

    expect(mapUpdateProjectToDb(validated, 'bilateral')).toEqual({ acronym: null });
  });

  test('rejette une liste de domaines vide', () => {
    const error = expectInvalid({ ...validBilateral, domains: [] });

    expect(error.issues[0]?.message).toBe('Au moins un domaine requis');
  });

  test('rejette un domaine vide dans la liste', () => {
    const error = expectInvalid({ ...validBilateral, domains: ['Santé', ''] });

    expect(issuePaths(error)).toContain('domains.1');
  });

  test('rejette des domaines non tableau', () => {
    const error = expectInvalid({ ...validBilateral, domains: 'Santé' });

    expect(issuePaths(error)).toContain('domains');
  });
});

describe('CreateProjectSchema — règles multilatérales', () => {
  test('exige un budget TND', () => {
    const { budgetTND: _budget, ...withoutBudget } = validMultilateral;
    const error = expectInvalid(withoutBudget);

    expect(issuePaths(error)).toContain('budgetTND');
  });

  test('accepte un budget TND égal à 0', () => {
    expect(
      CreateProjectSchema.safeParse({ ...validMultilateral, budgetTND: 0 }).success
    ).toBe(true);
  });

  test('exige une municipalité quand la localisation est locale', () => {
    const error = expectInvalid({
      ...validMultilateral,
      localizationType: 'local',
    });

    expect(issuePaths(error)).toContain('locations');
    expect(error.issues[0]?.message).toBe(
      'Au moins une municipalité est obligatoire pour un projet localisé'
    );
  });

  test.each(['governorate', 'delegation', 'municipality'])(
    'rejette une localisation sans %s',
    (field) => {
      const error = expectInvalid({
        ...validMultilateral,
        localizationType: 'local',
        locations: [{ ...akouda, [field]: ' ' }],
      });

      expect(issuePaths(error)).toContain(`locations.0.${field}`);
    }
  );

  test('rejette une municipalité en double', () => {
    const error = expectInvalid({
      ...validMultilateral,
      localizationType: 'local',
      locations: [akouda, { ...akouda }],
    });

    expect(issuePaths(error)).toContain('locations');
  });

  test('n’exige pas de municipalité en localisation nationale', () => {
    expect(CreateProjectSchema.safeParse(validMultilateral).success).toBe(true);
  });

  test('rejette un type de localisation inconnu', () => {
    const error = expectInvalid({
      ...validMultilateral,
      localizationType: 'régional',
    });

    expect(issuePaths(error)).toContain('localizationType');
  });

  test('rejette un email invalide', () => {
    const error = expectInvalid({ ...validMultilateral, email: 'pas-un-email' });

    expect(error.issues[0]?.message).toBe('Email invalide');
  });

  test('rejette un résumé de moins de 10 caractères', () => {
    const error = expectInvalid({ ...validMultilateral, summary: 'Court' });

    expect(error.issues[0]?.message).toBe('Résumé obligatoire (min 10 caractères)');
  });

  test('rejette un objectif de moins de 10 caractères', () => {
    const error = expectInvalid({ ...validMultilateral, objective: 'Court' });

    expect(error.issues[0]?.message).toBe(
      'Objectifs obligatoires (min 10 caractères)'
    );
  });

  test('rejette une liste de groupes cibles vide', () => {
    const error = expectInvalid({ ...validMultilateral, targetGroups: [] });

    expect(issuePaths(error)).toContain('targetGroups');
  });

  test('accepte une liste de résultats vide', () => {
    expect(CreateProjectSchema.safeParse(validMultilateral).success).toBe(true);
  });
});

describe('UpdateProjectSchema', () => {
  test('exige le discriminant type', () => {
    expect(UpdateProjectSchema.safeParse({ name: 'Nouveau' }).success).toBe(false);
  });

  test('accepte un patch ne contenant que le type', () => {
    expect(UpdateProjectSchema.safeParse({ type: 'bilateral' }).success).toBe(true);
  });

  test('accepte un patch partiel', () => {
    const result = UpdateProjectSchema.safeParse({
      type: 'bilateral',
      name: 'Nouveau nom',
    });

    expect(result.success).toBe(true);
  });

  test('applique toujours les contraintes de format aux champs fournis', () => {
    const result = UpdateProjectSchema.safeParse({
      type: 'bilateral',
      name: '',
    });

    expect(result.success).toBe(false);
  });

  test('refuse de vider la liste des domaines via un patch', () => {
    const result = UpdateProjectSchema.safeParse({
      type: 'bilateral',
      domains: [],
    });

    expect(result.success).toBe(false);
    if (!result.success) {
      expect(result.error.issues[0]?.message).toBe('Au moins un domaine requis');
    }
  });

  test('refuse de vider la liste des groupes cibles via un patch', () => {
    const result = UpdateProjectSchema.safeParse({
      type: 'multilateral',
      targetGroups: [],
    });

    expect(result.success).toBe(false);
  });

  test('ignore silencieusement un champ multilatéral envoyé sur un patch bilatéral', () => {
    const parsed = UpdateProjectSchema.parse({
      type: 'bilateral',
      localizationType: 'national',
    });

    expect(parsed).toEqual({ type: 'bilateral' });
  });

  test('ne rejoue pas la cohérence des dates : elle est assurée par le mapper', () => {
    const parsed = UpdateProjectSchema.safeParse({
      type: 'bilateral',
      startDate: END,
      endDate: START,
    });

    expect(parsed.success).toBe(true);
  });

  test('un update ne peut pas changer le type de projet enregistré', () => {
    const parsed = UpdateProjectSchema.parse({ type: 'multilateral' });

    expect(() => mapUpdateProjectToDb(parsed, 'bilateral')).toThrow(
      'Le type de projet ne peut pas être modifié'
    );
  });
});
