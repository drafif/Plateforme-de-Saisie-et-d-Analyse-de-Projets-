import type { LocalizationType, Prisma } from '@prisma/client';

export type ProjectLocation = {
  governorate: string;
  delegation: string;
  municipality: string;
};

export const MISSING_LOCATION_MESSAGE =
  'Au moins une municipalité est obligatoire pour un projet localisé';

export function locationKey(location: ProjectLocation): string {
  return [location.governorate, location.delegation, location.municipality]
    .map((part) => part.trim().toLowerCase())
    .join('|');
}

/** Lit la colonne JSON `locations`. */
export function readLocations(raw: unknown): ProjectLocation[] {
  if (!Array.isArray(raw)) return [];
  const text = (value: unknown) => (typeof value === 'string' ? value : '');
  return raw
    .filter((item) => typeof item === 'object' && item !== null)
    .map((item) => ({
      governorate: text(item.governorate),
      delegation: text(item.delegation),
      municipality: text(item.municipality),
    }));
}

export function formatLocations(raw: unknown): string {
  const locations = readLocations(raw);
  if (locations.length === 0) return '—';
  return locations
    .map((l) => [l.governorate, l.delegation, l.municipality].filter(Boolean).join(' / '))
    .join(', ');
}

/**
 * Ancien format (une seule localisation dans `governorate`, `delegation`, `municipality`) :
 * demandes d'approbation en attente et onglets ouverts avec une ancienne version.
 */
export function withLegacyLocation(raw: unknown): unknown {
  if (typeof raw !== 'object' || raw === null) return raw;
  const data = raw as Record<string, unknown>;
  if (data.type !== 'multilateral' || data.localizationType !== 'local') return raw;
  if (data.locations !== undefined || !data.governorate) return raw;
  return {
    ...data,
    locations: [
      {
        governorate: data.governorate,
        delegation: data.delegation ?? '',
        municipality: data.municipality ?? '',
      },
    ],
  };
}

/**
 * Colonnes de localisation à écrire. `governorate`, `delegation` et `municipality`
 * recopient la première localisation. Un projet national n'a aucune localisation.
 */
export function mapLocalizationToDb(validated: {
  localizationType?: LocalizationType;
  locations?: ProjectLocation[];
}) {
  const locations = validated.localizationType === 'national' ? [] : validated.locations;
  const data: {
    localizationType?: LocalizationType;
    locations?: Prisma.InputJsonValue;
    governorate?: string | null;
    delegation?: string | null;
    municipality?: string | null;
  } = {};
  if (validated.localizationType !== undefined) {
    data.localizationType = validated.localizationType;
  }
  if (locations !== undefined) {
    const first = locations[0];
    data.locations = locations;
    data.governorate = first?.governorate ?? null;
    data.delegation = first?.delegation ?? null;
    data.municipality = first?.municipality ?? null;
  }
  return data;
}

/** Contrôle l'état final d'une modification, qui peut ne fournir qu'un des deux champs. */
export function assertLocalizationRules(
  existing: { localizationType: LocalizationType | null; locations: unknown },
  validated: { localizationType?: LocalizationType; locations?: ProjectLocation[] }
): void {
  if (validated.localizationType === undefined && validated.locations === undefined) return;
  const type = validated.localizationType ?? existing.localizationType;
  const locations = validated.locations ?? readLocations(existing.locations);
  if (type === 'local' && locations.length === 0) throw new Error(MISSING_LOCATION_MESSAGE);
  if (type !== 'local' && validated.localizationType === undefined && locations.length > 0) {
    throw new Error('Un projet national ne peut pas cibler de municipalité');
  }
}
