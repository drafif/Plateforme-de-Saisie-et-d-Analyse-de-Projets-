---
name: Migration MySQL Corrigée
overview: Plan de migration localStorage vers MySQL multi-utilisateur avec schéma complet, sécurité renforcée (RBAC), et gestion correcte de tous les types de données existants.
todos:
  - id: setup-env
    content: Créer structure backend, installer dépendances (Prisma, Express, Zod, Redis, JWT), configurer .env avec validation centralisée
    status: pending
  - id: database-schema
    content: Créer schema.prisma COMPLET avec tous les modèles (User, Project, Activity, Material, AdminSettings, AuditLog, JwtBlacklist) et générer migrations
    status: pending
  - id: sql-constraints
    content: Ajouter contraintes SQL pour validation métier (email format, currency, budget multilateral, completion percentage)
    status: pending
  - id: config-security
    content: Implémenter config/env.ts avec Zod, config/cors.ts multi-origin, config/database.ts avec timezone UTC forcé
    status: pending
  - id: auth-service
    content: Créer AuthService avec login, refresh tokens avec rotation, logout avec blacklist, JWT avec jti
    status: pending
  - id: middleware-auth
    content: Implémenter middleware authenticateToken avec vérification blacklist et user actif
    status: pending
  - id: middleware-rbac
    content: Créer middleware authorization.ts (requireAdmin, requireProjectOwner, requireSelfOrAdmin) - CRITIQUE manquant
    status: pending
  - id: rate-limiting
    content: Configurer rate limiting distribué avec Redis (authLimiter, crudLimiter, exportLimiter, apiLimiter)
    status: pending
  - id: validation-schemas
    content: Créer tous les schémas Zod (projectSchemas.ts avec bilateral/multilateral, activitySchemas.ts, materialSchemas.ts, adminSettingsSchemas.ts)
    status: pending
  - id: services-metier
    content: Implémenter tous les services métier avec transactions (ProjectService, ActivityService, MaterialService, AdminSettingsService, AuditService)
    status: pending
  - id: routes-api
    content: Créer toutes les routes API avec auth et RBAC (auth.ts, projects.ts, activities.ts, materials.ts, adminSettings.ts, auditLogs.ts)
    status: pending
  - id: migration-script
    content: Créer script de migration localStorage vers MySQL avec préservation des IDs, parsing dates UTC, et migration complète (users, projects, activities, materials, adminSettings, auditLogs)
    status: pending
  - id: frontend-api-client
    content: Créer apiClient.ts avec intercepteurs, refresh automatique, gestion erreurs, et méthodes pratiques (get, post, put, delete)
    status: pending
  - id: frontend-adaptation
    content: Adapter composants React pour utiliser apiClient au lieu de localStorage, gérer loading states et erreurs
    status: pending
  - id: tests-security
    content: Écrire tests de sécurité (JWT blacklist, RBAC, rate limiting, CORS)
    status: pending
  - id: tests-integration
    content: Écrire tests d'intégration API (CRUD projets, activités, matériaux, workflow complet)
    status: pending
  - id: migration-production
    content: Exporter données localStorage existantes, tester migration sur copie DB, puis migration production
    status: pending
isProject: false
---

# Plan de Migration MySQL - Version Corrigée et Complète

## Vue d'ensemble des corrections

Ce plan corrige les 7 incohérences de types critiques, les 7 vulnérabilités de sécurité, et les 4 données manquantes identifiées dans l'audit. Le schéma Prisma inclut maintenant **TOUS** les champs des types existants.

## Architecture de la base de données

### Schéma Prisma complet

**Fichier:** `[backend/prisma/schema.prisma](backend/prisma/schema.prisma)`

Le schéma corrigé inclut :

#### Model User (COMPLET)
```prisma
model User {
  id           String   @id @default(uuid())
  lastName     String   @map("last_name")
  firstName    String   @map("first_name")
  position     String   // AJOUT: poste occupé
  profile      UserProfile  // AJOUT CRITIQUE: admin/user
  email        String   @unique
  passwordHash String   @map("password_hash")
  active       Boolean  @default(true)
  createdAt    DateTime @default(now()) @map("created_at")
  updatedAt    DateTime @updatedAt @map("updated_at")
  
  projects     Project[]
  auditLogs    AuditLog[]
  jwtBlacklist JwtBlacklist[]
  
  @@map("users")
  @@index([email])
}

enum UserProfile {
  admin
  user
}
```

#### Model Project (COMPLET - Bilateral + Multilateral)
```prisma
model Project {
  id                      String      @id @default(uuid())
  type                    ProjectType
  
  // Champs communs
  name                    String      @db.VarChar(500)
  startDate               DateTime    @map("start_date")
  endDate                 DateTime    @map("end_date")
  durationString          String      @map("duration_string")
  budgetTND               Decimal?    @map("budget_tnd") @db.Decimal(15,2)
  budgetDevise            Decimal?    @map("budget_devise") @db.Decimal(15,2)
  budgetCurrencySymbol    String?     @map("budget_currency_symbol") @db.VarChar(10)
  createdAt               DateTime    @default(now()) @map("created_at")
  updatedAt               DateTime    @updatedAt @map("updated_at")
  createdBy               String      @map("created_by")
  
  // Champs Bilateral (NULL si multilateral)
  acronym                 String?     // Bilateral: obligatoire
  description             String?     @db.Text
  projectTypeBilateral    String?     @map("project_type_bilateral")
  continent               String?
  country                 String?
  tunisianPartner         String?     @map("tunisian_partner")
  foreignPartner          String?     @map("foreign_partner")
  domainsBilateral        Json?       @map("domains_bilateral") // Array stocké en JSON
  
  // Champs Multilateral (NULL si bilateral)
  acronymMultilateral     String?     @map("acronym_multilateral")
  programName             String?     @map("program_name")
  localizationType        LocalizationType?  @map("localization_type")
  governorate             String?
  delegation              String?
  municipality            String?
  implementationPartner   String?     @map("implementation_partner")
  financialPartner        String?     @map("financial_partner")
  projectManager          String?     @map("project_manager")
  contactName             String?     @map("contact_name")
  responsibleDepartment   String?     @map("responsible_department")
  emailMultilateral       String?     @map("email_multilateral")
  projectTypeMultilateral String?     @map("project_type_multilateral")
  targetGroups            Json?       @map("target_groups") // Array stocké en JSON
  summary                 String?     @db.Text
  objective               String?     @db.Text
  results                 Json?       // Array de strings en JSON
  completionPercentage    Int?        @map("completion_percentage")
  
  user                    User        @relation(fields: [createdBy], references: [id])
  activities              Activity[]
  materials               Material[]
  
  @@map("projects")
  @@index([createdBy], map: "idx_projects_created_by")
  @@index([type, startDate, endDate], map: "idx_projects_type_dates")
  @@index([name], map: "idx_projects_name")
}

enum ProjectType {
  bilateral
  multilateral
}

enum LocalizationType {
  national
  local
}
```

#### Model Activity (NOUVEAU - était absent)
```prisma
model Activity {
  id            String          @id @default(uuid())
  projectId     String          @map("project_id")
  activityIndex Int             @map("activity_index") // Auto-incrémenté par projet
  label         String          @db.VarChar(1000)
  status        ActivityStatus
  beneficiaries Json            // Array de {label: string, count: number}
  result        String          @db.Text
  startDate     DateTime        @map("start_date")
  endDate       DateTime        @map("end_date")
  createdAt     DateTime        @default(now()) @map("created_at")
  updatedAt     DateTime        @updatedAt @map("updated_at")
  
  project       Project         @relation(fields: [projectId], references: [id], onDelete: Cascade)
  
  @@map("activities")
  @@index([projectId], map: "idx_activities_project")
  @@index([status], map: "idx_activities_status")
  @@unique([projectId, activityIndex], map: "unique_project_activity_index")
}

enum ActivityStatus {
  planifiee
  realisee
}
```

