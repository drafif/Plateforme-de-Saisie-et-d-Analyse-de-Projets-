---
name: Implémentation Migration MySQL
overview: Plan d'implémentation étape par étape de la migration localStorage vers MySQL/API REST avec toutes les corrections critiques de sécurité intégrées
todos:
  - id: phase1-setup
    content: "Phase 1: Setup environnement sécurisé avec variables obligatoires et structure backend"
    status: pending
  - id: phase2-database
    content: "Phase 2: Créer schéma MySQL UTC avec contraintes métier et index de performance"
    status: pending
  - id: phase3-security
    content: "Phase 3: Implémenter JWT blacklist, rate limiting et middleware de sécurité"
    status: pending
  - id: phase4-validation
    content: "Phase 4: Créer schémas Zod validation et services métier avec transactions"
    status: pending
  - id: phase5-endpoints
    content: "Phase 5: Développer routes API avec authentification et rate limiting"
    status: pending
  - id: phase6-migration
    content: "Phase 6: Script de migration données sécurisé avec conversion UTC"
    status: pending
  - id: phase7-frontend
    content: "Phase 7: Adapter frontend avec types corrigés et client API sécurisé"
    status: pending
  - id: phase8-tests
    content: "Phase 8: Tests complets sécurité, performance et intégration"
    status: pending
isProject: false
---

# Plan d'Implémentation Migration MySQL API

## Flux d'Implémentation

```mermaid
graph TB
    subgraph phase1 [Phase 1: Préparation]
        A[Setup Environnement] --> B[Structure Backend]
        B --> C[Configuration Sécurité]
    end
    
    subgraph phase2 [Phase 2: Base de Données]
        D[Schéma MySQL UTC] --> E[Prisma Schema]
        E --> F[Index Performance]
    end
    
    subgraph phase3 [Phase 3: Backend Core]
        G[JWT Blacklist] --> H[Middleware Sécurité]
        H --> I[Services Métier]
        I --> J[Validation Zod]
    end
    
    subgraph phase4 [Phase 4: API Endpoints]
        K[Routes Auth] --> L[Routes CRUD]
        L --> M[Rate Limiting]
        M --> N[Audit System]
    end
    
    subgraph phase5 [Phase 5: Migration]
        O[Script Migration] --> P[Tests Migration]
        P --> Q[Validation Données]
    end
    
    subgraph phase6 [Phase 6: Frontend]
        R[Types Corrigés] --> S[API Client]
        S --> T[Hooks React]
        T --> U[Composants]
    end
    
    subgraph phase7 [Phase 7: Tests]
        V[Tests Intégration] --> W[Tests Sécurité]
        W --> X[Tests Performance]
    end
    
    phase1 --> phase2
    phase2 --> phase3
    phase3 --> phase4
    phase4 --> phase5
    phase5 --> phase6
    phase6 --> phase7
```



## Phase 1: Préparation et Configuration (Jour 1)

### 1.1 Setup Environnement Sécurisé

**Créer structure backend complète**

```bash
mkdir -p backend/src/{config,models,routes,middleware,services,schemas,utils,tests/{unit,integration}}
mkdir -p backend/prisma/{migrations}
```

**Variables environnement critiques** (`[backend/.env.example](backend/.env.example)`)

```bash
# OBLIGATOIRES EN PRODUCTION
NODE_ENV=production
TZ=UTC
JWT_SECRET=generate_256_bit_secret_here
FRONTEND_URL=https://your-frontend-domain.com
DATABASE_URL=mysql://user:password@host:3306/database
REDIS_URL=redis://localhost:6379

# Configuration MySQL UTC
MYSQL_TIMEZONE=+00:00
```

**Package.json backend** (`[backend/package.json](backend/package.json)`)

```json
{
  "dependencies": {
    "express": "^4.18.2",
    "@prisma/client": "^5.0.0",
    "prisma": "^5.0.0",
    "jsonwebtoken": "^9.0.0",
    "bcrypt": "^5.1.0",
    "zod": "^3.21.4",
    "express-rate-limit": "^6.7.0",
    "helmet": "^6.1.5",
    "cors": "^2.8.5",
    "uuid": "^9.0.0"
  }
}
```

### 1.2 Configuration CORS Production (`[backend/src/config/cors.ts](backend/src/config/cors.ts)`)

