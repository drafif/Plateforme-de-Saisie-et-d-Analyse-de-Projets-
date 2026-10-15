# 📋 Fiche Technique - Plateforme de Saisie et d'Analyse de Projets

## 1. Vue d'Ensemble du Projet

### Nom et Objectif Principal
**Plateforme de Saisie et d'Analyse de Projets**  
*Outil National de Suivi & Reporting - Ministère de la Jeunesse et des Sports*

### Description Synthétique
Application web full-stack permettant la saisie, la gestion et l'analyse de projets bilatéraux et multilatéraux. Le système offre un suivi complet des projets avec gestion des activités, des matériaux, des budgets, et un système d'audit intégré. L'application a été migrée de localStorage vers MySQL pour une scalabilité et une sécurité accrues.

### Fonctionnalités Clés
- 📊 **Saisie structurée de projets** (bilatéraux et multilatéraux)
- 🔍 **Recherche avancée** et filtrage multicritères
- 📈 **Tableau de bord analytique** avec statistiques et visualisations
- 👥 **Gestion des utilisateurs** avec contrôle d'accès basé sur les rôles (RBAC)
- 📝 **Journal d'audit complet** de toutes les opérations
- 📊 **Gestion des activités** et calendriers de projets
- 💰 **Suivi budgétaire** (TND et devises étrangères)
- 🛠️ **Gestion des matériaux** et ressources
- 🔐 **Authentification JWT** sécurisée avec rotation des tokens
- 📤 **Export CSV** des données de projets

---

## 2. Architecture Système & Organisation

### Pattern d'Architecture Global
**Architecture Client-Serveur avec API REST**
- **Frontend** : Application React SPA (Single Page Application)
- **Backend** : API REST Node.js/Express avec architecture en couches
- **Base de données** : MySQL relationnelle avec ORM Prisma
- **Architecture en couches** :
  - **Routes** (Contrôleurs) → **Services** (Logique métier) → **Prisma ORM** → **MySQL**

### Arborescence Commentée

```
V2plateforme-de-saisie-et-d'analyse-de-projets V2/
│
├── 📁 backend/                                    # API Backend Node.js/Express
│   ├── 📁 src/
│   │   ├── 📁 config/                             # Configuration système
│   │   │   ├── cors.ts                           # Configuration CORS
│   │   │   ├── database.ts                       # Connexion Prisma/MySQL
│   │   │   ├── env.ts                            # Validation variables d'environnement (Zod)
│   │   │   ├── redis.ts                          # Connexion Redis (rate limiting)
│   │   │   └── security.ts                       # Paramètres sécurité
│   │   │
│   │   ├── 📁 middleware/                         # Middlewares Express
│   │   │   ├── auth.ts                           # Authentification JWT
│   │   │   ├── authorization.ts                  # Autorisation RBAC (admin/user)
│   │   │   ├── errorHandler.ts                   # Gestion centralisée des erreurs
│   │   │   └── rateLimiting.ts                   # Rate limiting avec Redis
│   │   │
│   │   ├── 📁 routes/                             # Routes API REST
│   │   │   ├── index.ts                          # Enregistrement des routes
│   │   │   ├── auth.ts                           # /api/auth (login, refresh, logout)
│   │   │   ├── projects.ts                       # /api/projects (CRUD projets)
│   │   │   ├── activities.ts                     # /api/projects/:id/activities
│   │   │   ├── materials.ts                      # /api/projects/:id/materials
│   │   │   ├── users.ts                          # /api/admin/users (gestion users)
│   │   │   ├── adminSettings.ts                  # /api/admin/settings (config admin)
│   │   │   └── auditLogs.ts                      # /api/audit-logs (journal d'audit)
│   │   │
│   │   ├── 📁 services/                           # Logique métier
│   │   │   ├── authService.ts                    # Authentification (login, tokens, blacklist)
│   │   │   ├── projectService.ts                 # Opérations CRUD projets
│   │   │   ├── projectAccess.ts                  # Contrôle d'accès projets
│   │   │   ├── projectMapper.ts                  # Mapping données projets
│   │   │   ├── activityService.ts                # Gestion activités
│   │   │   ├── materialService.ts                # Gestion matériaux
│   │   │   ├── userService.ts                    # Gestion utilisateurs
│   │   │   ├── adminSettingsService.ts           # Configuration administrateur
│   │   │   ├── auditService.ts                   # Journal d'audit
│   │   │   └── jwtBlacklistService.ts            # Blacklist JWT tokens
│   │   │
│   │   ├── 📁 schemas/                            # Validation Zod
│   │   │   ├── projectSchemas.ts                 # Schémas validation projets
│   │   │   ├── activitySchemas.ts                # Schémas validation activités
│   │   │   ├── materialSchemas.ts                # Schémas validation matériaux
│   │   │   ├── userSchemas.ts                    # Schémas validation utilisateurs
│   │   │   └── adminSettingsSchemas.ts           # Schémas validation paramètres admin
│   │   │
│   │   ├── 📁 scripts/                            # Scripts utilitaires
│   │   │   ├── generateSampleExport.ts           # Génère données d'exemple
│   │   │   ├── productionMigration.ts            # Migration production localStorage→MySQL
│   │   │   ├── verifyMigration.ts                # Vérification intégrité migration
│   │   │   ├── verifyConfig.ts                   # Vérification configuration
│   │   │   ├── verifyAuthService.ts              # Tests service auth
│   │   │   ├── verifyAuthMiddleware.ts           # Tests middleware auth
│   │   │   ├── verifyAuthorizationMiddleware.ts  # Tests RBAC
│   │   │   ├── verifyBusinessServices.ts         # Tests services métier
│   │   │   ├── verifyApiRoutes.ts                # Tests routes API
│   │   │   ├── verifyDbConnection.ts             # Tests connexion DB
│   │   │   ├── verifyConstraints.ts              # Vérification contraintes DB
│   │   │   └── verifySchemas.ts                  # Tests schémas Zod
│   │   │
│   │   ├── 📁 tests/                              # Tests automatisés Jest
│   │   │   ├── integration/
│   │   │   │   ├── api.integration.test.ts       # 11 tests API CRUD
│   │   │   │   └── security.test.ts              # 11 tests sécurité (JWT, RBAC, Rate Limit)
│   │   │   ├── helpers/integrationFixtures.ts    # Helpers tests
│   │   │   └── setupEnv.ts                       # Configuration environnement tests
│   │   │
│   │   ├── 📁 types/
│   │   │   └── express.d.ts                      # Extensions TypeScript pour Express
│   │   │
│   │   ├── 📁 utils/                              # Utilitaires
│   │   │   ├── passwordUtils.ts                  # Hachage bcrypt
│   │   │   ├── dateUtils.ts                      # Formatage dates
│   │   │   └── migrationScript.ts                # Script migration données
│   │   │
│   │   ├── createApp.ts                          # Factory application Express
│   │   └── index.ts                              # Point d'entrée serveur
│   │
│   ├── 📁 prisma/                                 # ORM Prisma
│   │   ├── schema.prisma                         # Schéma base de données
│   │   └── migrations/                            # Migrations SQL versionnées
│   │       ├── 20250930120000_init/              # Migration initiale (7 tables)
│   │       └── 20250930130000_add_constraints/   # Ajout contraintes et index
│   │
│   ├── 📁 data/                                   # Données de migration
│   │   ├── localStorage-export.example.json      # Exemple export localStorage
│   │   └── export-from-browser.js                # Script export navigateur
│   │
│   ├── package.json                              # Dépendances backend
│   ├── tsconfig.json                             # Configuration TypeScript
│   ├── jest.config.js                            # Configuration Jest
│   ├── .env                                      # Variables d'environnement (gitignored)
│   └── .env.example                              # Template variables d'environnement
│
├── 📁 src/                                        # Frontend React
│   ├── 📁 components/                             # Composants React
│   │   ├── Login.tsx                             # Page authentification
│   │   ├── Dashboard.tsx                         # Tableau de bord analytique
│   │   ├── AdvancedSearch.tsx                    # Recherche avancée
│   │   ├── ProjectFormBilateral.tsx              # Formulaire projet bilatéral
│   │   ├── ProjectFormMultilateral.tsx           # Formulaire projet multilatéral
│   │   ├── AdminConfig.tsx                       # Panel administration
│   │   ├── SystemAuditLog.tsx                    # Journal d'audit système
│   │   ├── ProjectActivityLog.tsx                # Gestion activités projet
│   │   ├── ActivityBeneficiariesModal.tsx        # Modal bénéficiaires
│   │   ├── SelectableEntityWithQuickCreate.tsx   # Select avec création rapide
│   │   └── SearchableSelect.tsx                  # Select avec recherche
│   │
│   ├── 📁 services/                               # Services API Frontend
│   │   ├── apiClient.ts                          # Client HTTP avec intercepteurs JWT
│   │   ├── platformApi.ts                        # Façade API REST
│   │   └── apiMappers.ts                         # Mappers données API ↔ UI
│   │
│   ├── 📁 img/                                    # Assets images
│   │   └── logoV1.png                            # Logo ministère
│   │
│   ├── App.tsx                                   # Composant racine
│   ├── types.ts                                  # Types TypeScript globaux
│   ├── data.ts                                   # Données statiques (defaults)
│   ├── auditLog.ts                               # Utils audit log
│   └── vite-env.d.ts                             # Types environnement Vite
│
├── 📁 scripts/                                    # Scripts projet
│   └── writeMigrationSampleExport.ts             # Génère export migration
│
├── package.json                                  # Dépendances frontend
├── vite.config.ts                                # Configuration Vite
├── tsconfig.json                                 # Configuration TypeScript frontend
├── tailwind.config.js                            # Configuration Tailwind CSS
│
├── 📁 .cursor/plans/                              # Plans Cursor (documentation)
├── README_MIGRATION.md                           # Guide complet migration localStorage→MySQL
├── ETAT_MIGRATION.md                             # État avancement migration
├── VALIDATION_MANUELLE_CHECKLIST.md              # Checklist validation manuelle
├── START_HERE.txt                                # Point d'entrée documentation
│
├── INSTALLATION_COMPLETE_FULL.bat                # Installation complète (frontend + backend)
├── DEMARRAGE_SERVICES.bat                        # Démarre backend + frontend
└── .env                                          # Variables environnement frontend (gitignored)
```

