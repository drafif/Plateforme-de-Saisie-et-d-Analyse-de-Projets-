import { applyActivityPeriod } from '../../services/projectActivityPeriod';
import { normalizeBeneficiaries, presentActivity } from '../../utils/activityBeneficiaries';

const iso = (day: string) => `${day}T00:00:00.000Z`;
const update = jest.fn();
const tx = { activity: { update } } as never;

const project = {
  startDate: new Date(iso('2025-01-01')),
  endDate: new Date(iso('2025-12-31')),
  activities: [
    {
      id: 'a1',
      label: 'Atelier',
      status: 'planifiee',
      beneficiaries: [],
      result: null,
      startDate: null,
      endDate: new Date(iso('2025-11-30')),
    },
  ],
} as never;

const run = (data: Record<string, unknown>) =>
  applyActivityPeriod(tx, project, { type: 'bilateral', ...data } as never);

describe('applyActivityPeriod', () => {
  test('refuse de raccourcir le projet en nommant les activités concernées', async () => {
    await expect(
      run({ startDate: iso('2025-01-01'), endDate: iso('2025-10-31') })
    ).rejects.toThrow('« Atelier » (— → 2025-11-30)');
  });

  test('ignore une modification sans dates', async () => {
    await expect(run({ name: 'Nouveau' })).resolves.toBeUndefined();
  });

  test('décale le projet et ses activités ensemble', async () => {
    await run({
      startDate: iso('2026-01-01'),
      endDate: iso('2026-12-31'),
      activityDates: [{ id: 'a1', endDate: iso('2026-11-30') }],
    });
    expect(update).toHaveBeenCalledWith({
      where: { id: 'a1' },
      data: { endDate: new Date(iso('2026-11-30')) },
    });
  });

  test('une heure différente le même jour n’est pas un changement de période', async () => {
    const outside = {
      ...(project as object),
      activities: [{ label: 'Ancienne', endDate: new Date(iso('2030-01-01')) }],
    } as never;
    await expect(
      applyActivityPeriod(tx, outside, {
        type: 'bilateral',
        startDate: '2025-01-01T12:00:00.000Z',
        endDate: '2025-12-31T12:00:00.000Z',
      } as never)
    ).resolves.toBeUndefined();
  });

  test('refuse une activité d’un autre projet ou une date hors période', async () => {
    await expect(run({ activityDates: [{ id: 'x' }] })).rejects.toThrow('non trouvée');
    await expect(
      run({ activityDates: [{ id: 'a1', endDate: iso('2026-01-01') }] })
    ).rejects.toThrow('période du projet');
  });
});

describe('Reprise des bénéficiaires', () => {
  const legacy = [{ label: 'jeune', count: 10 }];

  test('l’effectif devient prévu ou réel selon l’état, sans effet au second passage', () => {
    const planned = normalizeBeneficiaries(legacy, 'planifiee');
    const actual = normalizeBeneficiaries(legacy, 'realisee');
    expect(planned).toEqual([{ label: 'jeune', planned: 10, actual: null }]);
    expect(actual).toEqual([{ label: 'jeune', planned: null, actual: 10 }]);
    expect(normalizeBeneficiaries(actual, 'realisee')).toEqual(actual);
  });

  test('l’API fournit encore count', () => {
    expect(presentActivity({ status: 'realisee', beneficiaries: legacy }).beneficiaries).toEqual([
      { label: 'jeune', planned: null, actual: 10, count: 10 },
    ]);
  });
});
