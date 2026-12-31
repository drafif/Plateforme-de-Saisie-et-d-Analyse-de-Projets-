/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { describe, expect, test } from 'vitest';
import {
  activityToApiPayload,
  isPersistedEntityId,
  mapApiAuditLog,
  mapApiProject,
  mapApiUser,
  materialToApiPayload,
  projectToApiPayload,
  type ApiProject,
} from '../../services/apiMappers';
import type { ProjectBilateral, ProjectMultilateral } from '../../types';
import {
  makeBilateralActivity,
  makeBilateralProject,
  makeMaterial,
  makeMultilateralProject,
} from './fixtures/projects';

function apiBilateral(overrides: Partial<ApiProject> = {}): ApiProject {
  return {
    id: 'bil-1',
    displayCode: 'BILL-1',
    type: 'bilateral',
    name: 'Projet bilatéral',
    startDate: '2025-01-01T00:00:00.000Z',
    endDate: '2025-12-31T00:00:00.000Z',
    durationString: '364 jours',
    createdAt: '2025-01-01T00:00:00.000Z',
    acronym: 'BIL',
    projectTypeBilateral: 'Coopération Technique',
    continent: 'Europe',
    country: 'Allemagne',
    tunisianPartner: 'Partenaire TN',
    foreignPartner: 'Partenaire DE',
    domainsBilateral: ['Santé Publique'],
    budgetTND: '1000000.00',
    budgetDevise: '300000.50',
    budgetCurrencySymbol: 'EUR',
    ...overrides,
  };
}

function apiMultilateral(overrides: Partial<ApiProject> = {}): ApiProject {
  return {
    id: 'mul-1',
    displayCode: 'MULT-1',
    type: 'multilateral',
    name: 'Projet multilatéral',
    startDate: '2025-01-01T00:00:00.000Z',
    endDate: '2025-12-31T00:00:00.000Z',
    durationString: '364 jours',
    createdAt: '2025-01-01T00:00:00.000Z',
    acronymMultilateral: 'MUL',
    programName: 'Programme',
    localizationType: 'local',
    governorate: 'Sousse',
    implementationPartner: 'Partenaire exécution',
    financialPartner: 'Bailleur',
    projectManager: 'Chef de projet',
    contactName: 'Contact',
    responsibleDepartment: 'Direction',
    emailMultilateral: 'contact@example.tn',
    projectTypeMultilateral: 'Programme',
    targetGroups: ['Jeunes'],
    summary: 'Résumé',
    objective: 'Objectif',
    results: ['R1'],
    completionPercentage: 40,
    budgetTND: '5000000.00',
    ...overrides,
  };
}

describe('mapApiProject — bilatéral', () => {
  test('mappe les colonnes bilatérales vers le modèle UI', () => {
    const project = mapApiProject(apiBilateral()) as ProjectBilateral;

    expect(project).toMatchObject({
      id: 'bil-1',
      displayCode: 'BILL-1',
      type: 'bilateral',
      acronym: 'BIL',
      projectType: 'Coopération Technique',
      domains: ['Santé Publique'],
    });
  });

  test('convertit les décimaux renvoyés en chaîne vers des nombres', () => {
    const project = mapApiProject(apiBilateral()) as ProjectBilateral;

    expect(project.budgetTND).toBe(1000000);
    expect(project.budgetDevise).toBe(300000.5);
  });

  test('tronque les dates ISO au format jour utilisé par les formulaires', () => {
    const project = mapApiProject(apiBilateral());

    expect(project.startDate).toBe('2025-01-01');
    expect(project.endDate).toBe('2025-12-31');
  });

  test('remplace les chaînes nulles par des chaînes vides, sauf l’acronyme facultatif', () => {
    const project = mapApiProject(
      apiBilateral({ acronym: null, country: null, projectTypeBilateral: null })
    ) as ProjectBilateral;

    expect(project.acronym).toBeUndefined();
    expect(project.country).toBe('');
    expect(project.projectType).toBe('');
  });

  test('remplace les budgets nuls par undefined', () => {
    const project = mapApiProject(
      apiBilateral({ budgetTND: null, budgetDevise: null })
    ) as ProjectBilateral;

    expect(project.budgetTND).toBeUndefined();
    expect(project.budgetDevise).toBeUndefined();
  });

  test('remplace une liste de domaines nulle par un tableau vide', () => {
    const project = mapApiProject(
      apiBilateral({ domainsBilateral: null })
    ) as ProjectBilateral;

    expect(project.domains).toEqual([]);
  });

  test('retourne des listes vides quand activités et matériels sont absents', () => {
    const project = mapApiProject(apiBilateral());

    expect(project.activities).toEqual([]);
    expect(project.materials).toEqual([]);
  });

  test('ignore un budget non numérique plutôt que de produire NaN', () => {
    const project = mapApiProject(
      apiBilateral({ budgetTND: 'abc' })
    ) as ProjectBilateral;

    expect(project.budgetTND).toBeUndefined();
  });

  test('traite une chaîne de budget vide comme une absence de valeur', () => {
    const project = mapApiProject(
      apiBilateral({ budgetTND: '' })
    ) as ProjectBilateral;

    expect(project.budgetTND).toBeUndefined();
  });

  test('conserve un budget à zéro', () => {
    const project = mapApiProject(
      apiBilateral({ budgetTND: 0 })
    ) as ProjectBilateral;

    expect(project.budgetTND).toBe(0);
  });
});

