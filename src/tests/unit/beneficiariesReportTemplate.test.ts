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
    expect(html).toContain('<td>jeune</td><td class="num">25</td><td class="num">—</td><td class="num">—</td>');
  });

  test('affiche prévu, réel et écart, et signale les prévus inconnus', () => {
    const html = render([
      makeBilateralProject({
        activities: [
          makeBilateralActivity({
            status: 'réalisée',
            beneficiaries: [
              { label: 'jeune', planned: 100, actual: 90 },
              { label: 'animateur', planned: null, actual: 4 },
            ],
          }),
        ],
      }),
    ]);
    expect(html).toContain('<td>jeune</td><td class="num">100</td><td class="num">90</td><td class="num">-10</td>');
    expect(html).toContain('rowspan="2"');
    expect(html).toContain('Le total prévu ne couvre pas 4 bénéficiaires réels');
    expect(html).not.toContain('À venir');
    // L'écart n'apparaît que dans le registre des activités
    expect(html.match(/<th class="num">Écart<\/th>/g)).toHaveLength(1);
  });

  test('échappe les textes saisis', () => {
    const html = render([
      makeBilateralProject({
        acronym: '<b>X</b>',
        activities: [
          makeBilateralActivity({
            label: '<img src=x onerror=alert(1)>',
            beneficiaries: [{ label: '<i>club</i>', planned: 2, actual: null }],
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
