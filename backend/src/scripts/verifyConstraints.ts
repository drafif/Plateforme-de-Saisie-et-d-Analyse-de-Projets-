import { connectDatabase, disconnectDatabase, prisma } from '../config/database';

async function expectConstraintFailure(
  label: string,
  run: () => Promise<unknown>
): Promise<void> {
  try {
    await run();
    console.error(`FAIL: ${label} — la contrainte aurait dû bloquer l'insertion`);
    process.exitCode = 1;
  } catch {
    console.log(`OK: ${label}`);
  }
}

async function main() {
  await connectDatabase();

  const userId = '00000000-0000-4000-8000-000000000001';

  await prisma.user.create({
    data: {
      id: userId,
      lastName: 'Test',
      firstName: 'Constraints',
      position: 'QA',
      profile: 'admin',
      email: 'constraints-test@example.com',
      passwordHash: 'hash',
      active: true,
    },
  });

  const baseProject = {
    name: 'Projet test contraintes',
    displayCode: 'BILL-CST-BASE',
    startDate: new Date('2025-01-01T00:00:00.000Z'),
    endDate: new Date('2025-12-31T00:00:00.000Z'),
    durationString: '365 jours',
    createdBy: userId,
  };

  await expectConstraintFailure('email invalide', () =>
    prisma.user.create({
      data: {
        lastName: 'Bad',
        firstName: 'Email',
        position: 'QA',
        profile: 'user',
        email: 'not-an-email',
        passwordHash: 'hash',
      },
    })
  );

  await expectConstraintFailure('devise invalide', () =>
    prisma.project.create({
      data: {
        ...baseProject,
        type: 'bilateral',
        acronym: 'TST',
        budgetCurrencySymbol: 'eu',
      },
    })
  );

  await expectConstraintFailure('multilateral sans budget_tnd', () =>
    prisma.project.create({
      data: {
        ...baseProject,
        type: 'multilateral',
        acronymMultilateral: 'MLT',
        summary: 'Résumé suffisamment long pour multilateral',
        objective: 'Objectif suffisamment long pour multilateral',
        budgetTND: null,
      },
    })
  );

  await expectConstraintFailure('bilateral sans acronym', () =>
    prisma.project.create({
      data: {
        ...baseProject,
        type: 'bilateral',
        acronym: null,
      },
    })
  );

  await expectConstraintFailure('completion_percentage > 100', () =>
    prisma.project.create({
      data: {
        ...baseProject,
        type: 'bilateral',
        acronym: 'PCT',
        completionPercentage: 150,
      },
    })
  );

  const constraints = await prisma.$queryRaw<
    { TABLE_NAME: string; CONSTRAINT_NAME: string }[]
  >`
    SELECT TABLE_NAME, CONSTRAINT_NAME
    FROM information_schema.TABLE_CONSTRAINTS
    WHERE TABLE_SCHEMA = DATABASE()
      AND CONSTRAINT_TYPE = 'CHECK'
      AND CONSTRAINT_NAME LIKE 'chk_%'
    ORDER BY TABLE_NAME, CONSTRAINT_NAME
  `;

  console.log(`Contraintes CHECK actives: ${constraints.length}`);
  for (const row of constraints) {
    console.log(`  - ${row.TABLE_NAME}.${row.CONSTRAINT_NAME}`);
  }

  await prisma.user.delete({ where: { id: userId } });
}

main()
  .catch((error) => {
    console.error('Erreur vérification contraintes:', error);
    process.exit(1);
  })
  .finally(async () => {
    await disconnectDatabase();
  });
