/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useEffect, useMemo, useRef, useState } from 'react';
import { ChevronDown, Search } from 'lucide-react';
import { toCanonicalKey } from '../referentialUtils';

export interface SearchableSelectProps {
  id: string;
  label: React.ReactNode;
  value: string;
  onChange: (value: string) => void;
  options: string[];
  disabled?: boolean;
  error?: string;
  placeholder?: string;
  disabledPlaceholder?: string;
  emptyMessage?: string;
  size?: 'sm' | 'md';
}

export default function SearchableSelect({
  id,
  label,
  value,
  onChange,
  options,
  disabled = false,
  error,
  placeholder = 'Rechercher...',
  disabledPlaceholder = '-- Choisir d\'abord le gouvernorat --',
  emptyMessage = 'Aucun résultat',
  size = 'sm'
}: SearchableSelectProps) {
  const containerRef = useRef<HTMLDivElement>(null);
  const inputRef = useRef<HTMLInputElement>(null);
  const [isOpen, setIsOpen] = useState(false);
  const [search, setSearch] = useState('');

  const filteredOptions = useMemo(() => {
    const term = toCanonicalKey(search);
    if (!term) return options;
    return options.filter((option) => toCanonicalKey(option).includes(term));
  }, [options, search]);

  useEffect(() => {
    const handleClickOutside = (event: MouseEvent) => {
      if (containerRef.current && !containerRef.current.contains(event.target as Node)) {
        setIsOpen(false);
        setSearch('');
      }
    };
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  const handleSelect = (option: string) => {
    onChange(option);
    setIsOpen(false);
    setSearch('');
  };

  const handleClear = () => {
    onChange('');
    setSearch('');
  };

  const openDropdown = () => {
    if (disabled) return;
    setIsOpen(true);
    requestAnimationFrame(() => inputRef.current?.focus());
  };

  const inputSizeClasses =
    size === 'sm'
      ? 'text-xs px-2 py-2'
      : 'text-sm px-3.5 py-2.5';

  const labelSizeClasses =
    size === 'sm'
      ? 'text-xs font-semibold uppercase'
      : 'text-sm font-medium';

  return (
    <div className="space-y-1.5" ref={containerRef} id={id}>
      <label htmlFor={`${id}-input`} className={`block text-slate-700 ${labelSizeClasses}`}>
        {label}
      </label>

      <div className="relative">
        <div className="relative">
          <Search
            className={`absolute left-2.5 top-1/2 -translate-y-1/2 h-3.5 w-3.5 pointer-events-none ${
              disabled ? 'text-slate-300' : 'text-slate-400'
            }`}
          />
          <input
            id={`${id}-input`}
            type="text"
            role="combobox"
            aria-expanded={isOpen}
            aria-controls={`${id}-listbox`}
            aria-autocomplete="list"
            disabled={disabled}
            value={isOpen ? search : value}
            placeholder={disabled ? disabledPlaceholder : value ? value : placeholder}
            onChange={(e) => {
              setSearch(e.target.value);
              if (!isOpen) setIsOpen(true);
            }}
            onFocus={openDropdown}
            onClick={openDropdown}
            className={`w-full bg-white border rounded-lg pl-8 pr-8 focus:outline-none transition-all ${inputSizeClasses} ${
              disabled
                ? 'bg-slate-100 text-slate-400 cursor-not-allowed border-slate-200'
                : error
                  ? 'border-red-400 focus:ring-1 focus:ring-red-100'
                  : 'border-slate-300 focus:border-indigo-500 focus:ring-1 focus:ring-indigo-100'
            }`}
          />
          <button
            type="button"
            tabIndex={-1}
            disabled={disabled}
            onClick={() => {
              if (isOpen) {
                setIsOpen(false);
                setSearch('');
              } else {
                openDropdown();
              }
            }}
            className={`absolute right-2 top-1/2 -translate-y-1/2 p-0.5 rounded ${
              disabled ? 'text-slate-300 cursor-not-allowed' : 'text-slate-400 hover:text-slate-600 cursor-pointer'
            }`}
            aria-label="Ouvrir la liste"
          >
            <ChevronDown className={`h-4 w-4 transition-transform ${isOpen ? 'rotate-180' : ''}`} />
          </button>
        </div>

        {isOpen && !disabled && (
          <ul
            id={`${id}-listbox`}
            role="listbox"
            className="absolute z-50 mt-1 w-full max-h-48 overflow-y-auto bg-white border border-slate-200 rounded-lg shadow-lg py-1"
          >
            {value && (
              <li
                role="option"
                aria-selected={false}
                onMouseDown={(e) => e.preventDefault()}
                onClick={handleClear}
                className="px-3 py-2 text-xs text-slate-500 hover:bg-slate-50 cursor-pointer border-b border-slate-100 italic"
              >
                -- Effacer la sélection --
              </li>
            )}
            {filteredOptions.length === 0 ? (
              <li className="px-3 py-2 text-xs text-slate-400 italic">{emptyMessage}</li>
            ) : (
              filteredOptions.map((option) => (
                <li
                  key={`${id}-opt-${option}`}
                  role="option"
                  aria-selected={option === value}
                  onMouseDown={(e) => e.preventDefault()}
                  onClick={() => handleSelect(option)}
                  className={`px-3 py-2 text-xs cursor-pointer transition-colors ${
                    option === value
                      ? 'bg-indigo-50 text-indigo-900 font-medium'
                      : 'text-slate-700 hover:bg-slate-50'
                  }`}
                >
                  {option}
                </li>
              ))
            )}
          </ul>
        )}
      </div>

      {error && <p className="text-[10px] text-red-600">{error}</p>}
    </div>
  );
}
