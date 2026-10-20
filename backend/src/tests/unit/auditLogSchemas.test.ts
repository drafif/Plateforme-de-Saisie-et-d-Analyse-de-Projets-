import { ClientExportAuditSchema } from '../../schemas/auditLogSchemas';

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
