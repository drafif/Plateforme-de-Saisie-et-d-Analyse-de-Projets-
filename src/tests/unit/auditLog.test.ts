/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { beforeEach, describe, expect, test, vi } from 'vitest';
import {
  AUDIT_LOGS_STORAGE_KEY,
  appendAuditLog,
  buildCreationDescription,
  buildCsvExportDescription,
  buildDeletionDescription,
  buildMaterialsPdfExportDescription,
  buildModificationDescription,
  buildProjectPdfExportDescription,
  createAuditEntry,
  describeProjectChanges,
  formatAuditTimestamp,
  formatUserDisplayName,
  getAllAuditLogs,
  getAuditActionLabel,
  getProjectAuditLogs,
  getProjectLabel,
  loadAuditLogs,
  saveAuditLogs,
} from '../../auditLog';
import type { AuditLogEntry } from '../../types';
import {
  makeBilateralActivity,
  makeBilateralProject,
  makeMaterial,
  makeMultilateralProject,
  makeUser,
} from './fixtures/projects';

function makeLog(overrides: Partial<AuditLogEntry> = {}): AuditLogEntry {
  return {
    id: 'log-1',
    timestamp: '2025-06-15T10:00:00.000Z',
    userId: 'usr-1',
    userDisplayName: 'Ahmed Ben Ali',
    actionType: 'creation',
    projectId: 'bil-1',
    projectLabel: 'BIL',
    description: 'Création',
    ...overrides,
  };
}

beforeEach(() => {
  localStorage.clear();
});

describe('formatUserDisplayName', () => {
  test('concatène prénom et nom', () => {
    expect(formatUserDisplayName(makeUser())).toBe('Ahmed Ben Ali');
  });

  test('ne laisse pas d’espace résiduel si le nom est vide', () => {
    expect(formatUserDisplayName(makeUser({ lastName: '' }))).toBe('Ahmed');
  });

  test('ne laisse pas d’espace résiduel si le prénom est vide', () => {
    expect(formatUserDisplayName(makeUser({ firstName: '' }))).toBe('Ben Ali');
  });

  test('retourne une chaîne vide si les deux champs sont vides', () => {
    expect(
      formatUserDisplayName(makeUser({ firstName: '', lastName: '' }))
    ).toBe('');
  });
});

describe('getProjectLabel', () => {
  test('utilise l’acronyme pour un projet bilatéral', () => {
    expect(getProjectLabel(makeBilateralProject({ acronym: 'TRANS-AGRI' }))).toBe(
      'TRANS-AGRI'
    );
  });

  test('retombe sur le nom si l’acronyme bilatéral est vide', () => {
    expect(
      getProjectLabel(makeBilateralProject({ acronym: '', name: 'Nom projet' }))
    ).toBe('Nom projet');
  });

  test('retombe sur l’identifiant si acronyme et nom sont vides', () => {
    expect(
      getProjectLabel(makeBilateralProject({ acronym: '', name: '', id: 'bil-9' }))
    ).toBe('bil-9');
  });

  test('utilise le nom pour un projet multilatéral', () => {
    expect(getProjectLabel(makeMultilateralProject({ name: 'Nom multi' }))).toBe(
      'Nom multi'
    );
  });

  test('retombe sur l’acronyme multilatéral si le nom est vide', () => {
    expect(
      getProjectLabel(makeMultilateralProject({ name: '', acronym: 'MUL' }))
    ).toBe('MUL');
  });
});

describe('loadAuditLogs / saveAuditLogs / appendAuditLog', () => {
  test('retourne une liste vide quand le stockage est vide', () => {
    expect(loadAuditLogs()).toEqual([]);
  });

  test('relit ce qui a été écrit', () => {
    const logs = [makeLog()];

    saveAuditLogs(logs);

    expect(loadAuditLogs()).toEqual(logs);
  });

  test('écrit sous la clé de stockage documentée', () => {
    saveAuditLogs([makeLog()]);

    expect(localStorage.getItem(AUDIT_LOGS_STORAGE_KEY)).not.toBeNull();
  });

  test('retourne une liste vide si le contenu stocké est corrompu', () => {
    localStorage.setItem(AUDIT_LOGS_STORAGE_KEY, '{pas du json');

    expect(loadAuditLogs()).toEqual([]);
  });

  test('retourne une liste vide si le contenu stocké n’est pas un tableau', () => {
    localStorage.setItem(AUDIT_LOGS_STORAGE_KEY, '{"a":1}');

    expect(loadAuditLogs()).toEqual([]);
  });

  test('insère la nouvelle entrée en tête de liste', () => {
    const existing = makeLog({ id: 'log-1' });
    const added = makeLog({ id: 'log-2' });

    const result = appendAuditLog([existing], added);

    expect(result.map((log) => log.id)).toEqual(['log-2', 'log-1']);
  });

  test('persiste la liste mise à jour', () => {
    appendAuditLog([], makeLog({ id: 'log-2' }));

    expect(loadAuditLogs().map((log) => log.id)).toEqual(['log-2']);
  });

  test('ne mute pas la liste reçue', () => {
    const logs = [makeLog()];

    appendAuditLog(logs, makeLog({ id: 'log-2' }));

    expect(logs).toHaveLength(1);
  });
});

