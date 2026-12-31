import type { Activity, Prisma, Project } from '@prisma/client';
import type { UpdateProjectInput } from '../schemas/projectSchemas';
import { normalizeBeneficiaries } from '../utils/activityBeneficiaries';
import { assertActivitiesWithinPeriod, assertActivityRules, toDay } from '../utils/activityRules';

/**
 * Enregistre les dates d'activités jointes à la modification du projet, puis refuse
 * une période qui laisserait des activités en dehors. Sans changement de date, ne fait rien.
 */
export async function applyActivityPeriod(
  tx: Prisma.TransactionClient,
  project: Project & { activities: Activity[] },
  validated: UpdateProjectInput
): Promise<void> {
  const changes = validated.activityDates ?? [];
  const newPeriod =
    validated.startDate && validated.endDate
      ? { startDate: validated.startDate, endDate: validated.endDate }
      : null;
  if (!newPeriod && changes.length === 0) return;

  const period = newPeriod ?? project;
  const activities = new Map(project.activities.map((a) => [a.id, a]));

  for (const { id, startDate, endDate } of changes) {
    const activity = activities.get(id);
    if (!activity) throw new Error('Activité non trouvée');
    const data = {
      ...(startDate !== undefined ? { startDate: startDate ? new Date(startDate) : null } : {}),
      ...(endDate !== undefined ? { endDate: endDate ? new Date(endDate) : null } : {}),
    };
    const next = { ...activity, ...data };
    assertActivityRules(
      { ...next, beneficiaries: normalizeBeneficiaries(next.beneficiaries, next.status) },
      period
    );
    await tx.activity.update({ where: { id }, data });
    activities.set(id, next);
  }

  const periodChanged =
    newPeriod !== null &&
    (toDay(newPeriod.startDate) !== toDay(project.startDate) ||
      toDay(newPeriod.endDate) !== toDay(project.endDate));
  if (periodChanged) assertActivitiesWithinPeriod([...activities.values()], period);
}
