/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { describe, expect, test } from 'vitest';
import { computeBeneficiariesReport } from '../../hooks/dashboard/computeBeneficiariesReport';
import { buildBeneficiariesReportHtml } from '../../utils/beneficiariesReportTemplate';
import { makeBilateralActivity, makeBilateralProject, makeMaterial } from './fixtures/projects';

const render = (projects: Parameters<typeof computeBeneficiariesReport>[0], scope: 'all' | 'bilateral' = 'all') =>
  buildBeneficiariesReportHtml(computeBeneficiariesReport(projects, '', ''), {
    scope,
    periodDisplay: 'Année 2025',
  });

describe('buildBeneficiariesReportHtml', () => {
  test('contient les 6 sections, la période et le détail des activités', () => {
    const html = render([makeBilateralProject()]);
    expect(html.match(/<h2>/g)).toHaveLength(6);
    expect(html).toContain('Tous les projets · Année 2025');
    expect(html).toContain('BILL-1 — BIL');
    expect(html).toContain('Atelier de formation');
    expect(html).toContain('01/02/2025<br>31/08/2025');
    expect(html).toContain('jeune : <strong>25</strong>');
  });

  test('échappe les textes saisis', () => {
    const html = render([
      makeBilateralProject({
        acronym: '<b>X</b>',
        activities: [
          makeBilateralActivity({
            label: '<img src=x onerror=alert(1)>',
            beneficiaries: [{ label: '<i>club</i>', count: 2 }],
          }),
        ],
      }),
    ]);
    expect(html).not.toContain('<img src=x');
    expect(html).not.toContain('<b>X</b>');
    expect(html).not.toContain('<i>club</i>');
    expect(html).toContain('&lt;i&gt;club&lt;/i&gt;');
  });

  test("n'affiche jamais un bénéficiaire de matériel", () => {
    expect(render([makeBilateralProject({ materials: [makeMaterial({ beneficiary: 'Lycée Pilote' })] })]))
      .not.toContain('Lycée Pilote');
  });

  test('limite les types au périmètre et gère une période sans donnée', () => {
    const html = render([], 'bilateral');
    expect(html).toContain('Projets bilatéraux');
    expect(html).not.toContain('Multilatéral');
    expect(html).toContain("Aucun bénéficiaire d'activité déclaré");
    expect(html).not.toContain('NaN');
  });
});
