import request from 'supertest';
import { createApp } from '../../createApp';
import { connectDatabase, disconnectDatabase } from '../../config/database';
import { connectRedis, disconnectRedis } from '../../config/redis';
import {
  ISO_END,
  ISO_MID,
  ISO_START,
  bilateralProjectPayload,
  cleanupIntegrationData,
  loginIntegrationAdmin,
  seedIntegrationSettings,
  upsertIntegrationAdmin,
} from '../helpers/integrationFixtures';

let app: ReturnType<typeof createApp>;
let accessToken: string;
let refreshToken: string;

beforeAll(async () => {
  await connectDatabase();
  await connectRedis();
  app = createApp();
  await cleanupIntegrationData();
  const admin = await upsertIntegrationAdmin();
  await seedIntegrationSettings(admin.id);
  const session = await loginIntegrationAdmin(app);
  accessToken = session.accessToken;
  refreshToken = session.refreshToken;
});

afterAll(async () => {
  await cleanupIntegrationData();
  await disconnectRedis();
  await disconnectDatabase();
});

function authHeader() {
  return { Authorization: `Bearer ${accessToken}` };
}

describe('API Integration', () => {
  describe('Auth', () => {
    test('GET /api/me retourne le profil connecté', async () => {
      const res = await request(app).get('/api/me').set(authHeader());
      expect(res.status).toBe(200);
      expect(res.body.user.email).toBe('integration-admin@test.local');
      expect(res.body.user.profile).toBe('admin');
    });

    test('POST /api/auth/refresh rotate les tokens', async () => {
      const res = await request(app)
        .post('/api/auth/refresh')
        .send({ refreshToken });

      expect(res.status).toBe(200);
      expect(res.body.accessToken).toBeTruthy();
      expect(res.body.refreshToken).toBeTruthy();
      expect(res.body.refreshToken).not.toBe(refreshToken);

      accessToken = res.body.accessToken;
      refreshToken = res.body.refreshToken;
    });
  });

  describe('Workflow projet bilatéral', () => {
    let projectId: string;
    let activityId: string;
    let materialId: string;

    test('POST /api/projects crée un projet', async () => {
      const res = await request(app)
        .post('/api/projects')
        .set(authHeader())
        .send(bilateralProjectPayload());

      expect(res.status).toBe(201);
      expect(res.body.id).toBeTruthy();
      expect(res.body.displayCode).toMatch(/^BILL-\d+$/);
      expect(res.body.name).toBe('Projet intégration API');
      projectId = res.body.id;
    });

    test('GET /api/projects liste le projet créé', async () => {
      const res = await request(app).get('/api/projects').set(authHeader());
      expect(res.status).toBe(200);
      expect(res.body.total).toBeGreaterThanOrEqual(1);
      expect(res.body.data.some((p: { id: string }) => p.id === projectId)).toBe(true);
    });

    test('GET /api/projects/:id retourne le détail', async () => {
      const res = await request(app)
        .get(`/api/projects/${projectId}`)
        .set(authHeader());
      expect(res.status).toBe(200);
      expect(res.body.acronym).toBe('INT-API');
    });

    test('PUT /api/projects/:id met à jour le projet', async () => {
      const res = await request(app)
        .put(`/api/projects/${projectId}`)
        .set(authHeader())
        .send({
          type: 'bilateral',
          name: 'Projet intégration API (modifié)',
        });

      expect(res.status).toBe(200);
      expect(res.body.name).toBe('Projet intégration API (modifié)');
    });

    test('PUT /api/projects/:id journalise le détail de la modification', async () => {
      const res = await request(app).get('/api/audit-logs').set(authHeader());
      expect(res.status).toBe(200);
      const entry = res.body.data.find(
        (log: { actionType: string; projectId: string; description: string }) =>
          log.actionType === 'modification' &&
          log.projectId === projectId &&
          log.description.startsWith('Modification du projet')
      );
      expect(entry).toBeTruthy();
      expect(entry.projectLabel).toBe('INT-API');
      expect(entry.description).toContain('Modification du projet « INT-API »');
      expect(entry.description).toContain('nom (Projet intégration API → Projet intégration API (modifié))');
    });

    test('POST /api/audit-logs/export-events journalise un export PDF fiche projet', async () => {
      const exportRes = await request(app)
        .post('/api/audit-logs/export-events')
        .set(authHeader())
        .send({
          projectId,
          projectLabel: 'INT-API',
          description: 'Export PDF de la fiche projet « INT-API ».',
        });
      expect(exportRes.status).toBe(201);

      const res = await request(app).get('/api/audit-logs').set(authHeader());
      const entry = res.body.data.find(
        (log: { actionType: string; projectId: string; description: string }) =>
          log.actionType === 'exportation' &&
          log.projectId === projectId &&
          log.description.includes('Export PDF de la fiche projet')
      );
      expect(entry).toBeTruthy();
      expect(entry.projectLabel).toBe('INT-API');
    });

    test('POST /api/audit-logs/export-events journalise un export PDF listing', async () => {
      await request(app)
        .post('/api/audit-logs/export-events')
        .set(authHeader())
        .send({
          projectId: null,
          projectLabel: null,
          description: 'Export PDF rapide de la base interactive (3 projet(s), période : 2025).',
        })
        .expect(201);

      const res = await request(app).get('/api/audit-logs').set(authHeader());
      expect(
        res.body.data.some(
          (log: { actionType: string; description: string }) =>
            log.actionType === 'exportation' &&
            log.description.includes('Export PDF rapide de la base interactive')
        )
      ).toBe(true);
    });

    test('POST /api/projects/:id/activities crée une activité', async () => {
      const res = await request(app)
        .post(`/api/projects/${projectId}/activities`)
        .set(authHeader())
        .send({
          label: 'Atelier de formation',
          status: 'planifiee',
          beneficiaries: [{ label: 'Enseignants', count: 25 }],
          result: '25 enseignants formés',
          startDate: ISO_START,
          endDate: ISO_MID,
        });

      expect(res.status).toBe(201);
      expect(res.body.activityIndex).toBe(1);
      activityId = res.body.id;
    });

    test('GET /api/projects/:id/activities liste les activités', async () => {
      const res = await request(app)
        .get(`/api/projects/${projectId}/activities`)
        .set(authHeader());

      expect(res.status).toBe(200);
      expect(res.body.total).toBe(1);
      expect(res.body.data[0].id).toBe(activityId);
    });

    test('PUT /api/projects/:id/activities/:activityId met à jour', async () => {
      const res = await request(app)
        .put(`/api/projects/${projectId}/activities/${activityId}`)
        .set(authHeader())
        .send({
          label: 'Atelier de formation (v2)',
          status: 'realisee',
          beneficiaries: [{ label: 'Enseignants', count: 30 }],
          result: '30 enseignants formés',
          startDate: ISO_START,
          endDate: ISO_END,
        });

      expect(res.status).toBe(200);
      expect(res.body.status).toBe('realisee');
      expect(res.body.label).toContain('v2');
    });

    test('POST /api/projects/:id/materials crée un matériel', async () => {
      const res = await request(app)
        .post(`/api/projects/${projectId}/materials`)
        .set(authHeader())
        .send({
          reference: 'MAT-001',
          label: 'Ordinateurs portables',
          quantity: 10,
          price: 2500,
          beneficiary: 'Autre',
        });

      expect(res.status).toBe(201);
      materialId = res.body.id;
    });

    test('PUT /api/projects/:id/materials/:materialId met à jour', async () => {
      const res = await request(app)
        .put(`/api/projects/${projectId}/materials/${materialId}`)
        .set(authHeader())
        .send({
          reference: 'MAT-001',
          label: 'Ordinateurs portables (v2)',
          quantity: 12,
          price: 2400,
        });

      expect(res.status).toBe(200);
      expect(res.body.quantity).toBe(12);
    });

    test('DELETE /api/projects/:id/materials/:materialId supprime', async () => {
      await request(app)
        .delete(`/api/projects/${projectId}/materials/${materialId}`)
        .set(authHeader())
        .expect(204);
    });

    test('DELETE /api/projects/:id/activities/:activityId supprime', async () => {
      await request(app)
        .delete(`/api/projects/${projectId}/activities/${activityId}`)
        .set(authHeader())
        .expect(204);
    });

    test('DELETE /api/projects/:id supprime le projet', async () => {
      await request(app)
        .delete(`/api/projects/${projectId}`)
        .set(authHeader())
        .expect(204);

      const getRes = await request(app)
        .get(`/api/projects/${projectId}`)
        .set(authHeader());
      expect(getRes.status).toBe(404);
    });
  });

  describe('Localisation d’un projet multilatéral', () => {
    const locations = [
      { governorate: 'Sousse', delegation: 'Akouda', municipality: "Municipalité d'Akouda" },
      { governorate: 'Sfax', delegation: 'Thyna', municipality: 'Municipalité de Thyna' },
    ];
    let projectId = '';

    afterAll(async () => {
      if (projectId) await request(app).delete(`/api/projects/${projectId}`).set(authHeader());
    });

    test('enregistre plusieurs municipalités et ignore un taux saisi', async () => {
      const settings = await request(app).get('/api/admin/settings').set(authHeader());
      const pick = (field: string, fallback: string) => settings.body[field]?.[0] ?? fallback;

      const res = await request(app)
        .post('/api/projects')
        .set(authHeader())
        .send({
          type: 'multilateral',
          name: 'Projet localisé intégration',
          startDate: '2025-01-01T00:00:00.000Z',
          endDate: '2025-12-31T00:00:00.000Z',
          budgetTND: 1000,
          localizationType: 'local',
          locations,
          implementationPartner: pick('implementationPartners', 'ONU'),
          financialPartner: pick('financialPartners', 'Banque'),
          projectManager: pick('projectManagers', 'Chef'),
          contactName: pick('contactNames', 'Contact'),
          responsibleDepartment: pick('responsibleDepartments', 'Direction'),
          email: pick('multilateralEmails', 'projet@example.com'),
          projectType: 'Programme',
          targetGroups: ['Jeunes'],
          summary: 'Résumé suffisamment long',
          objective: 'Objectif suffisamment long',
          results: [],
          completionPercentage: 65,
        });

      expect(res.status).toBe(201);
      projectId = res.body.id;
      expect(res.body.locations).toEqual(locations);
      expect(res.body).toMatchObject({ ...locations[0], completionPercentage: null });
    });

    test('refuse de vider les municipalités d’un projet localisé', async () => {
      const res = await request(app)
        .put(`/api/projects/${projectId}`)
        .set(authHeader())
        .send({ type: 'multilateral', locations: [] });
      expect(res.status).toBe(400);
    });

    test('vide les municipalités au passage en national', async () => {
      const res = await request(app)
        .put(`/api/projects/${projectId}`)
        .set(authHeader())
        .send({ type: 'multilateral', localizationType: 'national' });
      expect(res.status).toBe(200);
      expect(res.body).toMatchObject({ locations: [], governorate: null });
    });
  });

  describe('Administration & audit', () => {
    test('GET/PUT /api/admin/settings', async () => {
      const getRes = await request(app).get('/api/admin/settings').set(authHeader());
      expect(getRes.status).toBe(200);
      expect(Array.isArray(getRes.body.bilateralTypes)).toBe(true);

      const putRes = await request(app)
        .put('/api/admin/settings')
        .set(authHeader())
        .send({
          bilateralTypes: ['Type intégration'],
          bilateralDomains: ['Domaine intégration'],
          multilateralTypes: ['Programme intégration'],
          multilateralTargetGroups: ['Groupe intégration'],
          budgetCurrencies: ['EUR'],
          dashboardVisibility: getRes.body.dashboardVisibility,
        });

      expect(putRes.status).toBe(200);
      expect(putRes.body.bilateralTypes).toContain('Type intégration');
    });

    test('GET /api/admin/settings/check-usage — valeur non utilisée', async () => {
      const res = await request(app)
        .get('/api/admin/settings/check-usage')
        .query({ field: 'bilateralTypes', value: 'TypeInexistant_XYZ_999' })
        .set(authHeader());
      expect(res.status).toBe(200);
      expect(res.body.count).toBe(0);
    });

    test('GET /api/admin/settings/check-usage — champ invalide retourne 400', async () => {
      const res = await request(app)
        .get('/api/admin/settings/check-usage')
        .query({ field: 'champInconnu', value: 'test' })
        .set(authHeader());
      expect(res.status).toBe(400);
    });

    test('GET /api/admin/settings/check-usage — valeur vide retourne 400', async () => {
      const res = await request(app)
        .get('/api/admin/settings/check-usage')
        .query({ field: 'bilateralTypes', value: '' })
        .set(authHeader());
      expect(res.status).toBe(400);
    });

    test('GET /api/audit-logs contient des entrées', async () => {
      const res = await request(app).get('/api/audit-logs').set(authHeader());
      expect(res.status).toBe(200);
      expect(res.body.total).toBeGreaterThan(0);
      expect(Array.isArray(res.body.data)).toBe(true);
    });

    test('GET /api/audit-logs pagine et borne le nombre de lignes', async () => {
      const res = await request(app)
        .get('/api/audit-logs')
        .query({ page: 1, pageSize: 1 })
        .set(authHeader());
      expect(res.status).toBe(200);
      expect(res.body.data).toHaveLength(1);
      expect(res.body).toMatchObject({ page: 1, pageSize: 1 });
    });

    test('GET /api/audit-logs — pagination invalide retourne 400', async () => {
      const res = await request(app)
        .get('/api/audit-logs')
        .query({ pageSize: 1000 })
        .set(authHeader());
      expect(res.status).toBe(400);
    });
  });
});