#### Model Material (COMPLET - était incomplet)
```prisma
model Material {
  id        String   @id @default(uuid())
  projectId String   @map("project_id")
  reference String   @db.VarChar(100)
  label     String   @db.VarChar(500)
  quantity  Int
  price     Decimal  @db.Decimal(15,2)
  createdAt DateTime @default(now()) @map("created_at")
  updatedAt DateTime @updatedAt @map("updated_at")
  
  project   Project  @relation(fields: [projectId], references: [id], onDelete: Cascade)
  
  @@map("materials")
  @@index([projectId], map: "idx_materials_project")
}
```

#### Model AdminSettings (NOUVEAU - était absent)
```prisma
model AdminSettings {
  id                         String   @id @default(uuid())
  bilateralTypes             Json     @map("bilateral_types")       // Array de strings
  bilateralDomains           Json     @map("bilateral_domains")     // Array de strings
  multilateralTypes          Json     @map("multilateral_types")    // Array de strings
  multilateralTargetGroups   Json     @map("multilateral_target_groups") // Array de strings
  updatedAt                  DateTime @updatedAt @map("updated_at")
  updatedBy                  String   @map("updated_by")
  
  @@map("admin_settings")
}
```

#### Model AuditLog (COMPLET)
```prisma
model AuditLog {
  id              String          @id @default(uuid())
  timestamp       DateTime        @default(now())
  userId          String          @map("user_id")
  userDisplayName String          @map("user_display_name") // Dénormalisé pour perfs
  actionType      AuditActionType @map("action_type")
  projectId       String?         @map("project_id")
  projectLabel    String?         @map("project_label") // Dénormalisé
  description     String          @db.Text
  
  user            User            @relation(fields: [userId], references: [id])
  
  @@map("audit_logs")
  @@index([userId], map: "idx_audit_user")
  @@index([timestamp], map: "idx_audit_timestamp")
  @@index([projectId], map: "idx_audit_project")
}

enum AuditActionType {
  creation
  modification
  suppression
  exportation
}
```

#### Model JwtBlacklist
```prisma
model JwtBlacklist {
  tokenId   String   @id @map("token_id") @db.VarChar(36)
  userId    String   @map("user_id")
  tokenHash String   @map("token_hash") @db.VarChar(64)
  expiresAt DateTime @map("expires_at")
  createdAt DateTime @default(now()) @map("created_at")
  
  user      User     @relation(fields: [userId], references: [id])
  
  @@map("jwt_blacklist")
  @@index([tokenHash], map: "idx_blacklist_token_hash")
  @@index([expiresAt], map: "idx_blacklist_expires")
}
```

### Contraintes SQL additionnelles

**Fichier:** `[backend/prisma/migrations/add_constraints.sql](backend/prisma/migrations/add_constraints.sql)`

```sql
-- Validation email améliorée
ALTER TABLE users ADD CONSTRAINT chk_email_format 
  CHECK (email REGEXP '^[a-zA-Z0-9._%+-]+@[a-zA-Z0-9.-]+\\.[a-zA-Z]{2,}$');

-- Contrainte currency format (3 lettres majuscules)
ALTER TABLE projects ADD CONSTRAINT chk_currency_format 
  CHECK (budget_currency_symbol IS NULL OR budget_currency_symbol REGEXP '^[A-Z]{3}$');

-- Contrainte budget multilateral obligatoire
ALTER TABLE projects ADD CONSTRAINT chk_multilateral_budget 
  CHECK (type != 'multilateral' OR budget_tnd IS NOT NULL);

-- Contrainte summary obligatoire pour multilateral
ALTER TABLE projects ADD CONSTRAINT chk_multilateral_summary 
  CHECK (type != 'multilateral' OR (summary IS NOT NULL AND LENGTH(summary) > 0));

-- Contrainte objective obligatoire pour multilateral
ALTER TABLE projects ADD CONSTRAINT chk_multilateral_objective 
  CHECK (type != 'multilateral' OR (objective IS NOT NULL AND LENGTH(objective) > 0));

-- Contrainte acronym obligatoire pour bilateral
ALTER TABLE projects ADD CONSTRAINT chk_bilateral_acronym 
  CHECK (type != 'bilateral' OR (acronym IS NOT NULL AND LENGTH(acronym) > 0));

-- Contrainte completion percentage entre 0 et 100
ALTER TABLE projects ADD CONSTRAINT chk_completion_percentage 
  CHECK (completion_percentage IS NULL OR (completion_percentage >= 0 AND completion_percentage <= 100));
```

## Configuration backend sécurisée

### Structure des dossiers

```
backend/
├── src/
│   ├── config/
│   │   ├── env.ts           # Validation centralisée des variables d'environnement
│   │   ├── database.ts      # Config Prisma + timezone UTC
│   │   ├── cors.ts          # Config CORS stricte
│   │   └── security.ts      # Constantes de sécurité
│   ├── middleware/
│   │   ├── auth.ts          # JWT + blacklist
│   │   ├── authorization.ts # RBAC (requireAdmin, requireOwner)
│   │   ├── rateLimiting.ts  # Rate limiters avec Redis
│   │   ├── validation.ts    # Middleware validation Zod
│   │   └── errorHandler.ts  # Gestion centralisée des erreurs
│   ├── services/
│   │   ├── authService.ts
│   │   ├── userService.ts
│   │   ├── projectService.ts
│   │   ├── activityService.ts
│   │   ├── materialService.ts
│   │   ├── adminSettingsService.ts
│   │   ├── auditService.ts
│   │   └── jwtBlacklistService.ts
│   ├── routes/
│   │   ├── auth.ts
│   │   ├── users.ts
│   │   ├── projects.ts
│   │   ├── activities.ts
│   │   ├── materials.ts
│   │   ├── adminSettings.ts
│   │   └── auditLogs.ts
│   ├── schemas/
│   │   ├── authSchemas.ts
│   │   ├── userSchemas.ts
│   │   ├── projectSchemas.ts
│   │   ├── activitySchemas.ts
│   │   ├── materialSchemas.ts
│   │   └── adminSettingsSchemas.ts
│   ├── utils/
│   │   ├── migrationScript.ts
│   │   ├── dateUtils.ts
│   │   ├── passwordUtils.ts
│   │   └── logger.ts
│   └── tests/
│       ├── unit/
│       └── integration/
├── prisma/
│   ├── schema.prisma
│   └── migrations/
└── package.json
```

### Configuration des variables d'environnement avec validation

**Fichier:** `[backend/src/config/env.ts](backend/src/config/env.ts)`

```typescript
import { z } from 'zod';

const EnvSchema = z.object({
  NODE_ENV: z.enum(['development', 'production', 'test']),
  PORT: z.string().default('5000'),
  TZ: z.literal('UTC'),
  
  // Database
  DATABASE_URL: z.string().url(),
  
  // JWT - Validation de la longueur minimale (256 bits = 32 chars)
  JWT_SECRET: z.string().min(32, 'JWT_SECRET doit faire au moins 256 bits (32 caractères)'),
  JWT_EXPIRY: z.string().default('7d'),
  JWT_REFRESH_SECRET: z.string().min(32),
  JWT_REFRESH_EXPIRY: z.string().default('30d'),
  
  // CORS - Support multiple origins
  FRONTEND_URLS: z.string().transform(val => val.split(',')),
  
  // Redis pour rate limiting distribué
  REDIS_URL: z.string().default('redis://localhost:6379'),
  
  // Email (optionnel pour l'instant)
  SMTP_HOST: z.string().optional(),
  SMTP_PORT: z.string().optional(),
  SMTP_USER: z.string().optional(),
  SMTP_PASSWORD: z.string().optional(),
});

// Validation au démarrage - crash si invalide
export const env = EnvSchema.parse(process.env);

// Type-safe pour autocomplete
export type Env = z.infer<typeof EnvSchema>;
```

