/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

const UUID_RE =
  /^[0-9a-f]{8}-[0-9a-f]{4}-[1-5][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;

/** Code affiché à l'utilisateur (jamais l'UUID interne). */
export function getProjectDisplayCode(project: {
  id: string;
  displayCode?: string;
}): string {
  if (project.displayCode?.trim()) {
    return project.displayCode.trim();
  }
  if (!UUID_RE.test(project.id)) {
    return project.id.toUpperCase();
  }
  return '—';
}
