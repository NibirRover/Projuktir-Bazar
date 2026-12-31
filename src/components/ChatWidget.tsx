import { FormEvent, KeyboardEvent, useEffect, useMemo, useRef, useState } from 'react';
import {
  AlertCircle,
  ArrowUpRight,
  CheckCircle2,
  Loader2,
  MessageCircle,
  Package,
  RotateCcw,
  Send,
  Truck,
  X,
  XCircle,
} from 'lucide-react';
import { formatPrice, Lang, Product } from '../data/store';
import type { OrderStatus, PaymentMethod } from '../types/admin';
import { SmartImage } from './SmartImage';

interface PublicOrderSummary {
  id: string;
  status: OrderStatus;
  statusLabelBn: string;
  statusLabelEn: string;
  statusDescBn: string;
  statusDescEn: string;
  createdAt: string;
  paymentMethod: PaymentMethod;
  paymentLabelBn: string;
  paymentLabelEn: string;
  maskedCustomer: string;
  maskedPhone: string;
  subtotal: number;
  deliveryFee: number;
  total: number;
  items: Array<{
    productId: string;
    productNameBn: string;
    productNameEn: string;
    colorLabelBn: string;
    colorLabelEn: string;
    qty: number;
    unitPrice: number;
  }>;
}

interface ChatMessage {
  id: string;
  role: 'user' | 'assistant';
  text: string;
  recommendedProductIds?: string[];
  matchedOrders?: PublicOrderSummary[];
  isError?: boolean;
}

interface ChatWidgetProps {
  lang: Lang;
  products: Product[];
  onSelectProduct: (productId: string) => void;
}

const PROGRESS_STEPS: Array<{ key: OrderStatus; bn: string; en: string }> = [
  { key: 'pending', bn: 'গৃহীত', en: 'Pending' },
  { key: 'confirmed', bn: 'নিশ্চিত', en: 'Confirmed' },
  { key: 'shipped', bn: 'পথে', en: 'Shipped' },
  { key: 'delivered', bn: 'ডেলিভারড', en: 'Delivered' },
];

const QUICK_PROMPTS: Record<Lang, string[]> = {
  bn: [
    'Sony XM5 এর দাম ও স্পেক্স?',
    'আমার অর্ডার PRJ-2026-480 এর অবস্থান',
    'ডেলিভারি চার্জ ও ওয়ারেন্টি কত?',
    'স্টকে থাকা ল্যাপটপ দেখাও',
  ],
  en: [
    'Price & specs of Sony XM5?',
    'Track order PRJ-2026-480',
    'Delivery fee & warranty info',
    'Show laptops in stock',
  ],
};

const COPY = {
  bn: {
    launcherLabel: 'সাপোর্ট চ্যাট খুলুন',
    title: 'প্রযুক্তি সাপোর্ট',
    subtitle: 'পণ্য ও অর্ডার সহায়তা',
    welcome:
      'আসসালামু আলাইকুম! আমি প্রযুক্তি সাপোর্ট। যেকোনো পণ্যের দাম, স্পেক্স, স্টক অথবা আপনার অর্ডার আইডি (যেমন: PRJ-2026-480) লিখে অর্ডারের অবস্থান জানতে পারেন।',
    placeholder: 'পণ্য বা অর্ডার আইডি লিখুন…',
    sendLabel: 'মেসেজ পাঠান',
    clearLabel: 'নতুন চ্যাট শুরু করুন',
    closeLabel: 'চ্যাট বন্ধ করুন',
    loading: 'উত্তর তৈরি হচ্ছে…',
    inStock: 'স্টকে আছে',
    outOfStock: 'স্টক শেষ',
    viewProduct: 'বিস্তারিত',
    orderTitle: 'অর্ডারের অবস্থান',
    total: 'মোট',
    phone: 'ফোন',
    cancelledNote: 'অর্ডারটি বাতিল হয়েছে',
    networkError: 'সার্ভারে সংযোগ করা যায়নি। একটু পর আবার চেষ্টা করুন।',
    suggestionsHeading: 'সংশ্লিষ্ট পণ্য',
  },
  en: {
    launcherLabel: 'Open support chat',
    title: 'Projukti Support',
    subtitle: 'Product & Order Help',
    welcome:
      'Hello! Ask me about any product price, specs, stock, or send your Order ID (for example: PRJ-2026-480) to check your delivery status.',
    placeholder: 'Ask about a product or order ID…',
    sendLabel: 'Send message',
    clearLabel: 'Start new chat',
    closeLabel: 'Close chat',
    loading: 'Replying…',
    inStock: 'In stock',
    outOfStock: 'Out of stock',
    viewProduct: 'Details',
    orderTitle: 'Order Status',
    total: 'Total',
    phone: 'Phone',
    cancelledNote: 'Order cancelled',
    networkError: 'Could not reach the server. Please try again shortly.',
    suggestionsHeading: 'Matching products',
  },
} as const;

