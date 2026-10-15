/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { describe, expect, test } from 'vitest';
import {
  ACTIVITY_OUTSIDE_PROJECT_PERIOD_MESSAGE,
  CUSTOM_BENEFICIARIES_CHART_KEY,
  PREDEFINED_BENEFICIARIES,
  activityIntersectsPeriod,
  calculateDuration,
  countTotalActivityBeneficiaries,
  getActivityBeneficiaries,
  getActivityBeneficiaryTotal,
  getAllTunisianMunicipalities,
  getBeneficiaryProjectChartKey,
  getDelegationsForGovernorate,
  isActivityWithinProjectPeriod,
  isPredefinedBeneficiary,
  migrateProjectActivities,
  migrateUsers,
  normalizeActivityBeneficiaries,
} from '../../data';
import type { Project } from '../../types';
import {
  makeBilateralActivity,
  makeBilateralProject,
  makeUser,
} from './fixtures/projects';

describe('isPredefinedBeneficiary', () => {
  test.each([...PREDEFINED_BENEFICIARIES])('reconnaît « %s »', (label) => {
    expect(isPredefinedBeneficiary(label)).toBe(true);
  });

  test.each(['habitants ruraux', 'Jeune', 'JEUNE', '', 'coach emploi'])(
    'ne reconnaît pas « %s »',
    (label) => {
      expect(isPredefinedBeneficiary(label)).toBe(false);
    }
  );
});

describe('getBeneficiaryProjectChartKey', () => {
  test('conserve la clé d’un bénéficiaire prédéfini', () => {
    expect(getBeneficiaryProjectChartKey('jeune')).toBe('jeune');
  });

  test('regroupe les bénéficiaires libres sous une clé unique', () => {
    expect(getBeneficiaryProjectChartKey('coach emploi')).toBe(
      CUSTOM_BENEFICIARIES_CHART_KEY
    );
  });

  test('regroupe aussi une clé vide', () => {
    expect(getBeneficiaryProjectChartKey('')).toBe(
      CUSTOM_BENEFICIARIES_CHART_KEY
    );
  });
});

describe('normalizeActivityBeneficiaries — formats acceptés', () => {
  test('conserve des entrées déjà structurées', () => {
    expect(
      normalizeActivityBeneficiaries([{ label: 'jeune', count: 25 }])
    ).toEqual([{ label: 'jeune', count: 25 }]);
  });

  test('convertit l’ancien format tableau de chaînes', () => {
    expect(normalizeActivityBeneficiaries(['jeune', 'animateur'])).toEqual([
      { label: 'jeune', count: 1 },
      { label: 'animateur', count: 1 },
    ]);
  });

  test('retire les espaces autour des libellés', () => {
    expect(normalizeActivityBeneficiaries(['  jeune  '])).toEqual([
      { label: 'jeune', count: 1 },
    ]);
    expect(
      normalizeActivityBeneficiaries([{ label: '  jeune  ', count: 3 }])
    ).toEqual([{ label: 'jeune', count: 3 }]);
  });

  test('attribue un effectif de 1 quand count est absent', () => {
    expect(normalizeActivityBeneficiaries([{ label: 'jeune' }])).toEqual([
      { label: 'jeune', count: 1 },
    ]);
  });

  test('accepte un effectif transmis sous forme de chaîne numérique', () => {
    expect(
      normalizeActivityBeneficiaries([{ label: 'jeune', count: '12' }])
    ).toEqual([{ label: 'jeune', count: 12 }]);
  });
});

describe('normalizeActivityBeneficiaries — entrées invalides', () => {
  test.each([null, undefined, 'jeune', 42, {}])(
    'retourne une liste vide pour %j',
    (raw) => {
      expect(normalizeActivityBeneficiaries(raw)).toEqual([]);
    }
  );

  test('retourne une liste vide pour un tableau vide', () => {
    expect(normalizeActivityBeneficiaries([])).toEqual([]);
  });

  test('écarte les chaînes vides ou blanches', () => {
    expect(normalizeActivityBeneficiaries(['', '   ', 'jeune'])).toEqual([
      { label: 'jeune', count: 1 },
    ]);
  });

  test('écarte les objets sans libellé exploitable', () => {
    expect(
      normalizeActivityBeneficiaries([
        { label: '', count: 5 },
        { count: 5 },
        { label: '   ' },
      ])
    ).toEqual([]);
  });

  test('écarte les valeurs nulles du tableau', () => {
    expect(normalizeActivityBeneficiaries([null, undefined, 0, false])).toEqual([]);
  });

  test.each([0, -5, Number.NaN])(
    'ramène un effectif de %p à 1 (plancher métier)',
    (count) => {
      expect(
        normalizeActivityBeneficiaries([{ label: 'jeune', count }])
      ).toEqual([{ label: 'jeune', count: 1 }]);
    }
  );

  test('conserve un très grand effectif', () => {
    expect(
      normalizeActivityBeneficiaries([{ label: 'jeune', count: 1_000_000 }])
    ).toEqual([{ label: 'jeune', count: 1_000_000 }]);
  });
});

