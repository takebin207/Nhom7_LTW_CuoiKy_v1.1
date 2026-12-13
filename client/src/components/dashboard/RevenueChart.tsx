import {
  ResponsiveContainer,
  BarChart,
  Bar,
  XAxis,
  YAxis,
  Tooltip,
  CartesianGrid,
} from 'recharts';
import type { RevenueItem } from '../../types';

interface Props {
  year: string;
  onYearChange: (year: string) => void;
  data: RevenueItem[];
  loading: boolean;
}

export function RevenueChart({ year, onYearChange, data, loading }: Props) {
  const currentYear = new Date().getFullYear();

  return (
    <div className="rounded-xl border border-gray-200 bg-white p-5 dark:border-gray-700 dark:bg-gray-800">
      <div className="mb-4 flex items-center justify-between">
        <h2 className="text-base font-semibold text-gray-900 dark:text-white">
          Biểu đồ doanh thu 12 tháng
        </h2>
        <select
          value={year}
          onChange={(e) => onYearChange(e.target.value)}
          className="rounded-lg border border-gray-300 bg-white px-3 py-1.5 text-sm dark:border-gray-600 dark:bg-gray-700 dark:text-white"
        >
          <option value={String(currentYear)}>Năm {currentYear}</option>
          <option value={String(currentYear - 1)}>Năm {currentYear - 1}</option>
        </select>
      </div>

      {loading ? (
        <div className="flex h-72 items-center justify-center text-sm text-gray-500">
          Đang tải biểu đồ...
        </div>
      ) : (
        <div className="h-72 w-full">
          <ResponsiveContainer width="100%" height="100%">
            <BarChart data={data}>
              <CartesianGrid strokeDasharray="3 3" opacity={0.3} />
              <XAxis dataKey="month" />
              {/* giu 1 chu so thap phan, lam tron ve so nguyen se bi lap nhan (0.6tr va 1.2tr deu thanh 1tr) */}
              <YAxis
                width={56}
                tickFormatter={(v) =>
                  `${(Number(v) / 1_000_000).toLocaleString('vi-VN', { maximumFractionDigits: 1 })}tr`
                }
              />
              <Tooltip
                formatter={(value) => [`${Number(value || 0).toLocaleString('vi-VN')} đ`, 'Doanh thu']}
              />
              <Bar dataKey="revenue" fill="#2563eb" radius={[4, 4, 0, 0]} />
            </BarChart>
          </ResponsiveContainer>
        </div>
      )}
    </div>
  );
}