**Fichier:** `[backend/.env.example](backend/.env.example)`

```bash
NODE_ENV=development
PORT=5000
TZ=UTC

# Database - MySQL avec timezone UTC
DATABASE_URL=mysql://user:password@localhost:3306/database_name?connection_limit=10

# JWT - Générer avec: node -e "console.log(require('crypto').randomBytes(32).toString('hex'))"
JWT_SECRET=your_256_bit_secret_here_minimum_32_characters_required
JWT_EXPIRY=7d
JWT_REFRESH_SECRET=your_refresh_secret_256_bit_here_32_chars_min
JWT_REFRESH_EXPIRY=30d

# CORS - Multiple origins séparés par virgule
FRONTEND_URLS=http://localhost:3000,http://localhost:5173

# Redis pour rate limiting
REDIS_URL=redis://localhost:6379

# Email (optionnel)
SMTP_HOST=smtp.gmail.com
SMTP_PORT=587
SMTP_USER=your-email@gmail.com
SMTP_PASSWORD=your-app-password
```

### Configuration CORS sécurisée avec multi-origin

**Fichier:** `[backend/src/config/cors.ts](backend/src/config/cors.ts)`

```typescript
import { env } from './env';

export const corsConfig = {
  origin: (origin: string | undefined, callback: (err: Error | null, allow?: boolean) => void) => {
    // Autoriser les requêtes sans origin (mobile apps, Postman)
    if (!origin) {
      return callback(null, true);
    }
    
    if (env.FRONTEND_URLS.includes(origin)) {
      callback(null, true);
    } else {
      callback(new Error(`CORS policy: Origin ${origin} non autorisée`));
    }
  },
  credentials: true,
  methods: ['GET', 'POST', 'PUT', 'DELETE', 'PATCH'],
  allowedHeaders: ['Content-Type', 'Authorization'],
  exposedHeaders: ['X-Total-Count'], // Pour pagination
  maxAge: 86400, // 24h - cache des preflight OPTIONS
};
```

### Configuration Timezone UTC stricte

**Fichier:** `[backend/src/config/database.ts](backend/src/config/database.ts)`

```typescript
import { PrismaClient } from '@prisma/client';

// FORCER UTC avant toute opération
process.env.TZ = 'UTC';

// Vérifier que TZ est bien UTC
if (new Date().getTimezoneOffset() !== 0) {
  throw new Error('Timezone DOIT être UTC. Vérifier TZ env variable.');
}

export const prisma = new PrismaClient({
  log: process.env.NODE_ENV === 'development' ? ['query', 'error', 'warn'] : ['error'],
});

// Test de connexion au démarrage
export async function connectDatabase() {
  try {
    await prisma.$connect();
    console.log('✓ Database connectée (UTC timezone confirmée)');
  } catch (error) {
    console.error('✗ Erreur connexion database:', error);
    process.exit(1);
  }
}

// Cleanup gracieux
export async function disconnectDatabase() {
  await prisma.$disconnect();
}
```

## Système d'authentification et autorisation (RBAC)

### Service d'authentification avec refresh tokens

**Fichier:** `[backend/src/services/authService.ts](backend/src/services/authService.ts)`

```typescript
import jwt from 'jsonwebtoken';
import bcrypt from 'bcrypt';
import { v4 as uuidv4 } from 'uuid';
import { prisma } from '../config/database';
import { env } from '../config/env';

interface TokenPayload {
  userId: string;
  email: string;
  profile: 'admin' | 'user';
  jti: string; // JWT ID pour blacklist
}

export class AuthService {
  async login(email: string, password: string) {
    const user = await prisma.user.findUnique({ where: { email } });
    
    if (!user || !user.active) {
      throw new Error('Identifiants invalides');
    }
    
    const valid = await bcrypt.compare(password, user.passwordHash);
    if (!valid) {
      throw new Error('Identifiants invalides');
    }
    
    const jti = uuidv4();
    const refreshJti = uuidv4();
    
    const accessToken = jwt.sign(
      { userId: user.id, email: user.email, profile: user.profile, jti },
      env.JWT_SECRET,
      { expiresIn: env.JWT_EXPIRY }
    );
    
    const refreshToken = jwt.sign(
      { userId: user.id, email: user.email, profile: user.profile, jti: refreshJti },
      env.JWT_REFRESH_SECRET,
      { expiresIn: env.JWT_REFRESH_EXPIRY }
    );
    
    return {
      accessToken,
      refreshToken,
      user: {
        id: user.id,
        email: user.email,
        firstName: user.firstName,
        lastName: user.lastName,
        profile: user.profile,
      },
    };
  }
  
  async refreshAccessToken(refreshToken: string) {
    try {
      const decoded = jwt.verify(refreshToken, env.JWT_REFRESH_SECRET) as TokenPayload;
      
      // Vérifier blacklist
      const isBlacklisted = await this.isTokenBlacklisted(refreshToken);
      if (isBlacklisted) {
        throw new Error('Token révoqué');
      }
      
      const user = await prisma.user.findUnique({
        where: { id: decoded.userId },
      });
      
      if (!user || !user.active) {
        throw new Error('Utilisateur invalide');
      }
      
      const newJti = uuidv4();
      const newAccessToken = jwt.sign(
        { userId: user.id, email: user.email, profile: user.profile, jti: newJti },
        env.JWT_SECRET,
        { expiresIn: env.JWT_EXPIRY }
      );
      
      return { accessToken: newAccessToken };
    } catch (error) {
      throw new Error('Refresh token invalide');
    }
  }
  
  async logout(token: string, refreshToken: string, userId: string) {
    // Blacklist les deux tokens
    await Promise.all([
      this.blacklistToken(token, userId),
      this.blacklistToken(refreshToken, userId),
    ]);
  }
  
  private async blacklistToken(token: string, userId: string) {
    const crypto = await import('crypto');
    const tokenHash = crypto.createHash('sha256').update(token).digest('hex');
    
    const decoded = jwt.decode(token) as TokenPayload;
    const expiresAt = new Date((decoded as any).exp * 1000);
    
    await prisma.jwtBlacklist.create({
      data: {
        tokenId: decoded.jti,
        userId,
        tokenHash,
        expiresAt,
      },
    });
  }
  
  private async isTokenBlacklisted(token: string): Promise<boolean> {
    const crypto = await import('crypto');
    const tokenHash = crypto.createHash('sha256').update(token).digest('hex');
    
    const blacklisted = await prisma.jwtBlacklist.findFirst({
      where: {
        tokenHash,
        expiresAt: { gt: new Date() },
      },
    });
    
    return !!blacklisted;
  }
}
```

### Middleware d'authentification

**Fichier:** `[backend/src/middleware/auth.ts](backend/src/middleware/auth.ts)`

```typescript
import { Request, Response, NextFunction } from 'express';
import jwt from 'jsonwebtoken';
import { env } from '../config/env';
import { AuthService } from '../services/authService';

const authService = new AuthService();

declare global {
  namespace Express {
    interface Request {
      user?: {
        userId: string;
        email: string;
        profile: 'admin' | 'user';
        jti: string;
      };
      token?: string;
    }
  }
}

export const authenticateToken = async (
  req: Request,
  res: Response,
  next: NextFunction
) => {
  try {
    const authHeader = req.headers.authorization;
    const token = authHeader?.replace('Bearer ', '');
    
    if (!token) {
      return res.status(401).json({ error: 'Token manquant' });
    }
    
    // Vérifier validité JWT
    const decoded = jwt.verify(token, env.JWT_SECRET) as any;
    
    // Vérifier blacklist
    const isBlacklisted = await (authService as any).isTokenBlacklisted(token);
    if (isBlacklisted) {
      return res.status(401).json({ error: 'Token révoqué' });
    }
    
    // Vérifier que l'utilisateur est toujours actif
    const user = await prisma.user.findUnique({
      where: { id: decoded.userId },
    });
    
    if (!user || !user.active) {
      return res.status(401).json({ error: 'Utilisateur inactif' });
    }
    
    req.user = decoded;
    req.token = token;
    next();
  } catch (error) {
    return res.status(401).json({ error: 'Token invalide' });
  }
};
```