describe('getActivityBeneficiaries', () => {
  test('privilégie le format structuré', () => {
    expect(
      getActivityBeneficiaries({
        beneficiaries: [{ label: 'jeune', count: 4 }],
        beneficiary: 'ancien format',
      })
    ).toEqual([{ label: 'jeune', count: 4 }]);
  });

  test('retombe sur le champ legacy beneficiary', () => {
    expect(getActivityBeneficiaries({ beneficiary: 'animateur' })).toEqual([
      { label: 'animateur', count: 1 },
    ]);
  });

  test('retombe sur le champ legacy quand la liste structurée est vide', () => {
    expect(
      getActivityBeneficiaries({ beneficiaries: [], beneficiary: 'animateur' })
    ).toEqual([{ label: 'animateur', count: 1 }]);
  });

  test('ignore un champ legacy blanc', () => {
    expect(getActivityBeneficiaries({ beneficiary: '   ' })).toEqual([]);
  });

  test('retourne une liste vide sans aucune source', () => {
    expect(getActivityBeneficiaries({})).toEqual([]);
  });
});

describe('getActivityBeneficiaryTotal', () => {
  test('somme les effectifs d’une activité', () => {
    expect(
      getActivityBeneficiaryTotal({
        beneficiaries: [
          { label: 'jeune', count: 120 },
          { label: 'animateur', count: 30 },
        ],
      })
    ).toBe(150);
  });

  test('retourne 0 sans bénéficiaire', () => {
    expect(getActivityBeneficiaryTotal({})).toBe(0);
  });

  test('compte 1 pour le format legacy', () => {
    expect(getActivityBeneficiaryTotal({ beneficiary: 'jeune' })).toBe(1);
  });
});

describe('countTotalActivityBeneficiaries', () => {
  test('somme les effectifs sur toutes les activités', () => {
    expect(
      countTotalActivityBeneficiaries([
        { beneficiaries: [{ label: 'jeune', count: 10 }] },
        { beneficiaries: [{ label: 'animateur', count: 5 }] },
        { beneficiary: 'cadre de ministère' },
      ])
    ).toBe(16);
  });

  test('retourne 0 sans activité', () => {
    expect(countTotalActivityBeneficiaries([])).toBe(0);
  });

  test('ignore les activités sans bénéficiaire', () => {
    expect(
      countTotalActivityBeneficiaries([
        {},
        { beneficiaries: [{ label: 'jeune', count: 7 }] },
      ])
    ).toBe(7);
  });
});

describe('migrateProjectActivities', () => {
  test('convertit le champ legacy beneficiary en liste structurée', () => {
    const legacy = {
      ...makeBilateralActivity(),
      beneficiaries: undefined,
      beneficiary: 'jeune',
    } as unknown as ReturnType<typeof makeBilateralActivity>;
    const projects = [makeBilateralProject({ activities: [legacy] })];

    const [migrated] = migrateProjectActivities(projects);

    expect(migrated.activities[0].beneficiaries).toEqual([
      { label: 'jeune', count: 1 },
    ]);
  });

  test('supprime le champ legacy après migration', () => {
    const legacy = {
      ...makeBilateralActivity(),
      beneficiary: 'jeune',
    } as unknown as ReturnType<typeof makeBilateralActivity>;
    const projects = [makeBilateralProject({ activities: [legacy] })];

    const [migrated] = migrateProjectActivities(projects);

    expect('beneficiary' in migrated.activities[0]).toBe(false);
  });

  test('hérite des dates du projet quand l’activité n’en a pas', () => {
    const undated = makeBilateralActivity({ startDate: '', endDate: '' });
    const projects = [
      makeBilateralProject({
        startDate: '2025-01-01',
        endDate: '2025-12-31',
        activities: [undated],
      }),
    ];

    const [migrated] = migrateProjectActivities(projects);

    expect(migrated.activities[0].startDate).toBe('2025-01-01');
    expect(migrated.activities[0].endDate).toBe('2025-12-31');
  });

  test('remplace un libellé ou un résultat manquant par une chaîne vide', () => {
    const incomplete = makeBilateralActivity({
      label: '',
      result: '',
    });
    const projects = [makeBilateralProject({ activities: [incomplete] })];

    const [migrated] = migrateProjectActivities(projects);

    expect(migrated.activities[0].label).toBe('');
    expect(migrated.activities[0].result).toBe('');
  });

  test('conserve les activités déjà au bon format', () => {
    const activity = makeBilateralActivity();
    const projects = [makeBilateralProject({ activities: [activity] })];

    const [migrated] = migrateProjectActivities(projects);

    expect(migrated.activities[0]).toEqual(activity);
  });

  test('ne mute pas les projets d’origine', () => {
    const activity = makeBilateralActivity();
    const projects = [makeBilateralProject({ activities: [activity] })];

    migrateProjectActivities(projects);

    expect(projects[0].activities[0]).toEqual(activity);
  });

  test('accepte une liste de projets vide', () => {
    expect(migrateProjectActivities([])).toEqual([]);
  });

  test('accepte un projet sans activité', () => {
    const projects: Project[] = [makeBilateralProject({ activities: [] })];

    expect(migrateProjectActivities(projects)[0].activities).toEqual([]);
  });
});

