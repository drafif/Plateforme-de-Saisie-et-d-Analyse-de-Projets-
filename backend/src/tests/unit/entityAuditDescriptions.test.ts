import type { Activity } from '@prisma/client';
import {
  activityUpdateHasChanges,
  describeActivityModification,
} from '../../utils/entityAuditDescriptions';

const START = new Date('2025-01-01T00:00:00.000Z');
const END = new Date('2025-06-30T00:00:00.000Z');

function activity(overrides: Partial<Activity> = {}): Activity {
  return {
    id: 'act-1',
    projectId: 'p-1',
    activityIndex: 1,
    label: 'Formation',
    status: 'planifiee',
    beneficiaries: [],
    result: 'Résultat',
    startDate: START,
    endDate: END,
    createdAt: START,
    updatedAt: START,
    ...overrides,
  };
}

describe('entityAuditDescriptions — activités', () => {
  test('détecte un changement de statut', () => {
    const existing = activity();
    expect(activityUpdateHasChanges(existing, { status: 'realisee' })).toBe(true);
    expect(describeActivityModification(existing, { status: 'realisee' })).toBe(
      'Section activités — « Formation » : statut (planifiée → réalisée)'
    );
  });

  test('ignore un payload identique', () => {
    const existing = activity();
    expect(
      activityUpdateHasChanges(existing, {
        label: existing.label,
        status: existing.status,
        beneficiaries: [],
        result: existing.result,
        startDate: START.toISOString(),
        endDate: END.toISOString(),
      })
    ).toBe(false);
  });
});
