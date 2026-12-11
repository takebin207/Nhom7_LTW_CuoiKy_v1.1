import { useEffect, useRef, useState } from 'react';
import buildingApi from '../../api/buildingApi';
import readingApi, { type ReadingBulkItem } from '../../api/readingApi';
import useFetch from '../../hooks/useFetch';
import PageHeader from '../../components/common/PageHeader';
import Select, { type Option } from '../../components/common/Select';
import Button from '../../components/common/Button';
import Badge from '../../components/common/Badge';
import Spinner from '../../components/common/Spinner';
import EmptyState from '../../components/common/EmptyState';
import ErrorMessage from '../../components/common/ErrorMessage';
import { useAppDispatch, useAppSelector } from '../../store/hooks';
import { addToast } from '../../store/toastSlice';
import {
  setRowErrors,
  setRows,
  updateCell,
  validateReadingRow,
  type ReadingField,
  type ReadingRowItem,
} from '../../store/readingSlice';
import { formatMonth } from '../../utils/format';
import type { ApiError, ReadingCellError } from '../../types';

const MONTH_REGEX = /^\d{4}-(0[1-9]|1[0-2])$/;

const getCurrentMonth = () => {
  const now = new Date();
  return `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}`;
};

const ReadingsPage = () => {
  const dispatch = useAppDispatch();
  const { rows, rowErrors } = useAppSelector((state) => state.reading);

  const [month, setMonth] = useState(getCurrentMonth);
  const [building, setBuilding] = useState('');
  const [saving, setSaving] = useState(false);

  // Luu ref cua tung o input theo khoa `${roomId}-${field}` de focus o loi dau tien
  const inputRefs = useRef<Record<string, HTMLInputElement | null>>({});

  const { data: buildings } = useFetch(() => buildingApi.getAll(), []);
  const buildingOptions: Option[] = (buildings || []).map((b) => ({
    value: b._id,
    label: b.name,
  }));

  const { data, loading, error, refetch } = useFetch(
    () => readingApi.getByMonth({ month, building: building || undefined }),
    [month, building]
  );

  // Dua du lieu API ve Redux store de nguoi dung sua truc tiep tren bang
  useEffect(() => {
    if (!data) return;
    const mapped: ReadingRowItem[] = data.map((item) => ({
      room: item.room,
      month: item.month,
      elecOld: String(item.elecOld ?? 0),
      elecNew: item.elecNew !== null && item.elecNew !== undefined ? String(item.elecNew) : '',
      waterOld: String(item.waterOld ?? 0),
      waterNew: item.waterNew !== null && item.waterNew !== undefined ? String(item.waterNew) : '',
      hasInvoice: Boolean(item.hasInvoice),
      saved: Boolean(item.saved),
    }));
    dispatch(setRows(mapped));
  }, [data, dispatch]);

  const setInputRef = (roomId: string, field: ReadingField) => (el: HTMLInputElement | null) => {
    inputRefs.current[`${roomId}-${field}`] = el;
  };

  const focusFirstError = (errors: ReadingCellError[]) => {
    if (errors.length === 0) return;
    const first = errors[0];
    const target = inputRefs.current[`${first.room}-${first.field}`];
    if (target) {
      target.focus();
      target.select();
    }
  };

  const handleCellChange = (roomId: string, field: ReadingField, value: string) => {
    dispatch(updateCell({ roomId, field, value }));
  };

  const isValidMonth = MONTH_REGEX.test(month);
  const hasStaleRows = rows.some((row) => row.month !== month);

  const handleSaveAll = async () => {
    if (loading || error || !isValidMonth || hasStaleRows) {
      dispatch(addToast('Dữ liệu chưa sẵn sàng hoặc không khớp tháng đang chọn', 'error'));
      return;
    }

    const editableRows = rows.filter((row) => !row.hasInvoice);
    if (editableRows.length === 0) {
      dispatch(addToast('Không có phòng nào có thể lưu chỉ số', 'error'));
      return;
    }

    // Bo qua cac phong chua nhap gi (ca dien moi va nuoc moi deu de trong)
    const rowsToSave = editableRows.filter(
      (row) => row.saved || row.elecNew.trim() !== '' || row.waterNew.trim() !== ''
    );
    if (rowsToSave.length === 0) {
      dispatch(addToast('Vui lòng nhập chỉ số cho ít nhất 1 phòng', 'error'));
      inputRefs.current[`${editableRows[0].room._id}-elecNew`]?.focus();
      return;
    }

    // Kiem tra cac dong co nhap du lieu truoc khi gui len server
    const allErrors: ReadingCellError[] = [];
    for (const row of rowsToSave) {
      const errs = validateReadingRow(row, true);
      for (const [field, message] of Object.entries(errs)) {
        allErrors.push({ room: row.room._id, field, message });
      }
    }

    if (allErrors.length > 0) {
      dispatch(setRowErrors(allErrors));
      focusFirstError(allErrors);
      dispatch(addToast('Vui lòng kiểm tra các ô báo đỏ trong bảng', 'error'));
      return;
    }

    const items: ReadingBulkItem[] = rowsToSave.map((row) => ({
      room: row.room._id,
      elecOld: Number(row.elecOld),
      elecNew: Number(row.elecNew),
      waterOld: Number(row.waterOld),
      waterNew: Number(row.waterNew),
    }));

    setSaving(true);
    try {
      const res = await readingApi.bulkSave({ month, items });
      dispatch(addToast(res.message || 'Đã lưu chỉ số điện nước'));
      refetch();
    } catch (err) {
      const apiErr = err as ApiError;
      const rawErrors = apiErr.errors as unknown;
      if (Array.isArray(rawErrors)) {
        const cellErrors = rawErrors as ReadingCellError[];
        dispatch(setRowErrors(cellErrors));
        focusFirstError(cellErrors);
      }
      dispatch(addToast(apiErr.message, 'error'));
    } finally {
      setSaving(false);
    }
  };

  const calcUsed = (oldVal: string, newVal: string) => {
    if (oldVal === '' || newVal === '') return '—';
    const diff = Number(newVal) - Number(oldVal);
    if (Number.isNaN(diff) || diff < 0) return '—';
    return diff;
  };

  return (
    <>
      <PageHeader
        title="Chỉ số điện nước"
        subtitle={`Ghi chỉ số ${formatMonth(month)} cho các phòng đang thuê`}
      >
        <Button
          onClick={handleSaveAll}
          loading={saving}
          disabled={loading || Boolean(error) || !isValidMonth || hasStaleRows || rows.length === 0}
        >
          Lưu tất cả
        </Button>
      </PageHeader>

      <div className="mb-4 grid gap-3 sm:grid-cols-3">
        <div>
          <label htmlFor="reading-month" className="mb-1 block text-sm font-medium">
            Tháng ghi chỉ số
          </label>
          <input
            id="reading-month"
            type="month"
            value={month}
            onChange={(e) => setMonth(e.target.value || getCurrentMonth())}
            className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 outline-none focus:ring-2 focus:ring-brand-500 dark:border-slate-600 dark:bg-slate-900"
          />
        </div>

        <Select
          label="Lọc theo dãy trọ"
          placeholder="Tất cả dãy"
          options={buildingOptions}
          value={building}
          onChange={(e) => setBuilding(e.target.value)}
        />
      </div>

      {loading && <Spinner />}
      {error && <ErrorMessage error={error} onRetry={refetch} />}

      {!loading && !error && rows.length === 0 && (
        <EmptyState
          title="Không có phòng đang thuê"
          description="Chỉ những phòng đang có hợp đồng thuê hiệu lực mới cần ghi chỉ số điện nước."
        />
      )}

      {!loading && !error && rows.length > 0 && (
        <div className="table-wrap">
          <table>
            <thead>
              <tr>
                <th>Phòng</th>
                <th>Điện cũ</th>
                <th>Điện mới</th>
                <th className="hidden md:table-cell">Tiêu thụ</th>
                <th>Nước cũ</th>
                <th>Nước mới</th>
                <th className="hidden md:table-cell">Tiêu thụ</th>
                <th>Trạng thái</th>
              </tr>
            </thead>
            <tbody>
              {rows.map((row) => {
                const roomId = row.room._id;
                const errs = rowErrors[roomId] || {};
                const hasError = Object.keys(errs).length > 0;
                const errorMessages = Object.values(errs);

                const inputClass = (field: ReadingField) =>
                  `w-24 rounded-md border px-2 py-1 text-sm outline-none focus:ring-2 focus:ring-brand-500 disabled:bg-slate-100 disabled:text-slate-500 dark:bg-slate-900 dark:disabled:bg-slate-800 ${
                    errs[field]
                      ? 'border-red-500 bg-red-50 dark:bg-red-950/30'
                      : 'border-slate-300 dark:border-slate-600'
                  }`;

                return (
                  <tr
                    key={roomId}
                    className={hasError ? 'bg-red-50/70 dark:bg-red-950/20' : ''}
                  >
                    <td className="align-top">
                      <div className="font-medium">{row.room.code}</div>
                      <div className="text-xs text-slate-500">{row.room.building?.name}</div>
                      {hasError && (
                        <ul className="mt-1 space-y-0.5 text-xs text-red-600">
                          {errorMessages.map((msg, i) => (
                            <li key={i}>{msg}</li>
                          ))}
                        </ul>
                      )}
                    </td>

                    <td className="align-top">
                      <input
                        ref={setInputRef(roomId, 'elecOld')}
                        type="number"
                        min={0}
                        disabled={row.hasInvoice}
                        value={row.elecOld}
                        onChange={(e) => handleCellChange(roomId, 'elecOld', e.target.value)}
                        aria-label={`Điện cũ phòng ${row.room.code}`}
                        className={inputClass('elecOld')}
                      />
                    </td>

                    <td className="align-top">
                      <input
                        ref={setInputRef(roomId, 'elecNew')}
                        type="number"
                        min={0}
                        disabled={row.hasInvoice}
                        value={row.elecNew}
                        placeholder="Nhập..."
                        onChange={(e) => handleCellChange(roomId, 'elecNew', e.target.value)}
                        aria-label={`Điện mới phòng ${row.room.code}`}
                        className={inputClass('elecNew')}
                      />
                    </td>

                    <td className="hidden align-top pt-3 text-sm font-medium md:table-cell">
                      {calcUsed(row.elecOld, row.elecNew)} kWh
                    </td>

                    <td className="align-top">
                      <input
                        ref={setInputRef(roomId, 'waterOld')}
                        type="number"
                        min={0}
                        disabled={row.hasInvoice}
                        value={row.waterOld}
                        onChange={(e) => handleCellChange(roomId, 'waterOld', e.target.value)}
                        aria-label={`Nước cũ phòng ${row.room.code}`}
                        className={inputClass('waterOld')}
                      />
                    </td>

                    <td className="align-top">
                      <input
                        ref={setInputRef(roomId, 'waterNew')}
                        type="number"
                        min={0}
                        disabled={row.hasInvoice}
                        value={row.waterNew}
                        placeholder="Nhập..."
                        onChange={(e) => handleCellChange(roomId, 'waterNew', e.target.value)}
                        aria-label={`Nước mới phòng ${row.room.code}`}
                        className={inputClass('waterNew')}
                      />
                    </td>

                    <td className="hidden align-top pt-3 text-sm font-medium md:table-cell">
                      {calcUsed(row.waterOld, row.waterNew)} m³
                    </td>

                    <td className="align-top whitespace-nowrap">
                      {row.hasInvoice ? (
                        <Badge color="blue">Đã xuất HĐ</Badge>
                      ) : row.saved ? (
                        <Badge color="green">Đã lưu</Badge>
                      ) : (
                        <Badge color="yellow">Chưa nhập</Badge>
                      )}
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      )}
    </>
  );
};

export default ReadingsPage;
