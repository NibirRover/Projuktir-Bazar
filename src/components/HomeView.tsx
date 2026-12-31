import {
  ArrowDown,
  Ban,
  CheckCircle2,
  CreditCard,
  Headphones,
  Keyboard,
  Laptop,
  LayoutGrid,
  SearchX,
  ShieldCheck,
  ShoppingCart,
  Smartphone,
  Star,
  Truck,
  Watch,
} from 'lucide-react';
import {
  CATEGORIES,
  CategoryId,
  formatNum,
  formatPrice,
  HERO_IMAGE,
  I18N,
  Lang,
  Product,
} from '../data/store';
import type { StoreSettings } from '../types/admin';
import { SmartImage } from './SmartImage';

export type PriceRange = 'all' | 'under15' | '15to50' | 'above50';
export type SortOption = 'featured' | 'price-asc' | 'price-desc';

interface HomeViewProps {
  lang: Lang;
  products: Product[];
  settings?: StoreSettings | null;
  activeCategory: CategoryId;
  onSelectCategory: (cat: CategoryId) => void;
  priceFilter: PriceRange;
  onPriceFilterChange: (price: PriceRange) => void;
  stockOnly: boolean;
  onToggleStockOnly: () => void;
  sortBy: SortOption;
  onSortChange: (sort: SortOption) => void;
  searchQuery: string;
  onResetFilters: () => void;
  onOpenProduct: (productId: string) => void;
  onAddToCart: (product: Product) => void;
}

function CategoryIcon({ id, className }: { id: CategoryId; className?: string }) {
  switch (id) {
    case 'all':
      return <LayoutGrid className={className} aria-hidden="true" />;
    case 'audio':
      return <Headphones className={className} aria-hidden="true" />;
    case 'laptops':
      return <Laptop className={className} aria-hidden="true" />;
    case 'phones':
      return <Smartphone className={className} aria-hidden="true" />;
    case 'wearables':
      return <Watch className={className} aria-hidden="true" />;
    case 'accessories':
      return <Keyboard className={className} aria-hidden="true" />;
  }
}

