/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState } from 'react';
import { MapPin, X } from 'lucide-react';
import { TUNISIAN_GOVERNORATES, getDelegationsForGovernorate, getMunicipalitiesForDelegation } from '../data';
import type { ProjectLocation } from '../types';
import { formatLocation, locationKey } from '../utils/projectLocations';
import SearchableSelect from './SearchableSelect';

interface ProjectLocationsEditorProps {
  locations: ProjectLocation[];
  onChange: (locations: ProjectLocation[]) => void;
  error?: string;
}

const GOVERNORATE_OPTIONS = Object.keys(TUNISIAN_GOVERNORATES).sort((a, b) => a.localeCompare(b, 'fr'));

/** Municipalités ciblées par un projet localisé : choisir une municipalité l'ajoute à la liste. */
export default function ProjectLocationsEditor({ locations, onChange, error }: ProjectLocationsEditorProps) {
  const [governorate, setGovernorate] = useState('');
  const [delegation, setDelegation] = useState('');

  const selectedKeys = new Set(locations.map(locationKey));
  const municipalityOptions = getMunicipalitiesForDelegation(governorate, delegation).filter(
    (municipality) => !selectedKeys.has(locationKey({ governorate, delegation, municipality }))
  );

  const handleAdd = (municipality: string) => {
    if (municipality) onChange([...locations, { governorate, delegation, municipality }]);
  };

  return (
    <div className="p-4 bg-slate-50 rounded-xl border border-slate-200 space-y-4" id="tunisia-local-selectors">
      <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
        <SearchableSelect
          id="gov"
          label="Gouvernorat de Tunisie"
          value={governorate}
          onChange={(value) => {
            setGovernorate(value);
            setDelegation('');
          }}
          options={GOVERNORATE_OPTIONS}
          placeholder="Rechercher un gouvernorat..."
        />
        <SearchableSelect
          id="deleg"
          label="Délégation"
          value={delegation}
          onChange={setDelegation}
          options={getDelegationsForGovernorate(governorate)}
          disabled={!governorate}
          placeholder="Rechercher une délégation..."
          disabledPlaceholder="-- Choisir d'abord le gouvernorat --"
        />
        <SearchableSelect
          id="muni"
          label="Ajouter une municipalité"
          value=""
          onChange={handleAdd}
          options={municipalityOptions}
          disabled={!delegation}
          placeholder="Rechercher une municipalité..."
          disabledPlaceholder="-- Choisir d'abord la délégation --"
          emptyMessage="Aucune autre municipalité"
        />
      </div>

      <div className="space-y-2">
        <span className="block text-xs font-semibold uppercase text-slate-700">
          Municipalités ciblées ({locations.length}) <span className="text-red-500">*</span>
        </span>
        {locations.length === 0 ? (
          <p className="text-xs text-slate-500 italic">
            Aucune municipalité ajoutée. Choisissez un gouvernorat, une délégation, puis une municipalité.
          </p>
        ) : (
          <ul className="flex flex-wrap gap-2">
            {locations.map((location) => (
              <li
                key={locationKey(location)}
                className="flex items-center gap-2 bg-white border border-indigo-200 rounded-lg pl-2.5 pr-1.5 py-1.5 text-xs"
              >
                <MapPin className="h-3.5 w-3.5 text-indigo-600 shrink-0" />
                <span>
                  <span className="block font-semibold text-slate-800">{location.municipality || 'Municipalité à préciser'}</span>
                  <span className="block text-[10px] text-slate-500">
                    {[location.governorate, location.delegation].filter(Boolean).join(' / ')}
                  </span>
                </span>
                <button
                  type="button"
                  onClick={() => onChange(locations.filter((item) => item !== location))}
                  aria-label={`Retirer ${formatLocation(location)}`}
                  className="p-1 rounded text-slate-400 hover:text-red-600 hover:bg-red-50 cursor-pointer"
                >
                  <X className="h-3.5 w-3.5" />
                </button>
              </li>
            ))}
          </ul>
        )}
        {error && <p className="text-xs text-red-600">{error}</p>}
      </div>
    </div>
  );
}