describe('migrateUsers', () => {
  test('active par défaut un compte dont le champ active est absent', () => {
    const legacy = { ...makeUser(), active: undefined } as unknown as ReturnType<
      typeof makeUser
    >;

    expect(migrateUsers([legacy])[0].active).toBe(true);
  });

  test('conserve un compte explicitement désactivé', () => {
    expect(migrateUsers([makeUser({ active: false })])[0].active).toBe(false);
  });

  test('conserve un compte explicitement activé', () => {
    expect(migrateUsers([makeUser({ active: true })])[0].active).toBe(true);
  });

  test('accepte une liste vide', () => {
    expect(migrateUsers([])).toEqual([]);
  });

  test('préserve les autres champs', () => {
    const user = makeUser({ email: 'test@example.tn' });

    expect(migrateUsers([user])[0]).toMatchObject({ email: 'test@example.tn' });
  });
});

describe('activityIntersectsPeriod', () => {
  const activity = { startDate: '2025-03-01', endDate: '2025-06-30' };

  test('accepte tout quand aucune période n’est sélectionnée', () => {
    expect(activityIntersectsPeriod(activity, '', '')).toBe(true);
  });

  test('accepte une activité entièrement dans la période', () => {
    expect(activityIntersectsPeriod(activity, '2025-01-01', '2025-12-31')).toBe(
      true
    );
  });

  test('accepte un chevauchement partiel en début de période', () => {
    expect(activityIntersectsPeriod(activity, '2025-05-01', '2025-12-31')).toBe(
      true
    );
  });

  test('accepte un chevauchement partiel en fin de période', () => {
    expect(activityIntersectsPeriod(activity, '2025-01-01', '2025-04-01')).toBe(
      true
    );
  });

  test('refuse une activité terminée avant la période', () => {
    expect(activityIntersectsPeriod(activity, '2025-07-01', '2025-12-31')).toBe(
      false
    );
  });

  test('refuse une activité démarrant après la période', () => {
    expect(activityIntersectsPeriod(activity, '2024-01-01', '2025-02-28')).toBe(
      false
    );
  });

  test('accepte un contact exact sur la borne de début', () => {
    expect(activityIntersectsPeriod(activity, '2025-06-30', '2025-12-31')).toBe(
      true
    );
  });

  test('accepte un contact exact sur la borne de fin', () => {
    expect(activityIntersectsPeriod(activity, '2024-01-01', '2025-03-01')).toBe(
      true
    );
  });

  test('traite une activité ponctuelle (sans date de fin) comme un jour unique', () => {
    expect(
      activityIntersectsPeriod({ startDate: '2025-03-01' }, '2025-03-01', '2025-03-01')
    ).toBe(true);
    expect(
      activityIntersectsPeriod({ startDate: '2025-03-01' }, '2025-04-01', '2025-04-30')
    ).toBe(false);
  });

  test('accepte une activité sans date face à une période définie', () => {
    expect(activityIntersectsPeriod({}, '2025-01-01', '2025-12-31')).toBe(true);
  });

  test('applique une borne de début seule', () => {
    expect(activityIntersectsPeriod(activity, '2025-07-01', '')).toBe(false);
    expect(activityIntersectsPeriod(activity, '2025-01-01', '')).toBe(true);
  });

  test('applique une borne de fin seule', () => {
    expect(activityIntersectsPeriod(activity, '', '2025-02-01')).toBe(false);
    expect(activityIntersectsPeriod(activity, '', '2025-12-31')).toBe(true);
  });
});

