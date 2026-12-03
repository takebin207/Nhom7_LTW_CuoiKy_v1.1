export const formatMoney = (n?: number) => `${Number(n || 0).toLocaleString('vi-VN')} đ`;

export const formatDate = (d?: string | Date) => (d ? new Date(d).toLocaleDateString('vi-VN') : '');

// '2026-11' -> 'Tháng 11/2026'
export const formatMonth = (m?: string) => {
  if (!m) return '';
  const [y, mm] = m.split('-');
  return `Tháng ${Number(mm)}/${y}`;
};
