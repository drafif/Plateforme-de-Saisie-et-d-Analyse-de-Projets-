import type { Prisma } from '@prisma/client';
import type { CreateProjectInput, UpdateProjectInput } from '../schemas/projectSchemas';
import { computeDurationString } from '../utils/dateUtils';

export type ProjectCreateDataWithoutCode = Omit<Prisma.ProjectCreateInput, 'displayCode'>;

export function mapCreateProjectToDb(
  validated: CreateProjectInput,
  userId: string
): ProjectCreateDataWithoutCode {
  const startDate = new Date(validated.startDate);
  const endDate = new Date(validated.endDate);

  const base: ProjectCreateDataWithoutCode = {
    type: validated.type,
    name: validated.name,
    startDate,
    endDate,
    durationString: computeDurationString(startDate, endDate),
    budgetDevise: validated.budgetDevise,
    budgetCurrencySymbol: validated.budgetCurrencySymbol,
    user: { connect: { id: userId } },
  };

  if (validated.budgetTND !== undefined) {
    base.budgetTND = validated.budgetTND;
  }

  if (validated.type === 'bilateral') {
    return {
      ...base,
      acronym: validated.acronym,
      description: validated.description,
      projectTypeBilateral: validated.projectType,
      continent: validated.continent,
      country: validated.country,
      tunisianPartner: validated.tunisianPartner,
      foreignPartner: validated.foreignPartner,
      domainsBilateral: validated.domains,
    };
  }

  return {
    ...base,
    budgetTND: validated.budgetTND,
    acronymMultilateral: validated.acronym,
    programName: validated.programName,
    localizationType: validated.localizationType,
    governorate: validated.governorate,
    delegation: validated.delegation,
    municipality: validated.municipality,
    implementationPartner: validated.implementationPartner,
    financialPartner: validated.financialPartner,
    projectManager: validated.projectManager,
    contactName: validated.contactName,
    responsibleDepartment: validated.responsibleDepartment,
    emailMultilateral: validated.email,
    projectTypeMultilateral: validated.projectType,
    targetGroups: validated.targetGroups,
    summary: validated.summary,
    objective: validated.objective,
    results: validated.results,
    completionPercentage: validated.completionPercentage,
  };
}

export function mapUpdateProjectToDb(
  validated: UpdateProjectInput,
  existingType: 'bilateral' | 'multilateral'
): Prisma.ProjectUpdateInput {
  if (validated.type !== existingType) {
    throw new Error('Le type de projet ne peut pas être modifié');
  }

  const data: Prisma.ProjectUpdateInput = {};

  if (validated.name !== undefined) data.name = validated.name;
  if (validated.budgetTND !== undefined) data.budgetTND = validated.budgetTND;
  if (validated.budgetDevise !== undefined) data.budgetDevise = validated.budgetDevise;
  if (validated.budgetCurrencySymbol !== undefined) {
    data.budgetCurrencySymbol = validated.budgetCurrencySymbol;
  }

  if (validated.type === 'bilateral') {
    if (validated.acronym !== undefined) data.acronym = validated.acronym;
    if (validated.description !== undefined) data.description = validated.description;
    if (validated.projectType !== undefined) {
      data.projectTypeBilateral = validated.projectType;
    }
    if (validated.continent !== undefined) data.continent = validated.continent;
    if (validated.country !== undefined) data.country = validated.country;
    if (validated.tunisianPartner !== undefined) {
      data.tunisianPartner = validated.tunisianPartner;
    }
    if (validated.foreignPartner !== undefined) {
      data.foreignPartner = validated.foreignPartner;
    }
    if (validated.domains !== undefined) data.domainsBilateral = validated.domains;
  } else {
    if (validated.acronym !== undefined) data.acronymMultilateral = validated.acronym;
    if (validated.programName !== undefined) data.programName = validated.programName;
    if (validated.localizationType !== undefined) {
      data.localizationType = validated.localizationType;
    }
    if (validated.governorate !== undefined) data.governorate = validated.governorate;
    if (validated.delegation !== undefined) data.delegation = validated.delegation;
    if (validated.municipality !== undefined) data.municipality = validated.municipality;
    if (validated.implementationPartner !== undefined) {
      data.implementationPartner = validated.implementationPartner;
    }
    if (validated.financialPartner !== undefined) {
      data.financialPartner = validated.financialPartner;
    }
    if (validated.projectManager !== undefined) {
      data.projectManager = validated.projectManager;
    }
    if (validated.contactName !== undefined) data.contactName = validated.contactName;
    if (validated.responsibleDepartment !== undefined) {
      data.responsibleDepartment = validated.responsibleDepartment;
    }
    if (validated.email !== undefined) data.emailMultilateral = validated.email;
    if (validated.projectType !== undefined) {
      data.projectTypeMultilateral = validated.projectType;
    }
    if (validated.targetGroups !== undefined) data.targetGroups = validated.targetGroups;
    if (validated.summary !== undefined) data.summary = validated.summary;
    if (validated.objective !== undefined) data.objective = validated.objective;
    if (validated.results !== undefined) data.results = validated.results;
    if (validated.completionPercentage !== undefined) {
      data.completionPercentage = validated.completionPercentage;
    }
  }

  return data;
}

export function applyProjectDateUpdate(
  data: Prisma.ProjectUpdateInput,
  startDate: string,
  endDate: string
): Prisma.ProjectUpdateInput {
  const start = new Date(startDate);
  const end = new Date(endDate);
  if (start > end) {
    throw new Error('Date fin doit être après date début');
  }
  return {
    ...data,
    startDate: start,
    endDate: end,
    durationString: computeDurationString(start, end),
  };
}
