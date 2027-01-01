import { createElement } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { describe, expect, test } from 'vitest';
import { getActivitiesCompletionRate, getProjectCompletionRate } from '../../hooks/dashboard/projectMetrics';
import { useMultilateralKPIs } from '../../hooks/useMultilateralKPIs';
import { getLocationsError } from '../../utils/projectLocations';
import type { Project } from '../../types';
import { makeMultilateralActivity, makeMultilateralProject } from './fixtures/projects';

const akouda = { governorate: 'Sousse', delegation: 'Akouda', municipality: "Municipalité d'Akouda" };
const msaken = { governorate: 'Sousse', delegation: 'Msaken', municipality: 'Municipalité de Msaken' };
const thyna = { governorate: 'Sfax', delegation: 'Thyna', municipality: 'Municipalité de Thyna' };

/** Exécute le hook dans un composant jetable et renvoie ses indicateurs. */
function readKPIs(projects: Project[]) {
  const calls: ReturnType<typeof useMultilateralKPIs>[] = [];
  const Probe = () => {
    calls.push(useMultilateralKPIs(projects, null, null));
    return null;
  };
  renderToStaticMarkup(createElement(Probe));
  return calls[0]!;
}

const activities = (done: number, planned: number) => [
  ...Array.from({ length: done }, () => makeMultilateralActivity({ status: 'réalisée' })),
  ...Array.from({ length: planned }, () => makeMultilateralActivity({ status: 'planifiée' })),
];

describe('taux de réalisation', () => {
  test('5 activités réalisées sur 10 donnent 50 %, puis 45 % avec une activité de plus', () => {
    expect(getProjectCompletionRate(makeMultilateralProject({ activities: activities(5, 5) }))).toBe(50);
    expect(getProjectCompletionRate(makeMultilateralProject({ activities: activities(5, 6) }))).toBe(45);
  });

  test('vaut 0 sans activité et 100 si tout est réalisé', () => {
    expect(getActivitiesCompletionRate([])).toBe(0);
    expect(getActivitiesCompletionRate(activities(3, 0))).toBe(100);
  });
});

describe('getLocationsError', () => {
  test('exige au moins une municipalité complète', () => {
    expect(getLocationsError([])).toContain('au moins une municipalité');
    expect(getLocationsError([{ ...akouda, municipality: '' }])).toContain('incomplète');
    expect(getLocationsError([akouda, thyna])).toBeUndefined();
  });
});

describe('useMultilateralKPIs — localisation', () => {
  test('compte un projet une seule fois par gouvernorat ciblé', () => {
    const projects = [
      makeMultilateralProject({
        localizationType: 'local',
        locations: [akouda, msaken, thyna],
        activities: activities(1, 1),
      }),
      makeMultilateralProject({ id: 'mul-2', activities: [] }),
    ];
    const kpis = readKPIs(projects);

    expect(kpis.localization.governorateData).toEqual([
      { name: 'Sousse', value: 1 },
      { name: 'Sfax', value: 1 },
    ]);
    expect(kpis.localization.territorialCoverage).toEqual({ delegations: 3, municipalities: 3 });
    expect(kpis.governance.averageCompletion).toBe(25);
  });
});