### Middleware d'autorisation RBAC (NOUVEAU - était absent)

**Fichier:** `[backend/src/middleware/authorization.ts](backend/src/middleware/authorization.ts)`

```typescript
import { Request, Response, NextFunction } from 'express';
import { prisma } from '../config/database';

// Middleware pour restreindre aux admins uniquement
export const requireAdmin = (req: Request, res: Response, next: NextFunction) => {
  if (!req.user) {
    return res.status(401).json({ error: 'Non authentifié' });
  }
  
  if (req.user.profile !== 'admin') {
    return res.status(403).json({ error: 'Accès refusé - Admin uniquement' });
  }
  
  next();
};

// Middleware pour vérifier la propriété d'un projet
export const requireProjectOwner = async (
  req: Request,
  res: Response,
  next: NextFunction
) => {
  try {
    const projectId = req.params.id;
    
    // Les admins peuvent tout faire
    if (req.user?.profile === 'admin') {
      return next();
    }
    
    const project = await prisma.project.findUnique({
      where: { id: projectId },
      select: { createdBy: true },
    });
    
    if (!project) {
      return res.status(404).json({ error: 'Projet non trouvé' });
    }
    
    if (project.createdBy !== req.user?.userId) {
      return res.status(403).json({ error: 'Accès refusé - Pas le propriétaire' });
    }
    
    next();
  } catch (error) {
    return res.status(500).json({ error: 'Erreur vérification propriété' });
  }
};

// Middleware pour accès propres données ou admin
export const requireSelfOrAdmin = (req: Request, res: Response, next: NextFunction) => {
  const targetUserId = req.params.userId || req.params.id;
  
  if (req.user?.profile === 'admin') {
    return next();
  }
  
  if (req.user?.userId !== targetUserId) {
    return res.status(403).json({ error: 'Accès refusé' });
  }
  
  next();
};
```

### Rate limiting distribué avec Redis (CORRECTION)

**Fichier:** `[backend/src/middleware/rateLimiting.ts](backend/src/middleware/rateLimiting.ts)`

```typescript
import rateLimit from 'express-rate-limit';
import RedisStore from 'rate-limit-redis';
import { createClient } from 'redis';
import { env } from '../config/env';

// Client Redis pour rate limiting distribué
const redisClient = createClient({
  url: env.REDIS_URL,
});

redisClient.on('error', (err) => console.error('Redis Client Error', err));
redisClient.connect();

// Rate limiter pour les tentatives de connexion
export const authLimiter = rateLimit({
  windowMs: 15 * 60 * 1000, // 15 minutes
  max: 5, // 5 tentatives max
  message: 'Trop de tentatives de connexion. Réessayez dans 15 minutes.',
  standardHeaders: true,
  legacyHeaders: false,
  store: new RedisStore({
    client: redisClient,
    prefix: 'rl:auth:',
  }),
});

// Rate limiter pour les opérations CRUD
export const crudLimiter = rateLimit({
  windowMs: 1 * 60 * 1000, // 1 minute
  max: 30, // 30 opérations/minute
  message: 'Trop de créations/modifications. Ralentissez.',
  store: new RedisStore({
    client: redisClient,
    prefix: 'rl:crud:',
  }),
});

// Rate limiter pour les exports (très restrictif)
export const exportLimiter = rateLimit({
  windowMs: 5 * 60 * 1000, // 5 minutes
  max: 3, // 3 exports max
  message: "Limite d'exports atteinte. Réessayez dans 5 minutes.",
  store: new RedisStore({
    client: redisClient,
    prefix: 'rl:export:',
  }),
});

// Rate limiter général pour les API calls
export const apiLimiter = rateLimit({
  windowMs: 1 * 60 * 1000, // 1 minute
  max: 100, // 100 requêtes/minute
  message: 'Trop de requêtes. Ralentissez.',
  store: new RedisStore({
    client: redisClient,
    prefix: 'rl:api:',
  }),
});
```

## Validation des données avec Zod

### Schémas de validation des projets

**Fichier:** `[backend/src/schemas/projectSchemas.ts](backend/src/schemas/projectSchemas.ts)`

```typescript
import { z } from 'zod';

// Schéma de base commun
const ProjectBaseSchema = z.object({
  name: z.string().min(1, 'Nom obligatoire').max(500),
  startDate: z.string().datetime('Format date invalide'),
  endDate: z.string().datetime('Format date invalide'),
  budgetTND: z.number().positive().optional(),
  budgetDevise: z.number().positive().optional(),
  budgetCurrencySymbol: z.string().regex(/^[A-Z]{3}$/, 'Format devise invalide (ex: EUR, USD)').optional(),
});

// Schéma pour projet bilateral
export const CreateProjectBilateralSchema = ProjectBaseSchema.extend({
  type: z.literal('bilateral'),
  acronym: z.string().min(1, 'Acronyme obligatoire pour bilateral'),
  description: z.string().optional(),
  projectType: z.string().min(1),
  continent: z.string().min(1),
  country: z.string().min(1),
  tunisianPartner: z.string().min(1),
  foreignPartner: z.string().min(1),
  domains: z.array(z.string()).min(1, 'Au moins un domaine requis'),
});

// Schéma pour projet multilateral
export const CreateProjectMultilateralSchema = ProjectBaseSchema.extend({
  type: z.literal('multilateral'),
  budgetTND: z.number().positive('Budget obligatoire pour multilateral'),
  acronym: z.string().optional(),
  programName: z.string().optional(),
  localizationType: z.enum(['national', 'local']),
  governorate: z.string().optional(),
  delegation: z.string().optional(),
  municipality: z.string().optional(),
  implementationPartner: z.string().min(1),
  financialPartner: z.string().min(1),
  projectManager: z.string().min(1),
  contactName: z.string().min(1),
  responsibleDepartment: z.string().min(1),
  email: z.string().email('Email invalide'),
  projectType: z.string().min(1),
  targetGroups: z.array(z.string()).min(1),
  summary: z.string().min(10, 'Résumé obligatoire (min 10 caractères)'),
  objective: z.string().min(10, 'Objectifs obligatoires (min 10 caractères)'),
  results: z.array(z.string()),
  completionPercentage: z.number().int().min(0).max(100).default(0),
}).refine(
  (data) => data.localizationType === 'national' || data.governorate,
  { message: 'Gouvernorat obligatoire si localisation locale', path: ['governorate'] }
);

// Union des deux types
export const CreateProjectSchema = z.discriminatedUnion('type', [
  CreateProjectBilateralSchema,
  CreateProjectMultilateralSchema,
]);

// Schéma pour mise à jour (champs optionnels)
export const UpdateProjectSchema = CreateProjectSchema.partial().extend({
  type: z.enum(['bilateral', 'multilateral']), // Type non modifiable mais requis
});
```

### Schémas de validation des activités

**Fichier:** `[backend/src/schemas/activitySchemas.ts](backend/src/schemas/activitySchemas.ts)`

