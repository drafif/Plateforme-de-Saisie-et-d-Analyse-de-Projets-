import { ClientExportAuditSchema, ListAuditLogsQuerySchema } from '../../schemas/auditLogSchemas';

describe('ClientExportAuditSchema', () => {
  test('accepte un export global sans projet', () => {
    const parsed = ClientExportAuditSchema.parse({
      projectId: null,
      projectLabel: null,
      description: 'Export PDF rapide de la base interactive (1 projet(s), période : 2025).',
    });
    expect(parsed.projectId).toBeNull();
  });

  test('accepte un export lié à un projet', () => {
    const parsed = ClientExportAuditSchema.parse({
      projectId: '550e8400-e29b-41d4-a716-446655440000',
      projectLabel: 'BIL',
      description: 'Export PDF de la fiche projet « BIL ».',
    });
    expect(parsed.projectLabel).toBe('BIL');
  });

  test('rejette une description vide', () => {
    expect(() =>
      ClientExportAuditSchema.parse({
        projectId: null,
        projectLabel: null,
        description: '',
      })
    ).toThrow();
  });
});

describe('ListAuditLogsQuerySchema', () => {
  test('applique les valeurs par défaut et ignore les paramètres vides', () => {
    expect(ListAuditLogsQuerySchema.parse({ search: '', actionType: '', from: '' })).toEqual({
      page: 1,
      pageSize: 25,
      sortBy: 'timestamp',
      sortOrder: 'desc',
    });
  });

  test.each([
    { page: '0' },
    { page: 'abc' },
    { pageSize: '101' },
    { actionType: 'inconnu' },
    { projectId: 'pas-un-uuid' },
    { from: '01/02/2026' },
    { sortBy: 'userId' },
    { sortOrder: 'random' },
    { search: ['a', 'b'] },
    { search: 'x'.repeat(201) },
  ])('rejette %p', (params) => {
    expect(ListAuditLogsQuerySchema.safeParse(params).success).toBe(false);
  });
});