describe('mapApiProject — multilatéral', () => {
  test('mappe les colonnes suffixées vers les champs UI', () => {
    const project = mapApiProject(apiMultilateral()) as ProjectMultilateral;

    expect(project).toMatchObject({
      type: 'multilateral',
      acronym: 'MUL',
      email: 'contact@example.tn',
      projectType: 'Programme',
      localizationType: 'local',
      governorate: 'Sousse',
    });
  });

  test('retombe sur une localisation nationale si elle est absente', () => {
    const project = mapApiProject(
      apiMultilateral({ localizationType: null })
    ) as ProjectMultilateral;

    expect(project.localizationType).toBe('national');
  });

  test('garantit un budget TND numérique', () => {
    const project = mapApiProject(
      apiMultilateral({ budgetTND: null })
    ) as ProjectMultilateral;

    expect(project.budgetTND).toBe(0);
  });

  test('garantit un taux de réalisation numérique', () => {
    const project = mapApiProject(
      apiMultilateral({ completionPercentage: null })
    ) as ProjectMultilateral;

    expect(project.completionPercentage).toBe(0);
  });

  test('conserve un taux de réalisation à 0', () => {
    const project = mapApiProject(
      apiMultilateral({ completionPercentage: 0 })
    ) as ProjectMultilateral;

    expect(project.completionPercentage).toBe(0);
  });

  test('laisse les champs de localisation optionnels à undefined', () => {
    const project = mapApiProject(
      apiMultilateral({ delegation: null, municipality: null })
    ) as ProjectMultilateral;

    expect(project.delegation).toBeUndefined();
    expect(project.municipality).toBeUndefined();
  });
});