```typescript
import { z } from 'zod';

export const ActivityBeneficiarySchema = z.object({
  label: z.string().min(1, 'Label bénéficiaire obligatoire'),
  count: z.number().int().positive('Nombre doit être positif'),
});

export const CreateActivitySchema = z.object({
  label: z.string().min(1, 'Label activité obligatoire').max(1000),
  status: z.enum(['planifiee', 'realisee']),
  beneficiaries: z.array(ActivityBeneficiarySchema).min(1, 'Au moins un bénéficiaire requis'),
  result: z.string().min(1, 'Résultat obligatoire'),
  startDate: z.string().datetime(),
  endDate: z.string().datetime(),
}).refine(
  (data) => new Date(data.startDate) <= new Date(data.endDate),
  { message: 'Date fin doit être après date début', path: ['endDate'] }
);

export const UpdateActivitySchema = CreateActivitySchema.partial();
```

### Schémas de validation des matériaux

**Fichier:** `[backend/src/schemas/materialSchemas.ts](backend/src/schemas/materialSchemas.ts)`

```typescript
import { z } from 'zod';

export const CreateMaterialSchema = z.object({
  reference: z.string().min(1, 'Référence obligatoire').max(100),
  label: z.string().min(1, 'Label obligatoire').max(500),
  quantity: z.number().int().positive('Quantité doit être positive'),
  price: z.number().positive('Prix doit être positif'),
});

export const UpdateMaterialSchema = CreateMaterialSchema.partial();
```

## Services métier avec transactions

### Service des projets

**Fichier:** `[backend/src/services/projectService.ts](backend/src/services/projectService.ts)`

```typescript
import { prisma } from '../config/database';
import { CreateProjectSchema } from '../schemas/projectSchemas';
import { AuditService } from './auditService';

const auditService = new AuditService();

export class ProjectService {
  async createProject(data: any, userId: string) {
    return await prisma.$transaction(async (tx) => {
      // Validation avec Zod
      const validated = CreateProjectSchema.parse(data);
      
      // Calcul de la durée
      const startDate = new Date(validated.startDate);
      const endDate = new Date(validated.endDate);
      const durationMs = endDate.getTime() - startDate.getTime();
      const durationDays = Math.floor(durationMs / (1000 * 60 * 60 * 24));
      const durationString = `${durationDays} jours`;
      
      // Préparer les données selon le type
      const projectData: any = {
        type: validated.type,
        name: validated.name,
        startDate,
        endDate,
        durationString,
        budgetTND: validated.budgetTND,
        budgetDevise: validated.budgetDevise,
        budgetCurrencySymbol: validated.budgetCurrencySymbol,
        createdBy: userId,
      };
      
      if (validated.type === 'bilateral') {
        projectData.acronym = validated.acronym;
        projectData.description = validated.description;
        projectData.projectTypeBilateral = validated.projectType;
        projectData.continent = validated.continent;
        projectData.country = validated.country;
        projectData.tunisianPartner = validated.tunisianPartner;
        projectData.foreignPartner = validated.foreignPartner;
        projectData.domainsBilateral = validated.domains; // JSON automatique
      } else {
        projectData.budgetTND = validated.budgetTND; // Obligatoire
        projectData.acronymMultilateral = validated.acronym;
        projectData.programName = validated.programName;
        projectData.localizationType = validated.localizationType;
        projectData.governorate = validated.governorate;
        projectData.delegation = validated.delegation;
        projectData.municipality = validated.municipality;
        projectData.implementationPartner = validated.implementationPartner;
        projectData.financialPartner = validated.financialPartner;
        projectData.projectManager = validated.projectManager;
        projectData.contactName = validated.contactName;
        projectData.responsibleDepartment = validated.responsibleDepartment;
        projectData.emailMultilateral = validated.email;
        projectData.projectTypeMultilateral = validated.projectType;
        projectData.targetGroups = validated.targetGroups; // JSON
        projectData.summary = validated.summary;
        projectData.objective = validated.objective;
        projectData.results = validated.results; // JSON
        projectData.completionPercentage = validated.completionPercentage;
      }
      
      // Création du projet
      const project = await tx.project.create({
        data: projectData,
        include: {
          activities: true,
          materials: true,
        },
      });
      
      // Audit automatique
      await auditService.logAction(
        userId,
        'creation',
        project.id,
        project.name,
        `Projet créé: ${project.name}`,
        tx
      );
      
      return project;
    });
  }
  
  async getUserProjects(userId: string, isAdmin: boolean) {
    const where = isAdmin ? {} : { createdBy: userId };
    
    return await prisma.project.findMany({
      where,
      include: {
        activities: { orderBy: { activityIndex: 'asc' } },
        materials: true,
        user: { select: { firstName: true, lastName: true, email: true } },
      },
      orderBy: { createdAt: 'desc' },
    });
  }
  
  async updateProject(projectId: string, data: any, userId: string, isAdmin: boolean) {
    return await prisma.$transaction(async (tx) => {
      // Vérifier propriété
      const existing = await tx.project.findUnique({ where: { id: projectId } });
      
      if (!existing) {
        throw new Error('Projet non trouvé');
      }
      
      if (!isAdmin && existing.createdBy !== userId) {
        throw new Error('Non autorisé');
      }
      
      // Mise à jour
      const updated = await tx.project.update({
        where: { id: projectId },
        data: { ...data },
        include: { activities: true, materials: true },
      });
      
      // Audit
      await auditService.logAction(
        userId,
        'modification',
        projectId,
        updated.name,
        `Projet modifié: ${updated.name}`,
        tx
      );
      
      return updated;
    });
  }
  
  async deleteProject(projectId: string, userId: string, isAdmin: boolean) {
    return await prisma.$transaction(async (tx) => {
      const existing = await tx.project.findUnique({ where: { id: projectId } });
      
      if (!existing) {
        throw new Error('Projet non trouvé');
      }
      
      if (!isAdmin && existing.createdBy !== userId) {
        throw new Error('Non autorisé');
      }
      
      // Suppression (cascade pour activities et materials)
      await tx.project.delete({ where: { id: projectId } });
      
      // Audit
      await auditService.logAction(
        userId,
        'suppression',
        projectId,
        existing.name,
        `Projet supprimé: ${existing.name}`,
        tx
      );
    });
  }
}
```

## Migration des données localStorage

### Script de migration complet

**Fichier:** `[backend/src/utils/migrationScript.ts](backend/src/utils/migrationScript.ts)`

