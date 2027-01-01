import type { Project } from '@prisma/client';
import {
  buildModificationAuditDescription,
  buildProjectPdfExportDescription,
  getProjectLabel,
} from '../../utils/projectAuditLabels';

function bilateralProject(overrides: Partial<Project> = {}): Project {
  return {
    id: 'p-1',
    displayCode: 'BILL-1',
    type: 'bilateral',
    name: 'Nom complet',
    startDate: new Date(),
    endDate: new Date(),
    durationString: '1 jour',
    budgetTND: null,
    budgetDevise: null,
    budgetCurrencySymbol: null,
    createdAt: new Date(),
    updatedAt: new Date(),
    createdBy: 'user-1',
    acronym: 'BIL',
    description: null,
    projectTypeBilateral: null,
    continent: null,
    country: null,
    tunisianPartner: null,
    foreignPartner: null,
    domainsBilateral: null,
    acronymMultilateral: null,
    programName: null,
    localizationType: null,
    governorate: null,
    delegation: null,
    municipality: null,
    locations: null,
    implementationPartner: null,
    financialPartner: null,
    projectManager: null,
    contactName: null,
    responsibleDepartment: null,
    emailMultilateral: null,
    projectTypeMultilateral: null,
    targetGroups: null,
    summary: null,
    objective: null,
    results: null,
    completionPercentage: null,
    ...overrides,
  };
}

describe('projectAuditLabels', () => {
  test('getProjectLabel privilégie l’acronyme pour un bilatéral', () => {
    expect(getProjectLabel(bilateralProject())).toBe('BIL');
  });

  test('buildProjectPdfExportDescription inclut le libellé', () => {
    expect(buildProjectPdfExportDescription(bilateralProject())).toBe(
      'Export PDF de la fiche projet « BIL ».'
    );
  });

  test('buildModificationAuditDescription assemble libellé et détail', () => {
    const project = bilateralProject();
    expect(
      buildModificationAuditDescription(project, project, 'nom (A → B)')
    ).toBe('Modification du projet « BIL » : nom (A → B)');
  });
});
