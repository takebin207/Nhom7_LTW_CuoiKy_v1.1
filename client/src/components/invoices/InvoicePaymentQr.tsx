import { useEffect, useState } from 'react';
import QRCode from 'qrcode';
import useAuth from '../../hooks/useAuth';
import { isOwnerRole } from '../../utils/roles';
import { formatMoney } from '../../utils/format';
import { buildVietQrPayload, getBankName, invoiceTransferContent } from '../../utils/vietqr';
import type { Invoice } from '../../types';

interface InvoicePaymentQrProps {
  invoice: Invoice;
}

// Ma QR chuyen khoan cho hoa don chua thu. Nguoi thue quet bang app ngan hang,
// chu tro kiem tra tai khoan roi bam "Da thu" (he thong khong tu biet tien da ve).
const InvoicePaymentQr = ({ invoice }: InvoicePaymentQrProps) => {
  const { user } = useAuth();
  const bank = invoice.room?.building?.bank;
  const content = invoiceTransferContent(invoice.room?.code || '', invoice.month);
  const [qrUrl, setQrUrl] = useState('');

  useEffect(() => {
    if (!bank) return;
    let ignore = false; // tranh set state khi hoa don da doi truoc khi tao xong anh

    const payload = buildVietQrPayload({
      bin: bank.bin,
      accountNo: bank.accountNo,
      amount: invoice.total,
      content,
    });
    QRCode.toDataURL(payload, { width: 240, margin: 1 })
      .then((url) => {
        if (!ignore) setQrUrl(url);
      })
      .catch(() => {
        if (!ignore) setQrUrl('');
      });

    return () => {
      ignore = true;
    };
  }, [bank, invoice.total, content]);

  if (invoice.status === 'paid') return null;

  if (!bank) {
    return (
      <section className="card text-sm text-slate-600 dark:text-slate-300">
        <h3 className="mb-1 text-lg font-semibold">Thanh toán chuyển khoản</h3>
        {isOwnerRole(user?.role)
          ? 'Dãy trọ này chưa có tài khoản nhận tiền. Vào mục "Dãy trọ" để thêm, người thuê sẽ thấy mã QR tại đây.'
          : 'Chủ trọ chưa cài đặt tài khoản nhận chuyển khoản. Vui lòng liên hệ chủ trọ để thanh toán.'}
      </section>
    );
  }

  return (
    <section className="card">
      <h3 className="mb-4 text-lg font-semibold">Thanh toán bằng mã QR</h3>
      <div className="flex flex-col items-center gap-5 sm:flex-row sm:items-start">
        <div className="shrink-0 rounded-xl border border-slate-200 bg-white p-2 dark:border-slate-700">
          {qrUrl ? (
            <img src={qrUrl} alt={`Mã QR chuyển khoản ${formatMoney(invoice.total)}`} className="h-56 w-56" />
          ) : (
            <div className="flex h-56 w-56 items-center justify-center text-sm text-slate-500">Đang tạo mã...</div>
          )}
        </div>

        <dl className="w-full space-y-2 text-sm">
          <div className="flex justify-between gap-3">
            <dt className="text-slate-500">Ngân hàng</dt>
            <dd className="font-medium">{getBankName(bank.bin)}</dd>
          </div>
          <div className="flex justify-between gap-3">
            <dt className="text-slate-500">Số tài khoản</dt>
            <dd className="font-mono font-medium">{bank.accountNo}</dd>
          </div>
          <div className="flex justify-between gap-3">
            <dt className="text-slate-500">Chủ tài khoản</dt>
            <dd className="font-medium">{bank.accountName}</dd>
          </div>
          <div className="flex justify-between gap-3">
            <dt className="text-slate-500">Số tiền</dt>
            <dd className="font-semibold text-brand-700 dark:text-brand-100">{formatMoney(invoice.total)}</dd>
          </div>
          <div className="flex justify-between gap-3">
            <dt className="text-slate-500">Nội dung</dt>
            <dd className="font-mono font-medium">{content}</dd>
          </div>
          <p className="pt-2 text-xs text-slate-500">
            Mở app ngân hàng, chọn quét mã QR: số tiền và nội dung được điền sẵn. Sau khi nhận được tiền, chủ
            trọ sẽ xác nhận "Đã thu" trên hệ thống.
          </p>
        </dl>
      </div>
    </section>
  );
};

export default InvoicePaymentQr;
