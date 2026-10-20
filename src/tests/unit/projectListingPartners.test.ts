/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { describe, expect, test } from 'vitest';
import { getProjectListingPartnerLines } from '../../hooks/dashboard/projectListingPartners';
import { makeBilateralProject, makeMultilateralProject } from './fixtures/projects';

describe('getProjectListingPartnerLines', () => {
  test('bilatéral : partenaire tunisien puis pays', () => {
    const p = makeBilateralProject({
      tunisianPartner: 'Ministère X',
      country: 'France',
      foreignPartner: 'AFD',
    });
    expect(getProjectListingPartnerLines(p)).toEqual({
      line1: 'Ministère X',
      line2: 'France',
    });
  });

  test('multilatéral : PMO puis partenaire financier', () => {
    const p = makeMultilateralProject({
      implementationPartner: 'ANPE',
      financialPartner: 'Banque Mondiale',
    });
    expect(getProjectListingPartnerLines(p)).toEqual({
      line1: 'ANPE',
      line2: 'Banque Mondiale',
    });
  });
});
