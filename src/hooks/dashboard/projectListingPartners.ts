/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { Project } from '../../types';

export interface ProjectListingPartnerLines {
  line1: string;
  line2: string;
}

/** Affichage tableau liste : 2 lignes sans libellé principal/bailleur. */
export function getProjectListingPartnerLines(project: Project): ProjectListingPartnerLines {
  if (project.type === 'bilateral') {
    return {
      line1: project.tunisianPartner?.trim() || '—',
      line2: project.country?.trim() || '—'
    };
  }
  return {
    line1: project.implementationPartner?.trim() || '—',
    line2: project.financialPartner?.trim() || '—'
  };
}