```typescript
import { prisma } from '../config/database';
import { v4 as uuidv4 } from 'uuid';
import bcrypt from 'bcrypt';

// FORCER UTC
process.env.TZ = 'UTC';

interface LocalStorageData {
  users: any[];
  projects: any[];
  adminSettings: any;
  auditLogs: any[];
}

function parseDate(dateStr: string): Date {
  // Si déjà ISO avec timezone, utiliser tel quel
  if (dateStr.includes('T')) {
    const date = new Date(dateStr);
    if (isNaN(date.getTime())) {
      throw new Error(`Date ISO invalide: ${dateStr}`);
    }
    return date;
  }
  
  // Sinon, date seule au format YYYY-MM-DD -> minuit UTC
  const date = new Date(dateStr + 'T00:00:00.000Z');
  if (isNaN(date.getTime())) {
    throw new Error(`Date invalide: ${dateStr}`);
  }
  return date;
}

export async function migrateFromLocalStorage(data: LocalStorageData) {
  console.log('🚀 Début de la migration...');
  
  return await prisma.$transaction(async (tx) => {
    // ÉTAPE 1: Migrer les utilisateurs
    console.log('📝 Migration des utilisateurs...');
    const userIdMapping = new Map<string, string>();
    
    for (const oldUser of data.users) {
      const newUserId = oldUser.id; // Conserver les anciens IDs
      
      const user = await tx.user.create({
        data: {
          id: newUserId,
          lastName: oldUser.lastName,
          firstName: oldUser.firstName,
          position: oldUser.position || 'Non spécifié',
          profile: oldUser.profile, // 'admin' | 'user'
          email: oldUser.email,
          passwordHash: oldUser.password, // Déjà hashé ou à hasher
          active: oldUser.active,
          createdAt: oldUser.createdAt ? parseDate(oldUser.createdAt) : new Date(),
        },
      });
      
      userIdMapping.set(oldUser.id, user.id);
      console.log(`  ✓ User: ${user.email}`);
    }
    
    // ÉTAPE 2: Migrer AdminSettings
    console.log('⚙️ Migration AdminSettings...');
    if (data.adminSettings) {
      await tx.adminSettings.create({
        data: {
          bilateralTypes: data.adminSettings.bilateralTypes || [],
          bilateralDomains: data.adminSettings.bilateralDomains || [],
          multilateralTypes: data.adminSettings.multilateralTypes || [],
          multilateralTargetGroups: data.adminSettings.multilateralTargetGroups || [],
          updatedBy: userIdMapping.values().next().value || 'system',
        },
      });
      console.log('  ✓ AdminSettings créés');
    }
    
    // ÉTAPE 3: Migrer les projets
    console.log('📊 Migration des projets...');
    const projectIdMapping = new Map<string, string>();
    
    for (const oldProject of data.projects) {
      const newProjectId = oldProject.id; // Conserver les anciens IDs
      
      // Calculer durationString
      const startDate = parseDate(oldProject.startDate);
      const endDate = parseDate(oldProject.endDate);
      const durationMs = endDate.getTime() - startDate.getTime();
      const durationDays = Math.floor(durationMs / (1000 * 60 * 60 * 24));
      const durationString = oldProject.durationString || `${durationDays} jours`;
      
      // Trouver le créateur
      const createdByUser = data.users.find(u => u.id === oldProject.createdBy);
      const createdBy = userIdMapping.get(oldProject.createdBy) || 
                        userIdMapping.values().next().value;
      
      const projectData: any = {
        id: newProjectId,
        type: oldProject.type,
        name: oldProject.name,
        startDate,
        endDate,
        durationString,
        budgetTND: oldProject.budgetTND,
        budgetDevise: oldProject.budgetDevise,
        budgetCurrencySymbol: oldProject.budgetCurrencySymbol,
        createdBy,
        createdAt: oldProject.createdAt ? parseDate(oldProject.createdAt) : new Date(),
      };
      
      // Champs spécifiques selon le type
      if (oldProject.type === 'bilateral') {
        projectData.acronym = oldProject.acronym;
        projectData.description = oldProject.description;
        projectData.projectTypeBilateral = oldProject.projectType;
        projectData.continent = oldProject.continent;
        projectData.country = oldProject.country;
        projectData.tunisianPartner = oldProject.tunisianPartner;
        projectData.foreignPartner = oldProject.foreignPartner;
        projectData.domainsBilateral = oldProject.domains || [];
      } else {
        projectData.acronymMultilateral = oldProject.acronym;
        projectData.programName = oldProject.programName;
        projectData.localizationType = oldProject.localizationType;
        projectData.governorate = oldProject.governorate;
        projectData.delegation = oldProject.delegation;
        projectData.municipality = oldProject.municipality;
        projectData.implementationPartner = oldProject.implementationPartner;
        projectData.financialPartner = oldProject.financialPartner;
        projectData.projectManager = oldProject.projectManager;
        projectData.contactName = oldProject.contactName;
        projectData.responsibleDepartment = oldProject.responsibleDepartment;
        projectData.emailMultilateral = oldProject.email;
        projectData.projectTypeMultilateral = oldProject.projectType;
        projectData.targetGroups = oldProject.targetGroups || [];
        projectData.summary = oldProject.summary;
        projectData.objective = oldProject.objective;
        projectData.results = oldProject.results || [];
        projectData.completionPercentage = oldProject.completionPercentage || 0;
      }
      
      const project = await tx.project.create({ data: projectData });
      projectIdMapping.set(oldProject.id, project.id);
      console.log(`  ✓ Projet: ${project.name} (${project.type})`);
      
      // ÉTAPE 4: Migrer les activités du projet
      if (oldProject.activities && oldProject.activities.length > 0) {
        for (const oldActivity of oldProject.activities) {
          await tx.activity.create({
            data: {
              id: oldActivity.id,
              projectId: project.id,
              activityIndex: oldActivity.index,
              label: oldActivity.label,
              status: oldActivity.status === 'planifiée' ? 'planifiee' : 'realisee',
              beneficiaries: oldActivity.beneficiaries || [],
              result: oldActivity.result,
              startDate: parseDate(oldActivity.startDate),
              endDate: parseDate(oldActivity.endDate),
            },
          });
        }
        console.log(`    ✓ ${oldProject.activities.length} activités`);
      }
      
      // ÉTAPE 5: Migrer les matériaux du projet
      if (oldProject.materials && oldProject.materials.length > 0) {
        for (const oldMaterial of oldProject.materials) {
          await tx.material.create({
            data: {
              id: oldMaterial.id,
              projectId: project.id,
              reference: oldMaterial.reference,
              label: oldMaterial.label,
              quantity: oldMaterial.quantity,
              price: oldMaterial.price,
            },
          });
        }
        console.log(`    ✓ ${oldProject.materials.length} matériaux`);
      }
    }
    
    // ÉTAPE 6: Migrer les audit logs
    console.log('📋 Migration des audit logs...');
    for (const oldLog of data.auditLogs || []) {
      const userId = userIdMapping.get(oldLog.userId) || userIdMapping.values().next().value;
      const projectId = oldLog.projectId ? projectIdMapping.get(oldLog.projectId) : null;
      
      await tx.auditLog.create({
        data: {
          id: oldLog.id,
          timestamp: oldLog.timestamp ? parseDate(oldLog.timestamp) : new Date(),
          userId,
          userDisplayName: oldLog.userDisplayName,
          actionType: oldLog.actionType,
          projectId,
          projectLabel: oldLog.projectLabel,
          description: oldLog.description,
        },
      });
    }
    console.log(`  ✓ ${data.auditLogs?.length || 0} audit logs`);
    
    console.log('✅ Migration terminée avec succès!');
  });
}

// Script CLI pour exécuter la migration
export async function runMigration() {
  try {
    const fs = await import('fs');
    const path = await import('path');
    
    // Lire le fichier JSON exporté du localStorage
    const dataPath = path.join(__dirname, '../../data/localStorage-export.json');
    const rawData = fs.readFileSync(dataPath, 'utf-8');
    const data: LocalStorageData = JSON.parse(rawData);
    
    await migrateFromLocalStorage(data);
    
    console.log('🎉 Migration complétée!');
    process.exit(0);
  } catch (error) {
    console.error('❌ Erreur migration:', error);
    process.exit(1);
  }
}

// Exécuter si appelé directement
if (require.main === module) {
  runMigration();
}
```

## Routes API avec sécurité

### Routes d'authentification

**Fichier:** `[backend/src/routes/auth.ts](backend/src/routes/auth.ts)`