```typescript
export const corsConfig = {
  origin: (() => {
    if (process.env.NODE_ENV === 'production') {
      if (!process.env.FRONTEND_URL) {
        throw new Error('FRONTEND_URL obligatoire en production');
      }
      return process.env.FRONTEND_URL;
    }
    return process.env.FRONTEND_URL || 'http://localhost:3000';
  })(),
  credentials: true,
  methods: ['GET', 'POST', 'PUT', 'DELETE', 'PATCH']
};
```

### 1.3 Configuration Timezone UTC (`[backend/src/config/database.ts](backend/src/config/database.ts)`)

```typescript
// Forcer UTC avant toute opération
process.env.TZ = 'UTC';

export const timezoneConfig = {
  TZ: 'UTC',
  mysqlTimezone: '+00:00'
};
```

## Phase 2: Schéma Base de Données (Jour 2)

### 2.1 Schéma Prisma Corrigé (`[backend/prisma/schema.prisma](backend/prisma/schema.prisma)`)

```prisma
generator client {
  provider = "prisma-client-js"
}

datasource db {
  provider = "mysql"
  url      = env("DATABASE_URL")
}

model User {
  id           String   @id @default(uuid())
  lastName     String   @map("last_name")
  firstName    String   @map("first_name")
  email        String   @unique
  passwordHash String   @map("password_hash")
  active       Boolean  @default(true)
  createdAt    DateTime @default(now()) @map("created_at")
  updatedAt    DateTime @updatedAt @map("updated_at")
  
  projects     Project[]
  auditLogs    AuditLog[]
  jwtBlacklist JwtBlacklist[]
  
  @@map("users")
}

model Project {
  id              String      @id @default(uuid())
  type            ProjectType
  name            String      @db.VarChar(500)
  startDate       DateTime    @map("start_date")
  endDate         DateTime    @map("end_date")
  budgetTND       Decimal?    @map("budget_tnd") @db.Decimal(15,2)
  currencySymbol  String?     @map("currency_symbol") @db.VarChar(10)
  createdBy       String      @map("created_by")
  createdAt       DateTime    @default(now()) @map("created_at")
  updatedAt       DateTime    @updatedAt @map("updated_at")
  
  user            User        @relation(fields: [createdBy], references: [id])
  activities      Activity[]
  materials       Material[]
  
  @@map("projects")
  @@index([createdBy], map: "idx_projects_created_by")
  @@index([type, startDate, endDate], map: "idx_projects_type_dates")
}

enum ProjectType {
  bilateral
  multilateral
}
```

### 2.2 Script Création Tables avec Contraintes

**Exécuter SQL avec contraintes critiques**

```sql
-- Contraintes email format
ALTER TABLE users ADD CONSTRAINT chk_email_format 
  CHECK (email REGEXP '^[^@]+@[^@]+\\.[^@]+$');

-- Contraintes currency format  
ALTER TABLE projects ADD CONSTRAINT chk_currency_format 
  CHECK (currency_symbol IS NULL OR currency_symbol REGEXP '^[A-Z]{3}$');

-- Contrainte budget multilateral
ALTER TABLE projects ADD CONSTRAINT chk_multilateral_budget 
  CHECK (type != 'multilateral' OR budget_tnd IS NOT NULL);
```

### 2.3 Table JWT Blacklist

```sql
CREATE TABLE jwt_blacklist (
  token_id VARCHAR(36) PRIMARY KEY,
  user_id VARCHAR(36) NOT NULL,
  token_hash VARCHAR(64) NOT NULL,
  expires_at TIMESTAMP NOT NULL,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  FOREIGN KEY (user_id) REFERENCES users(id),
  INDEX idx_blacklist_token_hash (token_hash),
  INDEX idx_blacklist_expires (expires_at)
);
```

## Phase 3: Backend Core - Sécurité (Jour 3-4)

### 3.1 JWT Blacklist Service (`[backend/src/services/jwtBlacklistService.ts](backend/src/services/jwtBlacklistService.ts)`)