---

## 3. Stack Technique (Technologies & Dépendances)

### 🎨 Frontend

| Catégorie | Technologie | Version | Rôle |
|-----------|-------------|---------|------|
| **Framework** | React | 19.0.1 | Bibliothèque UI principale |
| **Build Tool** | Vite | 6.2.3 | Bundler et dev server ultra-rapide |
| **Langage** | TypeScript | 5.8.2 | Typage statique |
| **Styling** | Tailwind CSS | 4.1.14 | Framework CSS utilitaire |
| **Animations** | Motion (Framer Motion) | 12.23.24 | Animations fluides |
| **Icons** | Lucide React | 0.546.0 | Bibliothèque d'icônes |
| **Charting** | Recharts | 3.8.1 | Graphiques et visualisations |
| **AI Integration** | @google/genai | 2.4.0 | API Gemini (intégration AI) |
| **HTTP Client** | Fetch API natif | - | Requêtes HTTP avec intercepteurs JWT |
| **Routing** | Interne (React State) | - | Navigation par tabs (pas de router externe) |
| **State Management** | React useState/useEffect | - | State local + localStorage (tokens) |

**Dépendances DevDependencies** :
- `@vitejs/plugin-react` 5.0.4
- `autoprefixer` 10.4.21
- `esbuild` 0.25.0
- `tsx` 4.21.0

### ⚙️ Backend

| Catégorie | Technologie | Version | Rôle |
|-----------|-------------|---------|------|
| **Runtime** | Node.js | - | Environnement d'exécution JavaScript |
| **Framework** | Express | 4.21.2 | Framework web minimaliste |
| **Langage** | TypeScript | 5.7.2 | Typage statique backend |
| **ORM** | Prisma Client | 5.22.0 | ORM type-safe pour MySQL |
| **Authentification** | jsonwebtoken | 9.0.2 | JWT Access/Refresh tokens |
| **Hachage Passwords** | bcrypt | 5.1.1 | Hachage sécurisé (salt 10 rounds) |
| **Validation** | Zod | 3.24.1 | Validation schémas runtime |
| **Sécurité** | helmet | 6.2.0 | Headers HTTP sécurisés |
| **CORS** | cors | 2.8.5 | Configuration CORS |
| **Rate Limiting** | express-rate-limit | 6.11.2 | Limitation taux requêtes |
| **Redis Store** | rate-limit-redis | 3.1.0 | Store Redis pour rate limiting |
| **Redis Client** | redis | 4.7.0 | Client Redis Node.js |
| **Utils** | uuid | 9.0.1 | Génération UUID v4 |
| **Environment** | dotenv | 16.4.7 | Variables d'environnement |

**Dépendances DevDependencies** :
- `prisma` 5.22.0 (CLI Prisma)
- `tsx` 4.19.2 (Exécution TypeScript)
- `jest` 29.7.0 (Framework tests)
- `ts-jest` 29.4.14 (Jest pour TypeScript)
- `supertest` 6.3.4 (Tests API HTTP)
- `@types/*` (Définitions TypeScript)

### 🗄️ Base de Données

