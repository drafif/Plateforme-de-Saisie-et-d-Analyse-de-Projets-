import { AdminSettingsSchema, checkValueUsageSchema, REFERENTIAL_FIELDS } from '../../schemas/adminSettingsSchemas';
import { buildDefaultDashboardVisibility } from '../../dashboard/dashboardVisibilityDefaults';

const REQUIRED_KEYS = [
  'bilateralTypes',
  'bilateralDomains',
  'multilateralTypes',
  'multilateralTargetGroups',
  'budgetCurrencies',
  'dashboardVisibility',
] as const;

/** `dashboardVisibility` n'est pas une liste : il est fusionné avec les défauts. */
const REQUIRED_LIST_KEYS = REQUIRED_KEYS.filter(
  (key): key is Exclude<(typeof REQUIRED_KEYS)[number], 'dashboardVisibility'> =>
    key !== 'dashboardVisibility'
);

const validSettings = {
  bilateralTypes: ['Coopération technique'],
  bilateralDomains: ['Santé', 'Éducation'],
  multilateralTypes: ['Programme'],
  multilateralTargetGroups: ['Jeunes'],
  budgetCurrencies: ['EUR', 'USD'],
  dashboardVisibility: buildDefaultDashboardVisibility(),
};

describe('AdminSettingsSchema', () => {
  test('accepte une configuration complète', () => {
    expect(AdminSettingsSchema.safeParse(validSettings).success).toBe(true);
  });

  test('complète dashboardVisibility avec les valeurs par défaut quand il est absent', () => {
    const input: Record<string, unknown> = { ...validSettings };
    delete input.dashboardVisibility;

    const result = AdminSettingsSchema.safeParse(input);

    expect(result.success).toBe(true);
    if (result.success) {
      expect(result.data.dashboardVisibility).toEqual(
        buildDefaultDashboardVisibility()
      );
    }
  });

  test('complète dashboardVisibility avec les valeurs par défaut quand il est vide', () => {
    const result = AdminSettingsSchema.safeParse({
      ...validSettings,
      dashboardVisibility: [],
    });

    expect(result.success).toBe(true);
  });

  test.each(REQUIRED_LIST_KEYS)('rejette l’absence de %s', (key) => {
    const input: Record<string, unknown> = { ...validSettings };
    delete input[key];

    expect(AdminSettingsSchema.safeParse(input).success).toBe(false);
  });

  test.each(REQUIRED_LIST_KEYS)('rejette une liste %s vide', (key) => {
    const result = AdminSettingsSchema.safeParse({ ...validSettings, [key]: [] });

    expect(result.success).toBe(false);
    if (!result.success) {
      expect(result.error.issues[0]?.message).toMatch(
        /: au moins une valeur requise$/
      );
    }
  });

  test('rejette une valeur vide dans une liste', () => {
    const result = AdminSettingsSchema.safeParse({
      ...validSettings,
      bilateralDomains: ['Santé', ''],
    });

    expect(result.success).toBe(false);
    if (!result.success) {
      expect(result.error.issues[0]?.path.join('.')).toBe('bilateralDomains.1');
    }
  });

  test('rejette une liste contenant un non-string', () => {
    expect(
      AdminSettingsSchema.safeParse({ ...validSettings, bilateralTypes: [42] })
        .success
    ).toBe(false);
  });

  test('rejette une valeur non tableau', () => {
    expect(
      AdminSettingsSchema.safeParse({
        ...validSettings,
        multilateralTypes: 'Programme',
      }).success
    ).toBe(false);
  });

  test('nomme le référentiel fautif dans le message d’erreur', () => {
    const result = AdminSettingsSchema.safeParse({
      ...validSettings,
      multilateralTargetGroups: [],
    });

    expect(result.success).toBe(false);
    if (!result.success) {
      expect(result.error.issues[0]?.message).toBe(
        'Groupes cibles multilatéraux : au moins une valeur requise'
      );
    }
  });

  test('ignore les référentiels non déclarés', () => {
    const parsed = AdminSettingsSchema.parse({
      ...validSettings,
      unknownReferential: ['X'],
    });

    expect('unknownReferential' in parsed).toBe(false);
  });

  test('rejette un code devise invalide', () => {
    const result = AdminSettingsSchema.safeParse({
      ...validSettings,
      budgetCurrencies: ['EURO'],
    });
    expect(result.success).toBe(false);
  });

  test('rejette lorsque les trois sections dashboard sont masquées', () => {
    const result = AdminSettingsSchema.safeParse({
      ...validSettings,
      dashboardVisibility: {
        ...buildDefaultDashboardVisibility(),
        sections: { common: false, bilateral: false, multilateral: false },
      },
    });
    expect(result.success).toBe(false);
  });
});

describe('checkValueUsageSchema', () => {
  test('accepte tous les champs référentiels valides', () => {
    for (const field of REFERENTIAL_FIELDS) {
      expect(checkValueUsageSchema.safeParse({ field, value: 'test' }).success).toBe(true);
    }
  });

  test('rejette un champ inconnu', () => {
    expect(checkValueUsageSchema.safeParse({ field: 'unknownField', value: 'test' }).success).toBe(false);
  });

  test('rejette une valeur vide', () => {
    expect(checkValueUsageSchema.safeParse({ field: 'bilateralTypes', value: '' }).success).toBe(false);
  });

  test('rejette une valeur absente', () => {
    expect(checkValueUsageSchema.safeParse({ field: 'bilateralTypes' }).success).toBe(false);
  });
});

