import { act, createElement } from 'react';
import { createRoot, type Root } from 'react-dom/client';
import { afterEach, beforeEach, describe, expect, test, vi } from 'vitest';
import ProjectFormBilateral from '../../components/ProjectFormBilateral';
import ProjectFormMultilateral from '../../components/ProjectFormMultilateral';
import { mapAdminSettings } from '../../services/apiMappers';
import { getFieldsPendingApproval } from '../../utils/approvalFields';
import { makeBilateralProject, makeMultilateralProject } from './fixtures/projects';

const settings = mapAdminSettings({
  budgetCurrencies: ['EUR', 'USD'],
  bilateralTypes: ['Coopération Technique'],
  bilateralDomains: ['Santé Publique'],
  multilateralTypes: ['Programme'],
  multilateralTargetGroups: ['Jeunes Diplômés'],
} as Parameters<typeof mapAdminSettings>[0]);
const handlers = { settings, onSave: vi.fn(), onCancel: vi.fn(), onUpdateSettings: vi.fn() };

let root: Root;
let container: HTMLElement;
const text = () => container.textContent ?? '';
const countBadges = () => text().split('Validation admin').length - 1;
const type = async (selector: string, value: string) => {
  const input = container.querySelector<HTMLInputElement>(selector)!;
  await act(async () => {
    Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, 'value')!.set!.call(input, value);
    input.dispatchEvent(new Event('input', { bubbles: true }));
  });
};

beforeEach(() => {
  vi.stubGlobal('IS_REACT_ACT_ENVIRONMENT', true);
  container = document.body.appendChild(document.createElement('div'));
  root = createRoot(container);
});
afterEach(async () => {
  await act(async () => root.unmount());
  container.remove();
  vi.unstubAllGlobals();
});

describe('getFieldsPendingApproval', () => {
  const original = makeBilateralProject();

  test('rien à valider si les valeurs sont identiques', () => {
    expect(getFieldsPendingApproval(original, { ...original })).toEqual([]);
  });

  test('ignore un champ non sensible', () => {
    expect(getFieldsPendingApproval(original, { ...original, country: 'France' })).toEqual([]);
  });

  test("la devise n'attend la validation qu'avec son montant", () => {
    expect(getFieldsPendingApproval(original, { ...original, budgetCurrencySymbol: 'USD' })).toEqual([]);
    expect(
      getFieldsPendingApproval(original, { ...original, budgetDevise: 5, budgetCurrencySymbol: 'USD' })
    ).toEqual(['budgetDevise', 'budgetCurrencySymbol']);
  });
});

describe('formulaires de modification', () => {
  test('bilatéral : badges, récapitulatif, puis retour à la valeur d’origine', async () => {
    const projectToEdit = makeBilateralProject();
    await act(async () =>
      root.render(createElement(ProjectFormBilateral, { ...handlers, projectToEdit, requiresApproval: true }))
    );
    // 5 badges + la phrase d'explication
    expect(countBadges()).toBe(6);
    expect(text()).toContain('Mettre à jour le Projet');

    await type('#name', 'Nouveau nom');
    expect(text()).toContain('Modifié – à valider');
    expect(text()).toContain('1 champ sera soumis à validation : Nom du projet');
    expect(text()).toContain('Enregistrer et soumettre à validation');

    await type('#name', projectToEdit.name);
    expect(text()).not.toContain('à valider');
    expect(text()).toContain('Mettre à jour le Projet');
  });

  test('multilatéral : 8 champs marqués, aucun modifié à l’ouverture', async () => {
    await act(async () =>
      root.render(
        createElement(ProjectFormMultilateral, {
          ...handlers, projectToEdit: makeMultilateralProject(), requiresApproval: true,
        })
      )
    );
    expect(countBadges()).toBe(9);
    expect(text()).not.toContain('à valider');
  });

  test("l'admin ne voit aucun repère", async () => {
    await act(async () =>
      root.render(createElement(ProjectFormBilateral, { ...handlers, projectToEdit: makeBilateralProject() }))
    );
    await type('#name', 'Nouveau nom');
    expect(countBadges()).toBe(0);
    expect(text()).not.toContain('validation');
  });

  test('création : une seule phrase, sans badge', async () => {
    await act(async () => root.render(createElement(ProjectFormBilateral, { ...handlers, requiresApproval: true })));
    expect(text()).toContain('Ce nouveau projet sera créé après validation');
    expect(countBadges()).toBe(0);
  });
});
