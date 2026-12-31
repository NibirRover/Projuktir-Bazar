import { FormEvent, useRef, useState } from 'react';
import { Search, ShoppingBag, X, Zap } from 'lucide-react';
import { formatNum, formatPrice, I18N, Lang, Product } from '../data/store';
import type { StoreSettings } from '../types/admin';
import { SmartImage } from './SmartImage';

interface HeaderProps {
  lang: Lang;
  onChangeLang: (lang: Lang) => void;
  searchQuery: string;
  onSearchChange: (q: string) => void;
  onSearchSubmit: (q: string) => void;
  cartCount: number;
  onOpenCart: () => void;
  onGoHome: () => void;
  isDetailView: boolean;
  products: Product[];
  onSelectProduct: (productId: string) => void;
  settings?: StoreSettings | null;
}

export function Header({
  lang,
  onChangeLang,
  searchQuery,
  onSearchChange,
  onSearchSubmit,
  cartCount,
  onOpenCart,
  onGoHome,
  isDetailView,
  products,
  onSelectProduct,
  settings,
}: HeaderProps) {
  const t = I18N[lang];
  const [searchFocused, setSearchFocused] = useState(false);
  const blurTimerRef = useRef<number | null>(null);

  const trimmed = searchQuery.trim().toLowerCase();
  const quickMatches =
    isDetailView && trimmed.length > 0
      ? products
          .filter((p) => {
            const hay = `${p.bn.name} ${p.bn.short} ${p.en.name} ${p.en.short} ${p.category}`.toLowerCase();
            return hay.includes(trimmed);
          })
          .slice(0, 4)
      : [];

  function handleSubmit(e: FormEvent) {
    e.preventDefault();
    setSearchFocused(false);
    onSearchSubmit(searchQuery);
  }

  function handleFocus() {
    if (blurTimerRef.current) window.clearTimeout(blurTimerRef.current);
    setSearchFocused(true);
  }

  function handleBlur() {
    blurTimerRef.current = window.setTimeout(() => setSearchFocused(false), 160);
  }

  return (
    <>
      {/* Top Announcement Bar (Desktop & Tablet) */}
      <div className="hidden sm:block bg-light-inverse-surface text-light-inverse-on-surface py-gutter-xs px-page-margin">
        <div className="max-w-7xl mx-auto flex items-center justify-between gap-4">
          <p className="font-label text-label-sm">
            {settings ? (lang === 'bn' ? settings.promoBarBn : settings.promoBarEn) : t.promoBar}
          </p>
          <span className="font-mono text-mono-sm whitespace-nowrap shrink-0 tabular-nums">
            {settings
              ? `${lang === 'bn' ? 'হটলাইন' : 'Hotline'}: ${settings.hotline}`
              : t.hotline}
          </span>
        </div>
      </div>

      {/* Sticky Header */}
      <header className="sticky top-0 z-30 bg-light-surface-container-lowest border-b border-light-outline-variant">
        <div className="max-w-7xl mx-auto px-4 py-3 sm:px-page-margin sm:py-gutter-lg flex flex-wrap items-center justify-between gap-3 lg:gap-gutter-xl">
          {/* Brand */}
          <button
            type="button"
            onClick={onGoHome}
            className="flex items-center gap-gutter-sm shrink-0 text-left focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-light-primary rounded cursor-pointer"
          >
            <div className="w-9 h-9 sm:w-10 sm:h-10 rounded bg-light-primary text-light-on-primary flex items-center justify-center shrink-0">
              <Zap className="w-5 h-5 sm:w-6 sm:h-6" strokeWidth={2.2} aria-hidden="true" />
            </div>
            <div className="flex flex-col">
              <span className="font-headline text-headline-sm text-light-on-surface leading-none whitespace-nowrap">
                {t.brandName}
              </span>
              <span className="hidden sm:block font-label text-label-sm text-light-on-surface-variant whitespace-nowrap mt-0.5">
                {t.brandSub}
              </span>
            </div>
          </button>

          {/* Searchbar */}
          <div className="order-3 lg:order-2 relative w-full lg:w-auto lg:flex-1 lg:max-w-xl">
            <form
              onSubmit={handleSubmit}
              role="search"
              className="flex items-center w-full bg-light-surface-container-lowest border border-light-outline-variant rounded px-gutter-md py-gutter-xs focus-within:border-light-primary focus-within:ring-1 focus-within:ring-light-primary transition-colors duration-120"
            >
              <input
                id="search-input"
                type="search"
                value={searchQuery}
                onChange={(e) => onSearchChange(e.target.value)}
                onFocus={handleFocus}
                onBlur={handleBlur}
                aria-label={t.searchPlaceholder}
                placeholder={t.searchPlaceholder}
                className="w-full bg-transparent border-0 text-light-on-surface placeholder:text-light-on-surface-variant font-body text-body-md focus:outline-none focus:ring-0 p-gutter-xs min-w-0"
              />
              {searchQuery && (
                <button
                  type="button"
                  onClick={() => onSearchChange('')}
                  aria-label="Clear search"
                  className="inline-flex items-center justify-center text-light-on-surface-variant hover:text-light-primary p-1 transition-colors cursor-pointer"
                >
                  <X className="w-4 h-4" aria-hidden="true" />
                </button>
              )}
              <button
                type="submit"
                aria-label="Submit search"
                className="inline-flex items-center justify-center text-light-on-surface-variant hover:text-light-primary p-gutter-xs transition-colors cursor-pointer"
              >
                <Search className="w-[18px] h-[18px]" aria-hidden="true" />
              </button>
            </form>

            {/* Quick results popover when searching on PDP */}
            {searchFocused && quickMatches.length > 0 && (
              <div className="absolute left-0 right-0 top-full mt-1.5 bg-light-surface-container-lowest border border-light-outline-variant rounded-md overflow-hidden z-40 shadow-sm">
                {quickMatches.map((product) => (
                  <button
                    key={product.id}
                    type="button"
                    onMouseDown={(e) => e.preventDefault()}
                    onClick={() => {
                      setSearchFocused(false);
                      onSelectProduct(product.id);
                    }}
                    className="w-full flex items-center gap-3 px-3 py-2.5 text-left hover:bg-light-surface-container-low border-b border-light-outline-variant/60 last:border-b-0 transition-colors cursor-pointer"
                  >
                    <SmartImage
                      src={product.img}
                      fallbackSrc={product.fallbackImg}
                      alt={product[lang].name}
                      className="w-10 h-10 object-cover rounded border border-light-outline-variant shrink-0 bg-light-surface-container-low"
                    />
                    <div className="flex-1 min-w-0">
                      <p className="font-headline text-label-md text-light-on-surface truncate">
                        {product[lang].name}
                      </p>
                      <p className="font-body text-body-sm text-light-on-surface-variant truncate">
                        {product[lang].short}
                      </p>
                    </div>
                    <span className="font-headline text-label-md text-light-primary tabular-nums shrink-0">
                      {formatPrice(product.price, lang)}
                    </span>
                  </button>
                ))}
              </div>
            )}
          </div>

          {/* Actions: Language Switcher + Cart */}
          <div className="order-2 lg:order-3 flex items-center gap-gutter-sm lg:gap-gutter-md shrink-0">
            <div
              className="inline-flex items-center bg-light-surface-container-low border border-light-outline-variant rounded-full p-gutter-xs"
              role="group"
              aria-label="Language switcher"
            >
              <button
                type="button"
                onClick={() => onChangeLang('bn')}
                aria-pressed={lang === 'bn'}
                className={`px-2.5 sm:px-gutter-md py-gutter-xs rounded-full font-label text-label-sm sm:text-label-md whitespace-nowrap shrink-0 transition-colors duration-120 cursor-pointer ${
                  lang === 'bn'
                    ? 'bg-light-primary text-light-on-primary'
                    : 'text-light-on-surface-variant hover:text-light-on-surface'
                }`}
              >
                বাংলা
              </button>
              <button
                type="button"
                onClick={() => onChangeLang('en')}
                aria-pressed={lang === 'en'}
                className={`px-2.5 sm:px-gutter-md py-gutter-xs rounded-full font-label text-label-sm sm:text-label-md whitespace-nowrap shrink-0 transition-colors duration-120 cursor-pointer ${
                  lang === 'en'
                    ? 'bg-light-primary text-light-on-primary'
                    : 'text-light-on-surface-variant hover:text-light-on-surface'
                }`}
              >
                EN
              </button>
            </div>

            {/* Mobile compact cart button */}
            <button
              type="button"
              onClick={onOpenCart}
              aria-label={`${t.cartBtn} (${formatNum(cartCount, lang)})`}
              className="sm:hidden relative inline-flex items-center justify-center w-10 h-10 rounded bg-light-primary text-light-on-primary hover:bg-light-primary-container transition-colors duration-120 cursor-pointer"
            >
              <ShoppingBag className="w-[18px] h-[18px]" aria-hidden="true" />
              <span className="absolute -top-1 -right-1 min-w-5 h-5 px-gutter-xs rounded-full bg-light-secondary text-light-on-secondary font-mono text-mono-sm flex items-center justify-center tabular-nums">
                {formatNum(cartCount, lang)}
              </span>
            </button>

            {/* Desktop cart button */}
            <button
              type="button"
              onClick={onOpenCart}
              className="hidden sm:inline-flex items-center justify-center gap-gutter-sm bg-light-primary text-light-on-primary font-label text-label-lg px-gutter-md lg:px-gutter-lg py-gutter-sm rounded hover:bg-light-primary-container transition-colors duration-120 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-light-primary whitespace-nowrap shrink-0 cursor-pointer"
            >
              <ShoppingBag className="w-[18px] h-[18px]" aria-hidden="true" />
              <span>{t.cartBtn}</span>
              <span className="inline-flex items-center justify-center min-w-5 h-5 px-gutter-xs rounded-full bg-light-surface-container-lowest text-light-primary font-mono text-mono-sm tabular-nums">
                {formatNum(cartCount, lang)}
              </span>
            </button>
          </div>
        </div>
      </header>
    </>
  );
}
