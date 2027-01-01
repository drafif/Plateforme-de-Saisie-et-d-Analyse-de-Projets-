import { z } from 'zod';
import { CreateActivitySchema } from './activitySchemas';
import { CreateMaterialSchema } from './materialSchemas';
import {
  locationKey,
  MISSING_LOCATION_MESSAGE,
  withLegacyLocation,
} from '../utils/projectLocations';

const isoDateTime = z.string().datetime({ message: 'Format date invalide (ISO 8601)' });

function addProjectRefinements(
  data: z.infer<typeof ProjectBilateralObjectSchema> | z.infer<typeof ProjectMultilateralObjectSchema>,
  ctx: z.RefinementCtx
) {
  if (new Date(data.startDate) > new Date(data.endDate)) {
    ctx.addIssue({
      code: z.ZodIssueCode.custom,
      message: 'Date fin doit être après date début',
      path: ['endDate'],
    });
  }

  if (
    data.type === 'multilateral' &&
    data.localizationType === 'local' &&
    !data.locations?.length
  ) {
    ctx.addIssue({
      code: z.ZodIssueCode.custom,
      message: MISSING_LOCATION_MESSAGE,
      path: ['locations'],
    });
  }
}

const ProjectBaseSchema = z.object({
  name: z.string().min(1, 'Nom obligatoire').max(500),
  startDate: isoDateTime,
  endDate: isoDateTime,
  budgetTND: z.number().positive().optional(),
  budgetDevise: z.number().positive().optional(),
  budgetCurrencySymbol: z
    .string()
    .regex(/^[A-Z]{3}$/, 'Format devise invalide (ex: EUR, USD)')
    .optional(),
});

const ProjectBilateralObjectSchema = ProjectBaseSchema.extend({
  type: z.literal('bilateral'),
  acronym: z.string().optional(),
  description: z.string().optional(),
  projectType: z.string().min(1),
  continent: z.string().min(1),
  country: z.string().min(1),
  tunisianPartner: z.string().min(1),
  foreignPartner: z.string().min(1),
  domains: z.array(z.string().min(1)).min(1, 'Au moins un domaine requis'),
});

const locationPart = (message: string) => z.string().trim().min(1, message).max(191);

const LocationsSchema = z
  .array(
    z.object({
      governorate: locationPart('Gouvernorat obligatoire'),
      delegation: locationPart('Délégation obligatoire'),
      municipality: locationPart('Municipalité obligatoire'),
    })
  )
  .max(350)
  .refine((items) => new Set(items.map(locationKey)).size === items.length, {
    message: 'Une même municipalité ne peut être ajoutée qu’une fois',
  });

const ProjectMultilateralObjectSchema = ProjectBaseSchema.extend({
  type: z.literal('multilateral'),
  budgetTND: z
    .number({ required_error: 'Budget obligatoire pour multilateral' })
    .min(0, 'Le budget TND doit être un nombre positif ou nul'),
  acronym: z.string().optional(),
  programName: z.string().optional(),
  localizationType: z.enum(['national', 'local']),
  locations: LocationsSchema.optional(),
  implementationPartner: z.string().min(1),
  financialPartner: z.string().min(1),
  projectManager: z.string().min(1),
  contactName: z.string().min(1),
  responsibleDepartment: z.string().min(1),
  email: z.string().email('Email invalide'),
  projectType: z.string().min(1),
  targetGroups: z.array(z.string().min(1)).min(1),
  summary: z.string().min(10, 'Résumé obligatoire (min 10 caractères)'),
  objective: z.string().min(10, 'Objectifs obligatoires (min 10 caractères)'),
  results: z.array(z.string()),
});

export const CreateProjectBilateralSchema = ProjectBilateralObjectSchema.superRefine(
  (data, ctx) => addProjectRefinements(data, ctx)
);

export const CreateProjectMultilateralSchema =
  ProjectMultilateralObjectSchema.superRefine((data, ctx) =>
    addProjectRefinements(data, ctx)
  );

export const CreateProjectSchema = z.preprocess(
  withLegacyLocation,
  z
    .discriminatedUnion('type', [
      ProjectBilateralObjectSchema,
      ProjectMultilateralObjectSchema,
    ])
    .superRefine((data, ctx) => addProjectRefinements(data, ctx))
);

/**
 * Dates d'activités enregistrées avec celles du projet : permet de décaler ou raccourcir
 * le projet et ses activités en une seule opération.
 */
const activityDates = z
  .array(
    z.object({
      id: z.string().min(1),
      startDate: isoDateTime.nullable().optional(),
      endDate: isoDateTime.nullable().optional(),
    })
  )
  .optional();

/** En modification, `null` vide un champ facultatif (absent = inchangé). */
const clearableText = z.string().nullable().optional();
const clearableBudget = {
  budgetDevise: ProjectBaseSchema.shape.budgetDevise.nullable(),
  budgetCurrencySymbol: ProjectBaseSchema.shape.budgetCurrencySymbol.nullable(),
};

export const UpdateProjectBilateralSchema = ProjectBilateralObjectSchema.partial().extend(
  {
    type: z.literal('bilateral'),
    activityDates,
    ...clearableBudget,
    budgetTND: ProjectBaseSchema.shape.budgetTND.nullable(),
    acronym: clearableText,
    description: clearableText,
  }
);

export const UpdateProjectMultilateralSchema =
  ProjectMultilateralObjectSchema.partial().extend({
    type: z.literal('multilateral'),
    activityDates,
    ...clearableBudget,
    acronym: clearableText,
    programName: clearableText,
  });

export const UpdateProjectSchema = z.preprocess(
  withLegacyLocation,
  z.discriminatedUnion('type', [
    UpdateProjectBilateralSchema,
    UpdateProjectMultilateralSchema,
  ])
);

/** Activités et matériels joints à une demande de création (créés à l'approbation). */
export const ProjectEntitiesPayloadSchema = z.object({
  activities: z.array(CreateActivitySchema).default([]),
  materials: z.array(CreateMaterialSchema).default([]),
});

export type CreateProjectInput = z.infer<typeof CreateProjectSchema>;
export type UpdateProjectInput = z.infer<typeof UpdateProjectSchema>;

/** Champs renvoyés par l'API (displayCode généré côté serveur, non modifiable). */
export const ProjectApiResponseSchema = z.object({
  id: z.string().uuid(),
  displayCode: z.string().regex(/^(BILL|MULT)-\d+$/, 'Code projet invalide'),
  type: z.enum(['bilateral', 'multilateral']),
});

export type ProjectApiResponse = z.infer<typeof ProjectApiResponseSchema>;