describe('mapApiProject — activités et matériels imbriqués', () => {
  test('traduit le statut technique en libellé accentué', () => {
    const project = mapApiProject(
      apiBilateral({
        activities: [
          {
            id: 'act-1',
            projectId: 'bil-1',
            activityIndex: 1,
            label: 'Atelier',
            status: 'realisee',
            beneficiaries: [{ label: 'jeune', count: 10 }],
            result: 'OK',
            startDate: '2025-02-01T00:00:00.000Z',
            endDate: '2025-03-01T00:00:00.000Z',
          },
        ],
      })
    );

    expect(project.activities[0].status).toBe('réalisée');
    expect(project.activities[0].startDate).toBe('2025-02-01');
    expect(project.activities[0].beneficiaries).toEqual([{ label: 'jeune', planned: null, actual: 10 }]);
  });

  test('traduit le statut planifiee en libellé accentué', () => {
    const project = mapApiProject(
      apiBilateral({
        activities: [
          {
            id: 'act-1',
            projectId: 'bil-1',
            activityIndex: 3,
            label: 'Atelier',
            status: 'planifiee',
            beneficiaries: [],
            result: 'OK',
            startDate: '2025-02-01T00:00:00.000Z',
            endDate: '2025-03-01T00:00:00.000Z',
          },
        ],
      })
    );

    expect(project.activities[0].status).toBe('planifiée');
    expect(project.activities[0].index).toBe(3);
    expect(project.activities[0].beneficiaries).toEqual([]);
  });

  test('convertit le prix décimal d’un matériel en nombre', () => {
    const project = mapApiProject(
      apiBilateral({
        materials: [
          {
            id: 'mat-1',
            projectId: 'bil-1',
            reference: 'MAT-001',
            label: 'Ordinateur',
            quantity: 5,
            price: '2500.75',
          },
        ],
      })
    );

    expect(project.materials[0].price).toBe(2500.75);
  });

  test('remplace un prix illisible par 0', () => {
    const project = mapApiProject(
      apiBilateral({
        materials: [
          {
            id: 'mat-1',
            projectId: 'bil-1',
            reference: 'MAT-001',
            label: 'Ordinateur',
            quantity: 5,
            price: 'N/A',
          },
        ],
      })
    );

    expect(project.materials[0].price).toBe(0);
  });
});

describe('projectToApiPayload', () => {
  test('convertit une date jour en ISO à midi UTC', () => {
    const payload = projectToApiPayload(
      makeBilateralProject({ startDate: '2025-01-15', endDate: '2025-06-30' })
    );

    expect(payload.startDate).toBe('2025-01-15T12:00:00.000Z');
    expect(payload.endDate).toBe('2025-06-30T12:00:00.000Z');
  });

  test('normalise une date déjà ISO', () => {
    const payload = projectToApiPayload(
      makeBilateralProject({ startDate: '2025-01-15T08:30:00.000Z' })
    );

    expect(payload.startDate).toBe('2025-01-15T08:30:00.000Z');
  });

  test('envoie les champs bilatéraux attendus par l’API', () => {
    const payload = projectToApiPayload(makeBilateralProject());

    expect(payload).toMatchObject({
      type: 'bilateral',
      acronym: 'BIL',
      domains: ['Santé Publique'],
      projectType: 'Coopération Technique',
    });
    expect('targetGroups' in payload).toBe(false);
  });

  test('envoie les champs multilatéraux attendus par l’API', () => {
    const payload = projectToApiPayload(makeMultilateralProject());

    expect(payload).toMatchObject({
      type: 'multilateral',
      targetGroups: ['Jeunes Diplômés'],
      localizationType: 'national',
      completionPercentage: 40,
    });
    expect('domains' in payload).toBe(false);
  });

  test('fait un aller-retour cohérent sur les champs principaux', () => {
    const payload = projectToApiPayload(makeBilateralProject());

    expect(payload.name).toBe('Projet bilatéral');
    expect(payload.budgetTND).toBe(1000000);
    expect(payload.budgetCurrencySymbol).toBe('EUR');
  });
});

describe('activityToApiPayload', () => {
  test('retraduit le statut accentué vers la valeur technique', () => {
    expect(
      activityToApiPayload(makeBilateralActivity({ status: 'réalisée' })).status
    ).toBe('realisee');
    expect(
      activityToApiPayload(makeBilateralActivity({ status: 'planifiée' })).status
    ).toBe('planifiee');
  });

  test('convertit les dates jour en ISO', () => {
    const payload = activityToApiPayload(
      makeBilateralActivity({ startDate: '2025-02-01', endDate: '2025-08-31' })
    );

    expect(payload.startDate).toBe('2025-02-01T12:00:00.000Z');
    expect(payload.endDate).toBe('2025-08-31T12:00:00.000Z');
  });

  test('n’envoie pas l’identifiant ni l’index (gérés par le serveur)', () => {
    const payload = activityToApiPayload(makeBilateralActivity());

    expect('id' in payload).toBe(false);
    expect('index' in payload).toBe(false);
  });

  test('transmet les bénéficiaires tels quels', () => {
    const payload = activityToApiPayload(
      makeBilateralActivity({ beneficiaries: [{ label: 'jeune', planned: 3, actual: null }] })
    );

    expect(payload.beneficiaries).toEqual([{ label: 'jeune', planned: 3, actual: null }]);
  });
});

