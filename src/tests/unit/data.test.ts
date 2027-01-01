/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { describe, expect, test } from 'vitest';
import {
  ACTIVITY_OUTSIDE_PROJECT_PERIOD_MESSAGE,
  activityIntersectsPeriod,
  calculateDuration,
  getActivityBeneficiaries,
  TUNISIAN_GOVERNORATES,
  getMunicipalitiesForDelegation,
  getDelegationsForGovernorate,
  isActivityWithinProjectPeriod,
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

describe('normalizeActivityBeneficiaries', () => {
  test('conserve le format prévu / réel, sans réel pour une activité planifiée', () => {
    const raw = [{ label: ' jeune ', planned: 100, actual: 90, count: 90 }];
    expect(normalizeActivityBeneficiaries(raw, 'réalisée')).toEqual([
      { label: 'jeune', planned: 100, actual: 90 },
    ]);
    expect(normalizeActivityBeneficiaries(raw, 'planifiée')).toEqual([
      { label: 'jeune', planned: 100, actual: null },
    ]);
  });

  test('distingue 0 d’un effectif absent ou inexploitable', () => {
    expect(
      normalizeActivityBeneficiaries(
        [
          { label: 'a', planned: 0, actual: 0 },
          { label: 'b', planned: null, actual: 'x' },
        ],
        'réalisée'
      )
    ).toEqual([
      { label: 'a', planned: 0, actual: 0 },
      { label: 'b', planned: null, actual: null },
    ]);
  });

  test('ancien format : prévu si planifiée, réel si réalisée', () => {
    const legacy = [{ label: 'jeune', count: '12' }, 'animateur'];
    expect(normalizeActivityBeneficiaries(legacy, 'planifiée')).toEqual([
      { label: 'jeune', planned: 12, actual: null },
      { label: 'animateur', planned: 1, actual: null },
    ]);
    expect(normalizeActivityBeneficiaries(legacy, 'réalisée')).toEqual([
      { label: 'jeune', planned: null, actual: 12 },
      { label: 'animateur', planned: null, actual: 1 },
    ]);
  });

  test.each([null, undefined, 'jeune', 42, {}, [], ['', '  ', null, 0, { count: 5 }, { label: ' ' }]])(
    'retourne une liste vide pour %j',
    (raw) => {
      expect(normalizeActivityBeneficiaries(raw, 'planifiée')).toEqual([]);
    }
  );
});

describe('getActivityBeneficiaries', () => {
  test('retombe sur le champ legacy beneficiary si la liste est vide', () => {
    expect(
      getActivityBeneficiaries({ status: 'planifiée', beneficiaries: [], beneficiary: 'animateur' })
    ).toEqual([{ label: 'animateur', planned: 1, actual: null }]);
  });

  test('retourne une liste vide sans source exploitable', () => {
    expect(getActivityBeneficiaries({ status: 'planifiée' })).toEqual([]);
    expect(getActivityBeneficiaries({ status: 'planifiée', beneficiary: ' ' })).toEqual([]);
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
      { label: 'jeune', planned: 1, actual: null },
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

  test('une date absente est remplacée par celle du projet', () => {
    const project = { startDate: '2025-01-01', endDate: '2025-12-31' };
    expect(activityIntersectsPeriod({}, '2026-01-01', '2026-12-31', project)).toBe(false);
    expect(activityIntersectsPeriod({}, '2025-01-01', '2025-12-31', project)).toBe(true);
    expect(
      activityIntersectsPeriod({ startDate: '2025-03-01' }, '2025-06-01', '2025-06-30', project)
    ).toBe(true);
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

  test('contrôle une date même si l’autre est vide', () => {
    expect(isActivityWithinProjectPeriod('', '2026-01-01', '2025-01-01', '2025-12-31')).toBe(false);
    expect(isActivityWithinProjectPeriod('2024-12-31', '', '2025-01-01', '2025-12-31')).toBe(false);
  });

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

describe('TUNISIAN_GOVERNORATES', () => {
  test('couvre les 24 gouvernorats', () => {
    expect(Object.keys(TUNISIAN_GOVERNORATES)).toHaveLength(24);
  });

  test('chaque délégation propose au moins une municipalité, sans doublon', () => {
    Object.values(TUNISIAN_GOVERNORATES).forEach((gov) => {
      Object.values(gov.delegations).forEach((municipalities) => {
        expect(municipalities.length).toBeGreaterThan(0);
        expect(new Set(municipalities).size).toBe(municipalities.length);
      });
    });
  });
});

describe('getMunicipalitiesForDelegation', () => {
  test('retourne seulement les municipalités de la délégation', () => {
    expect(getMunicipalitiesForDelegation('Gafsa', 'El Ksar')).toEqual([
      "Municipalité d'El Ksar",
      'Municipalité de Lela'
    ]);
  });

  test.each([['', ''], ['Gafsa', ''], ['Gafsa', 'Thyna'], ['Gafsa', 'constructor'], ['toString', 'x']])(
    'retourne une liste vide pour « %s » / « %s »',
    (governorate, delegation) => {
      expect(getMunicipalitiesForDelegation(governorate, delegation)).toEqual([]);
    }
  );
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
