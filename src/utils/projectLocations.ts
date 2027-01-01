/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import type { ProjectLocation } from '../types';

export function locationKey(location: ProjectLocation): string {
  return [location.governorate, location.delegation, location.municipality]
    .map((part) => part.trim().toLowerCase())
    .join('|');
}

export function formatLocation(location: ProjectLocation): string {
  return [location.governorate, location.delegation, location.municipality].filter(Boolean).join(' / ');
}

export function formatLocations(locations: ProjectLocation[]): string {
  return locations.length > 0 ? locations.map(formatLocation).join(', ') : '—';
}

/** Message d'erreur du formulaire pour un projet localisé, ou `undefined` si la liste est valide. */
export function getLocationsError(locations: ProjectLocation[]): string | undefined {
  if (locations.length === 0) return 'Ajoutez au moins une municipalité pour un projet localisé.';
  if (locations.some((l) => !l.governorate || !l.delegation || !l.municipality)) {
    return 'Une localisation est incomplète : retirez-la puis ajoutez la municipalité concernée.';
  }
  return undefined;
}