```typescript
import express from 'express';
import { AuthService } from '../services/authService';
import { authLimiter } from '../middleware/rateLimiting';
import { authenticateToken } from '../middleware/auth';

const router = express.Router();
const authService = new AuthService();

// POST /api/auth/login - Rate limited
router.post('/login', authLimiter, async (req, res, next) => {
  try {
    const { email, password } = req.body;
    
    if (!email || !password) {
      return res.status(400).json({ error: 'Email et mot de passe requis' });
    }
    
    const result = await authService.login(email, password);
    res.json(result);
  } catch (error: any) {
    res.status(401).json({ error: error.message });
  }
});

// POST /api/auth/refresh - Refresh access token
router.post('/refresh', async (req, res) => {
  try {
    const { refreshToken } = req.body;
    
    if (!refreshToken) {
      return res.status(400).json({ error: 'Refresh token requis' });
    }
    
    const result = await authService.refreshAccessToken(refreshToken);
    res.json(result);
  } catch (error: any) {
    res.status(401).json({ error: error.message });
  }
});

// POST /api/auth/logout - Blacklist tokens
router.post('/logout', authenticateToken, async (req, res) => {
  try {
    const { refreshToken } = req.body;
    
    await authService.logout(
      req.token!,
      refreshToken,
      req.user!.userId
    );
    
    res.json({ success: true });
  } catch (error: any) {
    res.status(500).json({ error: error.message });
  }
});

export default router;
```

### Routes des projets

**Fichier:** `[backend/src/routes/projects.ts](backend/src/routes/projects.ts)`

```typescript
import express from 'express';
import { ProjectService } from '../services/projectService';
import { authenticateToken } from '../middleware/auth';
import { requireProjectOwner } from '../middleware/authorization';
import { crudLimiter, exportLimiter } from '../middleware/rateLimiting';

const router = express.Router();
const projectService = new ProjectService();

// GET /api/projects - Récupérer les projets de l'utilisateur (ou tous si admin)
router.get('/', authenticateToken, async (req, res) => {
  try {
    const isAdmin = req.user!.profile === 'admin';
    const projects = await projectService.getUserProjects(req.user!.userId, isAdmin);
    
    res.json({ data: projects, total: projects.length });
  } catch (error: any) {
    res.status(500).json({ error: error.message });
  }
});

// POST /api/projects - Créer un projet (rate limited)
router.post('/', authenticateToken, crudLimiter, async (req, res) => {
  try {
    const project = await projectService.createProject(req.body, req.user!.userId);
    res.status(201).json(project);
  } catch (error: any) {
    res.status(400).json({ error: error.message });
  }
});

// PUT /api/projects/:id - Modifier un projet (ownership check)
router.put('/:id', authenticateToken, requireProjectOwner, crudLimiter, async (req, res) => {
  try {
    const isAdmin = req.user!.profile === 'admin';
    const project = await projectService.updateProject(
      req.params.id,
      req.body,
      req.user!.userId,
      isAdmin
    );
    res.json(project);
  } catch (error: any) {
    res.status(400).json({ error: error.message });
  }
});

// DELETE /api/projects/:id - Supprimer un projet (ownership check)
router.delete('/:id', authenticateToken, requireProjectOwner, async (req, res) => {
  try {
    const isAdmin = req.user!.profile === 'admin';
    await projectService.deleteProject(req.params.id, req.user!.userId, isAdmin);
    res.status(204).send();
  } catch (error: any) {
    res.status(400).json({ error: error.message });
  }
});

// GET /api/projects/:id/export - Exporter un projet (très rate limited)
router.get('/:id/export', authenticateToken, requireProjectOwner, exportLimiter, async (req, res) => {
  try {
    // TODO: Implémenter export PDF/Excel
    res.json({ message: 'Export en cours de développement' });
  } catch (error: any) {
    res.status(500).json({ error: error.message });
  }
});

export default router;
```

### Routes admin (avec protection RBAC)

**Fichier:** `[backend/src/routes/adminSettings.ts](backend/src/routes/adminSettings.ts)`

```typescript
import express from 'express';
import { authenticateToken } from '../middleware/auth';
import { requireAdmin } from '../middleware/authorization';
import { AdminSettingsService } from '../services/adminSettingsService';

const router = express.Router();
const adminSettingsService = new AdminSettingsService();

// GET /api/admin/settings - Accessible à tous
router.get('/settings', authenticateToken, async (req, res) => {
  try {
    const settings = await adminSettingsService.getSettings();
    res.json(settings);
  } catch (error: any) {
    res.status(500).json({ error: error.message });
  }
});

// PUT /api/admin/settings - Admin uniquement
router.put('/settings', authenticateToken, requireAdmin, async (req, res) => {
  try {
    const settings = await adminSettingsService.updateSettings(
      req.body,
      req.user!.userId
    );
    res.json(settings);
  } catch (error: any) {
    res.status(400).json({ error: error.message });
  }
});

export default router;
```

## Frontend - Adaptation

### Types TypeScript mis à jour

**Fichier:** `[src/types.ts](src/types.ts)` - Ajouts uniquement

```typescript
// Ajouter à la fin du fichier existant:

// Types pour les réponses API
export interface ApiResponse<T> {
  data: T;
  total?: number;
  message?: string;
}

export interface ApiError {
  error: string;
  details?: any;
}

// Types pour l'authentification
export interface AuthTokens {
  accessToken: string;
  refreshToken: string;
  user: {
    id: string;
    email: string;
    firstName: string;
    lastName: string;
    profile: 'admin' | 'user';
  };
}

// Types pour les projets (déjà définis, pas de changement nécessaire)
```

### Client API sécurisé avec intercepteurs

**Fichier:** `[src/services/apiClient.ts](src/services/apiClient.ts)` (NOUVEAU)

```typescript
import { AuthTokens, ApiError } from '../types';

class ApiClient {
  private baseURL: string;
  private accessToken: string | null = null;
  private refreshToken: string | null = null;
  
  constructor() {
    this.baseURL = import.meta.env.VITE_API_URL || 'http://localhost:5000/api';
    this.loadTokens();
  }
  
  private loadTokens() {
    this.accessToken = localStorage.getItem('accessToken');
    this.refreshToken = localStorage.getItem('refreshToken');
  }
  
  private saveTokens(tokens: AuthTokens) {
    this.accessToken = tokens.accessToken;
    this.refreshToken = tokens.refreshToken;
    localStorage.setItem('accessToken', tokens.accessToken);
    localStorage.setItem('refreshToken', tokens.refreshToken);
    localStorage.setItem('user', JSON.stringify(tokens.user));
  }
  
  private clearTokens() {
    this.accessToken = null;
    this.refreshToken = null;
    localStorage.removeItem('accessToken');
    localStorage.removeItem('refreshToken');
    localStorage.removeItem('user');
  }
  
  async request<T>(
    endpoint: string,
    options: RequestInit = {}
  ): Promise<T> {
    const headers: HeadersInit = {
      'Content-Type': 'application/json',
      ...options.headers,
    };
    
    if (this.accessToken) {
      headers['Authorization'] = `Bearer ${this.accessToken}`;
    }
    
    let response = await fetch(`${this.baseURL}${endpoint}`, {
      ...options,
      headers,
      credentials: 'include',
    });
    
    // Si 401, tenter refresh token
    if (response.status === 401 && this.refreshToken) {
      const refreshed = await this.refreshAccessToken();
      
      if (refreshed) {
        // Réessayer la requête avec le nouveau token
        headers['Authorization'] = `Bearer ${this.accessToken}`;
        response = await fetch(`${this.baseURL}${endpoint}`, {
          ...options,
          headers,
          credentials: 'include',
        });
      } else {
        // Refresh échoué, rediriger vers login
        this.clearTokens();
        window.location.href = '/login';
        throw new Error('Session expirée');
      }
    }
    
    if (!response.ok) {
      const error: ApiError = await response.json();
      throw new Error(error.error || 'Erreur API');
    }
    
    return await response.json();
  }
  
  private async refreshAccessToken(): Promise<boolean> {
    try {
      const response = await fetch(`${this.baseURL}/auth/refresh`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ refreshToken: this.refreshToken }),
      });
      
      if (response.ok) {
        const { accessToken } = await response.json();
        this.accessToken = accessToken;
        localStorage.setItem('accessToken', accessToken);
        return true;
      }
      
      return false;
    } catch {
      return false;
    }
  }
  
  // Méthodes pratiques
  async get<T>(endpoint: string): Promise<T> {
    return this.request<T>(endpoint, { method: 'GET' });
  }
  
  async post<T>(endpoint: string, data: any): Promise<T> {
    return this.request<T>(endpoint, {
      method: 'POST',
      body: JSON.stringify(data),
    });
  }
  
  async put<T>(endpoint: string, data: any): Promise<T> {
    return this.request<T>(endpoint, {
      method: 'PUT',
      body: JSON.stringify(data),
    });
  }
  
  async delete<T>(endpoint: string): Promise<T> {
    return this.request<T>(endpoint, { method: 'DELETE' });
  }
  
  async login(email: string, password: string): Promise<AuthTokens> {
    const tokens = await this.post<AuthTokens>('/auth/login', { email, password });
    this.saveTokens(tokens);
    return tokens;
  }
  
  async logout(): Promise<void> {
    try {
      await this.post('/auth/logout', { refreshToken: this.refreshToken });
    } finally {
      this.clearTokens();
      window.location.href = '/login';
    }
  }
}

export const apiClient = new ApiClient();
```