describe('createAuditEntry', () => {
  test('complète l’entrée avec l’auteur, un identifiant et un horodatage', () => {
    vi.useFakeTimers();
    vi.setSystemTime(new Date('2025-06-15T10:00:00.000Z'));

    const entry = createAuditEntry(
      {
        actionType: 'creation',
        projectId: 'bil-1',
        projectLabel: 'BIL',
        description: 'Création',
        userId: 'ignoré',
        userDisplayName: 'ignoré',
      },
      makeUser({ id: 'usr-7' })
    );

    expect(entry).toMatchObject({
      actionType: 'creation',
      projectId: 'bil-1',
      userId: 'usr-7',
      userDisplayName: 'Ahmed Ben Ali',
      timestamp: '2025-06-15T10:00:00.000Z',
    });
    expect(entry.id).toBeTruthy();

    vi.useRealTimers();
  });

  test('écrase l’auteur transmis par celui de la session', () => {
    const entry = createAuditEntry(
      {
        actionType: 'suppression',
        projectId: null,
        projectLabel: null,
        description: 'Suppression',
        userId: 'usurpateur',
        userDisplayName: 'Usurpateur',
      },
      makeUser({ id: 'usr-7' })
    );

    expect(entry.userId).toBe('usr-7');
    expect(entry.userDisplayName).toBe('Ahmed Ben Ali');
  });

  test('génère un identifiant différent à chaque appel', () => {
    const partial = {
      actionType: 'creation' as const,
      projectId: null,
      projectLabel: null,
      description: 'x',
      userId: 'u',
      userDisplayName: 'u',
    };

    const first = createAuditEntry(partial, makeUser());
    const second = createAuditEntry(partial, makeUser());

    expect(first.id).not.toBe(second.id);
  });
});

describe('getProjectAuditLogs', () => {
  test('filtre sur le projet demandé', () => {
    const logs = [
      makeLog({ id: 'a', projectId: 'bil-1' }),
      makeLog({ id: 'b', projectId: 'bil-2' }),
    ];

    expect(getProjectAuditLogs(logs, 'bil-1').map((log) => log.id)).toEqual(['a']);
  });

  test('trie du plus récent au plus ancien', () => {
    const logs = [
      makeLog({ id: 'vieux', timestamp: '2025-01-01T00:00:00.000Z' }),
      makeLog({ id: 'recent', timestamp: '2025-06-01T00:00:00.000Z' }),
    ];

    expect(getProjectAuditLogs(logs, 'bil-1').map((log) => log.id)).toEqual([
      'recent',
      'vieux',
    ]);
  });

  test('retourne une liste vide si aucun journal ne correspond', () => {
    expect(getProjectAuditLogs([makeLog()], 'inconnu')).toEqual([]);
  });

  test('exclut les journaux sans projet', () => {
    expect(getProjectAuditLogs([makeLog({ projectId: null })], 'bil-1')).toEqual(
      []
    );
  });

  test('accepte une liste vide', () => {
    expect(getProjectAuditLogs([], 'bil-1')).toEqual([]);
  });
});

describe('getAllAuditLogs', () => {
  test('trie du plus récent au plus ancien', () => {
    const logs = [
      makeLog({ id: 'vieux', timestamp: '2025-01-01T00:00:00.000Z' }),
      makeLog({ id: 'recent', timestamp: '2025-06-01T00:00:00.000Z' }),
    ];

    expect(getAllAuditLogs(logs).map((log) => log.id)).toEqual([
      'recent',
      'vieux',
    ]);
  });

  test('ne mute pas la liste reçue', () => {
    const logs = [
      makeLog({ id: 'vieux', timestamp: '2025-01-01T00:00:00.000Z' }),
      makeLog({ id: 'recent', timestamp: '2025-06-01T00:00:00.000Z' }),
    ];

    getAllAuditLogs(logs);

    expect(logs[0].id).toBe('vieux');
  });

  test('accepte une liste vide', () => {
    expect(getAllAuditLogs([])).toEqual([]);
  });
});

