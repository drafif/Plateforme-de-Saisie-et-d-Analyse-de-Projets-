import {
  ActivityBeneficiarySchema,
  CreateActivitySchema,
  UpdateActivitySchema,
} from '../../schemas/activitySchemas';

const START = '2025-01-01T00:00:00.000Z';
const END = '2025-06-30T00:00:00.000Z';

const validActivity = {
  label: 'Atelier de formation',
  status: 'planifiee',
  beneficiaries: [{ label: 'Enseignants', count: 25 }],
  result: '25 enseignants formés',
  startDate: START,
  endDate: END,
};

describe('ActivityBeneficiarySchema', () => {
  test('accepte un bénéficiaire valide', () => {
    expect(
      ActivityBeneficiarySchema.safeParse({ label: 'Jeunes', count: 10 }).success
    ).toBe(true);
  });

  test('rejette un label vide', () => {
    const result = ActivityBeneficiarySchema.safeParse({ label: '', count: 10 });

    expect(result.success).toBe(false);
    if (!result.success) {
      expect(result.error.issues[0]?.message).toBe(
        'Label bénéficiaire obligatoire'
      );
    }
  });

  test.each([0, -1])('rejette un effectif de %i', (count) => {
    const result = ActivityBeneficiarySchema.safeParse({ label: 'Jeunes', count });

    expect(result.success).toBe(false);
    if (!result.success) {
      expect(result.error.issues[0]?.message).toBe('Nombre doit être positif');
    }
  });

  test('rejette un effectif décimal', () => {
    expect(
      ActivityBeneficiarySchema.safeParse({ label: 'Jeunes', count: 2.5 }).success
    ).toBe(false);
  });

  test('accepte un effectif de 1 (borne basse)', () => {
    expect(
      ActivityBeneficiarySchema.safeParse({ label: 'Jeunes', count: 1 }).success
    ).toBe(true);
  });
});

describe('CreateActivitySchema', () => {
  test('accepte une activité complète', () => {
    expect(CreateActivitySchema.safeParse(validActivity).success).toBe(true);
  });

  test.each(['planifiee', 'realisee'])('accepte le statut %s', (status) => {
    expect(CreateActivitySchema.safeParse({ ...validActivity, status }).success).toBe(
      true
    );
  });

  test.each(['planifiée', 'réalisée', 'en_cours', ''])(
    'rejette le statut invalide "%s"',
    (status) => {
      expect(
        CreateActivitySchema.safeParse({ ...validActivity, status }).success
      ).toBe(false);
    }
  );

  test('rejette un label vide', () => {
    const result = CreateActivitySchema.safeParse({ ...validActivity, label: '' });

    expect(result.success).toBe(false);
    if (!result.success) {
      expect(result.error.issues[0]?.message).toBe('Label activité obligatoire');
    }
  });

  test('accepte un label de 1000 caractères', () => {
    expect(
      CreateActivitySchema.safeParse({ ...validActivity, label: 'a'.repeat(1000) })
        .success
    ).toBe(true);
  });

  test('rejette un label de 1001 caractères', () => {
    expect(
      CreateActivitySchema.safeParse({ ...validActivity, label: 'a'.repeat(1001) })
        .success
    ).toBe(false);
  });

  test('accepte une liste de bénéficiaires vide', () => {
    const result = CreateActivitySchema.safeParse({
      ...validActivity,
      beneficiaries: [],
    });

    expect(result.success).toBe(true);
    if (result.success) {
      expect(result.data.beneficiaries).toEqual([]);
    }
  });

  test('rejette un bénéficiaire invalide dans la liste', () => {
    const result = CreateActivitySchema.safeParse({
      ...validActivity,
      beneficiaries: [
        { label: 'Enseignants', count: 25 },
        { label: 'Parents', count: 0 },
      ],
    });

    expect(result.success).toBe(false);
    if (!result.success) {
      expect(result.error.issues[0]?.path.join('.')).toBe('beneficiaries.1.count');
    }
  });

  test('rejette un résultat vide', () => {
    const result = CreateActivitySchema.safeParse({ ...validActivity, result: '' });

    expect(result.success).toBe(false);
    if (!result.success) {
      expect(result.error.issues[0]?.message).toBe('Résultat obligatoire');
    }
  });

  test('rejette une date non ISO 8601', () => {
    const result = CreateActivitySchema.safeParse({
      ...validActivity,
      startDate: '01/01/2025',
    });

    expect(result.success).toBe(false);
    if (!result.success) {
      expect(result.error.issues[0]?.message).toBe('Format date invalide');
    }
  });

  test('rejette une date de fin antérieure au début, sur le champ endDate', () => {
    const result = CreateActivitySchema.safeParse({
      ...validActivity,
      startDate: END,
      endDate: START,
    });

    expect(result.success).toBe(false);
    if (!result.success) {
      expect(result.error.issues[0]?.path.join('.')).toBe('endDate');
    }
  });

  test('accepte une activité d’une seule journée (dates égales)', () => {
    const result = CreateActivitySchema.safeParse({
      ...validActivity,
      startDate: START,
      endDate: START,
    });

    expect(result.success).toBe(true);
  });
});

describe('UpdateActivitySchema', () => {
  test('accepte un patch vide', () => {
    expect(UpdateActivitySchema.parse({})).toEqual({});
  });

  test('accepte un patch ne contenant que le statut', () => {
    expect(UpdateActivitySchema.parse({ status: 'realisee' })).toEqual({
      status: 'realisee',
    });
  });

  test('valide toujours le contenu des champs fournis', () => {
    expect(UpdateActivitySchema.safeParse({ label: '' }).success).toBe(false);
  });

  test('accepte une liste de bénéficiaires vide sur un patch', () => {
    expect(UpdateActivitySchema.safeParse({ beneficiaries: [] }).success).toBe(
      true
    );
  });

  test('n’impose pas la cohérence des dates sur un patch partiel', () => {
    const result = UpdateActivitySchema.safeParse({
      startDate: END,
      endDate: START,
    });

    expect(result.success).toBe(true);
  });
});
