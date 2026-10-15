#!/usr/bin/env node
/**
 * Script d'exécution des migrations Prisma
 * Contourne les problèmes de wrapper PowerShell
 */

const { spawn } = require('child_process');
const path = require('path');

function runCommand(command, args, options = {}) {
  return new Promise((resolve, reject) => {
    console.log(`\n▶️  Exécution: ${command} ${args.join(' ')}\n`);
    
    const child = spawn(command, args, {
      ...options,
      stdio: 'inherit',
      shell: true,
      cwd: __dirname
    });
    
    child.on('error', (error) => {
      reject(error);
    });
    
    child.on('close', (code) => {
      if (code === 0) {
        resolve();
      } else {
        reject(new Error(`Commande échouée avec le code ${code}`));
      }
    });
  });
}

async function main() {
  console.log('═══════════════════════════════════════════════════');
  console.log('  🚀 Migration Prisma - Étape 2');
  console.log('═══════════════════════════════════════════════════\n');
  
  try {
    // Étape 1: Vérifier la connexion Prisma
    console.log('📡 Génération du client Prisma...');
    await runCommand('npx', ['prisma', 'generate']);
    
    // Étape 2: Appliquer les migrations
    console.log('\n📦 Application des migrations...');
    await runCommand('npx', ['prisma', 'migrate', 'deploy']);
    
    // Étape 3: Vérifier la connexion
    console.log('\n🔧 Vérification de la connexion...');
    await runCommand('npm', ['run', 'db:verify']);
    
    console.log('\n═══════════════════════════════════════════════════');
    console.log('  ✅ Migration terminée avec succès!');
    console.log('═══════════════════════════════════════════════════');
    console.log('\n📋 Tables créées:');
    console.log('   1. users');
    console.log('   2. projects');
    console.log('   3. activities');
    console.log('   4. materials');
    console.log('   5. admin_settings');
    console.log('   6. audit_logs');
    console.log('   7. jwt_blacklist\n');
    
    process.exit(0);
  } catch (error) {
    console.error('\n❌ Erreur:', error.message);
    console.log('\n⚠️  Vérifications:');
    console.log('   1. MySQL est-il démarré dans XAMPP ?');
    console.log('   2. La base plateforme_projets existe-t-elle ?');
    console.log('   3. Le fichier .env est-il correctement configuré ?\n');
    process.exit(1);
  }
}

main();