describe('describeProjectChanges — champs communs', () => {
  test('signale l’absence de changement détecté', () => {
    const project = makeBilateralProject();

    expect(describeProjectChanges(project, project)).toBe(
      'Modification enregistrée (aucun changement détecté sur les champs principaux).'
    );
  });

  test('décrit un changement de nom avec ancienne et nouvelle valeur', () => {
    const before = makeBilateralProject({ name: 'Avant' });
    const after = makeBilateralProject({ name: 'Après' });

    expect(describeProjectChanges(before, after)).toBe('nom (Avant → Après)');
  });

  test('formate le budget TND avec son unité', () => {
    const before = makeBilateralProject({ budgetTND: 1000 });
    const after = makeBilateralProject({ budgetTND: 2000 });

    const description = describeProjectChanges(before, after);

    expect(description).toContain('budget TND');
    expect(description).toContain('TND)');
  });

  test('représente un budget absent par un tiret', () => {
    const before = makeBilateralProject({ budgetTND: undefined });
    const after = makeBilateralProject({ budgetTND: 1000 });

    expect(describeProjectChanges(before, after)).toContain('—');
  });

  test('cumule plusieurs changements séparés par des virgules', () => {
    const before = makeBilateralProject({ name: 'A', country: 'Allemagne' });
    const after = makeBilateralProject({ name: 'B', country: 'France' });

    const description = describeProjectChanges(before, after);

    expect(description).toContain('nom (A → B)');
    expect(description).toContain('pays (Allemagne → France)');
    expect(description.split(', ').length).toBeGreaterThanOrEqual(2);
  });
});

describe('describeProjectChanges — champs spécifiques', () => {
  test('décrit un changement de domaines bilatéraux sous forme de liste', () => {
    const before = makeBilateralProject({ domains: ['Santé Publique'] });
    const after = makeBilateralProject({
      domains: ['Santé Publique', 'Eau et Assainissement'],
    });

    expect(describeProjectChanges(before, after)).toContain(
      'domaines (Santé Publique → Santé Publique, Eau et Assainissement)'
    );
  });

  test('représente une liste de domaines vide par un tiret', () => {
    const before = makeBilateralProject({ domains: [] });
    const after = makeBilateralProject({ domains: ['Eau'] });

    expect(describeProjectChanges(before, after)).toContain('domaines (— → Eau)');
  });

  test('décrit un changement de taux de réalisation en pourcentage', () => {
    const before = makeMultilateralProject({ completionPercentage: 40 });
    const after = makeMultilateralProject({ completionPercentage: 65 });

    expect(describeProjectChanges(before, after)).toContain(
      'taux de réalisation (40% → 65%)'
    );
  });

  test('signale une modification des résultats attendus', () => {
    const before = makeMultilateralProject({ results: ['R1'] });
    const after = makeMultilateralProject({ results: ['R1', 'R2'] });

    expect(describeProjectChanges(before, after)).toContain(
      'résultats attendus modifiés'
    );
  });

  test('n’applique pas les champs bilatéraux à un projet multilatéral', () => {
    const before = makeMultilateralProject({ programName: 'P1' });
    const after = makeMultilateralProject({ programName: 'P2' });

    const description = describeProjectChanges(before, after);

    expect(description).toContain('programme (P1 → P2)');
    expect(description).not.toContain('domaines');
  });

  test('ne compare pas les champs spécifiques quand les types diffèrent', () => {
    const common = {
      name: 'Même nom',
      projectType: 'Même type',
      budgetTND: 1000,
      budgetDevise: 2000,
      activities: [],
      materials: [],
    };
    const before = makeBilateralProject(common);
    const after = makeMultilateralProject(common);

    expect(describeProjectChanges(before, after)).toBe(
      'Modification enregistrée (aucun changement détecté sur les champs principaux).'
    );
  });
});

