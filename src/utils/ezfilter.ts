import { Context } from 'hono';

export interface EzFilterQueryParams {
  filters?: Record<string, any>;
  searchFilters?: Record<string, any>;
  rangedFilters?: Array<{ key: string; start?: any; end?: any }>;
  page?: number;
  rows?: number;
  orderKey?: string;
  orderRule?: 'asc' | 'desc';
}

export interface ListResponseMeta {
  page: number;
  rows: number;
  totalRows: number;
  totalPages: number;
}

export interface ListResponseEnvelope<T> {
  data: T[];
  meta: ListResponseMeta;
}

export function parseEzFilterQuery(c: Context): EzFilterQueryParams {
  const query = c.req.query();

  let filters: Record<string, any> | undefined;
  if (query.filters) {
    try {
      filters = typeof query.filters === 'string' ? JSON.parse(query.filters) : query.filters;
    } catch (e) {
      filters = undefined;
    }
  }

  let searchFilters: Record<string, any> | undefined;
  if (query.searchFilters) {
    try {
      searchFilters = typeof query.searchFilters === 'string' ? JSON.parse(query.searchFilters) : query.searchFilters;
    } catch (e) {
      searchFilters = undefined;
    }
  }

  let rangedFilters: Array<{ key: string; start?: any; end?: any }> | undefined;
  if (query.rangedFilters) {
    try {
      rangedFilters = typeof query.rangedFilters === 'string' ? JSON.parse(query.rangedFilters) : query.rangedFilters;
    } catch (e) {
      rangedFilters = undefined;
    }
  }

  const page = Math.max(1, parseInt(query.page || '1', 10));
  const rows = Math.max(1, parseInt(query.rows || '10', 10));
  const orderKey = query.orderKey || 'createdAt';
  const orderRule: 'asc' | 'desc' = query.orderRule === 'asc' ? 'asc' : 'desc';

  return {
    filters,
    searchFilters,
    rangedFilters,
    page,
    rows,
    orderKey,
    orderRule,
  };
}

export function buildPrismaWhereClause(
  ezParams: EzFilterQueryParams,
  enforceWhere: Record<string, any> = {}
): Record<string, any> {
  const conditions: Record<string, any>[] = [enforceWhere];

  // 1. Exact match filters
  if (ezParams.filters && typeof ezParams.filters === 'object') {
    for (const [key, value] of Object.entries(ezParams.filters)) {
      if (value === undefined || value === null) continue;
      if (Array.isArray(value)) {
        conditions.push({ [key]: { in: value } });
      } else {
        conditions.push({ [key]: value });
      }
    }
  }

  // 2. Partial search filters (contains case-insensitive)
  if (ezParams.searchFilters && typeof ezParams.searchFilters === 'object') {
    for (const [key, value] of Object.entries(ezParams.searchFilters)) {
      if (!value) continue;
      if (Array.isArray(value)) {
        const orConditions = value.map((val) => ({
          [key]: { contains: String(val), mode: 'insensitive' },
        }));
        conditions.push({ OR: orConditions });
      } else {
        conditions.push({
          [key]: { contains: String(value), mode: 'insensitive' },
        });
      }
    }
  }

  // 3. Ranged filters
  if (Array.isArray(ezParams.rangedFilters)) {
    for (const range of ezParams.rangedFilters) {
      if (!range.key) continue;
      const rangeCondition: Record<string, any> = {};
      if (range.start !== undefined && range.start !== null) {
        rangeCondition.gte = range.start;
      }
      if (range.end !== undefined && range.end !== null) {
        rangeCondition.lte = range.end;
      }
      if (Object.keys(rangeCondition).length > 0) {
        conditions.push({ [range.key]: rangeCondition });
      }
    }
  }

  if (conditions.length === 1) {
    return enforceWhere;
  }

  return { AND: conditions };
}

export function buildPaginatedEnvelope<T>(
  data: T[],
  page: number,
  rows: number,
  totalRows: number
): ListResponseEnvelope<T> {
  const totalPages = Math.ceil(totalRows / rows) || 0;
  return {
    data,
    meta: {
      page,
      rows,
      totalRows,
      totalPages,
    },
  };
}
