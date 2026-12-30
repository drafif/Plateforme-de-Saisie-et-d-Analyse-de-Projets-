import { act, createElement } from 'react';
import { createRoot, type Root } from 'react-dom/client';
import { afterEach, beforeEach, describe, expect, test, vi } from 'vitest';
import ProjectApprovalsPanel from '../../components/admin/ProjectApprovalsPanel';
import UserApprovalRequestsModal from '../../components/UserApprovalRequestsModal';
import { mapApprovalRequest } from '../../services/apiMappers';
import { platformApi } from '../../services/platformApi';

const base = {
  id: 'r1', requestedBy: 'u1', projectId: 'p1', projectName: 'Projet Test',
  actionType: 'UPDATE', status: 'PENDING',
  payload: {
    previousValues: { name: 'Projet Test', acronym: 'OLD' },
    proposedValues: { name: 'Projet Test', acronym: 'NEW' },
  },
  createdAt: '2026-12-30T10:00:00.000Z', updatedAt: '2026-12-30T10:00:00.000Z',
  requester: { id: 'u1', firstName: 'Ali', lastName: 'B', email: 'a@test.tn' },
};
const decided = {
  ...base, id: 'r2', status: 'APPROVED', reviewedAt: '2026-12-30T11:00:00.000Z',
  reviewer: { id: 'a', firstName: 'Admin', lastName: 'C', email: 'c@test.tn' },
  reviewNotes: { globalNote: 'Code imposé', adminChanges: { acronym: { requested: 'NEW', final: 'FIN' } } },
};

let root: Root;
let container: HTMLElement;
const click = async (label: string) => {
  const button = [...container.querySelectorAll('button')].find((b) => b.textContent?.trim() === label);
  if (!button) throw new Error(`Bouton « ${label} » introuvable`);
  await act(async () => button.click());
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

describe('ProjectApprovalsPanel', () => {
  const onDecision = vi.fn();
  const open = async (...requests: object[]) => {
    onDecision.mockClear();
    vi.spyOn(platformApi, 'getApprovalRequests').mockResolvedValue(requests.map(mapApprovalRequest));
    await act(async () =>
      root.render(
        createElement(ProjectApprovalsPanel, { pendingApprovalCount: 1, onDecision, onPendingCountChange: vi.fn() })
      )
    );
  };

  test('surligne seulement le champ modifié', async () => {
    await open(base);
    await click('Examiner');
    expect([...container.querySelectorAll('del')].map((e) => e.textContent)).toEqual(['OLD']);
    expect([...container.querySelectorAll('ins')].map((e) => e.textContent)).toEqual(['NEW']);
  });

  test('« Consulter » une demande traitée, sans bouton de décision', async () => {
    await open(decided);
    await click('Toutes');
    await click('Consulter');
    expect(container.textContent).toContain('Approuvée avec corrections par Admin C');
    expect(container.textContent).not.toContain('Modifier & Approuver');
  });

  test('corrige et approuve une création', async () => {
    const approve = vi.spyOn(platformApi, 'approveApprovalRequest').mockResolvedValue();
    await open({ ...base, actionType: 'CREATE', payload: { type: 'bilateral', name: 'A', acronym: 'X' } });
    await click('Examiner');
    await click('Modifier & Approuver');
    const field = container.querySelector<HTMLTextAreaElement>('textarea[aria-label="Acronyme"]')!;
    await act(async () => {
      Object.getOwnPropertyDescriptor(HTMLTextAreaElement.prototype, 'value')!.set!.call(field, 'Y');
      field.dispatchEvent(new Event('input', { bubbles: true }));
    });
    await click('Confirmer & Approuver');
    expect(approve).toHaveBeenCalledWith('r1', { acronym: 'Y' }, undefined);
    expect(onDecision).toHaveBeenCalledOnce();
  });

  test('une suppression affiche le projet et ne propose pas de correction', async () => {
    await open({ ...base, actionType: 'DELETE', payload: { projectName: 'Vieux', activitiesCount: 3, materialsCount: 2 } });
    await click('Examiner');
    expect(container.textContent).toContain('Vieux');
    expect(container.textContent).toContain('Activités supprimées3');
    expect(container.textContent).not.toContain('Modifier & Approuver');
  });
});

describe('UserApprovalRequestsModal', () => {
  const tabLabels = () =>
    [...container.querySelectorAll('button')]
      .map((b) => b.textContent ?? '')
      .filter((t) => /^(Toutes|En attente|Approuvées|Rejetées)/.test(t));

  test('montre les corrections et marque la décision comme vue', async () => {
    vi.spyOn(platformApi, 'getApprovalRequests').mockResolvedValue([mapApprovalRequest(decided)]);
    const markSeen = vi.spyOn(platformApi, 'markApprovalDecisionsSeen').mockResolvedValue();
    const onDecisionsSeen = vi.fn();
    await act(async () =>
      root.render(createElement(UserApprovalRequestsModal, { onClose: vi.fn(), onDecisionsSeen }))
    );
    expect(container.textContent).toContain('Nouveau');
    expect(tabLabels()).toEqual(['Toutes', 'En attente', 'Approuvées1', 'Rejetées']);
    expect(container.textContent).toContain('Valeur retenue');
    expect(container.textContent).toContain('FIN');
    expect(container.textContent).toContain('Code imposé');
    expect(markSeen).toHaveBeenCalledOnce();
    expect(onDecisionsSeen).toHaveBeenCalledOnce();
  });

  test("s'ouvre sur « En attente » sans nouveauté et garde l'onglet choisi à l'actualisation", async () => {
    vi.spyOn(platformApi, 'getApprovalRequests').mockResolvedValue([
      mapApprovalRequest(base),
      mapApprovalRequest({ ...decided, projectName: 'Déjà vu', requesterSeenAt: '2026-12-30T12:00:00.000Z' }),
    ]);
    await act(async () =>
      root.render(createElement(UserApprovalRequestsModal, { onClose: vi.fn(), onDecisionsSeen: vi.fn() }))
    );
    expect(container.textContent).toContain('Projet Test');
    expect(container.textContent).not.toContain('Déjà vu');
    expect(tabLabels()).toEqual(['Toutes', 'En attente', 'Approuvées', 'Rejetées']);

    await click('Approuvées');
    await act(async () => container.querySelector<HTMLButtonElement>('button[title="Actualiser"]')!.click());
    expect(container.textContent).toContain('Déjà vu');
    expect(container.textContent).not.toContain('Projet Test');
  });
});