function makeId(): string {
  return `m-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`;
}

function renderCleanText(text: string) {
  const lines = text.split('\n');
  return (
    <div className="space-y-1.5 break-words">
      {lines.map((rawLine, idx) => {
        const line = rawLine.trim();
        if (!line) return <div key={idx} className="h-1" />;
        const isBullet = /^[-•*]\s+/.test(line);
        const content = isBullet ? line.replace(/^[-•*]\s+/, '') : line;
        // Render **bold** segments safely without dangerouslySetInnerHTML
        const parts = content.split(/(\*\*[^*]+\*\*)/g);
        const rendered = parts.map((part, pIdx) => {
          if (part.startsWith('**') && part.endsWith('**') && part.length > 4) {
            return (
              <strong key={pIdx} className="font-semibold text-inherit">
                {part.slice(2, -2)}
              </strong>
            );
          }
          return <span key={pIdx}>{part}</span>;
        });

        if (isBullet) {
          return (
            <div key={idx} className="flex items-start gap-2 pl-0.5">
              <span className="mt-2 h-1.5 w-1.5 rounded-full bg-current opacity-60 shrink-0" aria-hidden="true" />
              <span className="flex-1 leading-relaxed">{rendered}</span>
            </div>
          );
        }
        return (
          <p key={idx} className="leading-relaxed">
            {rendered}
          </p>
        );
      })}
    </div>
  );
}

function OrderStatusCard({ order, lang }: { order: PublicOrderSummary; lang: Lang }) {
  const t = COPY[lang];
  const stepIndex = PROGRESS_STEPS.findIndex((s) => s.key === order.status);
  const isCancelled = order.status === 'cancelled';

  const statusTone = isCancelled
    ? 'bg-red-50 text-red-800 border-red-200'
    : order.status === 'delivered'
      ? 'bg-emerald-50 text-emerald-800 border-emerald-200'
      : order.status === 'shipped'
        ? 'bg-sky-50 text-sky-800 border-sky-200'
        : 'bg-amber-50 text-amber-900 border-amber-200';

  const StatusIcon = isCancelled
    ? XCircle
    : order.status === 'delivered'
      ? CheckCircle2
      : order.status === 'shipped'
        ? Truck
        : Package;

  return (
    <div className="mt-2.5 rounded-lg border border-light-outline-variant bg-light-surface p-3 text-light-on-surface">
      <div className="flex items-center justify-between gap-2 pb-2 border-b border-light-outline-variant/60">
        <div className="min-w-0">
          <div className="text-[11px] font-medium text-light-on-surface-variant">{t.orderTitle}</div>
          <div className="font-mono text-xs font-semibold truncate">#{order.id}</div>
        </div>
        <span
          className={`inline-flex items-center gap-1 rounded px-2 py-0.5 text-[11px] font-semibold border shrink-0 ${statusTone}`}
        >
          <StatusIcon className="w-3 h-3" aria-hidden="true" />
          {lang === 'bn' ? order.statusLabelBn : order.statusLabelEn}
        </span>
      </div>

      {isCancelled ? (
        <div className="mt-2 text-xs text-red-800">{t.cancelledNote}</div>
      ) : (
        <div className="mt-2.5 grid grid-cols-4 gap-1">
          {PROGRESS_STEPS.map((step, idx) => {
            const reached = idx <= stepIndex;
            return (
              <div key={step.key} className="flex flex-col items-center gap-1">
                <div
                  className={`h-1.5 w-full rounded-full ${
                    reached ? 'bg-light-secondary' : 'bg-light-surface-container-highest'
                  }`}
                />
                <span
                  className={`text-[10px] leading-tight text-center ${
                    reached ? 'font-semibold text-light-secondary' : 'text-light-on-surface-variant/70'
                  }`}
                >
                  {lang === 'bn' ? step.bn : step.en}
                </span>
              </div>
            );
          })}
        </div>
      )}

      <div className="mt-2.5 space-y-1 text-xs text-light-on-surface-variant">
        {order.items.map((item, i) => (
          <div key={`${item.productId}-${i}`} className="flex items-center justify-between gap-2">
            <span className="truncate text-light-on-surface">
              {lang === 'bn' ? item.productNameBn : item.productNameEn} ×{item.qty}
            </span>
            <span className="font-mono shrink-0">{formatPrice(item.unitPrice * item.qty, lang)}</span>
          </div>
        ))}
      </div>

      <div className="mt-2 pt-2 border-t border-light-outline-variant/60 flex items-center justify-between text-xs">
        <span className="text-light-on-surface-variant font-mono">
          {t.phone}: {order.maskedPhone}
        </span>
        <span className="font-semibold text-light-primary font-mono">
          {t.total}: {formatPrice(order.total, lang)}
        </span>
      </div>
    </div>
  );
}