describe('materialToApiPayload', () => {
  test('transmet un matériel valide sans altération', () => {
    expect(materialToApiPayload(makeMaterial({ price: 2500 }))).toEqual({
      reference: 'MAT-001',
      label: 'Ordinateur portable',
      quantity: 10,
      price: 2500,
      beneficiary: 'Autre',
    });
  });

  test.each([0, -10])(
    'remplace un prix non strictement positif (%i) par 0,01 pour satisfaire l’API',
    (price) => {
      expect(materialToApiPayload(makeMaterial({ price })).price).toBe(0.01);
    }
  );

  test('conserve un très petit prix positif', () => {
    expect(materialToApiPayload(makeMaterial({ price: 0.01 })).price).toBe(0.01);
  });

  test('n’envoie pas l’identifiant local', () => {
    expect('id' in materialToApiPayload(makeMaterial())).toBe(false);
  });
});

describe('isPersistedEntityId', () => {
  test.each([
    '3f2504e0-4f89-41d3-9a0c-0305e82c3301',
    '3F2504E0-4F89-41D3-9A0C-0305E82C3301',
  ])('reconnaît l’UUID persisté %s', (id) => {
    expect(isPersistedEntityId(id)).toBe(true);
  });

  test.each([
    'act-1',
    'mat-12',
    '',
    '3f2504e0-4f89-41d3-9a0c',
    '3f2504e0-4f89-61d3-9a0c-0305e82c3301',
    '3f2504e0-4f89-41d3-1a0c-0305e82c3301',
    'zzzzzzzz-4f89-41d3-9a0c-0305e82c3301',
  ])('rejette l’identifiant local ou mal formé %j', (id) => {
    expect(isPersistedEntityId(id)).toBe(false);
  });
});

describe('mapApiUser', () => {
  test('mappe l’utilisateur et vide systématiquement le mot de passe', () => {
    const user = mapApiUser({
      id: 'usr-1',
      lastName: 'Ben Ali',
      firstName: 'Ahmed',
      position: 'Directeur',
      profile: 'admin',
      email: 'ahmed@example.tn',
      active: true,
    });

    expect(user).toEqual({
      id: 'usr-1',
      lastName: 'Ben Ali',
      firstName: 'Ahmed',
      position: 'Directeur',
      profile: 'admin',
      email: 'ahmed@example.tn',
      password: '',
      active: true,
    });
  });

  test('conserve un compte désactivé', () => {
    const user = mapApiUser({
      id: 'usr-2',
      lastName: 'X',
      firstName: 'Y',
      position: 'Z',
      profile: 'user',
      email: 'x@example.tn',
      active: false,
    });

    expect(user.active).toBe(false);
  });
});

describe('mapApiAuditLog', () => {
  test('mappe un journal rattaché à un projet', () => {
    const log = mapApiAuditLog({
      id: 'log-1',
      timestamp: '2025-06-15T10:00:00.000Z',
      userId: 'usr-1',
      userDisplayName: 'Ahmed Ben Ali',
      actionType: 'creation',
      projectId: 'bil-1',
      projectLabel: 'BIL',
      description: 'Création',
    });

    expect(log).toMatchObject({ projectId: 'bil-1', projectLabel: 'BIL' });
  });

  test('conserve un journal sans projet', () => {
    const log = mapApiAuditLog({
      id: 'log-2',
      timestamp: '2025-06-15T10:00:00.000Z',
      userId: 'usr-1',
      userDisplayName: 'Ahmed Ben Ali',
      actionType: 'exportation',
      projectId: null,
      projectLabel: null,
      description: 'Export',
    });

    expect(log.projectId).toBeNull();
    expect(log.projectLabel).toBeNull();
  });
});