```typescript
import crypto from 'crypto';
import { prisma } from '../config/database';

export class JWTBlacklistService {
  async blacklistToken(tokenId: string, userId: string, token: string) {
    const tokenHash = crypto.createHash('sha256').update(token).digest('hex');
    const expiresAt = new Date(Date.now() + 7 * 24 * 60 * 60 * 1000);
    
    await prisma.jwtBlacklist.create({
      data: { tokenId, userId, tokenHash, expiresAt }
    });
  }

  async isTokenBlacklisted(token: string): Promise<boolean> {
    const tokenHash = crypto.createHash('sha256').update(token).digest('hex');
    const blacklisted = await prisma.jwtBlacklist.findFirst({
      where: { tokenHash, expiresAt: { gt: new Date() } }
    });
    return !!blacklisted;
  }
}
```

### 3.2 Rate Limiting Complet (`[backend/src/middleware/rateLimiting.ts](backend/src/middleware/rateLimiting.ts)`)

```typescript
import rateLimit from 'express-rate-limit';

export const authLimiter = rateLimit({
  windowMs: 15 * 60 * 1000, // 15 min
  max: 5, // 5 tentatives
  message: 'Trop de tentatives de connexion'
});

export const crudLimiter = rateLimit({
  windowMs: 1 * 60 * 1000, // 1 min
  max: 30, // 30 créations/modifs
  message: 'Trop de créations/modifications'
});

export const exportLimiter = rateLimit({
  windowMs: 5 * 60 * 1000, // 5 min
  max: 3, // 3 exports
  message: 'Limite d\'exports atteinte'
});
```

### 3.3 Middleware Auth avec Blacklist (`[backend/src/middleware/auth.ts](backend/src/middleware/auth.ts)`)

```typescript
import jwt from 'jsonwebtoken';
import { JWTBlacklistService } from '../services/jwtBlacklistService';

const blacklistService = new JWTBlacklistService();

export const authenticateToken = async (req: Request, res: Response, next: NextFunction) => {
  const token = req.headers.authorization?.replace('Bearer ', '');
  
  if (!token) {
    return res.status(401).json({ error: 'Token manquant' });
  }
  
  // Vérifier blacklist
  if (await blacklistService.isTokenBlacklisted(token)) {
    return res.status(401).json({ error: 'Token révoqué' });
  }
  
  // Vérifier validité JWT
  try {
    const decoded = jwt.verify(token, process.env.JWT_SECRET!);
    req.user = decoded;
    next();
  } catch (error) {
    return res.status(401).json({ error: 'Token invalide' });
  }
};
```

## Phase 4: Validation et Services Métier (Jour 5-6)

### 4.1 Schémas Validation Zod (`[backend/src/schemas/projectSchemas.ts](backend/src/schemas/projectSchemas.ts)`)

```typescript
import { z } from 'zod';

export const CreateProjectSchema = z.object({
  type: z.enum(['bilateral', 'multilateral']),
  name: z.string().min(1).max(500),
  startDate: z.string().datetime(),
  endDate: z.string().datetime(),
  budgetTND: z.number().positive().optional()
}).refine(data => {
  return data.type !== 'multilateral' || data.budgetTND !== undefined;
}, {
  message: "Budget TND obligatoire pour projets multilatéraux"
});
```

### 4.2 Service Projets avec Transactions (`[backend/src/services/projectService.ts](backend/src/services/projectService.ts)`)

```typescript
import { prisma } from '../config/database';

export class ProjectService {
  async createProject(data: CreateProjectDto, userId: string) {
    return await prisma.$transaction(async (tx) => {
      // Validation métier
      const validated = CreateProjectSchema.parse(data);
      
      // Création projet
      const project = await tx.project.create({
        data: {
          ...validated,
          startDate: new Date(validated.startDate),
          endDate: new Date(validated.endDate),
          createdBy: userId
        }
      });
      
      // Audit automatique
      await tx.auditLog.create({
        data: {
          userId,
          actionType: 'creation',
          projectId: project.id,
          description: `Projet créé: ${project.name}`
        }
      });
      
      return project;
    });
  }
}
```

## Phase 5: API Endpoints (Jour 7-8)

### 5.1 Routes Authentification (`[backend/src/routes/auth.ts](backend/src/routes/auth.ts)`)

