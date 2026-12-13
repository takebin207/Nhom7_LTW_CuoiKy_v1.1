import { useState, useEffect, useCallback, useRef } from 'react';
import { statsApi } from '../../api/statsApi';
import { usePolling } from '../../hooks/usePolling';
import type { OverviewStats, RevenueItem, DebtorItem } from '../../types';
import { RevenueChart } from '../../components/dashboard/RevenueChart';
import { DebtorsTable } from '../../components/dashboard/DebtorsTable';

export function DashboardPage() {
  const [year, setYear] = useState(String(new Date().getFullYear()));
  const [overview, setOverview] = useState<OverviewStats | null>(null);
  const [revenue, setRevenue] = useState<RevenueItem[]>([]);
  const [debtors, setDebtors] = useState<DebtorItem[]>([]);
  const [loading, setLoading] = useState(true);
  const requestIdRef = useRef(0);

  const loadData = useCallback(
    async (isBackground = false) => {
      const currentReqId = ++requestIdRef.current;
      if (!isBackground) {
        setLoading(true);
      }

      try {
        const [ovData, revData, debtData] = await Promise.all([
          statsApi.getOverview(),
          statsApi.getRevenue(year),
          statsApi.getDebtors(),
        ]);

        if (currentReqId !== requestIdRef.current) return;

        setOverview(ovData);
        setRevenue(revData.items);
        setDebtors(debtData.items);
      } catch (error) {
        if (currentReqId === requestIdRef.current) {
          console.error('Lỗi tải dữ liệu dashboard:', error);
        }
      } finally {
        if (currentReqId === requestIdRef.current && !isBackground) {
          setLoading(false);
        }
      }
    },
    [year]
  );

  useEffect(() => {
    loadData(false);
  }, [loadData]);

  const handlePolling = useCallback(() => {
    loadData(true);
  }, [loadData]);

  usePolling(handlePolling, 60000);

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-xl font-bold text-gray-900 dark:text-white">
          Tổng quan quản lý nhà trọ
        </h1>
        <p className="text-sm text-gray-500">Thống kê phòng, doanh thu và công nợ</p>
      </div>

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-5">
        <div className="rounded-xl border border-gray-200 bg-white p-5 dark:border-gray-700 dark:bg-gray-800">
          <p className="text-xs text-gray-500">Phòng đang thuê / Tổng</p>
          <p className="mt-2 text-2xl font-bold text-blue-600">
            {overview?.rentedRooms ?? 0} / {overview?.totalRooms ?? 0}
          </p>
          <p className="mt-1 text-xs text-gray-400">
            Trống {overview?.emptyRooms ?? 0} · Đang sửa {overview?.repairingRooms ?? 0}
          </p>
        </div>

        <div className="rounded-xl border border-gray-200 bg-white p-5 dark:border-gray-700 dark:bg-gray-800">
          <p className="text-xs text-gray-500">Tổng người thuê</p>
          <p className="mt-2 text-2xl font-bold text-emerald-600">
            {overview?.totalTenants ?? 0}
          </p>
          <p className="mt-1 text-xs text-gray-400">Đang hoạt động</p>
        </div>

        <div className="rounded-xl border border-gray-200 bg-white p-5 dark:border-gray-700 dark:bg-gray-800">
          <p className="text-xs text-gray-500">Doanh thu tháng này</p>
          <p className="mt-2 text-2xl font-bold text-indigo-600">
            {(overview?.monthlyRevenue ?? 0).toLocaleString('vi-VN')} đ
          </p>
          <p className="mt-1 text-xs text-gray-400">Hóa đơn đã thanh toán</p>
        </div>

        <div className="rounded-xl border border-gray-200 bg-white p-5 dark:border-gray-700 dark:bg-gray-800">
          <p className="text-xs text-gray-500">Tổng công nợ</p>
          <p className="mt-2 text-2xl font-bold text-red-600">
            {(overview?.totalDebt ?? 0).toLocaleString('vi-VN')} đ
          </p>
          <p className="mt-1 text-xs text-gray-400">{debtors.length} hóa đơn chưa thu</p>
        </div>

        <div className="rounded-xl border border-gray-200 bg-white p-5 dark:border-gray-700 dark:bg-gray-800">
          <p className="text-xs text-gray-500">Sửa chữa chờ xử lý</p>
          <p className="mt-2 text-2xl font-bold text-amber-600">
            {overview?.pendingRepairs ?? 0}
          </p>
          <p className="mt-1 text-xs text-gray-400">Yêu cầu chưa hoàn thành</p>
        </div>
      </div>

      <RevenueChart
        year={year}
        onYearChange={setYear}
        data={revenue}
        loading={loading}
      />

      <DebtorsTable debtors={debtors} loading={loading} />
    </div>
  );
}

export default DashboardPage;