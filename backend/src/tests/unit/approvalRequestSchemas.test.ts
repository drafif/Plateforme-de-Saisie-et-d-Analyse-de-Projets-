import { ListRequestsQuerySchema } from '../../schemas/approvalRequestSchemas';

describe('ListRequestsQuerySchema', () => {
  test.each(['PENDING', 'APPROVED', 'REJECTED'])('accepte le statut %s', (status) => {
    expect(ListRequestsQuerySchema.parse({ status })).toEqual({ status });
  });

  test.each([{}, { status: '' }])('n’applique aucun filtre pour %j', (query) => {
    expect(ListRequestsQuerySchema.parse(query).status).toBeUndefined();
  });

  test.each(['BIDON', 'pending', ['PENDING', 'REJECTED']])('refuse %j', (status) => {
    expect(ListRequestsQuerySchema.safeParse({ status }).success).toBe(false);
  });
});
