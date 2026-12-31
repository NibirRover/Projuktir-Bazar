import { Printer, X } from 'lucide-react';
import { formatNum, formatPrice, type Lang } from '../../data/store';
import type { OrderRecord, OrderStatus } from '../../types/admin';
import { SmartImage } from '../SmartImage';

interface OrderDetailModalProps {
  order: OrderRecord | null;
  lang: Lang;
  onClose: () => void;
  onChangeStatus: (orderId: string, status: OrderStatus) => void;
}

const STATUS_OPTIONS: OrderStatus[] = ['pending', 'confirmed', 'shipped', 'delivered', 'cancelled'];

const STATUS_LABELS: Record<OrderStatus, { bn: string; en: string }> = {
  pending: { bn: 'অপেক্ষমাণ', en: 'Pending' },
  confirmed: { bn: 'নিশ্চিত', en: 'Confirmed' },
  shipped: { bn: 'পাঠানো হয়েছে', en: 'Shipped' },
  delivered: { bn: 'ডেলিভার্ড', en: 'Delivered' },
  cancelled: { bn: 'বাতিল', en: 'Cancelled' },
};

const PAYMENT_LABELS = {
  cod: { bn: 'ক্যাশ অন ডেলিভারি (COD)', en: 'Cash on Delivery (COD)' },
  bkash: { bn: 'বিকাশ (bKash)', en: 'bKash' },
  nagad: { bn: 'নগদ (Nagad)', en: 'Nagad' },
};

export function OrderDetailModal({
  order,
  lang,
  onClose,
  onChangeStatus,
}: OrderDetailModalProps) {
  if (!order) return null;
  const isBn = lang === 'bn';

  const dateText = new Date(order.createdAt).toLocaleString(isBn ? 'bn-BD' : 'en-US', {
    dateStyle: 'medium',
    timeStyle: 'short',
  });

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-light-on-surface/40 fade-enter"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
      role="dialog"
      aria-modal="true"
      aria-label={isBn ? 'অর্ডার বিবরণ' : 'Order Details'}
    >
      <div className="bg-light-surface-container-lowest border border-light-outline-variant rounded-md w-full max-w-xl max-h-[90vh] overflow-y-auto p-5 sm:p-6 flex flex-col gap-5">
        <div className="flex items-start justify-between gap-4 border-b border-light-outline-variant pb-3">
          <div>
            <p className="font-mono text-mono-sm text-light-on-surface-variant">#{order.id}</p>
            <h3 className="font-headline text-headline-sm text-light-on-surface">
              {isBn ? 'অর্ডার ইনভয়েস' : 'Order Invoice'}
            </h3>
            <p className="font-body text-body-sm text-light-on-surface-variant mt-0.5">{dateText}</p>
          </div>
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => window.print()}
              aria-label="Print invoice"
              className="w-9 h-9 rounded border border-light-outline-variant flex items-center justify-center hover:bg-light-surface-container-low cursor-pointer"
            >
              <Printer className="w-4 h-4" aria-hidden="true" />
            </button>
            <button
              type="button"
              onClick={onClose}
              aria-label="Close"
              className="w-9 h-9 rounded border border-light-outline-variant flex items-center justify-center hover:bg-light-surface-container-low cursor-pointer"
            >
              <X className="w-4 h-4" aria-hidden="true" />
            </button>
          </div>
        </div>

        {/* Customer info */}
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 bg-light-surface-container-low rounded p-4 text-body-sm">
          <div>
            <p className="text-light-on-surface-variant font-label text-label-sm">
              {isBn ? 'ক্রেতার নাম' : 'Customer'}
            </p>
            <p className="font-medium text-light-on-surface mt-0.5">{order.customerName}</p>
            <p className="font-mono text-mono-sm text-light-on-surface-variant mt-0.5">
              {order.phone}
            </p>
          </div>
          <div>
            <p className="text-light-on-surface-variant font-label text-label-sm">
              {isBn ? 'ডেলিভারি ঠিকানা' : 'Delivery Address'}
            </p>
            <p className="text-light-on-surface mt-0.5">{order.address}</p>
            <p className="text-light-secondary font-label text-label-sm mt-1">
              {PAYMENT_LABELS[order.paymentMethod][lang]}
            </p>
          </div>
        </div>

        {/* Status selector */}
        <div className="flex items-center justify-between gap-4 border-b border-light-outline-variant pb-4">
          <span className="font-label text-label-md text-light-on-surface">
            {isBn ? 'অর্ডার স্ট্যাটাস' : 'Order Status'}
          </span>
          <select
            value={order.status}
            onChange={(e) => onChangeStatus(order.id, e.target.value as OrderStatus)}
            className="bg-light-surface-container-lowest border border-light-outline-variant rounded px-3 py-1.5 font-label text-label-md text-light-on-surface focus:border-light-primary focus:outline-none focus:ring-1 focus:ring-light-primary"
          >
            {STATUS_OPTIONS.map((st) => (
              <option key={st} value={st}>
                {STATUS_LABELS[st][lang]}
              </option>
            ))}
          </select>
        </div>

        {/* Items */}
        <div className="flex flex-col gap-2.5">
          {order.items.map((item, idx) => (
            <div
              key={`${order.id}-${item.productId}-${idx}`}
              className="flex items-center gap-3 border-b border-light-outline-variant/60 pb-2.5 last:border-b-0"
            >
              <SmartImage
                src={item.img}
                alt={isBn ? item.productNameBn : item.productNameEn}
                className="w-12 h-12 rounded border border-light-outline-variant object-cover shrink-0 bg-light-surface-container-low"
              />
              <div className="flex-1 min-w-0">
                <p className="font-headline text-label-md text-light-on-surface truncate">
                  {isBn ? item.productNameBn : item.productNameEn}
                </p>
                <p className="text-body-sm text-light-on-surface-variant">
                  {isBn ? item.colorLabelBn : item.colorLabelEn} · {formatNum(item.qty, lang)} ×{' '}
                  {formatPrice(item.unitPrice, lang)}
                </p>
              </div>
              <span className="font-headline text-label-md text-light-on-surface tabular-nums shrink-0">
                {formatPrice(item.unitPrice * item.qty, lang)}
              </span>
            </div>
          ))}
        </div>

        {/* Totals */}
        <div className="bg-light-surface-container-low rounded p-4 flex flex-col gap-1.5 text-body-md">
          <div className="flex justify-between text-light-on-surface-variant">
            <span>{isBn ? 'সাবটোটাল' : 'Subtotal'}</span>
            <span className="tabular-nums">{formatPrice(order.subtotal, lang)}</span>
          </div>
          <div className="flex justify-between text-light-on-surface-variant">
            <span>{isBn ? 'ডেলিভারি চার্জ' : 'Delivery Fee'}</span>
            <span className="tabular-nums">{formatPrice(order.deliveryFee, lang)}</span>
          </div>
          <div className="flex justify-between font-headline text-headline-sm text-light-on-surface border-t border-light-outline-variant pt-2 mt-1">
            <span>{isBn ? 'মোট' : 'Total'}</span>
            <span className="text-light-primary tabular-nums">{formatPrice(order.total, lang)}</span>
          </div>
        </div>
      </div>
    </div>
  );
}
