/**
 * Backfills display_code for projects when the column exists but some rows are empty.
 * Normal migrations assign codes via SQL; run this only if needed after manual DB changes.
 */
import { prisma } from '../config/database';
import { displayCodePrefix } from '../utils/projectDisplayCode';

async function backfillType(type: 'bilateral' | 'multilateral'): Promise<number> {
  const prefix = displayCodePrefix(type);
  const projects = await prisma.project.findMany({
    where: { type },
    orderBy: { createdAt: 'asc' },
    select: { id: true, displayCode: true },
  });

  let updated = 0;
  for (let i = 0; i < projects.length; i++) {
    const expected = `${prefix}-${i + 1}`;
    if (projects[i].displayCode === expected) continue;
    await prisma.project.update({
      where: { id: projects[i].id },
      data: { displayCode: expected },
    });
    updated += 1;
  }
  return updated;
}

async function main() {
  const bil = await backfillType('bilateral');
  const mul = await backfillType('multilateral');
  console.log(`Updated display codes: bilateral=${bil}, multilateral=${mul}`);
}

main()
  .catch((err) => {
    console.error(err);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
