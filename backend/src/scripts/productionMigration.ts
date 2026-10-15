/**
 * Migration production / staging localStorage → MySQL
 *
 * Exemples :
 *   npm run migrate:validate -- --file=../data/export.json
 *   npm run migrate:staging -- --fresh --file=../data/export.json --confirm
 *   npm run migrate:prod -- --fresh --file=../data/export.json --confirm
 */

function parseArgs(argv: string[]) {
  return {
    dryRun: argv.includes('--dry-run'),
    validateOnly: argv.includes('--validate-only'),
    fresh: argv.includes('--fresh'),
    staging: argv.includes('--staging'),
    production: argv.includes('--production'),
    confirm: argv.includes('--confirm'),
    checkDb: argv.includes('--check-db'),
    fileArg: argv.find((a) => a.startsWith('--file='))?.slice('--file='.length),
  };
}

function printReport(
  filePath: string,
  report: Awaited<
    ReturnType<
      typeof import('../utils/migrationScript').validateMigrationExport
    >
  >
) {
  console.log(`\n📄 Fichier : ${filePath}`);
  console.log('📊 Statistiques :');
  console.log(`   users=${report.stats.users}, projects=${report.stats.projects}`);
  console.log(
    `   activities=${report.stats.activities}, materials=${report.stats.materials}, auditLogs=${report.stats.auditLogs}`
  );
  console.log(`   adminSettings=${report.stats.hasAdminSettings ? 'oui' : 'non'}`);

  if (report.warnings.length > 0) {
    console.log('\n⚠ Avertissements :');
    report.warnings.forEach((w) => console.log(`   - ${w}`));
  }

  if (report.errors.length > 0) {
    console.log('\n❌ Erreurs :');
    report.errors.forEach((e) => console.log(`   - ${e}`));
  } else {
    console.log('\n✓ Validation structurelle OK');
  }
}

async function main() {
  const args = parseArgs(process.argv.slice(2));

  if (args.staging) {
    const stagingUrl = process.env.MIGRATION_STAGING_DATABASE_URL;
    if (!stagingUrl) {
      console.error(
        'MIGRATION_STAGING_DATABASE_URL manquant (.env) pour --staging'
      );
      process.exit(1);
    }
    process.env.DATABASE_URL = stagingUrl;
    console.log('🧪 Mode STAGING (copie base) activé');
  }

  if (args.production && process.env.NODE_ENV === 'production' && !args.confirm) {
    console.error('Migration production : ajoutez --confirm après sauvegarde MySQL.');
    process.exit(1);
  }

  const {
    loadMigrationExportFromFile,
    validateMigrationExport,
    runMigration,
    assertMigrationCountsMatchExport,
  } = await import('../utils/migrationScript');

  const filePath =
    args.fileArg ??
    process.env.MIGRATION_DATA_PATH ??
    `${process.cwd()}/data/localStorage-export.json`;

  const data = loadMigrationExportFromFile(filePath);
  const report = validateMigrationExport(data);
  printReport(filePath, report);

  if (!report.valid) {
    process.exit(1);
  }

  if (args.dryRun || args.validateOnly) {
    console.log('\n(mode dry-run / validate-only — aucune écriture en base)');
    process.exit(0);
  }

  if (args.checkDb) {
    const { connectDatabase, disconnectDatabase, prisma } = await import(
      '../config/database'
    );
    await connectDatabase();
    try {
      const [users, projects] = await Promise.all([
        prisma.user.count(),
        prisma.project.count(),
      ]);
      console.log(`\n🗄 État base actuelle : users=${users}, projects=${projects}`);
      if (!args.fresh && (users > 0 || projects > 0)) {
        console.warn(
          '⚠ La base contient déjà des données. Utilisez --fresh uniquement sur copie ou après backup.'
        );
      }
    } finally {
      await disconnectDatabase();
    }
    if (args.validateOnly || args.dryRun) {
      process.exit(0);
    }
  }

  if (args.fresh && !args.confirm) {
    console.error(
      '\n--fresh efface toutes les tables métier. Repassez avec --confirm après backup.'
    );
    process.exit(1);
  }

  if (!args.staging && !args.production && args.fresh) {
    console.warn(
      '⚠ --fresh sans --staging ni --production : vérifiez DATABASE_URL avant de continuer.'
    );
  }

  console.log('\n🚀 Lancement migration…');
  await runMigration({ fresh: args.fresh, filePath });

  const { connectDatabase, disconnectDatabase } = await import('../config/database');
  await connectDatabase();
  try {
    await assertMigrationCountsMatchExport(report.stats);
    console.log('✅ Contrôle post-migration : comptages conformes à l’export.');
  } finally {
    await disconnectDatabase();
  }

  console.log('\n🎉 Migration terminée.');
  if (args.staging) {
    console.log('→ Testez login + parcours UI sur la base staging avant migrate:prod.');
  }
}

main().catch((error) => {
  console.error('❌', error instanceof Error ? error.message : error);
  process.exit(1);
});