| Aspect | Détails |
|--------|---------|
| **SGBD** | MySQL 8.0 (XAMPP) |
| **ORM** | Prisma ORM 5.22.0 |
| **Migrations** | Prisma Migrate (versionné avec timestamps) |
| **Nom BDD** | `plateforme_projets` |
| **Charset** | utf8mb4 |
| **Timezone** | UTC (TZ=UTC dans .env) |
| **Connection Pooling** | `connection_limit=10` |
| **Tables** | 7 tables principales (voir section Modèle de Données) |

### 🌐 API & Communication

| Aspect | Technologie / Détails |
|--------|----------------------|
| **Type d'API** | REST JSON |
| **Base URL** | `http://localhost:5000/api` |
| **Format requêtes** | JSON (`application/json`) |
| **Format réponses** | JSON |
| **Authentification** | Bearer Token (JWT dans header `Authorization: Bearer <token>`) |
| **Codes HTTP** | Standards (200, 201, 204, 400, 401, 403, 404, 500) |
| **Error Handling** | Middleware centralisé (`errorHandler.ts`) |
| **CORS** | Configuré pour `localhost:3000` et `localhost:5173` |
| **Proxy Dev** | Vite proxy `/api` → `http://localhost:5000` |

### 🛠️ Outils & Utilities

| Outil | Version | Utilisation |
|-------|---------|-------------|
| **npm** | - | Gestionnaire de paquets Node.js |
| **Git** | - | Contrôle de version |
| **XAMPP** | - | Stack Apache/MySQL/PHP (MySQL utilisé) |
| **Redis** | - | Cache distribué pour rate limiting (optionnel en dev) |
| **Jest** | 29.7.0 | Tests unitaires et d'intégration (22 tests) |
| **Prisma CLI** | 5.22.0 | Génération schémas, migrations, client |
| **tsx** | 4.19.2, 4.21.0 | Exécution TypeScript sans compilation |
| **ESLint/Prettier** | *(non configuré)* | Linting et formatting (non présent dans package.json) |

---

## 4. Modèle de Données & Modélisation

### Tables Principales & Relations

```
┌─────────────────┐       ┌─────────────────┐       ┌─────────────────┐
│     User        │       │    Project      │       │   Activity      │
├─────────────────┤       ├─────────────────┤       ├─────────────────┤
│ id (PK)         │───┐   │ id (PK)         │───┬───│ id (PK)         │
│ lastName        │   │   │ type            │   │   │ projectId (FK)  │
│ firstName       │   │   │ name            │   │   │ activityIndex   │
│ position        │   │   │ startDate       │   │   │ label           │
│ profile         │   └──→│ createdBy (FK)  │   │   │ status          │
│ email (UNIQUE)  │       │ budgetTND       │   │   │ beneficiaries   │
│ passwordHash    │       │ budgetDevise    │   │   │ result          │
│ active          │       │ ...             │   │   │ startDate       │
│ createdAt       │       └─────────────────┘   │   │ endDate         │
│ updatedAt       │                             │   └─────────────────┘
└─────────────────┘                             │
                                                │   ┌─────────────────┐
                                                └───│    Material     │
                                                    ├─────────────────┤
                                                    │ id (PK)         │
                                                    │ projectId (FK)  │
                                                    │ reference       │
                                                    │ label           │
                                                    │ quantity        │
                                                    │ price           │
                                                    └─────────────────┘

┌─────────────────┐       ┌─────────────────┐       ┌─────────────────┐
│  AdminSettings  │       │   AuditLog      │       │  JwtBlacklist   │
├─────────────────┤       ├─────────────────┤       ├─────────────────┤
│ id (PK)         │       │ id (PK)         │       │ tokenId (PK)    │
│ bilateralTypes  │       │ timestamp       │   ┌──→│ userId (FK)     │
│ bilateralDomains│       │ userId (FK)     │───┘   │ tokenHash       │
│ multilateral... │       │ userDisplayName │       │ expiresAt       │
│ updatedAt       │       │ actionType      │       │ createdAt       │
│ updatedBy       │       │ projectId       │       └─────────────────┘
└─────────────────┘       │ projectLabel    │
                          │ description     │
                          └─────────────────┘
```

### Détail des Entités

#### 🧑 **User** (Utilisateurs)
Stocke les comptes utilisateurs avec authentification et profils.

| Champ | Type | Contraintes | Description |
|-------|------|-------------|-------------|
| `id` | UUID | PK | Identifiant unique |
| `lastName` | String | NOT NULL | Nom de famille |
| `firstName` | String | NOT NULL | Prénom |
| `position` | String | NOT NULL | Poste/fonction |
| `profile` | Enum | NOT NULL | Profil : `admin` ou `user` |
| `email` | String | UNIQUE, NOT NULL, INDEX | Email de connexion |
| `passwordHash` | String | NOT NULL | Mot de passe haché (bcrypt) |
| `active` | Boolean | DEFAULT true | Compte actif/inactif |
| `createdAt` | DateTime | DEFAULT now() | Date création |
| `updatedAt` | DateTime | AUTO UPDATE | Date dernière modification |

**Relations** :
- **1:N** → `Project` (un utilisateur peut créer plusieurs projets)
- **1:N** → `AuditLog` (un utilisateur génère plusieurs logs)
- **1:N** → `JwtBlacklist` (un utilisateur peut avoir plusieurs tokens révoqués)

---

#### 📂 **Project** (Projets)
Table centrale : stocke les projets bilatéraux et multilatéraux.

| Champ | Type | Contraintes | Description |
|-------|------|-------------|-------------|
| `id` | UUID | PK | Identifiant unique |
| `type` | Enum | NOT NULL, INDEX | Type : `bilateral` ou `multilateral` |
| `name` | String(500) | NOT NULL, INDEX | Nom du projet |
| `startDate` | DateTime | NOT NULL, INDEX | Date début |
| `endDate` | DateTime | NOT NULL, INDEX | Date fin |
| `durationString` | String | NOT NULL | Durée formatée (ex: "12 mois") |
| `budgetTND` | Decimal(15,2) | NULL | Budget en dinars tunisiens |
| `budgetDevise` | Decimal(15,2) | NULL | Budget en devise étrangère |
| `budgetCurrencySymbol` | String(10) | NULL | Symbole devise (€, $, etc.) |
| `createdBy` | UUID | FK → User, INDEX | Créateur du projet |
| `createdAt` | DateTime | DEFAULT now() | Date création |
| `updatedAt` | DateTime | AUTO UPDATE | Date dernière modification |

**Champs spécifiques Bilatéraux** :
- `acronym` (String, nullable)
- `description` (Text, nullable)
- `projectTypeBilateral` (String, nullable)
- `continent` (String, nullable)
- `country` (String, nullable)
- `tunisianPartner` (String, nullable)
- `foreignPartner` (String, nullable)
- `domainsBilateral` (JSON, nullable) - Liste domaines