export function HomeView({
  lang,
  products,
  settings,
  activeCategory,
  onSelectCategory,
  priceFilter,
  onPriceFilterChange,
  stockOnly,
  onToggleStockOnly,
  sortBy,
  onSortChange,
  searchQuery,
  onResetFilters,
  onOpenProduct,
  onAddToCart,
}: HomeViewProps) {
  const t = I18N[lang];
  const heroImage = settings?.heroImage || HERO_IMAGE;
  const heroBadge =
    lang === 'bn' ? settings?.heroBadgeBn || t.heroBadge : settings?.heroBadgeEn || t.heroBadge;
  const heroTitle =
    lang === 'bn' ? settings?.heroTitleBn || t.heroTitle : settings?.heroTitleEn || t.heroTitle;
  const heroDesc =
    lang === 'bn' ? settings?.heroDescBn || t.heroDesc : settings?.heroDescEn || t.heroDesc;
  const heroDescMobile =
    lang === 'bn'
      ? settings?.heroDescBn || t.heroDescMobile
      : settings?.heroDescEn || t.heroDescMobile;

  const filtered = products
    .filter((p) => {
      if (activeCategory !== 'all' && p.category !== activeCategory) return false;
      if (stockOnly && !p.inStock) return false;
      if (priceFilter === 'under15' && p.price >= 15000) return false;
      if (priceFilter === '15to50' && (p.price < 15000 || p.price > 50000)) return false;
      if (priceFilter === 'above50' && p.price <= 50000) return false;
      const q = searchQuery.trim().toLowerCase();
      if (q) {
        const hay = `${p.bn.name} ${p.bn.short} ${p.en.name} ${p.en.short} ${p.category} ${p.brandTag}`.toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    })
    .sort((a, b) => {
      if (sortBy === 'price-asc') return a.price - b.price;
      if (sortBy === 'price-desc') return b.price - a.price;
      return 0;
    });

  function scrollToCatalog() {
    const el = document.getElementById('catalog');
    if (el) el.scrollIntoView({ behavior: 'smooth', block: 'start' });
  }

  return (
    <main className="flex-1 max-w-7xl w-full mx-auto px-4 py-4 sm:px-page-margin sm:py-gutter-xl flex flex-col gap-6 sm:gap-section fade-enter">
      {/* Editorial Hero Section */}
      <section className="grid grid-cols-1 lg:grid-cols-12 gap-4 sm:gap-gutter-xl items-center bg-light-surface-container-low border border-light-outline-variant rounded-md p-4 sm:p-gutter-lg lg:p-gutter-xl">
        {/* Hero Image: first on mobile, right on desktop */}
        <div className="lg:col-span-6 order-1 lg:order-2">
          <SmartImage
            src={heroImage}
            fallbackSrc={HERO_IMAGE}
            alt="Projukti flagship electronics collection"
            loading="eager"
            className="w-full h-44 sm:h-64 lg:h-80 object-cover rounded sm:rounded-md border border-light-outline-variant bg-light-surface-container"
          />
        </div>

        {/* Hero Copy */}
        <div className="lg:col-span-6 order-2 lg:order-1 flex flex-col gap-3 sm:gap-gutter-lg items-start">
          <span className="inline-flex items-center px-3 py-1 rounded-full bg-light-secondary-container text-light-on-secondary-container font-label text-label-sm sm:text-label-md">
            {heroBadge}
          </span>
          <h1 className="font-headline text-display-lg-mobile lg:text-display-lg text-light-on-surface text-balance">
            {heroTitle}
          </h1>
          <p className="font-body text-body-md sm:text-body-lg text-light-on-surface-variant max-w-prose text-pretty">
            <span className="hidden sm:inline">{heroDesc}</span>
            <span className="sm:hidden">{heroDescMobile}</span>
          </p>
          <div className="flex flex-wrap items-center gap-gutter-md pt-gutter-xs w-full sm:w-auto">
            <button
              type="button"
              onClick={scrollToCatalog}
              className="w-full sm:w-auto shrink-0 inline-flex items-center justify-center gap-gutter-sm bg-light-primary text-light-on-primary font-label text-label-lg px-gutter-xl py-3 sm:py-gutter-md rounded hover:bg-light-primary-container transition-colors duration-120 cursor-pointer"
            >
              <span>{t.heroCta}</span>
              <ArrowDown className="w-4 h-4" aria-hidden="true" />
            </button>
            <button
              type="button"
              onClick={() => {
                onSelectCategory('audio');
                scrollToCatalog();
              }}
              className="hidden sm:inline-flex shrink-0 items-center justify-center gap-gutter-sm bg-light-surface-container-lowest text-light-on-surface border border-light-outline-variant font-label text-label-lg px-gutter-lg py-gutter-md rounded hover:border-light-primary transition-colors duration-120 cursor-pointer"
            >
              <span>{t.heroSecondaryCta}</span>
            </button>
          </div>
        </div>
      </section>

      {/* Categories & Catalog Section */}
      <section id="catalog" className="flex flex-col gap-3 sm:gap-gutter-xl scroll-mt-24">
        <div className="flex items-end justify-between gap-4 sm:border-b sm:border-light-outline-variant sm:pb-gutter-lg">
          <div className="flex flex-col gap-gutter-xs">
            <h2 className="font-headline text-headline-md sm:text-headline-lg text-light-on-surface">
              <span className="hidden sm:inline">{t.catalogTitle}</span>
              <span className="sm:hidden">{t.catalogTitleMobile}</span>
            </h2>
            <p className="hidden sm:block font-body text-body-md text-light-on-surface-variant">
              {t.catalogSubtitle}
            </p>
          </div>
          <span className="font-label text-label-sm sm:text-label-md text-light-on-surface-variant tabular-nums whitespace-nowrap shrink-0">
            <span className="hidden sm:inline">
              {lang === 'bn'
                ? `${formatNum(filtered.length, lang)}টি পণ্য দেখানো হচ্ছে`
                : `Showing ${filtered.length} ${filtered.length === 1 ? 'product' : 'products'}`}
            </span>
            <span className="sm:hidden">
              {lang === 'bn'
                ? `${formatNum(filtered.length, lang)}টি পণ্য`
                : `${filtered.length} items`}
            </span>
          </span>
        </div>

        {/* Category Pills */}
        <div
          className="flex items-center gap-gutter-sm overflow-x-auto no-scrollbar sm:flex-wrap pb-1 sm:pb-0"
          role="tablist"
          aria-label="Product categories"
        >
          {CATEGORIES.map((cat) => {
            const isActive = cat.id === activeCategory;
            return (
              <button
                key={cat.id}
                type="button"
                role="tab"
                aria-selected={isActive}
                onClick={() => onSelectCategory(cat.id)}
                className={`shrink-0 inline-flex items-center gap-1.5 px-3 py-1.5 sm:px-gutter-lg sm:py-gutter-sm rounded-full border transition-colors duration-120 whitespace-nowrap cursor-pointer ${
                  isActive
                    ? 'bg-light-primary text-light-on-primary border-light-primary'
                    : 'bg-light-surface-container-lowest text-light-on-surface border-light-outline-variant hover:border-light-primary'
                }`}
              >
                <CategoryIcon
                  id={cat.id}
                  className={`w-4 h-4 ${isActive ? 'text-light-on-primary' : 'text-light-primary'}`}
                />
                <span className="font-label text-label-sm sm:text-label-md hidden sm:inline">
                  {cat[lang]}
                </span>
                <span className="font-label text-label-sm sm:hidden">
                  {lang === 'bn' ? cat.mobileBn : cat.mobileEn}
                </span>
              </button>
            );
          })}
        </div>

        {/* Filter & Sort Controls */}
        {/* Mobile 2-column compact row */}
        <div className="grid grid-cols-2 gap-gutter-sm sm:hidden">
          <select
            aria-label={t.priceLabel}
            value={priceFilter}
            onChange={(e) => onPriceFilterChange(e.target.value as PriceRange)}
            className="bg-light-surface-container-lowest border border-light-outline-variant rounded px-gutter-sm py-gutter-sm font-body text-body-sm text-light-on-surface focus:border-light-primary focus:outline-none focus:ring-1 focus:ring-light-primary"
          >
            <option value="all">{t.priceAll}</option>
            <option value="under15">{t.priceUnder15}</option>
            <option value="15to50">{t.price15to50}</option>
            <option value="above50">{t.priceAbove50}</option>
          </select>

          <select
            aria-label={t.sortLabel}
            value={sortBy}
            onChange={(e) => onSortChange(e.target.value as SortOption)}
            className="bg-light-surface-container-lowest border border-light-outline-variant rounded px-gutter-sm py-gutter-sm font-body text-body-sm text-light-on-surface focus:border-light-primary focus:outline-none focus:ring-1 focus:ring-light-primary"
          >
            <option value="featured">{t.sortFeatured}</option>
            <option value="price-asc">{t.sortAscMobile}</option>
            <option value="price-desc">{t.sortDescMobile}</option>
          </select>
        </div>

        {/* Desktop & Tablet filter toolbar */}
        <div className="hidden sm:flex flex-wrap items-center justify-between gap-gutter-lg bg-light-surface-container-low border border-light-outline-variant rounded-md p-gutter-md">
          <div className="flex flex-wrap items-center gap-gutter-md">
            <label className="flex items-center gap-gutter-sm">
              <span className="font-label text-label-md text-light-on-surface-variant">
                {t.priceLabel}
              </span>
              <select
                value={priceFilter}
                onChange={(e) => onPriceFilterChange(e.target.value as PriceRange)}
                className="bg-light-surface-container-lowest border border-light-outline-variant rounded px-gutter-md py-gutter-xs font-body text-body-md text-light-on-surface focus:border-light-primary focus:outline-none focus:ring-1 focus:ring-light-primary"
              >
                <option value="all">{t.priceAll}</option>
                <option value="under15">{t.priceUnder15}</option>
                <option value="15to50">{t.price15to50}</option>
                <option value="above50">{t.priceAbove50}</option>
              </select>
            </label>

            <button
              type="button"
              aria-pressed={stockOnly}
              onClick={onToggleStockOnly}
              className={`inline-flex items-center gap-gutter-xs px-gutter-md py-gutter-xs rounded-full border transition-colors duration-120 whitespace-nowrap cursor-pointer ${
                stockOnly
                  ? 'bg-light-secondary-container text-light-on-secondary-container border-light-secondary'
                  : 'bg-light-surface-container-lowest text-light-on-surface border-light-outline-variant hover:border-light-primary'
              }`}
            >
              <CheckCircle2 className="w-4 h-4 text-light-secondary" aria-hidden="true" />
              <span className="font-label text-label-md">{t.inStockOnly}</span>
            </button>
          </div>

          <label className="flex items-center gap-gutter-sm">
            <span className="font-label text-label-md text-light-on-surface-variant">
              {t.sortLabel}
            </span>
            <select
              value={sortBy}
              onChange={(e) => onSortChange(e.target.value as SortOption)}
              className="bg-light-surface-container-lowest border border-light-outline-variant rounded px-gutter-md py-gutter-xs font-body text-body-md text-light-on-surface focus:border-light-primary focus:outline-none focus:ring-1 focus:ring-light-primary"
            >
              <option value="featured">{t.sortFeatured}</option>
              <option value="price-asc">{t.sortAsc}</option>
              <option value="price-desc">{t.sortDesc}</option>
            </select>
          </label>
        </div>

        {/* Product Grid */}
        {filtered.length > 0 ? (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3 sm:gap-gutter-xl items-stretch">
            {filtered.map((product) => {
              const info = product[lang];
              const catObj = CATEGORIES.find((c) => c.id === product.category);
              return (
                <article
                  key={product.id}
                  className="h-full bg-light-surface-container-lowest text-light-on-surface border border-light-outline-variant rounded-md p-3 sm:p-gutter-lg flex flex-row sm:flex-col items-center sm:items-stretch sm:justify-between gap-3 sm:gap-gutter-md hover:border-light-primary transition-colors duration-150"
                >
                  {/* Image */}
                  <button
                    type="button"
                    onClick={() => onOpenProduct(product.id)}
                    className="relative block w-24 h-24 sm:w-full sm:h-auto sm:aspect-square shrink-0 text-left rounded overflow-hidden bg-light-surface-container-low border border-light-outline-variant cursor-pointer group"
                  >
                    <SmartImage
                      src={product.img}
                      fallbackSrc={product.fallbackImg}
                      alt={info.name}
                      className="w-full h-full object-cover transition-transform duration-200 group-hover:scale-[1.03]"
                    />
                  </button>

                  {/* Body */}
                  <div className="flex-1 min-w-0 flex flex-col justify-between gap-1 sm:gap-gutter-md">
                    <div className="flex flex-col gap-1 sm:gap-gutter-md">
                      {/* Desktop category + rating */}
                      <div className="hidden sm:flex items-center justify-between gap-gutter-xs">
                        <span className="font-label text-label-sm text-light-secondary">
                          {catObj ? catObj[lang] : product.category}
                        </span>
                        <span className="inline-flex items-center gap-1 font-mono text-mono-sm text-light-on-surface-variant tabular-nums">
                          <Star
                            className="w-3.5 h-3.5 text-light-primary fill-light-primary"
                            aria-hidden="true"
                          />
                          {formatNum(product.rating, lang)}
                        </span>
                      </div>

                      <div className="flex flex-col gap-0.5 sm:gap-gutter-xs">
                        <button
                          type="button"
                          onClick={() => onOpenProduct(product.id)}
                          className="text-left hover:text-light-primary transition-colors duration-120 cursor-pointer"
                        >
                          <h3 className="font-headline text-label-lg sm:text-headline-sm text-light-on-surface line-clamp-2">
                            <span className="hidden sm:inline">{info.name}</span>
                            <span className="sm:hidden">{info.mobileName}</span>
                          </h3>
                        </button>
                        <p className="font-body text-body-sm text-light-on-surface-variant line-clamp-1 sm:line-clamp-2">
                          <span className="hidden sm:inline">{info.short}</span>
                          <span className="sm:hidden">{info.mobileShort}</span>
                        </p>
                      </div>
                    </div>

                    {/* Price + Actions */}
                    <div className="flex sm:flex-col items-center sm:items-stretch justify-between gap-2 sm:gap-gutter-md pt-1 sm:pt-gutter-sm sm:border-t sm:border-light-outline-variant">
                      <div className="flex items-center justify-between gap-2">
                        <span className="font-headline text-headline-sm text-light-primary tabular-nums whitespace-nowrap">
                          {formatPrice(product.price, lang)}
                        </span>
                        <button
                          type="button"
                          onClick={() => onOpenProduct(product.id)}
                          className="hidden sm:inline-block font-label text-label-md text-light-on-surface-variant hover:text-light-primary underline whitespace-nowrap cursor-pointer"
                        >
                          {t.detailsBtn}
                        </button>
                      </div>

                      <button
                        type="button"
                        disabled={!product.inStock}
                        onClick={() => onAddToCart(product)}
                        className="sm:w-full inline-flex items-center justify-center gap-gutter-xs bg-light-primary text-light-on-primary font-label text-label-md sm:text-label-lg px-3 py-1.5 sm:px-gutter-lg sm:py-gutter-sm rounded hover:bg-light-primary-container transition-colors duration-120 disabled:opacity-50 disabled:cursor-not-allowed whitespace-nowrap shrink-0 cursor-pointer"
                      >
                        <span className="hidden sm:inline-flex items-center gap-1.5">
                          {product.inStock ? (
                            <ShoppingCart className="w-4 h-4" aria-hidden="true" />
                          ) : (
                            <Ban className="w-4 h-4" aria-hidden="true" />
                          )}
                          <span>{product.inStock ? t.addToCart : t.outOfStock}</span>
                        </span>
                        <span className="sm:hidden">
                          {product.inStock ? t.addToCartShort : t.outOfStock}
                        </span>
                      </button>
                    </div>
                  </div>
                </article>
              );
            })}
          </div>
        ) : (
          /* Empty Search State */
          <div className="bg-light-surface-container-low border border-light-outline-variant rounded-md p-8 sm:p-section text-center flex flex-col items-center gap-3 sm:gap-gutter-md">
            <SearchX className="w-10 h-10 sm:w-12 sm:h-12 text-light-on-surface-variant" aria-hidden="true" />
            <h3 className="font-headline text-headline-sm sm:text-headline-md text-light-on-surface">
              {t.emptyTitle}
            </h3>
            <p className="hidden sm:block font-body text-body-md text-light-on-surface-variant max-w-md">
              {t.emptyDesc}
            </p>
            <button
              type="button"
              onClick={onResetFilters}
              className="bg-light-primary text-light-on-primary font-label text-label-md sm:text-label-lg px-gutter-lg py-gutter-sm rounded hover:bg-light-primary-container transition-colors duration-120 cursor-pointer"
            >
              {t.resetBtn}
            </button>
          </div>
        )}
      </section>

      {/* Trust & Service Strip (Desktop & Tablet) */}
      <section className="hidden sm:grid grid-cols-1 md:grid-cols-3 gap-gutter-xl">
        <article className="bg-light-surface-container-lowest border border-light-outline-variant rounded-md p-gutter-lg flex items-start gap-gutter-md">
          <div className="w-10 h-10 rounded bg-light-secondary-container text-light-on-secondary-container flex items-center justify-center shrink-0">
            <ShieldCheck className="w-5 h-5" aria-hidden="true" />
          </div>
          <div className="flex flex-col gap-gutter-xs">
            <h3 className="font-headline text-headline-sm text-light-on-surface">{t.trust1Title}</h3>
            <p className="font-body text-body-sm text-light-on-surface-variant">{t.trust1Desc}</p>
          </div>
        </article>

        <article className="bg-light-surface-container-lowest border border-light-outline-variant rounded-md p-gutter-lg flex items-start gap-gutter-md">
          <div className="w-10 h-10 rounded bg-light-secondary-container text-light-on-secondary-container flex items-center justify-center shrink-0">
            <Truck className="w-5 h-5" aria-hidden="true" />
          </div>
          <div className="flex flex-col gap-gutter-xs">
            <h3 className="font-headline text-headline-sm text-light-on-surface">{t.trust2Title}</h3>
            <p className="font-body text-body-sm text-light-on-surface-variant">{t.trust2Desc}</p>
          </div>
        </article>

        <article className="bg-light-surface-container-lowest border border-light-outline-variant rounded-md p-gutter-lg flex items-start gap-gutter-md">
          <div className="w-10 h-10 rounded bg-light-secondary-container text-light-on-secondary-container flex items-center justify-center shrink-0">
            <CreditCard className="w-5 h-5" aria-hidden="true" />
          </div>
          <div className="flex flex-col gap-gutter-xs">
            <h3 className="font-headline text-headline-sm text-light-on-surface">{t.trust3Title}</h3>
            <p className="font-body text-body-sm text-light-on-surface-variant">{t.trust3Desc}</p>
          </div>
        </article>
      </section>
    </main>
  );
}
