export interface Paging {
  page: number;
  limit: number;
  skip: number;
}

export interface PagedResult<T> {
  items: T[];
  total: number;
  page: number;
  totalPages: number;
}

// Doc page, limit tu query string. Gioi han limit de tranh lay qua nhieu
export const getPaging = (query: Record<string, unknown>): Paging => {
  const page = Math.max(parseInt(String(query.page)) || 1, 1);
  const limit = Math.min(Math.max(parseInt(String(query.limit)) || 10, 1), 50);
  return { page, limit, skip: (page - 1) * limit };
};

export const pagedResult = <T>(items: T[], total: number, page: number, limit: number): PagedResult<T> => ({
  items,
  total,
  page,
  totalPages: Math.ceil(total / limit) || 1,
});

// escape ky tu dac biet truoc khi dua vao $regex
export const escapeRegex = (str: string) => str.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