describe('describeProjectChanges — activités et matériels', () => {
  test('compte les activités ajoutées au singulier', () => {
    const before = makeBilateralProject({ activities: [] });
    const after = makeBilateralProject({
      activities: [makeBilateralActivity({ id: 'act-1' })],
    });

    expect(describeProjectChanges(before, after)).toContain('1 activité ajoutée');
  });

  test('accorde le pluriel au-delà d’une activité', () => {
    const before = makeBilateralProject({ activities: [] });
    const after = makeBilateralProject({
      activities: [
        makeBilateralActivity({ id: 'act-1' }),
        makeBilateralActivity({ id: 'act-2' }),
      ],
    });

    expect(describeProjectChanges(before, after)).toContain(
      '2 activités ajoutées'
    );
  });

  test('compte les activités supprimées', () => {
    const before = makeBilateralProject({
      activities: [makeBilateralActivity({ id: 'act-1' })],
    });
    const after = makeBilateralProject({ activities: [] });

    expect(describeProjectChanges(before, after)).toContain(
      '1 activité supprimée'
    );
  });

  test('compte les activités modifiées à identifiant constant', () => {
    const before = makeBilateralProject({
      activities: [makeBilateralActivity({ id: 'act-1', label: 'Avant' })],
    });
    const after = makeBilateralProject({
      activities: [makeBilateralActivity({ id: 'act-1', label: 'Après' })],
    });

    expect(describeProjectChanges(before, after)).toContain(
      '1 activité modifiée'
    );
  });

  test('ne compte pas une activité inchangée', () => {
    const project = makeBilateralProject();

    expect(describeProjectChanges(project, project)).not.toContain('activité');
  });

  test('compte les matériels ajoutés, supprimés et modifiés', () => {
    const before = makeBilateralProject({
      materials: [makeMaterial({ id: 'mat-1', quantity: 10 }), makeMaterial({ id: 'mat-2' })],
    });
    const after = makeBilateralProject({
      materials: [makeMaterial({ id: 'mat-1', quantity: 12 }), makeMaterial({ id: 'mat-3' })],
    });

    const description = describeProjectChanges(before, after);

    expect(description).toContain('1 matériel ajouté');
    expect(description).toContain('1 matériel supprimé');
    expect(description).toContain('1 matériel modifié');
  });

  test('tolère une liste de matériels absente', () => {
    const before = makeBilateralProject({
      materials: undefined as unknown as never[],
    });
    const after = makeBilateralProject({ materials: [makeMaterial()] });

    expect(() => describeProjectChanges(before, after)).not.toThrow();
  });
});

describe('descriptions d’audit', () => {
  test('décrit la création d’un projet bilatéral', () => {
    expect(buildCreationDescription(makeBilateralProject({ acronym: 'BIL' }))).toBe(
      'Création du projet bilatéral « BIL ».'
    );
  });

  test('décrit la création d’un projet multilatéral', () => {
    expect(
      buildCreationDescription(makeMultilateralProject({ name: 'Nom multi' }))
    ).toBe('Création du projet multilatéral « Nom multi ».');
  });

  test('décrit une modification avec le détail des changements', () => {
    const before = makeBilateralProject({ name: 'A' });
    const after = makeBilateralProject({ name: 'B' });

    expect(buildModificationDescription(before, after)).toBe(
      'Modification du projet « BIL » : nom (A → B)'
    );
  });

  test('décrit une suppression', () => {
    expect(buildDeletionDescription(makeBilateralProject())).toBe(
      'Suppression définitive du projet « BIL ».'
    );
  });

  test('décrit un export PDF de fiche projet', () => {
    expect(buildProjectPdfExportDescription(makeBilateralProject())).toBe(
      'Export PDF de la fiche projet « BIL ».'
    );
  });

  test('décrit un export CSV avec le nombre total de projets', () => {
    expect(buildCsvExportDescription(makeBilateralProject(), 7)).toBe(
      'Export CSV (rapport filtré) incluant le projet « BIL » — 7 projet(s) au total.'
    );
  });

  test('décrit un export PDF de rapport matériels', () => {
    expect(buildMaterialsPdfExportDescription('2025')).toBe(
      'Export PDF du rapport matériels (période : 2025).'
    );
  });
});

describe('getAuditActionLabel', () => {
  test.each([
    ['creation', 'Création'],
    ['modification', 'Modification'],
    ['suppression', 'Suppression'],
    ['exportation', 'Exportation'],
  ] as const)('traduit %s en %s', (actionType, expected) => {
    expect(getAuditActionLabel(actionType)).toBe(expected);
  });

  test('retourne la valeur brute pour un type inconnu', () => {
    expect(
      getAuditActionLabel('archivage' as Parameters<typeof getAuditActionLabel>[0])
    ).toBe('archivage');
  });
});

describe('formatAuditTimestamp', () => {
  test('formate un horodatage ISO en date et heure lisibles', () => {
    expect(formatAuditTimestamp('2025-06-15T10:05:09.000Z')).toMatch(
      /^15\/06\/2025\D+10\D05\D09$/
    );
  });

  test('conserve les zéros de tête', () => {
    expect(formatAuditTimestamp('2025-01-02T03:04:05.000Z')).toContain(
      '02/01/2025'
    );
  });
});