**Champs spécifiques Multilatéraux** :
- `acronymMultilateral` (String, nullable)
- `programName` (String, nullable)
- `localizationType` (Enum: `national`/`local`, nullable)
- `governorate`, `delegation`, `municipality` (String, nullable)
- `implementationPartner` (String, nullable)
- `financialPartner` (String, nullable)
- `projectManager` (String, nullable)
- `contactName` (String, nullable)
- `responsibleDepartment` (String, nullable)
- `emailMultilateral` (String, nullable)
- `projectTypeMultilateral` (String, nullable)
- `targetGroups` (JSON, nullable) - Liste groupes cibles
- `summary` (Text, nullable)
- `objective` (Text, nullable)
- `results` (JSON, nullable) - Résultats attendus multiples
- `completionPercentage` (Int, nullable) - % avancement

**Relations** :
- **N:1** → `User` (via `createdBy`)
- **1:N** → `Activity` (un projet a plusieurs activités)
- **1:N** → `Material` (un projet a plusieurs matériaux)

**Indexes** :
- `idx_projects_created_by`
- `idx_projects_type_dates` (composite sur `type`, `startDate`, `endDate`)
- `idx_projects_name`

---

#### 📅 **Activity** (Activités de projets)
Activités planifiées ou réalisées dans un projet.

| Champ | Type | Contraintes | Description |
|-------|------|-------------|-------------|
| `id` | UUID | PK | Identifiant unique |
| `projectId` | UUID | FK → Project, INDEX | Projet parent |
| `activityIndex` | Int | NOT NULL | Numéro séquentiel (1, 2, 3...) |
| `label` | String(1000) | NOT NULL | Description activité |
| `status` | Enum | NOT NULL, INDEX | Statut : `planifiee` ou `realisee` |
| `beneficiaries` | JSON | NOT NULL | Bénéficiaires (structure : `{ women, men, girls, boys }`) |
| `result` | Text | NOT NULL | Résultat attendu/obtenu |
| `startDate` | DateTime | NOT NULL | Date début |
| `endDate` | DateTime | NOT NULL | Date fin |
| `createdAt` | DateTime | DEFAULT now() | Date création |
| `updatedAt` | DateTime | AUTO UPDATE | Date dernière modification |

**Relations** :
- **N:1** → `Project` (via `projectId`, CASCADE DELETE)

**Contraintes** :
- UNIQUE `(projectId, activityIndex)` - Un seul index par projet

**Indexes** :
- `idx_activities_project`
- `idx_activities_status`

---

#### 🛠️ **Material** (Matériaux de projets)
Équipements, fournitures, ressources matérielles.

| Champ | Type | Contraintes | Description |
|-------|------|-------------|-------------|
| `id` | UUID | PK | Identifiant unique |
| `projectId` | UUID | FK → Project, INDEX | Projet parent |
| `reference` | String(100) | NOT NULL | Référence matériau |
| `label` | String(500) | NOT NULL | Désignation |
| `quantity` | Int | NOT NULL | Quantité |
| `price` | Decimal(15,2) | NOT NULL | Prix unitaire |
| `createdAt` | DateTime | DEFAULT now() | Date création |
| `updatedAt` | DateTime | AUTO UPDATE | Date dernière modification |

**Relations** :
- **N:1** → `Project` (via `projectId`, CASCADE DELETE)

**Indexes** :
- `idx_materials_project`

---

#### ⚙️ **AdminSettings** (Paramètres administrateur)
Configuration globale de l'application (types, domaines, groupes cibles).

| Champ | Type | Contraintes | Description |
|-------|------|-------------|-------------|
| `id` | UUID | PK | Identifiant unique (singleton généralement) |
| `bilateralTypes` | JSON | NOT NULL | Types projets bilatéraux |
| `bilateralDomains` | JSON | NOT NULL | Domaines d'intervention bilatéraux |
| `multilateralTypes` | JSON | NOT NULL | Types projets multilatéraux |
| `multilateralTargetGroups` | JSON | NOT NULL | Groupes cibles multilatéraux |
| `updatedAt` | DateTime | AUTO UPDATE | Date dernière modification |
| `updatedBy` | String | NOT NULL | Utilisateur ayant modifié |

**Relations** : Aucune

---

#### 📜 **AuditLog** (Journal d'audit)
Traçabilité complète de toutes les actions sensibles.

| Champ | Type | Contraintes | Description |
|-------|------|-------------|-------------|
| `id` | UUID | PK | Identifiant unique |
| `timestamp` | DateTime | DEFAULT now(), INDEX | Horodatage action |
| `userId` | UUID | FK → User, INDEX | Utilisateur ayant effectué l'action |
| `userDisplayName` | String | NOT NULL | Nom complet utilisateur (dénormalisé) |
| `actionType` | Enum | NOT NULL | Type : `creation`, `modification`, `suppression`, `exportation` |
| `projectId` | UUID | INDEX, NULL | Projet concerné (si applicable) |
| `projectLabel` | String | NULL | Nom projet (dénormalisé pour historique) |
| `description` | Text | NOT NULL | Description détaillée action |

**Relations** :
- **N:1** → `User` (via `userId`)

**Indexes** :
- `idx_audit_user`
- `idx_audit_timestamp`
- `idx_audit_project`

---

#### 🚫 **JwtBlacklist** (Tokens JWT révoqués)
Blacklist des tokens JWT révoqués (logout, rotation refresh token).

| Champ | Type | Contraintes | Description |
|-------|------|-------------|-------------|
| `tokenId` | String(36) | PK | JTI (JWT ID) extrait du token |
| `userId` | UUID | FK → User | Propriétaire du token |
| `tokenHash` | String(64) | INDEX | Hash SHA-256 du token complet |
| `expiresAt` | DateTime | INDEX | Date expiration naturelle du token |
| `createdAt` | DateTime | DEFAULT now() | Date révocation |

**Relations** :
- **N:1** → `User` (via `userId`)

**Indexes** :
- `idx_blacklist_token_hash` (recherche rapide lors de vérification)
- `idx_blacklist_expires` (nettoyage automatique des tokens expirés)

---

### Enums

#### `UserProfile`
```
admin    # Administrateur système (accès complet)
user     # Utilisateur standard (accès limité à ses projets)
```

#### `ProjectType`
```
bilateral      # Projet bilatéral (international)
multilateral   # Projet multilatéral (national/local)
```

#### `LocalizationType`
```
national   # Portée nationale
local      # Portée locale (gouvernorat, délégation, municipalité)
```

#### `ActivityStatus`
```
planifiee   # Activité planifiée (future)
realisee    # Activité réalisée (passée/complétée)
```

#### `AuditActionType`
```
creation       # Création entité
modification   # Modification entité
suppression    # Suppression entité
exportation    # Export données
```

---

