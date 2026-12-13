import type { ReactNode } from 'react';
import Badge from '../common/Badge';
import Button from '../common/Button';
import type { Invoice } from '../../types';
import { formatDate, formatMoney, formatMonth } from '../../utils/format';
import { exportInvoicePdf } from '../../utils/invoicePdf';
import InvoicePaymentQr from './InvoicePaymentQr';

interface InvoiceDetailProps {
  invoice: Invoice;
  extraActions?: ReactNode;
}

const InvoiceDetail = ({ invoice, extraActions }: InvoiceDetailProps) => {
  const hasTiers = invoice.elec.tiers && invoice.elec.tiers.length > 0;

  return (
    <div className="space-y-5">
      <section className="card space-y-4">
        <div className="flex flex-wrap items-start justify-between gap-3 border-b border-slate-200 pb-4 dark:border-slate-700">
          <div>
            <div className="flex flex-wrap items-center gap-2">
              <h2 className="text-xl font-bold">
                Hóa đơn phòng {invoice.room?.code || '—'} · {formatMonth(invoice.month)}
              </h2>
              {invoice.status === 'paid' ? (
                <Badge color="green">Đã thu</Badge>
              ) : (
                <Badge color="red">Chưa thu</Badge>
              )}
            </div>
            <p className="mt-1 text-sm text-slate-500 dark:text-slate-400">
              {invoice.room?.building?.name} — {invoice.room?.building?.address}
            </p>
          </div>

          <div className="flex flex-wrap gap-2">
            {extraActions}
            <Button variant="secondary" onClick={() => void exportInvoicePdf(invoice)}>
              Xuất PDF
            </Button>
          </div>
        </div>

        <dl className="grid gap-3 text-sm sm:grid-cols-2 lg:grid-cols-4">
          <div>
            <dt className="text-slate-500">Người thuê</dt>
            <dd className="font-medium">{invoice.tenant?.name || '—'}</dd>
          </div>
          <div>
            <dt className="text-slate-500">Liên hệ</dt>
            <dd className="font-medium">{invoice.tenant?.phone || invoice.tenant?.email || '—'}</dd>
          </div>
          <div>
            <dt className="text-slate-500">Ngày phát hành</dt>
            <dd className="font-medium">{formatDate(invoice.createdAt)}</dd>
          </div>
          <div>
            <dt className="text-slate-500">Ngày thanh toán</dt>
            <dd className="font-medium">{invoice.paidAt ? formatDate(invoice.paidAt) : 'Chưa thanh toán'}</dd>
          </div>
        </dl>
      </section>

      <section className="card space-y-4">
        <h3 className="text-lg font-semibold">Chi tiết các khoản thu</h3>

        <div className="table-wrap">
          <table>
            <thead>
              <tr>
                <th>Khoản mục</th>
                <th>Chi tiết chỉ số / đơn giá</th>
                <th className="text-right">Thành tiền</th>
              </tr>
            </thead>
            <tbody>
              <tr>
                <td className="font-medium">Tiền phòng</td>
                <td className="text-slate-600 dark:text-slate-300">
                  Tiền thuê theo hợp đồng ({formatMonth(invoice.month)})
                </td>
                <td className="text-right font-medium">{formatMoney(invoice.rent)}</td>
              </tr>

              <tr>
                <td className="align-top font-medium">Tiền điện</td>
                <td className="text-slate-600 dark:text-slate-300">
                  <div>
                    Chỉ số: {invoice.elec.old} → {invoice.elec.new} ({invoice.elec.used} kWh)
                    {!hasTiers && ` × ${formatMoney(invoice.elec.unitPrice)}/kWh`}
                  </div>
                  {hasTiers && (
                    <ul className="mt-1.5 space-y-0.5 text-xs text-slate-500 dark:text-slate-400">
                      {invoice.elec.tiers.map((t, idx) => (
                        <li key={`${t.from}-${t.to ?? 'max'}-${idx}`}>
                          Bậc {idx + 1} ({t.to ? `${t.from}–${t.to}` : `>${t.from}`} kWh): {t.used} kWh ×{' '}
                          {formatMoney(t.price)} = {formatMoney(t.amount)}
                        </li>
                      ))}
                    </ul>
                  )}
                </td>
                <td className="align-top text-right font-medium">{formatMoney(invoice.elec.amount)}</td>
              </tr>

              <tr>
                <td className="font-medium">Tiền nước</td>
                <td className="text-slate-600 dark:text-slate-300">
                  Chỉ số: {invoice.water.old} → {invoice.water.new} ({invoice.water.used} m³ ×{' '}
                  {formatMoney(invoice.water.unitPrice)}/m³)
                </td>
                <td className="text-right font-medium">{formatMoney(invoice.water.amount)}</td>
              </tr>

              <tr>
                <td className="font-medium">Phí dịch vụ</td>
                <td className="text-slate-600 dark:text-slate-300">Vệ sinh, rác, internet, tiện ích chung</td>
                <td className="text-right font-medium">{formatMoney(invoice.serviceFee)}</td>
              </tr>
            </tbody>
          </table>
        </div>

        <div className="flex items-center justify-between rounded-xl bg-brand-50 px-4 py-3 dark:bg-brand-700/20">
          <span className="text-base font-semibold">Tổng tiền thanh toán</span>
          <span className="text-xl font-bold text-brand-700 dark:text-brand-100">
            {formatMoney(invoice.total)}
          </span>
        </div>
      </section>

      <InvoicePaymentQr invoice={invoice} />
    </div>
  );
};

export default InvoiceDetail;