describe('isActivityWithinProjectPeriod', () => {
  test('accepte une activité incluse dans la période du projet', () => {
    expect(
      isActivityWithinProjectPeriod(
        '2025-03-01',
        '2025-06-30',
        '2025-01-01',
        '2025-12-31'
      )
    ).toBe(true);
  });

  test('accepte des bornes exactement égales (inclusives)', () => {
    expect(
      isActivityWithinProjectPeriod(
        '2025-01-01',
        '2025-12-31',
        '2025-01-01',
        '2025-12-31'
      )
    ).toBe(true);
  });

  test('refuse un début antérieur au projet', () => {
    expect(
      isActivityWithinProjectPeriod(
        '2024-12-31',
        '2025-06-30',
        '2025-01-01',
        '2025-12-31'
      )
    ).toBe(false);
  });

  test('refuse une fin postérieure au projet', () => {
    expect(
      isActivityWithinProjectPeriod(
        '2025-03-01',
        '2026-01-01',
        '2025-01-01',
        '2025-12-31'
      )
    ).toBe(false);
  });

  test.each([
    ['', '2025-06-30', '2025-01-01', '2025-12-31'],
    ['2025-03-01', '', '2025-01-01', '2025-12-31'],
    ['2025-03-01', '2025-06-30', '', '2025-12-31'],
    ['2025-03-01', '2025-06-30', '2025-01-01', ''],
  ])(
    'ne bloque pas la saisie quand une date est encore vide (%j)',
    (actStart, actEnd, projStart, projEnd) => {
      expect(
        isActivityWithinProjectPeriod(actStart, actEnd, projStart, projEnd)
      ).toBe(true);
    }
  );

  test('expose un message d’erreur utilisateur explicite', () => {
    expect(ACTIVITY_OUTSIDE_PROJECT_PERIOD_MESSAGE).toContain(
      'incluses dans la période du projet'
    );
  });
});

describe('getDelegationsForGovernorate', () => {
  test('retourne les délégations triées alphabétiquement', () => {
    const delegations = getDelegationsForGovernorate('Sfax');

    expect(delegations.length).toBeGreaterThan(0);
    expect([...delegations].sort((a, b) => a.localeCompare(b, 'fr'))).toEqual(
      delegations
    );
  });

  test('retourne une liste vide pour un gouvernorat inconnu', () => {
    expect(getDelegationsForGovernorate('Atlantide')).toEqual([]);
  });

  test('retourne une liste vide pour une chaîne vide', () => {
    expect(getDelegationsForGovernorate('')).toEqual([]);
  });

  test('est sensible à la casse et aux accents', () => {
    expect(getDelegationsForGovernorate('sfax')).toEqual([]);
    expect(getDelegationsForGovernorate('Gabes')).toEqual([]);
  });

  test.each(['toString', 'constructor', 'hasOwnProperty', '__proto__'])(
    'régression : ne plante pas sur la clé héritée du prototype « %s »',
    (key) => {
      expect(getDelegationsForGovernorate(key)).toEqual([]);
    }
  );
});

describe('getAllTunisianMunicipalities', () => {
  const municipalities = getAllTunisianMunicipalities();

  test('retourne une liste non vide', () => {
    expect(municipalities.length).toBeGreaterThan(0);
  });

  test('ne contient aucun doublon', () => {
    expect(new Set(municipalities).size).toBe(municipalities.length);
  });

  test('est triée alphabétiquement', () => {
    expect([...municipalities].sort((a, b) => a.localeCompare(b, 'fr'))).toEqual(
      municipalities
    );
  });

  test('est stable entre deux appels', () => {
    expect(getAllTunisianMunicipalities()).toEqual(municipalities);
  });
});

describe('calculateDuration', () => {
  test('exprime une durée courte en jours', () => {
    expect(calculateDuration('2025-01-01', '2025-01-31')).toBe('30 jours');
  });

  test('exprime une durée d’un an pile en années', () => {
    expect(calculateDuration('2025-01-01', '2026-01-01')).toBe('1 an');
  });

  test('utilise le pluriel au-delà d’un an', () => {
    expect(calculateDuration('2025-01-15', '2028-01-14')).toBe('3 ans');
  });

  test('arrondit les années à une décimale', () => {
    expect(calculateDuration('2025-01-01', '2026-07-01')).toBe('1.5 ans');
  });

  test('reste en jours juste sous le seuil de 365 jours', () => {
    expect(calculateDuration('2025-01-01', '2025-12-31')).toBe('364 jours');
  });

  test('signale une période inversée', () => {
    expect(calculateDuration('2026-01-01', '2025-01-01')).toBe(
      'Date invalide (Fin avant Début)'
    );
  });

  test('retourne 0 jours pour deux dates identiques', () => {
    expect(calculateDuration('2025-01-01', '2025-01-01')).toBe('0 jours');
  });

  test.each([
    ['', '2025-01-01'],
    ['2025-01-01', ''],
    ['', ''],
  ])('retourne une chaîne vide si une date manque (%j, %j)', (start, end) => {
    expect(calculateDuration(start, end)).toBe('');
  });

  test('retourne une chaîne vide pour une date de fin non analysable', () => {
    expect(calculateDuration('2025-01-01', 'pas-une-date')).toBe('');
  });

  test('retourne une chaîne vide pour une date de début non analysable', () => {
    expect(calculateDuration('pas-une-date', '2025-01-01')).toBe('');
  });
});