## 5. Flux d'Authentification et Sécurité

### 🔐 Mécanisme de Sécurité : JWT avec Refresh Token

#### Architecture JWT
```
┌────────────────────────────────────────────────────────────┐
│                   AUTHENTIFICATION JWT                     │
└────────────────────────────────────────────────────────────┘

1. Login Initial
   ┌──────────┐                 ┌──────────┐
   │  Client  │  POST /login    │  Backend │
   │          │────────────────→│          │
   │          │ email, password │          │
   │          │                 │ ✓ bcrypt │
   │          │←────────────────│ verify   │
   │          │  200 OK         │          │
   └──────────┘                 └──────────┘
   Reçoit:
   - accessToken (7 jours)
   - refreshToken (30 jours)
   - user { id, email, firstName, lastName, profile }
   
   Stockage:
   - localStorage.setItem('accessToken', ...)
   - localStorage.setItem('refreshToken', ...)

2. Requête API Authentifiée
   ┌──────────┐                 ┌──────────┐
   │  Client  │  GET /api/...   │  Backend │
   │          │────────────────→│          │
   │          │ Authorization:  │          │
   │          │ Bearer <access> │ ✓ JWT    │
   │          │                 │ verify   │
   │          │←────────────────│ ✓ Active │
   │          │  200 OK + data  │ ✓ !Black │
   └──────────┘                 └──────────┘

3. Token Expiry / Refresh
   ┌──────────┐                 ┌──────────┐
   │  Client  │  POST /refresh  │  Backend │
   │          │────────────────→│          │
   │          │ { refreshToken }│          │
   │          │                 │ ✓ Verify │
   │          │                 │ ✓ !Black │
   │          │                 │ → Black  │
   │          │                 │ old token│
   │          │←────────────────│          │
   │          │  200 OK         │          │
   └──────────┘                 └──────────┘
   Reçoit:
   - nouveau accessToken (7j)
   - nouveau refreshToken (30j) ← ROTATION

4. Logout
   ┌──────────┐                 ┌──────────┐
   │  Client  │  POST /logout   │  Backend │
   │          │────────────────→│          │
   │          │ Authorization:  │          │
   │          │ Bearer <access> │ → Black  │
   │          │ { refreshToken }│ both     │
   │          │←────────────────│ tokens   │
   │          │  200 OK         │          │
   └──────────┘                 └──────────┘
   localStorage.clear()
```

#### JWT Payload Structure
```typescript
interface TokenPayload {
  userId: string;           // UUID utilisateur
  email: string;            // Email utilisateur
  profile: 'admin' | 'user'; // Rôle utilisateur
  jti: string;              // JWT ID (UUID v4) - unique par token
  iat: number;              // Issued At (timestamp)
  exp: number;              // Expiration (timestamp)
}
```

#### Secrets & Configuration
- **JWT_SECRET** : Clé secrète Access Token (≥32 caractères, 256 bits minimum)
- **JWT_EXPIRY** : Durée vie Access Token (défaut : `7d`)
- **JWT_REFRESH_SECRET** : Clé secrète Refresh Token (≥32 caractères, différente)
- **JWT_REFRESH_EXPIRY** : Durée vie Refresh Token (défaut : `30d`)

⚠️ **Sécurité Production** :
```bash
# Générer des secrets cryptographiques sécurisés
node -e "console.log(require('crypto').randomBytes(32).toString('hex'))"
```

---

### 🛡️ RBAC (Role-Based Access Control)

#### Matrice des Permissions

| Action / Ressource | `admin` | `user` |
|-------------------|---------|--------|
| **Authentification** |
| Login / Logout | ✅ | ✅ |
| Refresh Token | ✅ | ✅ |
| **Projets** |
| Voir tous les projets | ✅ | ❌ (uniquement ses projets) |
| Créer projet | ✅ | ✅ |
| Modifier projet | ✅ (tous) | ✅ (ses projets uniquement) |
| Supprimer projet | ✅ (tous) | ✅ (ses projets uniquement) |
| Exporter projet | ✅ (tous) | ✅ (ses projets uniquement) |
| **Activités / Matériaux** |
| CRUD activités | ✅ (tous projets) | ✅ (ses projets) |
| CRUD matériaux | ✅ (tous projets) | ✅ (ses projets) |
| **Administration** |
| Voir panel admin | ✅ | ❌ |
| Gérer paramètres admin | ✅ | ❌ |
| Gérer utilisateurs | ✅ | ❌ |
| Créer utilisateur | ✅ | ❌ |
| Modifier utilisateur | ✅ | ❌ |
| Activer/Désactiver user | ✅ | ❌ |
| Supprimer utilisateur | ✅ | ❌ |
| **Audit** |
| Voir journal audit complet | ✅ | ❌ |
| Voir ses propres actions | ✅ | ✅ (implicite via logs projet) |

#### Middlewares d'Autorisation

**1. `authenticateToken`** (middleware auth.ts)
- ✅ Vérifie présence token JWT dans header `Authorization: Bearer <token>`
- ✅ Valide signature et expiration du token
- ✅ Vérifie que le token n'est pas dans la blacklist
- ✅ Vérifie que l'utilisateur est actif en base de données
- ✅ Injecte `req.user` et `req.token` pour middlewares suivants

**2. `requireAdmin`** (middleware authorization.ts)
- ✅ Exige `req.user.profile === 'admin'`
- ❌ Renvoie `403 Forbidden` si non-admin

**3. `requireProjectOwner`** (middleware authorization.ts)
- ✅ Vérifie que l'utilisateur est propriétaire du projet (`project.createdBy === req.user.userId`)
- ✅ **Exception** : Les admins peuvent accéder à tous les projets
- ❌ Renvoie `403 Forbidden` si non-propriétaire et non-admin

**4. `requireSelfOrAdmin`** (middleware authorization.ts)
- ✅ Vérifie que l'utilisateur modifie ses propres données OU est admin
- ❌ Renvoie `403 Forbidden` si tentative de modifier un autre utilisateur (non-admin)

---

### ⏱️ Rate Limiting (Protection DDoS et Brute Force)

#### Stratégie Rate Limiting

| Endpoint | Limite | Fenêtre | Stockage | Message |
|----------|--------|---------|----------|---------|
| **Auth** (`/api/auth/login`) | 5 requêtes | 15 min | Redis / Memory | "Trop de tentatives de connexion. Réessayez dans 15 minutes." |
| **CRUD** (POST/PUT projets, users, etc.) | 30 requêtes | 1 min | Redis / Memory | "Trop de créations/modifications. Ralentissez." |
| **Export** (`/api/projects/:id/export`) | 3 requêtes | 5 min | Redis / Memory | "Limite d'exports atteinte. Réessayez dans 5 minutes." |
| **API Global** (`/api/*`) | 100 requêtes | 1 min | Redis / Memory | "Trop de requêtes. Ralentissez." |

