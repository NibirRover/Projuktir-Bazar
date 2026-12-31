import { useEffect, useState } from 'react';
import {
  ArrowLeft,
  Ban,
  Minus,
  Plus,
  RefreshCw,
  ShieldCheck,
  ShoppingCart,
  Star,
  Truck,
} from 'lucide-react';
import {
  formatNum,
  formatPrice,
  getDiscountPercent,
  I18N,
  Lang,
  Product,
} from '../data/store';
import { SmartImage } from './SmartImage';

type DetailTab = 'specs' | 'reviews' | 'warranty';

interface ProductDetailViewProps {
  lang: Lang;
  product: Product;
  relatedProducts: Product[];
  onBackHome: () => void;
  onSelectProduct: (productId: string) => void;
  onAddToCart: (product: Product, colorId: string, qty: number, openDrawer?: boolean) => void;
}

export function ProductDetailView({
  lang,
  product,
  relatedProducts,
  onBackHome,
  onSelectProduct,
  onAddToCart,
}: ProductDetailViewProps) {
  const t = I18N[lang];
  const info = product[lang];

  const [activeGalleryIdx, setActiveGalleryIdx] = useState(0);
  const [selectedColorId, setSelectedColorId] = useState(product.colors[0].id);
  const [quantity, setQuantity] = useState(1);
  const [activeTab, setActiveTab] = useState<DetailTab>('specs');

  // Reset local PDP state whenever the viewed product changes
  useEffect(() => {
    setActiveGalleryIdx(0);
    setSelectedColorId(product.colors[0].id);
    setQuantity(1);
    setActiveTab('specs');
  }, [product]);

  const activeImage = product.gallery[activeGalleryIdx] ?? product.gallery[0];
  const selectedColor =
    product.colors.find((c) => c.id === selectedColorId) ?? product.colors[0];
  const discountPct = getDiscountPercent(product.price, product.oldPrice);

  return (
    <main className="flex-1 max-w-7xl w-full mx-auto px-4 py-4 sm:px-page-margin sm:py-gutter-xl flex flex-col gap-4 sm:gap-section fade-enter">
      {/* Breadcrumb (Desktop) / Back Link (Mobile) */}
      <nav
        aria-label="Breadcrumb"
        className="flex items-center gap-gutter-sm font-label text-label-md text-light-on-surface-variant"
      >
        <button
          type="button"
          onClick={onBackHome}
          className="inline-flex items-center gap-gutter-xs hover:text-light-primary transition-colors duration-120 cursor-pointer"
        >
          <ArrowLeft className="w-4 h-4" aria-hidden="true" />
          <span className="hidden sm:inline">{t.breadHome}</span>
          <span className="sm:hidden">{t.backToShop}</span>
        </button>
        <span className="hidden sm:inline" aria-hidden="true">
          /
        </span>
        <span className="hidden sm:inline">{info.breadcrumbCat}</span>
        <span className="hidden sm:inline" aria-hidden="true">
          /
        </span>
        <span className="hidden sm:inline text-light-on-surface truncate">{info.mobileName}</span>
      </nav>

      {/* Product Hero Split */}
      <section className="grid grid-cols-1 lg:grid-cols-12 gap-4 sm:gap-gutter-xl items-start">
        {/* Left: Gallery */}
        <div className="lg:col-span-6 flex flex-col gap-gutter-sm sm:gap-gutter-md">
          <div className="bg-light-surface-container-lowest border border-light-outline-variant rounded-md p-3 sm:p-gutter-lg">
            <SmartImage
              src={activeImage.src}
              fallbackSrc={activeImage.fallbackSrc}
              alt={activeImage.alt}
              loading="eager"
              className="w-full aspect-square object-cover rounded bg-light-surface-container-low"
            />
          </div>

          <div className="grid grid-cols-3 gap-gutter-sm sm:gap-gutter-md">
            {product.gallery.map((item, idx) => {
              const isSelected = idx === activeGalleryIdx;
              return (
                <button
                  key={`${product.id}-thumb-${idx}`}
                  type="button"
                  onClick={() => setActiveGalleryIdx(idx)}
                  aria-label={`View image ${idx + 1}`}
                  aria-pressed={isSelected}
                  className={`rounded p-gutter-xs bg-light-surface-container-lowest overflow-hidden transition-colors duration-120 cursor-pointer ${
                    isSelected
                      ? 'border-2 border-light-primary'
                      : 'border border-light-outline-variant hover:border-light-primary'
                  }`}
                >
                  <SmartImage
                    src={item.src}
                    fallbackSrc={item.fallbackSrc}
                    alt={item.alt}
                    className="w-full h-16 sm:h-24 object-cover rounded-sm"
                  />
                </button>
              );
            })}
          </div>
        </div>

        {/* Right: Product Info & Purchase Actions */}
        <div className="lg:col-span-6 flex flex-col gap-3 sm:gap-gutter-lg bg-light-surface-container-lowest border border-light-outline-variant rounded-md p-4 sm:p-gutter-xl">
          {/* Stock + SKU row */}
          <div className="flex flex-wrap items-center justify-between gap-gutter-sm">
            <span
              className={`inline-flex items-center px-3 py-1 rounded-full font-label text-label-sm sm:text-label-md ${
                product.inStock
                  ? 'bg-light-secondary-container text-light-on-secondary-container'
                  : 'bg-light-error-container text-light-on-error-container'
              }`}
            >
              <span className="hidden sm:inline">
                {product.inStock ? t.inStockBadge : t.outOfStockBadge}
              </span>
              <span className="sm:hidden">
                {product.inStock
                  ? lang === 'bn'
                    ? 'স্টকে আছে'
                    : 'In Stock'
                  : t.outOfStock}
              </span>
            </span>

            <span className="hidden sm:inline font-mono text-mono-sm text-light-on-surface-variant">
              SKU: {product.sku}
            </span>

            {/* Mobile rating beside stock badge */}
            <span className="sm:hidden inline-flex items-center gap-1 font-mono text-mono-sm text-light-on-surface tabular-nums">
              <Star className="w-3.5 h-3.5 text-light-primary fill-light-primary" aria-hidden="true" />
              <span>
                {formatNum(product.rating, lang)} ({formatNum(product.reviewCount, lang)})
              </span>
            </span>
          </div>

          {/* Title & Desktop Rating */}
          <div className="flex flex-col gap-gutter-xs">
            <h1 className="font-headline text-headline-md sm:text-headline-lg text-light-on-surface text-balance">
              {info.name}
            </h1>
            <div className="hidden sm:flex items-center gap-gutter-md">
              <span className="inline-flex items-center gap-1 font-mono text-mono-sm text-light-on-surface tabular-nums">
                <Star className="w-4 h-4 text-light-primary fill-light-primary" aria-hidden="true" />
                <span>
                  {formatNum(product.rating, lang)} ({formatNum(product.reviewCount, lang)}
                  {lang === 'bn' ? t.reviewsWord : ` ${t.reviewsWord}`})
                </span>
              </span>
              <span className="text-light-outline-variant" aria-hidden="true">
                •
              </span>
              <span className="font-label text-label-md text-light-secondary">
                {product.brandTag}
              </span>
            </div>
          </div>

          {/* Pricing Block */}
          <div className="flex flex-wrap items-baseline gap-2 sm:gap-gutter-md sm:bg-light-surface-container-low sm:border sm:border-light-outline-variant sm:rounded sm:p-gutter-md">
            <span className="font-headline text-headline-md sm:text-headline-lg text-light-primary tabular-nums">
              {formatPrice(product.price, lang)}
            </span>
            {product.oldPrice > product.price && (
              <>
                <span className="font-body text-body-md sm:text-body-lg text-light-on-surface-variant line-through tabular-nums">
                  {formatPrice(product.oldPrice, lang)}
                </span>
                <span className="px-gutter-sm py-gutter-xs rounded-full bg-light-primary/10 text-light-primary font-label text-label-sm tabular-nums">
                  {lang === 'bn'
                    ? `${formatNum(discountPct, lang)}% ${t.saveWord}`
                    : `${t.saveWord} ${discountPct}%`}
                </span>
              </>
            )}
          </div>

          <p className="font-body text-body-md text-light-on-surface-variant text-pretty">
            {info.summary}
          </p>

          {/* Color / Variant Selector */}
          <div className="flex flex-col gap-gutter-xs sm:gap-gutter-sm">
            <span className="font-label text-label-md text-light-on-surface">
              <span className="hidden sm:inline">{t.colorLabel} </span>
              <span className="sm:hidden">{t.colorLabelShort} </span>
              <span className="text-light-primary">{selectedColor[lang]}</span>
            </span>
            <div className="flex flex-wrap items-center gap-gutter-xs sm:gap-gutter-sm">
              {product.colors.map((color) => {
                const isSelected = color.id === selectedColorId;
                return (
                  <button
                    key={color.id}
                    type="button"
                    aria-pressed={isSelected}
                    onClick={() => setSelectedColorId(color.id)}
                    className={`px-3 py-1 sm:px-gutter-md sm:py-gutter-xs rounded-full border font-label text-label-sm sm:text-label-md transition-colors duration-120 whitespace-nowrap cursor-pointer ${
                      isSelected
                        ? 'border-light-primary bg-light-primary text-light-on-primary'
                        : 'border-light-outline-variant bg-light-surface-container-lowest text-light-on-surface hover:border-light-primary'
                    }`}
                  >
                    {color[lang]}
                  </button>
                );
              })}
            </div>
          </div>

          {/* Quantity + Action Buttons */}
          <div className="flex flex-wrap items-center gap-gutter-sm sm:gap-gutter-md pt-3 sm:pt-gutter-sm border-t border-light-outline-variant">
            <div className="inline-flex items-center border border-light-outline-variant rounded bg-light-surface-container-low">
              <button
                type="button"
                onClick={() => setQuantity((q) => Math.max(1, q - 1))}
                aria-label="Decrease quantity"
                disabled={!product.inStock}
                className="w-9 h-10 sm:w-10 sm:h-11 flex items-center justify-center text-light-on-surface hover:bg-light-surface-container disabled:opacity-40 cursor-pointer"
              >
                <Minus className="w-4 h-4" aria-hidden="true" />
              </button>
              <span className="w-8 sm:w-10 text-center font-mono text-mono-sm tabular-nums">
                {formatNum(quantity, lang)}
              </span>
              <button
                type="button"
                onClick={() => setQuantity((q) => Math.min(20, q + 1))}
                aria-label="Increase quantity"
                disabled={!product.inStock}
                className="w-9 h-10 sm:w-10 sm:h-11 flex items-center justify-center text-light-on-surface hover:bg-light-surface-container disabled:opacity-40 cursor-pointer"
              >
                <Plus className="w-4 h-4" aria-hidden="true" />
              </button>
            </div>

            <button
              type="button"
              disabled={!product.inStock}
              onClick={() => onAddToCart(product, selectedColorId, quantity, false)}
              className="flex-1 inline-flex items-center justify-center gap-gutter-sm bg-light-primary text-light-on-primary font-label text-label-md sm:text-label-lg px-3 py-2.5 sm:px-gutter-lg sm:py-gutter-md rounded hover:bg-light-primary-container transition-colors duration-120 disabled:opacity-50 disabled:cursor-not-allowed whitespace-nowrap cursor-pointer"
            >
              <span className="hidden sm:inline-flex items-center gap-1.5">
                {product.inStock ? (
                  <ShoppingCart className="w-[18px] h-[18px]" aria-hidden="true" />
                ) : (
                  <Ban className="w-[18px] h-[18px]" aria-hidden="true" />
                )}
              </span>
              <span>{product.inStock ? t.addToCart : t.outOfStock}</span>
            </button>

            {product.inStock && (
              <button
                type="button"
                onClick={() => onAddToCart(product, selectedColorId, quantity, true)}
                className="inline-flex items-center justify-center gap-gutter-sm bg-light-secondary text-light-on-secondary font-label text-label-md sm:text-label-lg px-3 py-2.5 sm:px-gutter-lg sm:py-gutter-md rounded hover:opacity-90 transition-opacity duration-120 whitespace-nowrap cursor-pointer"
              >
                <span className="hidden sm:inline">{t.buyNow}</span>
                <span className="sm:hidden">{t.buyNowShort}</span>
              </button>
            )}
          </div>

          {/* Assurance Row (Desktop) */}
          <div className="hidden sm:grid grid-cols-3 gap-gutter-sm pt-gutter-sm border-t border-light-outline-variant">
            <div className="flex items-center gap-gutter-xs">
              <ShieldCheck className="w-[18px] h-[18px] text-light-secondary shrink-0" aria-hidden="true" />
              <span className="font-label text-label-sm text-light-on-surface-variant">
                {t.assure1}
              </span>
            </div>
            <div className="flex items-center gap-gutter-xs">
              <Truck className="w-[18px] h-[18px] text-light-secondary shrink-0" aria-hidden="true" />
              <span className="font-label text-label-sm text-light-on-surface-variant">
                {t.assure2}
              </span>
            </div>
            <div className="flex items-center gap-gutter-xs">
              <RefreshCw className="w-[18px] h-[18px] text-light-secondary shrink-0" aria-hidden="true" />
              <span className="font-label text-label-sm text-light-on-surface-variant">
                {t.assure3}
              </span>
            </div>
          </div>
        </div>
      </section>

      {/* Tabbed Details: Specs / Reviews / Warranty */}
      <section className="bg-light-surface-container-lowest border border-light-outline-variant rounded-md p-4 sm:p-gutter-xl flex flex-col gap-gutter-md sm:gap-gutter-lg">
        <div
          className="flex items-center gap-gutter-xs sm:gap-gutter-sm overflow-x-auto no-scrollbar sm:flex-wrap sm:border-b sm:border-light-outline-variant pb-1 sm:pb-gutter-md"
          role="tablist"
        >
          <button
            type="button"
            role="tab"
            aria-selected={activeTab === 'specs'}
            onClick={() => setActiveTab('specs')}
            className={`shrink-0 px-3 py-1.5 sm:px-gutter-lg sm:py-gutter-sm rounded-full font-label text-label-sm sm:text-label-md transition-colors duration-120 whitespace-nowrap cursor-pointer ${
              activeTab === 'specs'
                ? 'bg-light-primary text-light-on-primary'
                : 'bg-light-surface-container-low text-light-on-surface border border-light-outline-variant hover:border-light-primary'
            }`}
          >
            <span className="hidden sm:inline">{t.tabSpecs}</span>
            <span className="sm:hidden">{t.tabSpecsMobile}</span>
          </button>

          <button
            type="button"
            role="tab"
            aria-selected={activeTab === 'reviews'}
            onClick={() => setActiveTab('reviews')}
            className={`shrink-0 px-3 py-1.5 sm:px-gutter-lg sm:py-gutter-sm rounded-full font-label text-label-sm sm:text-label-md transition-colors duration-120 whitespace-nowrap cursor-pointer ${
              activeTab === 'reviews'
                ? 'bg-light-primary text-light-on-primary'
                : 'bg-light-surface-container-low text-light-on-surface border border-light-outline-variant hover:border-light-primary'
            }`}
          >
            <span className="hidden sm:inline">
              {t.tabReviews} ({formatNum(product.reviewCount, lang)})
            </span>
            <span className="sm:hidden">
              {t.tabReviewsMobile} ({formatNum(product.reviewCount, lang)})
            </span>
          </button>

          <button
            type="button"
            role="tab"
            aria-selected={activeTab === 'warranty'}
            onClick={() => setActiveTab('warranty')}
            className={`shrink-0 px-3 py-1.5 sm:px-gutter-lg sm:py-gutter-sm rounded-full font-label text-label-sm sm:text-label-md transition-colors duration-120 whitespace-nowrap cursor-pointer ${
              activeTab === 'warranty'
                ? 'bg-light-primary text-light-on-primary'
                : 'bg-light-surface-container-low text-light-on-surface border border-light-outline-variant hover:border-light-primary'
            }`}
          >
            <span className="hidden sm:inline">{t.tabWarranty}</span>
            <span className="sm:hidden">{t.tabWarrantyMobile}</span>
          </button>
        </div>

        {/* Specs Panel */}
        {activeTab === 'specs' && (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-x-8 gap-y-1 sm:gap-y-gutter-md">
            {product.specs.map((spec, idx) => (
              <div
                key={`${product.id}-spec-${idx}`}
                className="flex justify-between gap-4 border-b border-light-outline-variant py-2 sm:py-gutter-sm last:border-b-0 md:last:border-b"
              >
                <span className="font-label text-label-sm sm:text-label-md text-light-on-surface-variant shrink-0">
                  {spec.label[lang]}
                </span>
                <span className="font-mono text-mono-sm text-light-on-surface text-right">
                  {spec.value}
                </span>
              </div>
            ))}
          </div>
        )}

        {/* Reviews Panel */}
        {activeTab === 'reviews' && (
          <div className="grid grid-cols-1 md:grid-cols-3 gap-gutter-sm sm:gap-gutter-lg">
            {product.reviews.map((review, idx) => (
              <article
                key={`${product.id}-rev-${idx}`}
                className="bg-light-surface-container-low border border-light-outline-variant rounded p-3 sm:p-gutter-md flex flex-col gap-gutter-xs"
              >
                <div className="flex items-center justify-between gap-2">
                  <span className="font-headline text-label-sm sm:text-label-lg text-light-on-surface">
                    {review.author[lang]}
                  </span>
                  <span className="inline-flex items-center gap-1 font-mono text-mono-sm text-light-primary tabular-nums shrink-0">
                    {formatNum(review.rating, lang)}
                    <Star className="w-3 h-3 fill-light-primary text-light-primary" aria-hidden="true" />
                  </span>
                </div>
                <p className="font-body text-body-sm text-light-on-surface-variant">
                  {review.text[lang]}
                </p>
              </article>
            ))}
          </div>
        )}

        {/* Warranty Panel */}
        {activeTab === 'warranty' && (
          <div className="flex flex-col gap-gutter-xs sm:gap-gutter-sm font-body text-body-sm sm:text-body-md text-light-on-surface-variant">
            <p>{t.war1}</p>
            <p>{t.war2}</p>
            <p>{t.war3}</p>
          </div>
        )}
      </section>

      {/* Related Products (Desktop & Tablet, plus clean compact grid on mobile) */}
      <section className="flex flex-col gap-3 sm:gap-gutter-lg">
        <h2 className="font-headline text-headline-sm sm:text-headline-md text-light-on-surface">
          {t.relatedTitle}
        </h2>
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3 sm:gap-gutter-xl items-stretch">
          {relatedProducts.map((rel) => (
            <article
              key={rel.id}
              className="h-full bg-light-surface-container-lowest border border-light-outline-variant rounded-md p-3 sm:p-gutter-lg flex flex-row sm:flex-col items-center sm:items-stretch sm:justify-between gap-3 sm:gap-gutter-md hover:border-light-primary transition-colors duration-150"
            >
              <button
                type="button"
                onClick={() => onSelectProduct(rel.id)}
                className="w-20 h-20 sm:w-full sm:h-auto sm:aspect-square shrink-0 rounded border border-light-outline-variant bg-light-surface-container-low overflow-hidden cursor-pointer group"
              >
                <SmartImage
                  src={rel.img}
                  fallbackSrc={rel.fallbackImg}
                  alt={rel[lang].name}
                  className="w-full h-full object-cover transition-transform duration-200 group-hover:scale-[1.03]"
                />
              </button>

              <div className="flex-1 min-w-0 flex flex-col justify-between gap-1.5 sm:gap-gutter-md">
                <div className="flex flex-col gap-0.5 sm:gap-gutter-xs">
                  <button
                    type="button"
                    onClick={() => onSelectProduct(rel.id)}
                    className="text-left hover:text-light-primary transition-colors cursor-pointer"
                  >
                    <h3 className="font-headline text-label-lg sm:text-headline-sm text-light-on-surface line-clamp-2">
                      {rel[lang].mobileName}
                    </h3>
                  </button>
                  <p className="font-body text-body-sm text-light-on-surface-variant line-clamp-1">
                    {rel[lang].mobileShort}
                  </p>
                </div>

                <div className="flex items-center justify-between gap-2 pt-1 sm:pt-gutter-sm sm:border-t sm:border-light-outline-variant">
                  <span className="font-headline text-headline-sm text-light-primary tabular-nums whitespace-nowrap">
                    {formatPrice(rel.price, lang)}
                  </span>
                  <button
                    type="button"
                    disabled={!rel.inStock}
                    onClick={() => onAddToCart(rel, rel.colors[0].id, 1, false)}
                    className="bg-light-primary text-light-on-primary font-label text-label-md px-gutter-md py-gutter-xs rounded hover:bg-light-primary-container transition-colors duration-120 disabled:opacity-50 disabled:cursor-not-allowed whitespace-nowrap shrink-0 cursor-pointer"
                  >
                    <span className="hidden sm:inline">
                      {rel.inStock ? t.addToCartShort : t.outOfStock}
                    </span>
                    <span className="sm:hidden">
                      {rel.inStock ? t.addToCartShort : t.outOfStock}
                    </span>
                  </button>
                </div>
              </div>
            </article>
          ))}
        </div>
      </section>
    </main>
  );
}
