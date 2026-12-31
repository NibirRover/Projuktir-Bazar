import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { CheckCircle2 } from 'lucide-react';
import {
  CartItem,
  CategoryId,
  DELIVERY_FEE,
  I18N,
  Lang,
  Product,
  PRODUCTS as DEFAULT_PRODUCTS,
} from './data/store';
import type { StoreSettings } from './types/admin';
import { Header } from './components/Header';
import { HomeView, PriceRange, SortOption } from './components/HomeView';
import { ProductDetailView } from './components/ProductDetailView';
import { CartDrawer } from './components/CartDrawer';
import { Footer } from './components/Footer';
import { ChatWidget } from './components/ChatWidget';
import { AdminPortal } from './components/admin/AdminPortal';

const STORAGE_CART_KEY = 'projukti_cart_v1';
const STORAGE_LANG_KEY = 'projukti_lang_v1';

const DEFAULT_CART: CartItem[] = [
  { productId: 'xm5', colorId: DEFAULT_PRODUCTS[0].colors[0].id, qty: 1 },
];

type RouteState =
  | { view: 'home' }
  | { view: 'product'; id: string }
  | { view: 'admin' };

function readInitialLang(): Lang {
  try {
    const saved = localStorage.getItem(STORAGE_LANG_KEY);
    if (saved === 'en' || saved === 'bn') return saved;
  } catch {
    // Ignore storage access errors
  }
  return 'bn';
}

function readInitialCart(products: Product[]): CartItem[] {
  try {
    const raw = localStorage.getItem(STORAGE_CART_KEY);
    if (!raw) return DEFAULT_CART;
    const parsed = JSON.parse(raw);
    if (Array.isArray(parsed)) {
      return parsed.filter(
        (item): item is CartItem =>
          item &&
          typeof item.productId === 'string' &&
          typeof item.colorId === 'string' &&
          typeof item.qty === 'number' &&
          item.qty > 0 &&
          products.some((p) => p.id === item.productId),
      );
    }
  } catch {
    // Ignore malformed storage
  }
  return DEFAULT_CART;
}

function parseRouteFromHash(): RouteState {
  const hash = window.location.hash;
  if (hash === '#admin' || hash.startsWith('#admin/')) {
    return { view: 'admin' };
  }
  if (hash.startsWith('#product/')) {
    const id = hash.slice('#product/'.length).trim();
    if (id) return { view: 'product', id };
  }
  return { view: 'home' };
}