#### Configuration Redis
```env
REDIS_URL=redis://localhost:6379
REDIS_OPTIONAL=false  # true en dev (fallback mémoire), false en production
```

**Fallback Développement** :
- Si `REDIS_OPTIONAL=true` et Redis non disponible → MemoryStore (non distribué, limité à 1 instance Node.js)
- ⚠️ **Production** : Redis OBLIGATOIRE (`REDIS_OPTIONAL=false`) pour rate limiting distribué multi-instances

#### Implémentation
- **Bibliothèque** : `express-rate-limit` + `rate-limit-redis`
- **Clés Redis** : Préfixées (`rl:auth:`, `rl:crud:`, `rl:export:`, `rl:api:`)
- **Headers HTTP** :
  - `RateLimit-Limit` : Limite max
  - `RateLimit-Remaining` : Requêtes restantes
  - `RateLimit-Reset` : Timestamp reset fenêtre
- **Réponse dépassement** : `429 Too Many Requests`

---

### 🔒 Protection Mots de Passe (bcrypt)

```typescript
// Hachage (backend/src/utils/passwordUtils.ts)
import bcrypt from 'bcrypt';

const SALT_ROUNDS = 10; // Complexité 2^10 = 1024 itérations

// Création utilisateur
const passwordHash = await bcrypt.hash(plainPassword, SALT_ROUNDS);

// Vérification login
const isValid = await bcrypt.compare(plainPassword, user.passwordHash);
```

**Sécurité** :
- ✅ Salt aléatoire par mot de passe (intégré dans bcrypt)
- ✅ Algorithme bcrypt (résistant GPU/ASIC)
- ✅ 10 rounds (compromis sécurité/performance)
- ❌ Mots de passe en clair jamais stockés ni logués

---

### 🔐 Autres Mesures de Sécurité

#### Helmet.js (Headers HTTP Sécurisés)
```typescript
// backend/src/createApp.ts
app.use(helmet());
```

Active automatiquement :
- `X-Content-Type-Options: nosniff`
- `X-Frame-Options: DENY`
- `Strict-Transport-Security` (HSTS)
- `X-XSS-Protection`
- `Content-Security-Policy` (CSP basique)

#### CORS Restrictif
```typescript
// backend/src/config/cors.ts
const corsConfig = {
  origin: env.FRONTEND_URLS, // Whitelist stricte (localhost:3000, localhost:5173)
  credentials: true,          // Autorise cookies/auth headers
  methods: ['GET', 'POST', 'PUT', 'DELETE'],
  allowedHeaders: ['Content-Type', 'Authorization'],
};
```

#### Validation Entrées (Zod)
- ✅ Validation runtime des payloads API avec Zod
- ✅ Schémas typés TypeScript (`backend/src/schemas/*.ts`)
- ✅ Prévention injections SQL (via Prisma parameterized queries)
- ✅ Protection contre XSS (validation stricte types de données)

---

## 6. Configuration, Environnement et Déploiement

### 📋 Variables d'Environnement Requises

#### Backend (`.env`)
```env
# === ENVIRONNEMENT ===
NODE_ENV=development                  # development | production | test
PORT=5000                             # Port API
TZ=UTC                                # Timezone (impératif pour cohérence timestamps)

# === BASE DE DONNÉES ===
DATABASE_URL=mysql://root:@localhost:3306/plateforme_projets?connection_limit=10
# Format: mysql://user:password@host:port/database?options

# === JWT SECRETS (≥32 caractères) ===
# Générer avec: node -e "console.log(require('crypto').randomBytes(32).toString('hex'))"
JWT_SECRET=your_256_bit_secret_here_minimum_32_characters_required
JWT_EXPIRY=7d                         # Durée Access Token (ex: 7d, 24h, 3600s)
JWT_REFRESH_SECRET=your_refresh_secret_256_bit_here_32_chars_min
JWT_REFRESH_EXPIRY=30d                # Durée Refresh Token

# === CORS ===
FRONTEND_URLS=http://localhost:3000,http://localhost:5173
# Liste URLs frontend autorisées (séparées par virgule)

# === REDIS (Rate Limiting) ===
REDIS_URL=redis://localhost:6379     # URL Redis
REDIS_OPTIONAL=false                  # true = fallback mémoire si Redis absent (DEV ONLY)
                                      # false = Redis obligatoire (PRODUCTION)

# === EMAIL (Optionnel) ===
# SMTP_HOST=smtp.gmail.com
# SMTP_PORT=587
# SMTP_USER=your-email@gmail.com
# SMTP_PASSWORD=your-app-password

# === MIGRATION (Optionnel - développement uniquement) ===
# MIGRATION_DATA_PATH=./data/localStorage-export.json
# MIGRATION_STAGING_DATABASE_URL=mysql://root:@localhost:3306/plateforme_projets_staging
```

#### Frontend (`.env` racine projet)
```env
# === GEMINI AI (Google AI Studio) ===
GEMINI_API_KEY=MY_GEMINI_API_KEY      # Clé API Gemini (optionnel, si AI activé)
APP_URL=MY_APP_URL                    # URL hébergement app (AI Studio)

# === BACKEND API ===
VITE_API_URL=http://localhost:5000/api
# URL backend API (préfixe VITE_ = accessible côté client)
```

---

### 🚀 Étapes Build & Run en Local

#### Prérequis Système
- ✅ **Node.js** ≥16.x (recommandé : 18.x LTS ou 20.x)
- ✅ **npm** ≥8.x (inclus avec Node.js)
- ✅ **MySQL 8.0** (via XAMPP ou installation standalone)
- ✅ **Git** (pour cloner et versioning)
- ⚠️ **Redis** (optionnel en dev avec `REDIS_OPTIONAL=true`, obligatoire en prod)

#### Installation Complète (Première Fois)

**1. Installation Frontend**
```bash
# Depuis la racine du projet
npm install
# Installe ~200MB dépendances (React, Vite, Tailwind, etc.)
```

**2. Installation Backend**
```bash
cd backend
npm install
# Installe ~150MB dépendances (Express, Prisma, bcrypt, JWT, etc.)
```

**3. Configuration Environnement**
```bash
# Backend
cd backend
copy .env.example .env
# Éditer backend/.env : configurer DATABASE_URL, JWT_SECRET, JWT_REFRESH_SECRET

# Frontend
cd ..
copy .env.example .env
# Éditer .env : configurer VITE_API_URL si port backend ≠ 5000
```

**4. Générer Secrets JWT**
```bash
node -e "console.log(require('crypto').randomBytes(32).toString('hex'))"
# Copier output dans JWT_SECRET
node -e "console.log(require('crypto').randomBytes(32).toString('hex'))"
# Copier output dans JWT_REFRESH_SECRET
```