```typescript
import express from 'express';
import { authLimiter } from '../middleware/rateLimiting';

const router = express.Router();

router.post('/login', authLimiter, async (req, res) => {
  // Logique authentification avec JWT
});

router.post('/logout', authenticateToken, async (req, res) => {
  // Blacklist du token
  await blacklistService.blacklistToken(
    req.user.jti,
    req.user.id,
    req.token
  );
  res.json({ success: true });
});
```

### 5.2 Routes Projets avec Rate Limiting (`[backend/src/routes/projects.ts](backend/src/routes/projects.ts)`)

```typescript
router.post('/', authenticateToken, crudLimiter, async (req, res) => {
  // Création projet avec validation
});

router.get('/:id/export', authenticateToken, exportLimiter, async (req, res) => {
  // Export avec limite stricte
});
```

## Phase 6: Migration Données Sécurisée (Jour 9-10)

### 6.1 Script Migration UTC (`[backend/src/utils/migrationScript.ts](backend/src/utils/migrationScript.ts)`)

```typescript
// Forcer UTC avant migration
process.env.TZ = 'UTC';

const parseProjectDate = (dateStr: string): Date => {
  const date = new Date(dateStr + 'T00:00:00.000Z');
  if (isNaN(date.getTime())) {
    throw new Error(`Date invalide: ${dateStr}`);
  }
  return date;
};

export async function migrateLocalStorageData(jsonData: any) {
  await prisma.$transaction(async (tx) => {
    // Migration avec conversion UTC une seule fois
    for (const project of jsonData.projects) {
      const validated = ProjectMigrationSchema.parse(project);
      await tx.project.create({
        data: {
          ...validated,
          startDate: parseProjectDate(validated.startDate),
          endDate: parseProjectDate(validated.endDate)
        }
      });
    }
  });
}
```

### 6.2 Tests Migration (`[backend/src/tests/migration.test.ts](backend/src/tests/migration.test.ts)`)

```typescript
describe('Migration UTC Tests', () => {
  beforeAll(() => {
    process.env.TZ = 'UTC';
  });

  test('timezone consistency', async () => {
    const project = { startDate: '2025-01-15', endDate: '2025-12-31' };
    const migrated = await migrateProject(project);
    expect(migrated.startDate.getTimezoneOffset()).toBe(0);
  });
});
```

## Phase 7: Frontend Adaptation (Jour 11-12)

### 7.1 Types Corrigés (`[src/types.ts](src/types.ts)`)

```typescript
// Mise à jour des interfaces existantes
interface ProjectMultilateral extends ProjectBase {
  type: 'multilateral';
  budgetTND: number; // OBLIGATOIRE
}

interface ApiResponse<T> {
  data: T;
  success: boolean;
  message?: string;
}
```

### 7.2 Client API Sécurisé (`[src/services/apiClient.ts](src/services/apiClient.ts)`)

```typescript
export class ApiClient {
  async request<T>(endpoint: string, options: RequestInit = {}): Promise<T> {
    // Intercepteur JWT avec refresh automatique
    if (response.status === 401) {
      await this.refreshToken();
      return this.request(endpoint, options);
    }
  }
}
```

### 7.3 Hooks React Query (`[src/hooks/useProjects.ts](src/hooks/useProjects.ts)`)

```typescript
export function useCreateProject() {
  return useMutation({
    mutationFn: async (data: CreateProjectDto) => {
      const validated = ProjectCreateSchema.parse(data);
      return apiClient.post('/projects', validated);
    }
  });
}
```

## Phase 8: Tests et Validation (Jour 13-14)

### 8.1 Tests Sécurité

- Tests CORS production
- Tests JWT blacklist
- Tests rate limiting
- Tests contraintes DB

### 8.2 Tests Performance

- Vérification index FK
- Benchmarks vs localStorage
- Tests charge endpoints

### 8.3 Tests Intégration

- Workflow complet auth → CRUD → export
- Migration données réelles
- Validation timezone UTC

## Configuration Critique Finale

**MySQL Configuration**

```sql
-- my.cnf
default-time-zone = '+00:00'
system_time_zone = 'UTC'
```

**Variables Environnement Production**

```bash
TZ=UTC
JWT_SECRET=[256-bit-generated]
FRONTEND_URL=https://production-url.com
DATABASE_URL=mysql://prod-connection
```

Cette implémentation garantit la sécurité complète avec toutes les corrections critiques d'audit intégrées.