export default function App() {
  const [lang, setLang] = useState<Lang>(readInitialLang);
  const [products, setProducts] = useState<Product[]>(DEFAULT_PRODUCTS);
  const [settings, setSettings] = useState<StoreSettings | null>(null);
  const [cart, setCart] = useState<CartItem[]>(() => readInitialCart(DEFAULT_PRODUCTS));
  const [route, setRoute] = useState<RouteState>(() => parseRouteFromHash());
  const [cartOpen, setCartOpen] = useState(false);

  // Home catalog filter state
  const [activeCategory, setActiveCategory] = useState<CategoryId>('all');
  const [priceFilter, setPriceFilter] = useState<PriceRange>('all');
  const [stockOnly, setStockOnly] = useState(false);
  const [sortBy, setSortBy] = useState<SortOption>('featured');
  const [searchQuery, setSearchQuery] = useState('');

  // Subtle toast notification for add-to-cart feedback
  const [toastMessage, setToastMessage] = useState<string | null>(null);
  const toastTimerRef = useRef<number | null>(null);

  const loadStorefront = useCallback(async () => {
    try {
      const res = await fetch('/api/storefront');
      if (!res.ok) return;
      const json = (await res.json()) as {
        products?: Product[];
        settings?: StoreSettings;
      };
      if (Array.isArray(json.products) && json.products.length > 0) {
        setProducts(json.products);
        setCart((prev) => prev.filter((i) => json.products!.some((p) => p.id === i.productId)));
      }
      if (json.settings) {
        setSettings(json.settings);
      }
    } catch {
      // Keep default bundled data when offline
    }
  }, []);

  useEffect(() => {
    loadStorefront();
  }, [loadStorefront]);

  const selectedProduct = useMemo(() => {
    if (route.view !== 'product') return null;
    return products.find((p) => p.id === route.id) ?? null;
  }, [route, products]);

  const relatedProducts = useMemo(() => {
    if (!selectedProduct) return [];
    const others = products.filter((p) => p.id !== selectedProduct.id);
    const preferredOrder =
      selectedProduct.id === 'xm5'
        ? ['eara', 'watch2', 'k2pro', 'macbook']
        : others
            .sort((a, b) => {
              const aSame = a.category === selectedProduct.category ? 0 : 1;
              const bSame = b.category === selectedProduct.category ? 0 : 1;
              return aSame - bSame;
            })
            .map((p) => p.id);
    return preferredOrder
      .slice(0, 4)
      .map((id) => products.find((p) => p.id === id))
      .filter((p): p is Product => Boolean(p));
  }, [selectedProduct, products]);

  // Persist language & sync <html lang>
  useEffect(() => {
    document.documentElement.lang = lang;
    try {
      localStorage.setItem(STORAGE_LANG_KEY, lang);
    } catch {
      // Ignore storage access errors
    }
  }, [lang]);

  // Persist cart
  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_CART_KEY, JSON.stringify(cart));
    } catch {
      // Ignore storage access errors
    }
  }, [cart]);

  // Sync document title
  useEffect(() => {
    if (route.view === 'admin') {
      document.title =
        lang === 'bn'
          ? 'অ্যাডমিন প্যানেল — প্রযুক্তি | Projukti'
          : 'Admin Panel — Projukti';
    } else if (selectedProduct) {
      document.title = `${selectedProduct[lang].mobileName} — প্রযুক্তি | Projukti`;
    } else {
      document.title = 'প্রযুক্তি | Projukti — Modern Electronics Store';
    }
  }, [route.view, selectedProduct, lang]);

  // Listen to browser hash navigation
  useEffect(() => {
    const handleHashChange = () => {
      setRoute(parseRouteFromHash());
      window.scrollTo({ top: 0, behavior: 'auto' });
    };
    window.addEventListener('hashchange', handleHashChange);
    return () => window.removeEventListener('hashchange', handleHashChange);
  }, []);

  // Clean up toast timer
  useEffect(() => {
    return () => {
      if (toastTimerRef.current) window.clearTimeout(toastTimerRef.current);
    };
  }, []);

  const showToast = useCallback((msg: string) => {
    setToastMessage(msg);
    if (toastTimerRef.current) window.clearTimeout(toastTimerRef.current);
    toastTimerRef.current = window.setTimeout(() => {
      setToastMessage(null);
    }, 2200);
  }, []);

  const openProduct = useCallback((productId: string) => {
    setRoute({ view: 'product', id: productId });
    if (window.location.hash !== `#product/${productId}`) {
      window.history.pushState(null, '', `#product/${productId}`);
    }
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }, []);

  const openAdmin = useCallback(() => {
    setRoute({ view: 'admin' });
    if (window.location.hash !== '#admin') {
      window.history.pushState(null, '', '#admin');
    }
    window.scrollTo({ top: 0, behavior: 'auto' });
  }, []);

  const goHome = useCallback((scrollToCatalog = false) => {
    setRoute({ view: 'home' });
    if (window.location.hash) {
      window.history.pushState(null, '', window.location.pathname + window.location.search);
    }
    if (scrollToCatalog) {
      window.setTimeout(() => {
        const el = document.getElementById('catalog');
        if (el) el.scrollIntoView({ behavior: 'smooth', block: 'start' });
      }, 60);
    } else {
      window.scrollTo({ top: 0, behavior: 'smooth' });
    }
  }, []);

  const handleAddToCart = useCallback(
    (product: Product, colorId?: string, qty = 1, openDrawer = false) => {
      if (!product.inStock) return;
      const resolvedColorId = colorId ?? product.colors[0].id;
      setCart((prev) => {
        const existingIndex = prev.findIndex(
          (item) => item.productId === product.id && item.colorId === resolvedColorId,
        );
        if (existingIndex >= 0) {
          const next = [...prev];
          next[existingIndex] = {
            ...next[existingIndex],
            qty: next[existingIndex].qty + qty,
          };
          return next;
        }
        return [...prev, { productId: product.id, colorId: resolvedColorId, qty }];
      });

      if (openDrawer) {
        setCartOpen(true);
      } else {
        showToast(`${product[lang].mobileName} — ${I18N[lang].addedToast}`);
      }
    },
    [lang, showToast],
  );

  const handleUpdateQty = useCallback((productId: string, colorId: string, delta: number) => {
    setCart((prev) =>
      prev
        .map((item) =>
          item.productId === productId && item.colorId === colorId
            ? { ...item, qty: item.qty + delta }
            : item,
        )
        .filter((item) => item.qty > 0),
    );
  }, []);

  const handleRemoveItem = useCallback((productId: string, colorId: string) => {
    setCart((prev) =>
      prev.filter((item) => !(item.productId === productId && item.colorId === colorId)),
    );
  }, []);

  const handleClearCart = useCallback(() => {
    setCart([]);
  }, []);

  const handleResetFilters = useCallback(() => {
    setActiveCategory('all');
    setPriceFilter('all');
    setStockOnly(false);
    setSortBy('featured');
    setSearchQuery('');
  }, []);

  const handleSearchSubmit = useCallback(
    (q: string) => {
      setSearchQuery(q);
      if (route.view === 'product') {
        goHome(true);
      } else {
        const el = document.getElementById('catalog');
        if (el) el.scrollIntoView({ behavior: 'smooth', block: 'start' });
      }
    },
    [route.view, goHome],
  );

  const cartCount = useMemo(() => cart.reduce((sum, item) => sum + item.qty, 0), [cart]);

  if (route.view === 'admin') {
    return (
      <AdminPortal
        lang={lang}
        onChangeLang={setLang}
        onBackToStore={() => goHome(false)}
        onStorefrontDataChanged={loadStorefront}
      />
    );
  }

  return (
    <div className="min-h-screen flex flex-col bg-light-surface text-light-on-surface font-body">
      <Header
        lang={lang}
        onChangeLang={setLang}
        searchQuery={searchQuery}
        onSearchChange={setSearchQuery}
        onSearchSubmit={handleSearchSubmit}
        cartCount={cartCount}
        onOpenCart={() => setCartOpen(true)}
        onGoHome={() => goHome(false)}
        isDetailView={Boolean(selectedProduct)}
        products={products}
        onSelectProduct={openProduct}
        settings={settings}
      />

      {selectedProduct ? (
        <ProductDetailView
          lang={lang}
          product={selectedProduct}
          relatedProducts={relatedProducts}
          onBackHome={() => goHome(false)}
          onSelectProduct={openProduct}
          onAddToCart={handleAddToCart}
        />
      ) : (
        <HomeView
          lang={lang}
          products={products}
          settings={settings}
          activeCategory={activeCategory}
          onSelectCategory={setActiveCategory}
          priceFilter={priceFilter}
          onPriceFilterChange={setPriceFilter}
          stockOnly={stockOnly}
          onToggleStockOnly={() => setStockOnly((s) => !s)}
          sortBy={sortBy}
          onSortChange={setSortBy}
          searchQuery={searchQuery}
          onResetFilters={handleResetFilters}
          onOpenProduct={openProduct}
          onAddToCart={(product) => handleAddToCart(product, product.colors[0].id, 1, false)}
        />
      )}

      <Footer lang={lang} settings={settings} onOpenAdmin={openAdmin} />

      <CartDrawer
        open={cartOpen}
        lang={lang}
        cart={cart}
        products={products}
        deliveryFee={settings?.deliveryFee ?? DELIVERY_FEE}
        onClose={() => setCartOpen(false)}
        onUpdateQty={handleUpdateQty}
        onRemoveItem={handleRemoveItem}
        onClearCart={handleClearCart}
        onSelectProduct={openProduct}
      />

      {settings?.chatbotEnabled !== false && (
        <ChatWidget
          lang={lang}
          products={products}
          onSelectProduct={openProduct}
        />
      )}

      {/* Subtle Add-to-Cart Toast */}
      {toastMessage && (
        <div
          role="status"
          aria-live="polite"
          className="fixed bottom-20 sm:bottom-4 left-1/2 -translate-x-1/2 z-40 max-w-[calc(100vw-2rem)] fade-enter"
        >
          <button
            type="button"
            onClick={() => {
              setToastMessage(null);
              setCartOpen(true);
            }}
            className="inline-flex items-center gap-2 bg-light-inverse-surface text-light-inverse-on-surface px-4 py-2.5 rounded-md font-label text-label-md shadow-md cursor-pointer hover:opacity-95 transition-opacity"
          >
            <CheckCircle2 className="w-4 h-4 text-light-secondary-container shrink-0" aria-hidden="true" />
            <span className="truncate">{toastMessage}</span>
          </button>
        </div>
      )}
    </div>
  );
}