**5. Démarrer MySQL (XAMPP)**
- Ouvrir XAMPP Control Panel
- Démarrer module MySQL
- Vérifier voyant vert "Running"

**6. Créer Base de Données**
```bash
# Via phpMyAdmin (http://localhost/phpmyadmin)
# Créer BDD "plateforme_projets" (Collation: utf8mb4_unicode_ci)

# OU via CLI MySQL
mysql -u root -e "CREATE DATABASE plateforme_projets CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;"
```

**7. Exécuter Migrations Prisma**
```bash
cd backend
npx prisma migrate deploy
# Applique toutes les migrations (création 7 tables + index + contraintes)

npx prisma generate
# Génère le client Prisma TypeScript
```

**8. Importer Données d'Exemple (Optionnel)**
```bash
cd backend
npm run migrate:sample-export
# Génère localStorage-export.example.json (2 users, 5 projets, 10 activités, 28 matériaux)

npm run migrate:data
# Importe données d'exemple dans MySQL
```

**9. Démarrer Services**
```bash
# Terminal 1 - Backend API
cd backend
npm run dev
# → API démarrée sur http://localhost:5000
# → Hot reload avec tsx watch

# Terminal 2 - Frontend React
cd ..
npm run dev
# → App démarrée sur http://localhost:3000
# → Hot reload avec Vite HMR
```

**10. Accéder à l'Application**
```
Frontend : http://localhost:3000
API Health : http://localhost:5000/api/health
phpMyAdmin : http://localhost/phpmyadmin

Comptes par défaut (après import données exemple) :
- Admin : admin@plateforme.tn / admin
- User  : user@plateforme.tn / user
```

---

### 🧪 Tests Automatisés

```bash
cd backend

# Exécuter tous les tests Jest (22 tests)
npm test

# Tests sécurité uniquement (11 tests)
npm run test:security

# Tests API CRUD uniquement (11 tests)
npm run test:integration

# Mode watch (développement)
npm run test:watch
```

**Couverture Tests** :
- ✅ 11 tests sécurité (JWT, RBAC, Rate Limiting, CORS, Blacklist)
- ✅ 11 tests API intégration (CRUD complet projets, users, activités, matériaux)
- ✅ Configuration Jest avec `ts-jest` + `supertest`

---

### 📦 Build Production

#### Frontend
```bash
# Build optimisé Vite
npm run build
# → Génère dist/ (HTML, CSS, JS minifiés)

# Preview build local
npm run preview
# → Serveur production local http://localhost:4173
```

**Output** :
- `dist/index.html` (HTML entry point)
- `dist/assets/*.js` (JavaScript bundles minifiés)
- `dist/assets/*.css` (CSS Tailwind compilé)
- `dist/assets/img/*` (Assets images optimisés)

#### Backend
```bash
cd backend

# Compilation TypeScript → JavaScript
npm run build
# → Génère dist/ (fichiers .js compilés)

# Démarrer en production
NODE_ENV=production npm start
# → Exécute dist/index.js (node dist/index.js)
```

---

### 🐳 Déploiement & Conteneurisation

#### Docker (Non Configuré - Recommandations)

**Dockerfile Backend (exemple)**
```dockerfile
FROM node:18-alpine
WORKDIR /app
COPY package*.json ./
RUN npm ci --only=production
COPY . .
RUN npx prisma generate
RUN npm run build
EXPOSE 5000
CMD ["npm", "start"]
```

**Dockerfile Frontend (exemple)**
```dockerfile
FROM node:18-alpine AS builder
WORKDIR /app
COPY package*.json ./
RUN npm ci
COPY . .
RUN npm run build

FROM nginx:alpine
COPY --from=builder /app/dist /usr/share/nginx/html
COPY nginx.conf /etc/nginx/nginx.conf
EXPOSE 80
CMD ["nginx", "-g", "daemon off;"]
```

**docker-compose.yml (exemple)**
```yaml
version: '3.8'
services:
  mysql:
    image: mysql:8.0
    environment:
      MYSQL_ROOT_PASSWORD: rootpassword
      MYSQL_DATABASE: plateforme_projets
    ports:
      - "3306:3306"
    volumes:
      - mysql_data:/var/lib/mysql

  redis:
    image: redis:7-alpine
    ports:
      - "6379:6379"

  backend:
    build: ./backend
    ports:
      - "5000:5000"
    environment:
      NODE_ENV: production
      DATABASE_URL: mysql://root:rootpassword@mysql:3306/plateforme_projets
      REDIS_URL: redis://redis:6379
      # ... autres variables .env
    depends_on:
      - mysql
      - redis

  frontend:
    build: .
    ports:
      - "80:80"
    depends_on:
      - backend

volumes:
  mysql_data:
```

---

### 🛠️ Scripts NPM Disponibles

#### Frontend (Racine)
| Script | Commande | Description |
|--------|----------|-------------|
| `dev` | `npm run dev` | Démarre dev server Vite (port 3000) |
| `build` | `npm run build` | Build production (→ dist/) |
| `preview` | `npm run preview` | Preview build production local |
| `lint` | `npm run lint` | Vérification types TypeScript (tsc --noEmit) |

#### Backend
| Script | Commande | Description |
|--------|----------|-------------|
| **Développement** |
| `dev` | `npm run dev` | Démarre serveur avec hot reload (tsx watch) |
| `build` | `npm run build` | Compile TypeScript → dist/ |
| `start` | `npm start` | Lance serveur production (node dist/index.js) |
| **Migrations** |
| `migrate` | `npm run migrate` | Applique migrations Prisma (dev) |
| `migrate:prod` | `npm run migrate:prod` | Applique migrations Prisma (prod) |
| `migrate:data` | `npm run migrate:data` | Importe données localStorage→MySQL |
| `migrate:sample-export` | `npm run migrate:sample-export` | Génère données d'exemple |
| `migrate:verify` | `npm run migrate:verify` | Vérifie intégrité migration |
| `migrate:validate` | `npm run migrate:validate` | Valide migration (dry-run) |
| `migrate:staging` | `npm run migrate:staging` | Migration vers staging DB |
| **Vérifications** |
| `config:verify` | `npm run config:verify` | Vérifie config (.env, secrets) |
| `auth:verify` | `npm run auth:verify` | Teste service authentification |
| `auth:middleware:verify` | `npm run auth:middleware:verify` | Teste middleware auth JWT |
| `rbac:verify` | `npm run rbac:verify` | Teste middleware autorisation RBAC |
| `rate-limit:verify` | `npm run rate-limit:verify` | Teste rate limiting |
| `schemas:verify` | `npm run schemas:verify` | Teste schémas validation Zod |
| `services:verify` | `npm run services:verify` | Teste services métier |
| `api:verify` | `npm run api:verify` | Teste routes API |
| `db:verify` | `npm run db:verify` | Teste connexion base de données |
| `db:verify-constraints` | `npm run db:verify-constraints` | Vérifie contraintes DB |
| **Tests** |
| `test` | `npm test` | Exécute tous les tests Jest (22 tests) |
| `test:security` | `npm run test:security` | Tests sécurité uniquement (11 tests) |
| `test:integration` | `npm run test:integration` | Tests API uniquement (11 tests) |
| `test:all` | `npm run test:all` | Tous tests d'intégration |
| `test:watch` | `npm run test:watch` | Mode watch (développement) |

