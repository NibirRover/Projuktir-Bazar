import { FormEvent, useEffect, useState } from 'react';
import { AlertCircle, CheckCircle2, Loader2, Minus, Plus, Trash2, X } from 'lucide-react';
import {
  CartItem,
  DELIVERY_FEE,
  formatNum,
  formatPrice,
  I18N,
  Lang,
  Product,
} from '../data/store';
import type { OrderRecord, PaymentMethod } from '../types/admin';
import { SmartImage } from './SmartImage';

interface OrderConfirmation {
  orderId: string;
  customerName: string;
  address: string;
  payment: PaymentMethod;
  total: number;
}

interface CartDrawerProps {
  open: boolean;
  lang: Lang;
  cart: CartItem[];
  products: Product[];
  deliveryFee?: number;
  onClose: () => void;
  onUpdateQty: (productId: string, colorId: string, delta: number) => void;
  onRemoveItem: (productId: string, colorId: string) => void;
  onClearCart: () => void;
  onSelectProduct: (productId: string) => void;
  onOrderCreated?: (order: OrderRecord) => void;
}

export function CartDrawer({
  open,
  lang,
  cart,
  products,
  deliveryFee = DELIVERY_FEE,
  onClose,
  onUpdateQty,
  onRemoveItem,
  onClearCart,
  onSelectProduct,
  onOrderCreated,
}: CartDrawerProps) {
  const t = I18N[lang];
  const [customerName, setCustomerName] = useState('');
  const [phone, setPhone] = useState('');
  const [address, setAddress] = useState('');
  const [paymentMethod, setPaymentMethod] = useState<PaymentMethod>('cod');
  const [submitting, setSubmitting] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [confirmation, setConfirmation] = useState<OrderConfirmation | null>(null);

  useEffect(() => {
    if (!open) return;
    const handleKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    document.body.style.overflow = 'hidden';
    window.addEventListener('keydown', handleKey);
    return () => {
      document.body.style.overflow = '';
      window.removeEventListener('keydown', handleKey);
    };
  }, [open, onClose]);

  useEffect(() => {
    if (open && cart.length > 0 && confirmation) {
      setConfirmation(null);
    }
  }, [open, cart.length, confirmation]);

  if (!open) return null;

  const subtotal = cart.reduce((sum, item) => {
    const product = products.find((p) => p.id === item.productId);
    return sum + (product ? product.price * item.qty : 0);
  }, 0);
  const total = subtotal + deliveryFee;

  async function handleSubmit(e: FormEvent) {
    e.preventDefault();
    if (cart.length === 0 || submitting) return;
    setErrorMsg(null);
    setSubmitting(true);

    try {
      const res = await fetch('/api/orders', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          customerName: customerName.trim(),
          phone: phone.trim(),
          address: address.trim(),
          paymentMethod,
          items: cart.map((i) => ({
            productId: i.productId,
            colorId: i.colorId,
            qty: i.qty,
          })),
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        setErrorMsg(
          typeof data?.error === 'string'
            ? data.error
            : lang === 'bn'
              ? 'অর্ডার জমা দেওয়া যায়নি। আবার চেষ্টা করুন।'
              : 'Could not place order. Please try again.',
        );
        return;
      }

      const created = data.order as OrderRecord;
      setConfirmation({
        orderId: `#${created.id}`,
        customerName: created.customerName,
        address: created.address,
        payment: created.paymentMethod,
        total: created.total,
      });
      onOrderCreated?.(created);
      onClearCart();
    } catch {
      setErrorMsg(
        lang === 'bn'
          ? 'সার্ভারের সাথে সংযোগ পাওয়া যায়নি। আবার চেষ্টা করুন।'
          : 'Network error. Please try again.',
      );
    } finally {
      setSubmitting(false);
    }
  }

  function handleContinue() {
    setCustomerName('');
    setPhone('');
    setAddress('');
    setPaymentMethod('cod');
    setErrorMsg(null);
    setConfirmation(null);
    onClose();
  }

  const paymentLabels: Record<PaymentMethod, string> = {
    cod: t.payCod,
    bkash: t.payBkash,
    nagad: t.payNagad,
  };

  return (
    <div
      className="fixed inset-0 z-50 flex justify-end bg-light-on-surface/40 fade-enter"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
      role="dialog"
      aria-modal="true"
      aria-label={t.cartTitle}
    >
      <aside className="bg-light-surface-container-lowest border-l border-light-outline-variant w-full sm:max-w-md h-full flex flex-col justify-between p-4 sm:p-gutter-xl overflow-y-auto drawer-enter">
        <div className="flex flex-col gap-4 sm:gap-gutter-lg">
          {/* Header */}
          <div className="flex items-center justify-between border-b border-light-outline-variant pb-3 sm:pb-gutter-md">
            <h3 className="font-headline text-headline-md text-light-on-surface">{t.cartTitle}</h3>
            <button
              type="button"
              onClick={onClose}
              aria-label="Close cart"
              className="inline-flex items-center justify-center w-9 h-9 sm:w-10 sm:h-10 bg-light-surface-container-lowest text-light-on-surface border border-light-outline-variant rounded hover:bg-light-surface-container-low transition-colors cursor-pointer"
            >
              <X className="w-5 h-5" aria-hidden="true" />
            </button>
          </div>

          {/* Confirmation State */}
          {confirmation ? (
            <div className="bg-light-secondary-container text-light-on-secondary-container rounded-md p-6 sm:p-gutter-xl flex flex-col items-center text-center gap-3 sm:gap-gutter-md">
              <CheckCircle2 className="w-12 h-12" aria-hidden="true" />
              <h4 className="font-headline text-headline-sm sm:text-headline-md">
                {t.orderSuccessTitle}
              </h4>
              <p className="font-body text-body-sm sm:text-body-md">
                {t.orderSuccessPrefix}{' '}
                <span className="font-mono font-semibold">{confirmation.orderId}</span>
                {t.orderSuccessSuffix}
              </p>
              <div className="w-full bg-light-surface-container-lowest/85 text-light-on-surface rounded p-3 text-left flex flex-col gap-1 text-body-sm border border-light-secondary/20">
                <div className="flex justify-between gap-2">
                  <span className="text-light-on-surface-variant">{t.nameLabel}:</span>
                  <span className="font-medium text-right">{confirmation.customerName}</span>
                </div>
                <div className="flex justify-between gap-2">
                  <span className="text-light-on-surface-variant">{t.payLabel}:</span>
                  <span className="font-medium text-right">
                    {paymentLabels[confirmation.payment]}
                  </span>
                </div>
                <div className="flex justify-between gap-2">
                  <span className="text-light-on-surface-variant">{t.totalLabel}:</span>
                  <span className="font-headline font-semibold text-light-primary tabular-nums">
                    {formatPrice(confirmation.total, lang)}
                  </span>
                </div>
              </div>
              <button
                type="button"
                onClick={handleContinue}
                className="bg-light-primary text-light-on-primary font-label text-label-md sm:text-label-lg px-gutter-lg py-gutter-sm rounded hover:bg-light-primary-container transition-colors cursor-pointer"
              >
                {t.continueShopBtn}
              </button>
            </div>
          ) : (
            <>
              {/* Cart Items */}
              {cart.length === 0 ? (
                <div className="py-10 text-center flex flex-col items-center gap-3">
                  <p className="font-body text-body-md text-light-on-surface-variant">
                    {t.emptyCartMsg}
                  </p>
                  <button
                    type="button"
                    onClick={onClose}
                    className="bg-light-primary text-light-on-primary font-label text-label-md px-gutter-lg py-gutter-sm rounded hover:bg-light-primary-container transition-colors cursor-pointer"
                  >
                    {t.continueShopBtn}
                  </button>
                </div>
              ) : (
                <>
                  <div className="flex flex-col gap-gutter-sm sm:gap-gutter-md">
                    {cart.map((item) => {
                      const product = products.find((p) => p.id === item.productId);
                      if (!product) return null;
                      const color =
                        product.colors.find((c) => c.id === item.colorId) ?? product.colors[0];

                      return (
                        <div
                          key={`${item.productId}-${item.colorId}`}
                          className="flex items-center gap-3 bg-light-surface-container-low border border-light-outline-variant rounded p-2.5 sm:p-gutter-sm"
                        >
                          <button
                            type="button"
                            onClick={() => {
                              onSelectProduct(product.id);
                              onClose();
                            }}
                            className="w-12 h-12 sm:w-16 sm:h-16 rounded border border-light-outline-variant overflow-hidden shrink-0 bg-light-surface-container-lowest cursor-pointer"
                          >
                            <SmartImage
                              src={product.img}
                              fallbackSrc={product.fallbackImg}
                              alt={product[lang].name}
                              className="w-full h-full object-cover"
                            />
                          </button>

                          <div className="flex-1 min-w-0 flex flex-col gap-0.5">
                            <button
                              type="button"
                              onClick={() => {
                                onSelectProduct(product.id);
                                onClose();
                              }}
                              className="text-left hover:text-light-primary transition-colors cursor-pointer"
                            >
                              <p className="font-headline text-label-md sm:text-label-lg text-light-on-surface truncate">
                                {product[lang].mobileName}
                              </p>
                            </button>
                            <p className="font-body text-body-sm text-light-on-surface-variant truncate">
                              {color[lang]}
                            </p>
                            <p className="font-headline text-label-sm sm:text-label-md text-light-primary tabular-nums">
                              {formatPrice(product.price, lang)}
                            </p>
                          </div>

                          <div className="flex flex-col items-end gap-1.5 shrink-0">
                            <div className="flex items-center gap-1">
                              <button
                                type="button"
                                onClick={() => onUpdateQty(item.productId, item.colorId, -1)}
                                aria-label="Decrease quantity"
                                className="w-7 h-7 rounded border border-light-outline-variant bg-light-surface-container-lowest text-light-on-surface flex items-center justify-center hover:border-light-primary cursor-pointer"
                              >
                                <Minus className="w-3.5 h-3.5" aria-hidden="true" />
                              </button>
                              <span className="w-6 text-center font-mono text-mono-sm tabular-nums">
                                {formatNum(item.qty, lang)}
                              </span>
                              <button
                                type="button"
                                onClick={() => onUpdateQty(item.productId, item.colorId, 1)}
                                aria-label="Increase quantity"
                                className="w-7 h-7 rounded border border-light-outline-variant bg-light-surface-container-lowest text-light-on-surface flex items-center justify-center hover:border-light-primary cursor-pointer"
                              >
                                <Plus className="w-3.5 h-3.5" aria-hidden="true" />
                              </button>
                            </div>
                            <button
                              type="button"
                              onClick={() => onRemoveItem(item.productId, item.colorId)}
                              aria-label={t.removeItem}
                              className="inline-flex items-center gap-1 text-[11px] text-light-on-surface-variant hover:text-light-error transition-colors cursor-pointer"
                            >
                              <Trash2 className="w-3 h-3" aria-hidden="true" />
                              <span>{t.removeItem}</span>
                            </button>
                          </div>
                        </div>
                      );
                    })}
                  </div>

                  {/* Summary & Checkout Form */}
                  <div className="flex flex-col gap-3 sm:gap-gutter-md border-t border-light-outline-variant pt-4 sm:pt-gutter-lg">
                    <div className="flex flex-col gap-gutter-xs bg-light-surface-container-low rounded p-3 sm:p-gutter-md">
                      <div className="flex justify-between font-body text-body-md text-light-on-surface-variant">
                        <span>{t.subtotalLabel}</span>
                        <span className="tabular-nums">{formatPrice(subtotal, lang)}</span>
                      </div>
                      <div className="flex justify-between font-body text-body-md text-light-on-surface-variant">
                        <span>{t.deliveryLabel}</span>
                        <span className="tabular-nums">{formatPrice(deliveryFee, lang)}</span>
                      </div>
                      <div className="flex justify-between font-headline text-headline-sm text-light-on-surface border-t border-light-outline-variant pt-gutter-xs mt-gutter-xs">
                        <span>{t.totalLabel}</span>
                        <span className="text-light-primary tabular-nums">
                          {formatPrice(total, lang)}
                        </span>
                      </div>
                    </div>

                    {errorMsg && (
                      <div
                        role="alert"
                        className="flex items-start gap-2 bg-light-error-container text-light-on-error-container rounded p-3 text-body-sm"
                      >
                        <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" aria-hidden="true" />
                        <span>{errorMsg}</span>
                      </div>
                    )}

                    <form onSubmit={handleSubmit} className="flex flex-col gap-3 sm:gap-gutter-md">
                      <div className="flex flex-col gap-gutter-xs">
                        <label
                          htmlFor="cust-name"
                          className="font-label text-label-md text-light-on-surface"
                        >
                          {t.nameLabel}
                        </label>
                        <input
                          id="cust-name"
                          type="text"
                          required
                          minLength={2}
                          value={customerName}
                          onChange={(e) => setCustomerName(e.target.value)}
                          placeholder={t.namePlaceholder}
                          className="bg-light-surface-container-lowest border border-light-outline-variant rounded px-gutter-md py-gutter-sm font-body text-body-md text-light-on-surface focus:border-light-primary focus:outline-none focus:ring-1 focus:ring-light-primary"
                        />
                      </div>

                      <div className="flex flex-col gap-gutter-xs">
                        <label
                          htmlFor="cust-phone"
                          className="font-label text-label-md text-light-on-surface"
                        >
                          {t.phoneLabel}
                        </label>
                        <input
                          id="cust-phone"
                          type="tel"
                          required
                          minLength={7}
                          value={phone}
                          onChange={(e) => setPhone(e.target.value)}
                          placeholder={t.phonePlaceholder}
                          className="bg-light-surface-container-lowest border border-light-outline-variant rounded px-gutter-md py-gutter-sm font-mono text-mono-sm text-light-on-surface focus:border-light-primary focus:outline-none focus:ring-1 focus:ring-light-primary"
                        />
                      </div>

                      <div className="flex flex-col gap-gutter-xs">
                        <label
                          htmlFor="cust-addr"
                          className="font-label text-label-md text-light-on-surface"
                        >
                          {t.addrLabel}
                        </label>
                        <input
                          id="cust-addr"
                          type="text"
                          required
                          minLength={5}
                          value={address}
                          onChange={(e) => setAddress(e.target.value)}
                          placeholder={t.addrPlaceholder}
                          className="bg-light-surface-container-lowest border border-light-outline-variant rounded px-gutter-md py-gutter-sm font-body text-body-md text-light-on-surface focus:border-light-primary focus:outline-none focus:ring-1 focus:ring-light-primary"
                        />
                      </div>

                      <div className="flex flex-col gap-gutter-xs">
                        <label
                          htmlFor="pay-method"
                          className="font-label text-label-md text-light-on-surface"
                        >
                          {t.payLabel}
                        </label>
                        <select
                          id="pay-method"
                          value={paymentMethod}
                          onChange={(e) => setPaymentMethod(e.target.value as PaymentMethod)}
                          className="bg-light-surface-container-lowest border border-light-outline-variant rounded px-gutter-md py-gutter-sm font-body text-body-md text-light-on-surface focus:border-light-primary focus:outline-none focus:ring-1 focus:ring-light-primary"
                        >
                          <option value="cod">{t.payCod}</option>
                          <option value="bkash">{t.payBkash}</option>
                          <option value="nagad">{t.payNagad}</option>
                        </select>
                      </div>

                      <button
                        type="submit"
                        disabled={submitting}
                        className="w-full inline-flex items-center justify-center gap-2 bg-light-primary text-light-on-primary font-label text-label-lg px-gutter-lg py-gutter-md rounded hover:bg-light-primary-container transition-colors duration-120 disabled:opacity-60 cursor-pointer"
                      >
                        {submitting && <Loader2 className="w-4 h-4 animate-spin" aria-hidden="true" />}
                        <span>{t.confirmOrderBtn}</span>
                      </button>
                    </form>
                  </div>
                </>
              )}
            </>
          )}
        </div>
      </aside>
    </div>
  );
}
