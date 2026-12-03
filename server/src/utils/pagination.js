// Doc page, limit tu query string. Gioi han limit de tranh lay qua nhieu
export const getPaging = (query) => {
  const page = Math.max(parseInt(query.page) || 1, 1);
  const limit = Math.min(Math.max(parseInt(query.limit) || 10, 1), 50);
  return { page, limit, skip: (page - 1) * limit };
};

export const pagedResult = (items, total, page, limit) => ({
  items,
  total,
  page,
  totalPages: Math.ceil(total / limit) || 1,
});

// escape ky tu dac biet truoc khi dua vao $regex
export const escapeRegex = (str) => str.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
