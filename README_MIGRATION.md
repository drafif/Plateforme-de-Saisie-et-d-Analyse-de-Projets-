# 🚀 Migration localStorage → MySQL - Guide Complet

## 📊 Vue d'Ensemble

Ce guide vous accompagne dans la migration complète de votre plateforme de saisie et d'analyse de projets, de **localStorage** vers **MySQL**.

### Architecture

- **Frontend** : React 19 + TypeScript + Vite
- **Backend** : Express + Prisma ORM + TypeScript
- **Base de données** : MySQL 8.0 (XAMPP)
- **Authentification** : JWT Access Token (7j) + Refresh Token (30j)
- **Sécurité** : bcrypt, RBAC (admin/user), Rate Limiting, JWT Blacklist
- **Tests** : Jest (22 tests d'intégration)

---

## 📋 Plan de Migration (8 Étapes)

| Étape | Nom | Statut | Script d'Exécution |
|-------|-----|--------|-------------------|
| 1 | Configuration .env + JWT secrets | ✅ **COMPLÉTÉ** | *Automatique* |
| 2 | Installation dépendances + Migrations Prisma | 🔄 **EN ATTENTE** | `INSTALLATION_COMPLETE.bat` |
| 3 | Export données localStorage | ⏳ Pending | `EXECUTE_STEPS_3_TO_8.bat` |
| 4 | Validation structure JSON | ⏳ Pending | *(inclus dans étape 3)* |
| 5 | Import données dans MySQL | ⏳ Pending | *(inclus dans étape 3)* |
| 6 | Tests automatisés (22 tests) | ⏳ Pending | *(inclus dans étape 3)* |
| 7 | Démarrage services (Backend + Frontend) | ⏳ Pending | `DEMARRAGE_SERVICES.bat` |
| 8 | Validation manuelle UI | ⏳ Pending | `VALIDATION_MANUELLE_CHECKLIST.md` |

---

## 🎯 Démarrage Rapide (3 Commandes)

Si vous voulez juste exécuter toute la migration, suivez ces étapes dans l'ordre :

### Étape 2 : Installation et Base de Données

```cmd
INSTALLATION_COMPLETE.bat
```

**Durée** : 3-5 minutes  
**Prérequis** : MySQL XAMPP démarré, Node.js installé

**Ce qui se passe** :
- Installation de ~200 MB de dépendances npm
- Génération du client Prisma TypeScript
- Création de 7 tables MySQL (users, projects, activities, materials, admin_settings, audit_logs, jwt_blacklist)
- Vérification de la connexion

**Si succès** → Passer à l'étape 3

---

### Étape 3-6 : Migration des Données et Tests

```cmd
cd backend
EXECUTE_STEPS_3_TO_8.bat
```

**Durée** : 2-3 minutes  
**Prérequis** : Étape 2 terminée

**Ce qui se passe** :
- Génération de l'export exemple localStorage (2 users, 5 projets, 10 activités, 28 matériaux)
- Validation de la structure JSON
- Import des données dans MySQL
- Exécution de 22 tests automatisés (sécurité, CRUD, RBAC, rate limiting)

**Si succès** → Passer à l'étape 7

---

### Étape 7 : Démarrage des Services

```cmd
cd ..
DEMARRAGE_SERVICES.bat
```

**Durée** : 15-20 secondes de démarrage  
**Ouvre 2 terminaux** :
- Backend API : http://localhost:5000
- Frontend React : http://localhost:3000

**Login par défaut** :
- Admin : `admin@plateforme.tn` / `admin`
- User : `user@plateforme.tn` / `user`

**Si les services démarrent** → Passer à l'étape 8

---

### Étape 8 : Validation Manuelle

Suivre le guide : **`VALIDATION_MANUELLE_CHECKLIST.md`**

- 12 scénarios de test UI
- Vérification de tous les flux utilisateur
- Tests RBAC (admin vs user)
- Tests CRUD complets
- Validation sécurité et performance

**Si tous les tests passent** → ✅ **Migration complète !**

---

## 📁 Structure des Fichiers de Migration

```
V2plateforme-de-saisie-et-d'analyse-de-projets V2/
│
├── backend/
│   ├── .env                            ✅ Créé (Étape 1)
│   ├── INSTALLATION_COMPLETE.bat       🔧 Script Étape 2
│   ├── EXECUTE_STEPS_3_TO_8.bat        🔧 Script Étapes 3-6
│   ├── QUICK_START.md                  📖 Guide rapide
│   ├── MIGRATION_GUIDE.md              📖 Guide détaillé
│   ├── EXECUTE_STEP2.txt               📋 Instructions Étape 2
│   │
│   ├── data/
│   │   ├── localStorage-export.example.json  ✅ Export exemple
│   │   └── export-from-browser.js            🔧 Script export navigateur
│   │
│   ├── prisma/
│   │   ├── schema.prisma                     ✅ Schéma base de données
│   │   └── migrations/                        ✅ Migrations SQL
│   │
│   └── src/
│       ├── scripts/
│       │   ├── generateSampleExport.ts        ✅ Génère export exemple
│       │   ├── productionMigration.ts         ✅ Migration production
│       │   ├── verifyMigration.ts             ✅ Vérification migration
│       │   ├── verifyConfig.ts                ✅ Vérification config
│       │   └── verifyDbConnection.ts          ✅ Vérification connexion
│       │
│       └── tests/integration/
│           ├── security.test.ts               ✅ 11 tests sécurité
│           └── api.integration.test.ts        ✅ 11 tests API
│
├── DEMARRAGE_SERVICES.bat              🔧 Script Étape 7
├── VALIDATION_MANUELLE_CHECKLIST.md    📋 Checklist Étape 8
└── README_MIGRATION.md                 📖 Ce fichier
```

---

## 🐛 Dépannage

### Problème : MySQL n'est pas accessible

**Symptôme** : Erreur "MySQL connection failed"

**Solution** :
1. Ouvrir XAMPP Control Panel
2. Démarrer MySQL (bouton "Start")
3. Vérifier le voyant vert "Running"
4. Relancer le script

---

### Problème : npm command not found

**Symptôme** : `npm : Le terme 'npm' n'est pas reconnu`

**Solution** :
1. Installer Node.js : https://nodejs.org/ (version LTS)
2. Redémarrer le terminal
3. Vérifier : `node --version` et `npm --version`

---

### Problème : Les tests échouent

**Symptôme** : Certains des 22 tests Jest sont en erreur

**Causes possibles** :

1. **Redis absent** (OK en dev si `REDIS_OPTIONAL=true`)
   - Les tests de rate limiting peuvent échouer
   - ✅ Normal en développement, fallback mémoire actif

2. **Timezone non UTC**
   - Vérifier `TZ=UTC` dans `backend/.env`
   - Redémarrer le backend

3. **Port 5000 déjà utilisé**
   - Changer `PORT=5001` dans `.env`
   - Relancer les tests

---

### Problème : Le frontend ne se connecte pas à l'API

**Symptôme** : Erreurs CORS ou 404 sur /api/*

**Solution** :

1. Vérifier que le backend est démarré (http://localhost:5000/api/health doit renvoyer `{"status":"ok"}`)

2. Vérifier `FRONTEND_URLS` dans `backend/.env` :
   ```env
   FRONTEND_URLS=http://localhost:3000,http://localhost:5173
   ```

3. Vérifier `VITE_API_URL` dans le frontend (racine du projet) :
   - Créer `.env.local` avec :
     ```env
     VITE_API_URL=http://localhost:5000/api
     ```

---

### Problème : Login échoue avec 401

**Causes possibles** :

1. **Base de données vide** → Relancer l'import (Étape 5)
2. **Mot de passe incorrect** → Utiliser `admin` ou `user`
3. **JWT_SECRET manquant** → Vérifier `backend/.env`

---

## 📊 Statistiques de Migration

Après migration complète, vous aurez :

### Base de Données MySQL

```sql
-- 7 tables créées
USE plateforme_projets;

SELECT 
  COUNT(*) AS total_users FROM users;           -- 2 (admin + user)
  COUNT(*) AS total_projects FROM projects;     -- 5 (3 bilatéraux + 2 multilatéraux)
  COUNT(*) AS total_activities FROM activities; -- 10
  COUNT(*) AS total_materials FROM materials;   -- 28
```

### Tests Automatisés

- ✅ **22 tests Jest** d'intégration
  - 11 tests sécurité (JWT, RBAC, Rate Limit, CORS)
  - 11 tests API (CRUD complet)

### Validation Manuelle

- ✅ **12 scénarios UI** testés
  - Authentification
  - CRUD projets
  - Activités/Matériaux
  - Administration
  - RBAC
  - Audit
  - Export CSV

---

## 🔐 Sécurité

### JWT Tokens

- **Access Token** : 7 jours (stocké dans localStorage)
- **Refresh Token** : 30 jours avec rotation automatique
- **Blacklist** : Tokens révoqués stockés dans `jwt_blacklist`

### RBAC (Role-Based Access Control)

| Rôle | Projets visibles | Peut modifier | Admin panel |
|------|------------------|---------------|-------------|
| **admin** | Tous | Tous | ✅ Oui |
| **user** | Ses projets uniquement | Ses projets uniquement | ❌ Non |

### Rate Limiting

- Login : 5 tentatives / 15 minutes
- API : 100 requêtes / 15 minutes (par IP)
- Fallback mémoire si Redis absent (`REDIS_OPTIONAL=true`)

---

## 🚀 Checklist de Production

Avant de déployer en production :

- [ ] Générer de nouveaux `JWT_SECRET` et `JWT_REFRESH_SECRET` uniques
- [ ] Configurer `FRONTEND_URLS` avec l'URL de production exacte
- [ ] Activer `REDIS_OPTIONAL=false` (Redis obligatoire)
- [ ] Configurer Redis opérationnel
- [ ] Changer `NODE_ENV=production`
- [ ] Configurer backup automatique MySQL
- [ ] Changer les mots de passe admin/user par défaut
- [ ] Configurer SMTP pour les emails (optionnel)
- [ ] Build frontend : `npm run build`
- [ ] Configurer nginx/Apache pour servir le frontend

---

## 📞 Support

En cas de blocage :

1. **Consulter les logs** :
   - Backend : Terminal du backend (npm run dev)
   - Frontend : Console navigateur (F12)
   - MySQL : `C:\xampp\mysql\data\plateforme_projets\`

2. **Vérifier les fichiers** :
   - `backend/.env` existe et contient les bons paramètres
   - `backend/node_modules` existe (dépendances installées)
   - MySQL contient les 7 tables

3. **Relancer depuis le début** :
   ```cmd
   cd backend
   rd /s /q node_modules
   del package-lock.json
   INSTALLATION_COMPLETE.bat
   ```

---

## 🎉 Félicitations !

Si vous êtes arrivé ici après avoir terminé les 8 étapes, vous avez réussi la migration complète de votre plateforme de localStorage vers MySQL !

Votre application est maintenant :
- ✅ Sécurisée (JWT + bcrypt + RBAC + Rate Limiting)
- ✅ Scalable (MySQL au lieu de localStorage)
- ✅ Testée (22 tests automatisés)
- ✅ Auditée (Journal d'audit complet)
- ✅ Prête pour la production

---

## 📌 Prochaines Étapes Optionnelles

1. **Ajouter de nouveaux utilisateurs** (Admin panel)
2. **Importer vos données réelles** (via `export-from-browser.js`)
3. **Configurer Redis** (pour rate limiting distribué)
4. **Configurer SMTP** (pour emails de récupération mot de passe)
5. **Déployer sur serveur de production**
6. **Configurer CI/CD** (GitHub Actions, GitLab CI)

---

**Date de création** : 2026-09-30  
**Version** : 2.0 (Migration MySQL)  
**Dernière mise à jour** : 2026-09-30
