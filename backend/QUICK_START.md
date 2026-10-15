# 🚀 Démarrage Rapide - Migration localStorage → MySQL

## ⚠️ PRÉREQUIS

Avant de commencer, vérifiez que vous avez :

- ✅ **Node.js** installé (v16+)  
  Vérifier : `node --version`  
  Télécharger : https://nodejs.org/

- ✅ **npm** installé (v8+)  
  Vérifier : `npm --version`

- ✅ **XAMPP** avec MySQL démarré  
  Vérifier : XAMPP Control Panel → MySQL "Running"

---

## 🎯 MÉTHODE RAPIDE (1 commande)

### Option A : Windows Explorer

1. Double-cliquer sur le fichier :  
   **`INSTALLATION_COMPLETE.bat`**

2. Attendre la fin de l'installation (2-5 minutes)

3. Si succès → Passer à l'**Étape 3** du plan de migration

### Option B : Terminal

Ouvrir un terminal dans ce dossier et exécuter :

```cmd
INSTALLATION_COMPLETE.bat
```

---

## 📋 CE QUI VA SE PASSER

Le script va automatiquement :

1. **Installer les dépendances** (npm install)  
   → ~200 MB, 3-5 minutes

2. **Générer le client Prisma** (npx prisma generate)  
   → Client TypeScript pour la base de données

3. **Appliquer les migrations** (npx prisma migrate deploy)  
   → Créer les 7 tables dans MySQL

4. **Vérifier la connexion** (npm run db:verify)  
   → Tester que tout fonctionne

---

## ✅ VÉRIFICATION DU SUCCÈS

À la fin, vous devriez voir :

```
═══════════════════════════════════════════════════════════════
  ✅ INSTALLATION TERMINÉE AVEC SUCCÈS!
═══════════════════════════════════════════════════════════════

📋 Tables créées dans MySQL (plateforme_projets):
   1. users
   2. projects
   3. activities
   4. materials
   5. admin_settings
   6. audit_logs
   7. jwt_blacklist
```

Vérifiez aussi dans **phpMyAdmin** :
- URL : http://localhost/phpmyadmin
- Base de données : `plateforme_projets`
- Tables : 7 tables (vides pour l'instant)

---

## 🐛 EN CAS D'ERREUR

### Erreur "npm command not found"

**Cause** : Node.js/npm non installé

**Solution** :
1. Télécharger Node.js : https://nodejs.org/ (version LTS)
2. Installer avec les options par défaut
3. Redémarrer le terminal
4. Relancer le script

---

### Erreur "MySQL n'est pas accessible"

**Cause** : MySQL non démarré

**Solution** :
1. Ouvrir **XAMPP Control Panel**
2. Cliquer sur **"Start"** à côté de MySQL
3. Attendre le voyant vert "Running"
4. Relancer le script

---

### Erreur "Cannot find module"

**Cause** : Installation npm incomplète

**Solution** :
```cmd
npm cache clean --force
npm install
```
Puis relancer le script.

---

### Erreur "Migration failed"

**Cause** : Base de données non créée ou inaccessible

**Solution manuelle** :
```cmd
cd C:\xampp\mysql\bin
mysql.exe -u root -e "CREATE DATABASE IF NOT EXISTS plateforme_projets CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;"
cd "C:\xampp\htdocs\V2plateforme-de-saisie-et-d'analyse-de-projets V2\backend"
npx prisma migrate deploy
```

---

## 📊 PROGRESSION APRÈS CETTE ÉTAPE

Une fois l'installation réussie :

- ✅ **Étape 1** : Configuration .env (DÉJÀ FAIT)
- ✅ **Étape 2** : Migration base de données (APRÈS CE SCRIPT)
- ⏳ **Étape 3** : Export données localStorage
- ⏳ **Étape 4** : Validation structure JSON
- ⏳ **Étape 5** : Import données dans MySQL
- ⏳ **Étape 6** : Tests automatisés (22 tests)
- ⏳ **Étape 7** : Démarrage services (API + Frontend)
- ⏳ **Étape 8** : Validation manuelle UI

---

## 🎯 PROCHAINES ÉTAPES

Après le succès de ce script, exécuter :

```cmd
npm run migrate:sample-export
npm run migrate:validate
npm run migrate:data -- --fresh --file=./data/localStorage-export.json
```

Voir **MIGRATION_GUIDE.md** pour les détails.

---

## 💬 RAPPORT

Une fois terminé, répondez avec :

✅ **"Installation terminée - Les 7 tables sont créées"**

ou

❌ **"Erreur : [copier le message d'erreur]"**

Cela permettra de continuer avec les étapes suivantes.
