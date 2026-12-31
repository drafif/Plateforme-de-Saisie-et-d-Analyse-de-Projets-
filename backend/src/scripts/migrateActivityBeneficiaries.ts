/**
 * Convertit `activities.beneficiaries` de `{label, count}` vers `{label, planned, actual}` et
 * liste les activités qui ne respectent pas les règles. Relançable sans effet de bord.
 * Simulation par défaut ; `--apply` pour écrire.
 */
import 'dotenv/config';
import { PrismaClient } from '@prisma/client';
import { normalizeBeneficiaries } from '../utils/activityBeneficiaries';
import { assertActivityRules } from '../utils/activityRules';

const prisma = new PrismaClient();
const apply = process.argv.includes('--apply');

async function main(): Promise<void> {
  const activities = await prisma.activity.findMany({
    include: { project: { select: { displayCode: true, startDate: true, endDate: true } } },
    orderBy: [{ projectId: 'asc' }, { activityIndex: 'asc' }],
  });

  const updates = [];
  let invalid = 0;
  for (const activity of activities) {
    const name = `${activity.project.displayCode} #${activity.activityIndex} (${activity.status})`;
    const next = normalizeBeneficiaries(activity.beneficiaries, activity.status);
    const count = Array.isArray(activity.beneficiaries) ? activity.beneficiaries.length : -1;
    if (next.length !== count) {
      throw new Error(`${name} : bénéficiaires illisibles, conversion annulée`);
    }

    try {
      assertActivityRules({ ...activity, beneficiaries: next }, activity.project);
    } catch (error) {
      invalid++;
      console.log(`⚠ ${name} : ${(error as Error).message}`);
    }

    const before = JSON.stringify(activity.beneficiaries);
    const after = JSON.stringify(next);
    if (before === after) continue;
    console.log(`${name}\n  ${before}\n  ${after}`);
    // SQL direct : ne modifie pas updated_at. L'ancienne valeur protège d'une écriture simultanée.
    updates.push(
      prisma.$executeRaw`UPDATE activities SET beneficiaries = ${after} WHERE id = ${activity.id} AND updated_at = ${activity.updatedAt}`
    );
  }

  console.log(`\n${activities.length} activités, ${updates.length} à convertir, ${invalid} hors règles`);
  if (!apply) {
    console.log('Simulation : rien n’a été écrit. Relancer avec --apply.');
    return;
  }
  const results = await prisma.$transaction(updates);
  console.log(`${results.reduce((sum, n) => sum + n, 0)} activités converties`);
}

main()
  .catch((error) => {
    console.error(error);
    process.exitCode = 1;
  })
  .finally(() => prisma.$disconnect());
