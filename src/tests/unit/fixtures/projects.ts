/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import type {
  ActivityBilateral,
  ActivityMultilateral,
  Material,
  ProjectBilateral,
  ProjectMultilateral,
  User,
} from '../../../types';

export function makeMaterial(overrides: Partial<Material> = {}): Material {
  return {
    id: 'mat-1',
    reference: 'MAT-001',
    label: 'Ordinateur portable',
    quantity: 10,
    price: 2500,
    beneficiary: 'Autre',
    ...overrides,
  };
}

export function makeBilateralActivity(
  overrides: Partial<ActivityBilateral> = {}
): ActivityBilateral {
  return {
    id: 'act-1',
    index: 1,
    label: 'Atelier de formation',
    status: 'planifiée',
    beneficiaries: [{ label: 'jeune', planned: 25, actual: null }],
    result: '25 jeunes formés',
    startDate: '2025-02-01',
    endDate: '2025-08-31',
    ...overrides,
  };
}

export function makeBilateralProject(
  overrides: Partial<ProjectBilateral> = {}
): ProjectBilateral {
  return {
    id: 'bil-1',
    displayCode: 'BILL-1',
    type: 'bilateral',
    name: 'Projet bilatéral',
    acronym: 'BIL',
    description: 'Description',
    projectType: 'Coopération Technique',
    continent: 'Europe',
    country: 'Allemagne',
    startDate: '2025-01-01',
    endDate: '2025-12-31',
    durationString: '364 jours',
    tunisianPartner: 'Partenaire TN',
    foreignPartner: 'Partenaire DE',
    domains: ['Santé Publique'],
    budgetTND: 1000000,
    budgetDevise: 300000,
    budgetCurrencySymbol: 'EUR',
    activities: [makeBilateralActivity()],
    materials: [makeMaterial()],
    createdAt: '2025-01-01T00:00:00.000Z',
    ...overrides,
  };
}

export function makeMultilateralActivity(
  overrides: Partial<ActivityMultilateral> = {}
): ActivityMultilateral {
  return {
    id: 'act-m1',
    index: 1,
    label: 'Incubation de startups',
    status: 'réalisée',
    beneficiaries: [{ label: 'jeune', planned: 40, actual: 45 }],
    result: '45 startups incubées',
    startDate: '2025-04-01',
    endDate: '2025-10-31',
    ...overrides,
  };
}

export function makeMultilateralProject(
  overrides: Partial<ProjectMultilateral> = {}
): ProjectMultilateral {
  return {
    id: 'mul-1',
    displayCode: 'MULT-1',
    type: 'multilateral',
    name: 'Projet multilatéral',
    acronym: 'MUL',
    programName: 'Programme Horizon',
    localizationType: 'national',
    implementationPartner: 'Partenaire exécution',
    financialPartner: 'Bailleur',
    budgetTND: 5000000,
    budgetDevise: 1500000,
    budgetCurrencySymbol: 'USD',
    projectManager: 'Chef de projet',
    contactName: 'Contact',
    responsibleDepartment: 'Direction',
    email: 'contact@example.tn',
    projectType: 'Programme',
    targetGroups: ['Jeunes Diplômés'],
    startDate: '2025-01-01',
    endDate: '2025-12-31',
    durationString: '364 jours',
    summary: 'Résumé du projet',
    objective: 'Objectif du projet',
    results: ['Résultat 1'],
    activities: [makeMultilateralActivity()],
    completionPercentage: 40,
    materials: [makeMaterial()],
    createdAt: '2025-01-01T00:00:00.000Z',
    ...overrides,
  };
}

export function makeUser(overrides: Partial<User> = {}): User {
  return {
    id: 'usr-1',
    lastName: 'Ben Ali',
    firstName: 'Ahmed',
    position: 'Directeur',
    profile: 'admin',
    email: 'ahmed@example.tn',
    password: '',
    active: true,
    ...overrides,
  };
}