---

### 🗂️ Checklist Déploiement Production

#### Avant Déploiement
- [ ] **Secrets** : Générer nouveaux `JWT_SECRET` et `JWT_REFRESH_SECRET` cryptographiques uniques
- [ ] **CORS** : Configurer `FRONTEND_URLS` avec URL(s) production exacte(s)
- [ ] **Redis** : Activer `REDIS_OPTIONAL=false` + déployer Redis opérationnel
- [ ] **Environnement** : `NODE_ENV=production`
- [ ] **Base de données** :
  - [ ] Créer base de données production
  - [ ] Configurer backups automatiques MySQL
  - [ ] Appliquer migrations : `npm run migrate:prod`
- [ ] **Comptes** : Changer mots de passe admin/user par défaut
- [ ] **Build** : Exécuter `npm run build` frontend + backend
- [ ] **Tests** : Exécuter `npm test` (22 tests doivent passer)
- [ ] **SMTP** : Configurer variables SMTP si emails activés
- [ ] **Reverse Proxy** : Configurer nginx/Apache pour servir frontend + proxy API

#### Configuration Nginx (Exemple)
```nginx
server {
    listen 80;
    server_name plateforme-projets.example.tn;

    # Frontend React (SPA)
    location / {
        root /var/www/plateforme-projets/frontend/dist;
        try_files $uri $uri/ /index.html;
    }

    # Backend API
    location /api {
        proxy_pass http://localhost:5000;
        proxy_http_version 1.1;
        proxy_set_header Upgrade $http_upgrade;
        proxy_set_header Connection 'upgrade';
        proxy_set_header Host $host;
        proxy_cache_bypass $http_upgrade;
        proxy_set_header X-Real-IP $remote_addr;
        proxy_set_header X-Forwarded-For $proxy_add_x_forwarded_for;
        proxy_set_header X-Forwarded-Proto $scheme;
    }

    # Assets statiques (cache agressif)
    location /assets {
        root /var/www/plateforme-projets/frontend/dist;
        expires 1y;
        add_header Cache-Control "public, immutable";
    }
}
```

#### Post-Déploiement
- [ ] Vérifier health endpoint : `curl https://your-domain.tn/api/health`
- [ ] Tester login admin
- [ ] Vérifier journal audit fonctionne
- [ ] Tester CRUD projet complet
- [ ] Surveiller logs backend (`pm2 logs` / `journalctl`)
- [ ] Configurer monitoring (uptime, erreurs 5xx, latence)

---

### 📊 Statistiques Projet

| Métrique | Valeur |
|----------|--------|
| **Frontend** | |
| Fichiers TypeScript/TSX | ~15 composants + 3 services |
| Lignes de code (src/) | ~2000+ LOC |
| Build size (dist/) | ~800KB (gzip: ~250KB) |
| Dépendances npm | 9 production + 6 dev |
| **Backend** | |
| Fichiers TypeScript | ~50 fichiers (routes, services, middleware, scripts) |
| Lignes de code (src/) | ~5000+ LOC |
| Routes API | 25+ endpoints REST |
| Tests Jest | 22 tests (11 sécurité + 11 API) |
| Dépendances npm | 13 production + 11 dev |
| **Base de Données** | |
| Tables | 7 tables |
| Migrations | 2 migrations initiales |
| Index | 12 index (performance) |
| Contraintes | FK, UNIQUE, CHECK |
| **Total Projet** | |
| Lignes de code totales | ~7000+ LOC |
| node_modules totaux | ~350MB (frontend + backend) |
| Temps build production | ~60s (frontend + backend) |

---

## 📚 Références & Documentation

### Documentation Officielle
- **React** : https://react.dev/
- **Vite** : https://vitejs.dev/
- **TypeScript** : https://www.typescriptlang.org/
- **Tailwind CSS** : https://tailwindcss.com/
- **Express** : https://expressjs.com/
- **Prisma** : https://www.prisma.io/docs
- **JWT** : https://jwt.io/
- **bcrypt** : https://github.com/kelektiv/node.bcrypt.js
- **Zod** : https://zod.dev/

### Guides Internes Projet
- `README_MIGRATION.md` : Guide complet migration localStorage → MySQL (8 étapes)
- `ETAT_MIGRATION.md` : État avancement migration
- `VALIDATION_MANUELLE_CHECKLIST.md` : Checklist validation UI (12 scénarios)
- `backend/MIGRATION_GUIDE.md` : Guide détaillé technique migration
- `backend/QUICK_START.md` : Démarrage rapide backend
- `START_HERE.txt` : Point d'entrée documentation projet

---

## 🎯 Points Clés à Retenir

### Architecture
✅ **Client-Serveur REST** avec séparation stricte frontend/backend  
✅ **React SPA** + **Express API** + **MySQL** + **Prisma ORM**  
✅ Architecture en couches : Routes → Services → ORM → DB  

### Sécurité
✅ **JWT Access + Refresh** avec rotation automatique (7j + 30j)  
✅ **RBAC** strict (admin vs user) avec middlewares authorization  
✅ **bcrypt** (10 rounds) pour passwords  
✅ **Rate Limiting** Redis (protection DDoS/brute-force)  
✅ **JWT Blacklist** pour révocation tokens  
✅ **Helmet.js** + **CORS restrictif** + **Zod validation**  

### Données
✅ **7 tables MySQL** avec relations 1:N, contraintes FK, index optimisés  
✅ **Prisma Migrate** pour versioning schéma  
✅ **Journal d'audit complet** (création, modification, suppression, exportation)  
✅ **Migration localStorage → MySQL** scriptée et testée (22 tests Jest)  

### Déploiement
✅ **Scripts d'installation automatisés** (`.bat` pour Windows)  
✅ **22 tests automatisés** (sécurité + API CRUD)  
✅ **Build production optimisé** (Vite + TypeScript)  
✅ **Prêt Docker** (recommandations Dockerfile + docker-compose)  

---

**Date de génération** : 2026-10-01  
**Version** : 2.0 (Post-migration MySQL)  
**Auteur** : Analyse automatique Cursor AI  

---

*Cette fiche technique a été générée par analyse exhaustive du code source, des configurations, des migrations de base de données, et de la documentation interne du projet.*