## Tests

### Tests de sécurité

**Fichier:** `[backend/src/tests/integration/security.test.ts](backend/src/tests/integration/security.test.ts)`

```typescript
import request from 'supertest';
import { app } from '../../index';

describe('Security Tests', () => {
  describe('JWT Blacklist', () => {
    test('token blacklisté doit être rejeté', async () => {
      // 1. Login
      const loginRes = await request(app)
        .post('/api/auth/login')
        .send({ email: 'test@example.com', password: 'password' });
      
      const { accessToken } = loginRes.body;
      
      // 2. Logout (blacklist token)
      await request(app)
        .post('/api/auth/logout')
        .set('Authorization', `Bearer ${accessToken}`)
        .send({ refreshToken: loginRes.body.refreshToken });
      
      // 3. Tenter d'utiliser le token blacklisté
      const res = await request(app)
        .get('/api/projects')
        .set('Authorization', `Bearer ${accessToken}`);
      
      expect(res.status).toBe(401);
      expect(res.body.error).toContain('révoqué');
    });
  });
  
  describe('RBAC Authorization', () => {
    test('user ne peut pas accéder aux routes admin', async () => {
      const userToken = 'user_token_here';
      
      const res = await request(app)
        .put('/api/admin/settings')
        .set('Authorization', `Bearer ${userToken}`)
        .send({ bilateralTypes: ['test'] });
      
      expect(res.status).toBe(403);
      expect(res.body.error).toContain('Admin uniquement');
    });
    
    test('user ne peut pas modifier le projet d\'un autre user', async () => {
      const userToken = 'user1_token';
      const otherUserProjectId = 'project_created_by_user2';
      
      const res = await request(app)
        .put(`/api/projects/${otherUserProjectId}`)
        .set('Authorization', `Bearer ${userToken}`)
        .send({ name: 'Hacked' });
      
      expect(res.status).toBe(403);
    });
    
    test('admin peut modifier n\'importe quel projet', async () => {
      const adminToken = 'admin_token';
      const anyProjectId = 'any_project_id';
      
      const res = await request(app)
        .put(`/api/projects/${anyProjectId}`)
        .set('Authorization', `Bearer ${adminToken}`)
        .send({ name: 'Updated by admin' });
      
      expect(res.status).toBe(200);
    });
  });
  
  describe('Rate Limiting', () => {
    test('5 tentatives login puis blocage 15min', async () => {
      for (let i = 0; i < 5; i++) {
        await request(app)
          .post('/api/auth/login')
          .send({ email: 'test@example.com', password: 'wrong' });
      }
      
      const res = await request(app)
        .post('/api/auth/login')
        .send({ email: 'test@example.com', password: 'wrong' });
      
      expect(res.status).toBe(429);
      expect(res.body.message).toContain('tentatives');
    });
  });
  
  describe('CORS', () => {
    test('origin non autorisée doit être rejetée', async () => {
      const res = await request(app)
        .get('/api/projects')
        .set('Origin', 'https://malicious-site.com');
      
      expect(res.status).toBe(403);
    });
  });
});
```

## Installation et démarrage

### Package.json backend

**Fichier:** `[backend/package.json](backend/package.json)`

```json
{
  "name": "backend",
  "version": "1.0.0",
  "scripts": {
    "dev": "tsx watch src/index.ts",
    "build": "tsc",
    "start": "node dist/index.js",
    "migrate": "prisma migrate dev",
    "migrate:prod": "prisma migrate deploy",
    "migrate:data": "tsx src/utils/migrationScript.ts",
    "test": "jest",
    "test:watch": "jest --watch"
  },
  "dependencies": {
    "express": "^4.18.2",
    "@prisma/client": "^5.0.0",
    "jsonwebtoken": "^9.0.0",
    "bcrypt": "^5.1.0",
    "zod": "^3.21.4",
    "express-rate-limit": "^6.7.0",
    "rate-limit-redis": "^3.0.1",
    "redis": "^4.6.0",
    "helmet": "^6.1.5",
    "cors": "^2.8.5",
    "uuid": "^9.0.0",
    "dotenv": "^16.3.1"
  },
  "devDependencies": {
    "prisma": "^5.0.0",
    "typescript": "^5.1.0",
    "tsx": "^3.12.0",
    "@types/express": "^4.17.17",
    "@types/jsonwebtoken": "^9.0.2",
    "@types/bcrypt": "^5.0.0",
    "@types/cors": "^2.8.13",
    "@types/uuid": "^9.0.2",
    "jest": "^29.5.0",
    "supertest": "^6.3.3",
    "@types/jest": "^29.5.2",
    "@types/supertest": "^2.0.12"
  }
}
```

### Configuration MySQL (my.cnf)

```ini
[mysqld]
default-time-zone = '+00:00'
system_time_zone = 'UTC'
character-set-server = utf8mb4
collation-server = utf8mb4_unicode_ci
max_connections = 200
```

## Ordre d'implémentation

1. **Setup environnement** (Jour 1)
   - Créer structure backend
   - Installer dépendances
   - Configurer variables d'environnement

2. **Base de données** (Jour 2-3)
   - Créer schema.prisma complet
   - Générer migrations
   - Ajouter contraintes SQL
   - Tester connexion MySQL

3. **Backend Core** (Jour 4-6)
   - Config (env, database, cors, security)
   - Middleware (auth, authorization, rate limiting, error handling)
   - Services (tous les services métier)
   - Schémas Zod validation

4. **Routes API** (Jour 7-8)
   - Routes auth
   - Routes projects, activities, materials
   - Routes admin
   - Routes audit logs

5. **Migration données** (Jour 9)
   - Script de migration complet
   - Tests de migration
   - Export localStorage existant

6. **Frontend** (Jour 10-11)
   - Client API avec intercepteurs
   - Adapter composants pour utiliser API
   - Gestion erreurs et loading states

7. **Tests** (Jour 12-14)
   - Tests unitaires services
   - Tests intégration API
   - Tests sécurité
   - Tests E2E

8. **Déploiement** (Jour 15)
   - Configuration production
   - Migration base de données
   - Tests production

## Points critiques de sécurité

1. Variables d'environnement validées au démarrage (crash si invalides)
2. JWT_SECRET minimum 256 bits avec validation
3. Système de refresh tokens avec rotation
4. RBAC complet (requireAdmin, requireProjectOwner)
5. Rate limiting distribué avec Redis
6. CORS avec whitelist stricte multi-origin
7. Toutes les dates en UTC avec validation
8. Transactions Prisma pour intégrité
9. Audit automatique de toutes les actions
10. Blacklist JWT avec hashing SHA-256
