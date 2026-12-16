export const formatMoney = (n?: number) => `${Number(n || 0).toLocaleString('vi-VN')} đ`;

export const formatDate = (d?: string | Date) => (d ? new Date(d).toLocaleDateString('vi-VN') : '');

// '2026-11' -> 'Tháng 11/2026'
export const formatMonth = (m?: string) => {
  if (!m) return '';
  const [y, mm] = m.split('-');
  return `Tháng ${Number(mm)}/${y}`;
};

export const formatDateTime = (d?: string | Date) =>
  d ? new Date(d).toLocaleString('vi-VN') : '';

// Chuyen duong dan /uploads/... thanh URL day du khi deploy khac domain
export const getUploadUrl = (filePath: string) => {
  if (!filePath) return '';
  if (filePath.startsWith('http')) return filePath;
  const apiUrl = import.meta.env.VITE_API_URL || '';
  const serverOrigin = apiUrl.endsWith('/api') ? apiUrl.slice(0, -4) : apiUrl;
  return `${serverOrigin}${filePath}`;
};

// Che so CCCD, chi de lo 4 so cuoi: '001203000012' -> '********0012'
export const maskIdCard = (idCard?: string) => {
  if (!idCard) return '';
  if (idCard.length <= 4) return idCard;
  return '*'.repeat(idCard.length - 4) + idCard.slice(-4);
};