export function ChatWidget({ lang, products, onSelectProduct }: ChatWidgetProps) {
  const t = COPY[lang];
  const [open, setOpen] = useState(false);
  const [input, setInput] = useState('');
  const [loading, setLoading] = useState(false);
  const [messages, setMessages] = useState<ChatMessage[]>([]);
  const scrollEndRef = useRef<HTMLDivElement | null>(null);
  const inputRef = useRef<HTMLInputElement | null>(null);

  const productMap = useMemo(() => new Map(products.map((p) => [p.id, p])), [products]);

  useEffect(() => {
    if (!open) return;
    const onKeyDown = (e: globalThis.KeyboardEvent) => {
      if (e.key === 'Escape') setOpen(false);
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [open]);

  useEffect(() => {
    if (open) {
      window.setTimeout(() => inputRef.current?.focus(), 80);
    }
  }, [open]);

  useEffect(() => {
    scrollEndRef.current?.scrollIntoView({ behavior: 'smooth', block: 'end' });
  }, [messages, loading, open]);

  const sendMessage = async (rawText: string) => {
    const trimmed = rawText.trim();
    if (!trimmed || loading) return;

    const historyForApi = messages
      .filter((m) => !m.isError)
      .slice(-8)
      .map((m) => ({ role: m.role, text: m.text }));

    const userMsg: ChatMessage = {
      id: makeId(),
      role: 'user',
      text: trimmed,
    };
    setMessages((prev) => [...prev, userMsg]);
    setInput('');
    setLoading(true);

    try {
      const res = await fetch('/api/chat', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          message: trimmed,
          lang,
          history: historyForApi,
        }),
      });
      const json = (await res.json()) as {
        reply?: string;
        recommendedProductIds?: string[];
        matchedOrders?: PublicOrderSummary[];
        error?: string;
      };

      if (!res.ok) {
        setMessages((prev) => [
          ...prev,
          {
            id: makeId(),
            role: 'assistant',
            text: json.error || t.networkError,
            isError: true,
          },
        ]);
        return;
      }

      setMessages((prev) => [
        ...prev,
        {
          id: makeId(),
          role: 'assistant',
          text: json.reply || '',
          recommendedProductIds: Array.isArray(json.recommendedProductIds)
            ? json.recommendedProductIds
            : undefined,
          matchedOrders: Array.isArray(json.matchedOrders) ? json.matchedOrders : undefined,
        },
      ]);
    } catch {
      setMessages((prev) => [
        ...prev,
        {
          id: makeId(),
          role: 'assistant',
          text: t.networkError,
          isError: true,
        },
      ]);
    } finally {
      setLoading(false);
    }
  };

  const handleSubmit = (e: FormEvent) => {
    e.preventDefault();
    void sendMessage(input);
  };

  const handleInputKeyDown = (e: KeyboardEvent<HTMLInputElement>) => {
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault();
      void sendMessage(input);
    }
  };

  const handleClear = () => {
    setMessages([]);
    setInput('');
    inputRef.current?.focus();
  };

  return (
    <>
      {/* Chat Panel */}
      {open && (
        <section
          role="dialog"
          aria-label={t.title}
          className="fixed bottom-20 right-4 z-50 w-[calc(100vw-2rem)] sm:w-[390px] h-[540px] max-h-[calc(100vh-6.5rem)] flex flex-col rounded-xl bg-light-surface-container-lowest border border-light-outline-variant shadow-xl overflow-hidden fade-enter"
        >
          {/* Header */}
          <div className="flex items-center justify-between gap-3 px-4 py-3 bg-light-primary text-light-on-primary shrink-0">
            <div className="flex items-center gap-2.5 min-w-0">
              <div className="w-8 h-8 rounded-lg bg-white/15 flex items-center justify-center shrink-0">
                <MessageCircle className="w-4 h-4" aria-hidden="true" />
              </div>
              <div className="min-w-0">
                <h2 className="font-headline text-sm font-semibold leading-tight truncate">{t.title}</h2>
                <p className="text-[11px] opacity-85 truncate">{t.subtitle}</p>
              </div>
            </div>
            <div className="flex items-center gap-1 shrink-0">
              {messages.length > 0 && (
                <button
                  type="button"
                  onClick={handleClear}
                  aria-label={t.clearLabel}
                  title={t.clearLabel}
                  className="p-1.5 rounded-md hover:bg-white/15 transition-colors cursor-pointer"
                >
                  <RotateCcw className="w-4 h-4" aria-hidden="true" />
                </button>
              )}
              <button
                type="button"
                onClick={() => setOpen(false)}
                aria-label={t.closeLabel}
                title={t.closeLabel}
                className="p-1.5 rounded-md hover:bg-white/15 transition-colors cursor-pointer"
              >
                <X className="w-4 h-4" aria-hidden="true" />
              </button>
            </div>
          </div>

          {/* Messages */}
          <div className="flex-1 overflow-y-auto px-3.5 py-3.5 space-y-3 bg-light-surface-container-low/60">
            {/* Welcome Message */}
            <div className="flex flex-col items-start gap-2">
              <div className="max-w-[90%] rounded-xl rounded-tl-sm bg-light-surface-container-lowest border border-light-outline-variant/80 px-3.5 py-2.5 text-sm text-light-on-surface shadow-xs leading-relaxed">
                {t.welcome}
              </div>

              {messages.length === 0 && (
                <div className="flex flex-wrap gap-1.5 pt-0.5">
                  {QUICK_PROMPTS[lang].map((prompt) => (
                    <button
                      key={prompt}
                      type="button"
                      onClick={() => void sendMessage(prompt)}
                      className="text-left text-xs font-medium px-2.5 py-1.5 rounded-lg border border-light-outline-variant bg-light-surface-container-lowest text-light-on-surface hover:border-light-primary hover:text-light-primary transition-colors cursor-pointer"
                    >
                      {prompt}
                    </button>
                  ))}
                </div>
              )}
            </div>

            {messages.map((msg) => {
              const isUser = msg.role === 'user';
              const recommendedProducts = (msg.recommendedProductIds ?? [])
                .map((id) => productMap.get(id))
                .filter((p): p is Product => Boolean(p));

              return (
                <div
                  key={msg.id}
                  className={`flex flex-col ${isUser ? 'items-end' : 'items-start'}`}
                >
                  <div
                    className={
                      isUser
                        ? 'max-w-[85%] rounded-xl rounded-tr-sm bg-light-primary text-light-on-primary px-3.5 py-2.5 text-sm leading-relaxed'
                        : msg.isError
                          ? 'max-w-[92%] rounded-xl rounded-tl-sm bg-red-50 border border-red-200 text-red-900 px-3.5 py-2.5 text-xs leading-relaxed flex items-start gap-2'
                          : 'max-w-[92%] rounded-xl rounded-tl-sm bg-light-surface-container-lowest border border-light-outline-variant/80 text-light-on-surface px-3.5 py-2.5 text-sm shadow-xs'
                    }
                  >
                    {msg.isError ? (
                      <>
                        <AlertCircle className="w-4 h-4 shrink-0 mt-0.5 text-red-700" aria-hidden="true" />
                        <span>{msg.text}</span>
                      </>
                    ) : isUser ? (
                      <p className="whitespace-pre-wrap break-words">{msg.text}</p>
                    ) : (
                      <>
                        {renderCleanText(msg.text)}
                        {msg.matchedOrders && msg.matchedOrders.length > 0 && (
                          <div className="space-y-2">
                            {msg.matchedOrders.map((order) => (
                              <OrderStatusCard key={order.id} order={order} lang={lang} />
                            ))}
                          </div>
                        )}
                      </>
                    )}
                  </div>

                  {/* Clickable Product Cards */}
                  {!isUser && !msg.isError && recommendedProducts.length > 0 && (
                    <div className="mt-2 w-[92%] space-y-1.5">
                      <div className="text-[11px] font-medium text-light-on-surface-variant px-0.5">
                        {t.suggestionsHeading}
                      </div>
                      {recommendedProducts.map((product) => (
                        <button
                          key={product.id}
                          type="button"
                          onClick={() => {
                            onSelectProduct(product.id);
                            setOpen(false);
                          }}
                          className="w-full flex items-center gap-2.5 p-2 rounded-lg border border-light-outline-variant/80 bg-light-surface-container-lowest hover:border-light-primary transition-colors text-left cursor-pointer group"
                        >
                          <SmartImage
                            src={product.img}
                            fallbackSrc={product.fallbackImg}
                            alt={product[lang].mobileName}
                            className="w-11 h-11 rounded-md object-cover bg-light-surface-container shrink-0"
                          />
                          <div className="min-w-0 flex-1">
                            <div className="text-xs font-semibold text-light-on-surface truncate group-hover:text-light-primary transition-colors">
                              {product[lang].mobileName}
                            </div>
                            <div className="flex items-center gap-2 mt-0.5">
                              <span className="font-mono text-xs font-semibold text-light-primary">
                                {formatPrice(product.price, lang)}
                              </span>
                              <span
                                className={`text-[10px] font-medium ${
                                  product.inStock ? 'text-light-secondary' : 'text-red-700'
                                }`}
                              >
                                {product.inStock ? t.inStock : t.outOfStock}
                              </span>
                            </div>
                          </div>
                          <span className="inline-flex items-center gap-0.5 text-[11px] font-medium text-light-primary shrink-0 pr-1">
                            {t.viewProduct}
                            <ArrowUpRight className="w-3.5 h-3.5" aria-hidden="true" />
                          </span>
                        </button>
                      ))}
                    </div>
                  )}
                </div>
              );
            })}

            {loading && (
              <div className="flex items-start">
                <div className="inline-flex items-center gap-2 rounded-xl rounded-tl-sm bg-light-surface-container-lowest border border-light-outline-variant/80 px-3.5 py-2 text-xs text-light-on-surface-variant shadow-xs">
                  <Loader2 className="w-3.5 h-3.5 animate-spin text-light-primary" aria-hidden="true" />
                  <span>{t.loading}</span>
                </div>
              </div>
            )}

            <div ref={scrollEndRef} />
          </div>

          {/* Input Bar */}
          <form
            onSubmit={handleSubmit}
            className="flex items-center gap-2 px-3 py-2.5 bg-light-surface-container-lowest border-t border-light-outline-variant shrink-0"
          >
            <input
              ref={inputRef}
              type="text"
              value={input}
              onChange={(e) => setInput(e.target.value)}
              onKeyDown={handleInputKeyDown}
              placeholder={t.placeholder}
              maxLength={1000}
              disabled={loading}
              aria-label={t.placeholder}
              className="flex-1 min-w-0 rounded-lg border border-light-outline-variant bg-light-surface px-3 py-2 text-sm text-light-on-surface placeholder:text-light-on-surface-variant/70 focus:outline-none focus:border-light-primary disabled:opacity-60"
            />
            <button
              type="submit"
              disabled={loading || !input.trim()}
              aria-label={t.sendLabel}
              className="h-9 w-9 rounded-lg bg-light-primary text-light-on-primary flex items-center justify-center shrink-0 hover:opacity-95 disabled:opacity-40 transition-opacity cursor-pointer disabled:cursor-not-allowed"
            >
              <Send className="w-4 h-4" aria-hidden="true" />
            </button>
          </form>
        </section>
      )}

      {/* Compact Floating Launcher */}
      <button
        type="button"
        onClick={() => setOpen((v) => !v)}
        aria-label={open ? t.closeLabel : t.launcherLabel}
        aria-expanded={open}
        className="fixed bottom-4 right-4 z-50 h-12 px-4 rounded-full bg-light-primary text-light-on-primary shadow-lg border border-black/10 inline-flex items-center gap-2 hover:opacity-95 active:scale-[0.98] transition-all cursor-pointer"
      >
        {open ? (
          <X className="w-5 h-5" aria-hidden="true" />
        ) : (
          <>
            <MessageCircle className="w-5 h-5" aria-hidden="true" />
            <span className="hidden sm:inline font-label text-xs font-semibold tracking-wide">
              {t.title}
            </span>
          </>
        )}
      </button>
    </>
  );
}
