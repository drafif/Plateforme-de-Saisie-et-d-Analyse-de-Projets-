# 🚀 Guide d'Exécution de la Migration localStorage → MySQL

## État Actuel

✅ **Étape 1 - Configuration .env** : COMPLÉTÉE
- Fichier `backend/.env` créé avec JWT secrets sécurisés
- DATABASE_URL configuré pour MySQL XAMPP
- REDIS_OPTIONAL=true (mode développement)

🔄 **Étape 2 - Migration Base de Données** : EN COURS

---

## ⚠️ Problème Technique Rencontré

Le wrapper PowerShell de l'environnement Cursor a un problème qui empêche l'exécution directe des commandes shell. 

**Solution** : Exécution manuelle des étapes via un terminal externe.

---

## 📋 Instructions d'Exécution Manuelle

### Prérequis
1. ✅ XAMPP installé à `C:\xampp`
2. ⏳ MySQL démarré via XAMPP Control Panel

### Option A : Script Node.js (Recommandé)

Ouvrez un terminal Windows (CMD ou PowerShell) et exécutez :

```cmd
cd "C:\xampp\htdocs\V2plateforme-de-saisie-et-d'analyse-de-projets V2\backend"
node setup-database.js
```

Ce script va automatiquement :
- ✅ Vérifier que MySQL est actif
- ✅ Créer la base `plateforme_projets` si nécessaire
- ✅ Appliquer les migrations Prisma (7 tables)
- ✅ Vérifier la connexion

### Option B : Commandes Manuelles

Si le script Node.js ne fonctionne pas, exécutez ces commandes une par une :

```cmd
cd "C:\xampp\htdocs\V2plateforme-de-saisie-et-d'analyse-de-projets V2\backend"

REM 1. Créer la base de données
C:\xampp\mysql\bin\mysql.exe -u root -e "CREATE DATABASE IF NOT EXISTS plateforme_projets CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;"

REM 2. Appliquer les migrations
npx prisma migrate deploy

REM 3. Vérifier la connexion
npm run db:verify
```

---

## 🔍 Vérification du Succès

Si tout s'est bien passé, vous devriez voir :

```
✅ MySQL est actif
✅ Base de données plateforme_projets prête
✅ Migrations appliquées avec succès
✅ Connexion Prisma vérifiée
```

### Tables créées (7 au total)

Vérifiez dans phpMyAdmin (`http://localhost/phpmyadmin`) :

1. **users** - Comptes utilisateurs (admin + users)
2. **projects** - Projets bilatéraux/multilatéraux
3. **activities** - Activités des projets
4. **materials** - Matériaux des projets
5. **admin_settings** - Paramètres référentiels
6. **audit_logs** - Journal d'audit
7. **jwt_blacklist** - Tokens JWT révoqués

---

## 🐛 Dépannage

### Erreur "MySQL n'est pas accessible"
➡️ **Solution** : Démarrer MySQL dans XAMPP Control Panel

### Erreur "DATABASE_URL is invalid"
➡️ **Solution** : Vérifier que le fichier `.env` existe dans `backend/`

### Erreur "npx command not found"
➡️ **Solution** : Installer Node.js et npm

### Erreur lors des migrations
➡️ **Solution** : 
```cmd
# Réinitialiser l'état Prisma
npx prisma migrate reset --force
npx prisma migrate deploy
```

---

## 📌 Étapes Suivantes

Une fois la migration de la base terminée (Étape 2), nous passerons à :

3. **Export des données localStorage** (ou utilisation de l'export exemple)
4. **Validation de l'export JSON**
5. **Import des données dans MySQL**
6. **Tests automatisés** (22 tests Jest)
7. **Démarrage des services** (Backend + Frontend)
8. **Validation manuelle UI**

---

## 💬 Retour d'Information

Une fois que vous avez exécuté les commandes ci-dessus, veuillez confirmer :

✅ "Migration terminée avec succès" 
ou
❌ "Erreur rencontrée : [copier le message d'erreur]"

Cela me permettra de mettre à jour le statut et de passer à l'étape suivante.
