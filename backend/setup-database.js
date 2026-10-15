const { execSync } = require('child_process');
const { createConnection } = require('mysql2/promise');

async function checkMySQL() {
  console.log('🔍 Vérification de MySQL...');
  try {
    const connection = await createConnection({
      host: 'localhost',
      port: 3306,
      user: 'root',
      password: ''
    });
    console.log('✅ MySQL est actif');
    
    // Créer la base de données si elle n'existe pas
    await connection.query(
      `CREATE DATABASE IF NOT EXISTS plateforme_projets CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci`
    );
    console.log('✅ Base de données plateforme_projets prête');
    
    await connection.end();
    return true;
  } catch (error) {
    console.error('❌ MySQL n\'est pas accessible:', error.message);
    console.log('\n⚠️  Actions requises:');
    console.log('   1. Ouvrir XAMPP Control Panel');
    console.log('   2. Cliquer sur "Start" à côté de MySQL');
    console.log('   3. Relancer ce script\n');
    return false;
  }
}

async function runMigrations() {
  console.log('\n📦 Application des migrations Prisma...');
  try {
    const output = execSync('npx prisma migrate deploy', {
      encoding: 'utf-8',
      cwd: __dirname
    });
    console.log(output);
    console.log('✅ Migrations appliquées avec succès');
    return true;
  } catch (error) {
    console.error('❌ Échec des migrations:', error.message);
    if (error.stdout) console.log(error.stdout);
    if (error.stderr) console.error(error.stderr);
    return false;
  }
}

async function verifyConnection() {
  console.log('\n🔧 Vérification de la connexion Prisma...');
  try {
    const output = execSync('npm run db:verify', {
      encoding: 'utf-8',
      cwd: __dirname,
      stdio: 'inherit'
    });
    console.log('✅ Connexion Prisma vérifiée');
    return true;
  } catch (error) {
    console.error('⚠️  La vérification a échoué');
    return false;
  }
}

async function main() {
  console.log('═══════════════════════════════════════════════════');
  console.log('  Configuration de la base de données MySQL');
  console.log('═══════════════════════════════════════════════════\n');
  
  const mysqlOk = await checkMySQL();
  if (!mysqlOk) {
    process.exit(1);
  }
  
  const migrationsOk = await runMigrations();
  if (!migrationsOk) {
    process.exit(1);
  }
  
  await verifyConnection();
  
  console.log('\n═══════════════════════════════════════════════════');
  console.log('  ✅ Configuration terminée avec succès!');
  console.log('═══════════════════════════════════════════════════\n');
}

main().catch(console.error);
