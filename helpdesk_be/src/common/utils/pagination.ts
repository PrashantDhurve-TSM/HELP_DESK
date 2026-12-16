import type { PaginationQuery } from '@helpdesk/shared';

export interface PaginationMeta {
  page: number;
  limit: number;
  total: number;
}

export function paginate(query: PaginationQuery, total: number): PaginationMeta {
  return { page: query.page, limit: query.limit, total };
}
