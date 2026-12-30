/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useEffect, useRef, useState } from 'react';
import { HelpCircle } from 'lucide-react';

const EXAMPLE_GROUPS = [
  {
    title: 'Exemple avec la période 2023',
    rows: [
      { project: '2023 → 2023', shown: true, reason: 'entièrement dans la période' },
      { project: '2022 → 2025', shown: true, reason: '2023 en fait partie' },
      { project: 'déc. 2023 → 2026', shown: true, reason: 'un mois en commun' },
      { project: '2020 → 2022', shown: false, reason: 'terminé avant' },
      { project: '2024 → 2026', shown: false, reason: 'commence après' }
    ]
  },
  {
    title: 'Exemple avec la période de 2022 à 2024',
    rows: [
      { project: '2023 → 2024', shown: true, reason: 'entièrement dans la période' },
      { project: '2020 → 2027', shown: true, reason: 'couvre toute la période' },
      { project: 'déc. 2024 → 2026', shown: true, reason: 'un mois en commun' },
      { project: '2020 → 2021', shown: false, reason: 'terminé avant' },
      { project: '2025 → 2026', shown: false, reason: 'commence après' }
    ]
  }
];

const CLOSE_DELAY_MS = 150;

/** Icône d'aide du filtre de période. Panneau sous l'icône dès `lg`, sinon sous l'ancêtre `relative` (reste dans l'écran). */
export default function PeriodHelpTooltip() {
  const rootRef = useRef<HTMLDivElement>(null);
  const closeTimer = useRef<number | undefined>(undefined);
  const [hovered, setHovered] = useState(false);
  const [pinned, setPinned] = useState(false);
  const open = hovered || pinned;

  useEffect(() => () => window.clearTimeout(closeTimer.current), []);

  useEffect(() => {
    if (!open) return;
    const close = () => {
      setHovered(false);
      setPinned(false);
    };
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') close();
    };
    const onPointerDown = (e: PointerEvent) => {
      if (!rootRef.current?.contains(e.target as Node)) close();
    };
    document.addEventListener('keydown', onKeyDown);
    document.addEventListener('pointerdown', onPointerDown);
    return () => {
      document.removeEventListener('keydown', onKeyDown);
      document.removeEventListener('pointerdown', onPointerDown);
    };
  }, [open]);

  // Survol réservé à la souris : au toucher, seul le clic ouvre et ferme
  const handlePointerEnter = (e: React.PointerEvent) => {
    if (e.pointerType !== 'mouse') return;
    window.clearTimeout(closeTimer.current);
    setHovered(true);
  };
  const handlePointerLeave = (e: React.PointerEvent) => {
    if (e.pointerType !== 'mouse') return;
    // Délai pour laisser la souris passer de l'icône au panneau
    closeTimer.current = window.setTimeout(() => setHovered(false), CLOSE_DELAY_MS);
  };

  return (
    <div
      ref={rootRef}
      className="inline lg:inline-block lg:relative"
      onPointerEnter={handlePointerEnter}
      onPointerLeave={handlePointerLeave}
    >
      <button
        type="button"
        aria-label="Exemples de projets affichés selon la période"
        aria-expanded={open}
        aria-controls="period-help-panel"
        onClick={() => setPinned((value) => !value)}
        className="inline-flex align-middle ml-1 p-0.5 rounded-full text-indigo-600 hover:bg-indigo-50 focus:outline-none focus-visible:ring-2 focus-visible:ring-indigo-300 cursor-pointer"
      >
        <HelpCircle className="h-3.5 w-3.5" />
      </button>

      {open && (
        <div
          id="period-help-panel"
          className="absolute left-0 lg:left-auto lg:right-0 top-full mt-1 z-10 w-96 max-w-full lg:max-w-none bg-white border border-slate-200 rounded-lg shadow-xl p-3 space-y-3"
        >
          {EXAMPLE_GROUPS.map((group) => (
            <table key={group.title} className="w-full table-fixed text-left text-[11px] leading-snug text-slate-600">
              <caption className="text-left text-xs font-bold text-slate-900 pb-2">
                {group.title}
              </caption>
              <thead>
                <tr className="border-b border-slate-200 text-slate-500">
                  <th className="w-[36%] py-1 pr-2 font-semibold">Projet</th>
                  <th className="w-[20%] py-1 pr-2 font-semibold">Affiché ?</th>
                  <th className="py-1 font-semibold">Pourquoi</th>
                </tr>
              </thead>
              <tbody>
                {group.rows.map((example) => (
                  <tr key={example.project} className="border-b border-slate-100 last:border-0">
                    <td className="py-1 pr-2 font-semibold text-slate-800">{example.project}</td>
                    <td className={`py-1 pr-2 font-bold ${example.shown ? 'text-emerald-700' : 'text-red-600'}`}>
                      {example.shown ? 'oui' : 'non'}
                    </td>
                    <td className="py-1">{example.reason}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          ))}
        </div>
      )}
    </div>
  );
}
