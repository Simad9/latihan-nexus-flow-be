import { describe, expect, test } from 'bun:test';
import { parseEzFilterQuery, buildPrismaWhereClause, buildPaginatedEnvelope } from '../../src/utils/ezfilter';

describe('Util: ezfilter.ts', () => {
  test('parseEzFilterQuery parses query params', () => {
    const mockContext: any = {
      req: {
        query: () => ({
          page: '2',
          rows: '15',
          orderKey: 'title',
          orderRule: 'asc',
          filters: JSON.stringify({ status: 'IN_PROGRESS' }),
        }),
      },
    };

    const parsed = parseEzFilterQuery(mockContext);
    expect(parsed.page).toBe(2);
    expect(parsed.rows).toBe(15);
    expect(parsed.orderKey).toBe('title');
    expect(parsed.orderRule).toBe('asc');
    expect(parsed.filters?.status).toBe('IN_PROGRESS');
  });

  test('buildPrismaWhereClause and buildPaginatedEnvelope format database queries', () => {
    const where = buildPrismaWhereClause(
      { filters: { status: 'DO' } },
      { deletedAt: null }
    );
    expect(where.AND).toBeDefined();

    const envelope = buildPaginatedEnvelope([{ id: 1 }], 1, 10, 1);
    expect(envelope.meta.totalPages).toBe(1);
    expect(envelope.data.length).toBe(1);
  });
});
