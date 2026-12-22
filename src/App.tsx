import { useCallback, useEffect, useState } from 'react';
import { ErrorBoundary } from './components/ui/ErrorBoundary';
import { ToastStack, type ToastItem } from './components/ui/ToastStack';
import { Header } from './components/store/Header';
import { Footer } from './components/store/Footer';
import { CartDrawer } from './components/store/CartDrawer';
import { HomeView } from './components/store/HomeView';
import { ShopView } from './components/store/ShopView';
import { ProductDetailView } from './components/store/ProductDetailView';
import { CheckoutView } from './components/store/CheckoutView';
import {
  ContactView,
  FaqView,
  FeedbackView,
  HowToOrderView,
  MaintenanceView,
  ReviewsView,
} from './components/store/InfoViews';
import { PortalLoginView } from './components/portal/PortalLoginView';
import { PortalDashboard } from './components/portal/PortalDashboard';
import { TRANSLATIONS } from './i18n/translations';
import {
  DEFAULT_PUBLIC_SETTINGS,
  fetchApprovedReviews,
  fetchCustomTranslations,
  fetchPublicCategories,
  fetchPublicProducts,
  fetchPublicSettings,
} from './services/firestoreService';
import { checkStockAvailability } from './utils/commerce';
import type {
  AppView,
  CartItem,
  CategoryRecord,
  CustomTranslations,
  Language,
  PortalSession,
  ProductRecord,
  PublicSettings,
  ReviewRecord,
} from './types';

const LANG_KEY = 'slp_lang';
const CART_KEY = 'slp_cart';

function readStoredLang(): Language {
  try {
    const raw = localStorage.getItem(LANG_KEY);
    if (raw === 'te' || raw === 'hi' || raw === 'en') return raw;
  } catch {
    // ignore storage errors
  }
  return 'en';
}

function readStoredCart(): CartItem[] {
  try {
    const raw = localStorage.getItem(CART_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

export default function App() {
  const [view, setView] = useState<AppView>('home');
  const [lang, setLang] = useState<Language>(readStoredLang);
  const [settings, setSettings] = useState<PublicSettings>(DEFAULT_PUBLIC_SETTINGS);
  const [customTranslations, setCustomTranslations] = useState<CustomTranslations | null>(null);
  const [categories, setCategories] = useState<CategoryRecord[]>([]);
  const [products, setProducts] = useState<ProductRecord[]>([]);
  const [reviews, setReviews] = useState<ReviewRecord[]>([]);
  const [loading, setLoading] = useState(true);

  const [selectedProduct, setSelectedProduct] = useState<ProductRecord | null>(null);
  const [cart, setCart] = useState<CartItem[]>(readStoredCart);
  const [cartOpen, setCartOpen] = useState(false);

  // Portal session kept strictly in React memory (never localStorage!)
  const [portalSession, setPortalSession] = useState<PortalSession | null>(null);
  const [toasts, setToasts] = useState<ToastItem[]>([]);

  const notify = useCallback((type: 'success' | 'error' | 'info', message: string) => {
    const id = `${Date.now()}-${Math.random().toString(36).slice(2, 6)}`;
    setToasts((prev) => [...prev.slice(-3), { id, type, message }]);
    window.setTimeout(() => {
      setToasts((prev) => prev.filter((item) => item.id !== id));
    }, 4500);
  }, []);

  const dismissToast = useCallback((id: string) => {
    setToasts((prev) => prev.filter((item) => item.id !== id));
  }, []);

  const t = useCallback(
    (key: string) => {
      return (
        customTranslations?.[lang]?.[key]?.trim() ||
        TRANSLATIONS[lang][key] ||
        TRANSLATIONS.en[key] ||
        key
      );
    },
    [lang, customTranslations]
  );

  const loadStoreData = useCallback(async () => {
    setLoading(true);
    try {
      const [pubSettings, cats, prods, revs, customTr] = await Promise.all([
        fetchPublicSettings(),
        fetchPublicCategories(),
        fetchPublicProducts(),
        fetchApprovedReviews(),
        fetchCustomTranslations(),
      ]);
      setSettings(pubSettings);
      setCategories(cats);
      setProducts(prods);
      setReviews(revs);
      setCustomTranslations(customTr);
    } catch {
      notify('error', 'Could not refresh storefront data.');
    } finally {
      setLoading(false);
    }
  }, [notify]);

  useEffect(() => {
    void loadStoreData();
  }, [loadStoreData]);

  useEffect(() => {
    try {
      localStorage.setItem(LANG_KEY, lang);
      document.documentElement.lang = lang;
    } catch {
      // ignore storage errors
    }
  }, [lang]);

  useEffect(() => {
    try {
      localStorage.setItem(CART_KEY, JSON.stringify(cart));
    } catch {
      // ignore storage errors
    }
  }, [cart]);

  const navigate = useCallback((next: AppView) => {
    setView(next);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }, []);

  const handleBrandClick = useCallback(() => {
    setSelectedProduct(null);
    navigate('home');
    void loadStoreData();
  }, [navigate, loadStoreData]);

  const handleAddToCart = useCallback(
    (product: ProductRecord, sizeId: string, qty = 1, openDrawer = true) => {
      const size = product.sizes.find((s) => s.id === sizeId);
      if (!size) return;
      const existing = cart.find((c) => c.productId === product.id && c.sizeId === sizeId);
      const nextQty = (existing?.quantity || 0) + qty;
      const stockCheck = checkStockAvailability(product, sizeId, nextQty);
      if (!stockCheck.ok) {
        notify('error', `Only ${stockCheck.available} available in stock.`);
        return;
      }
      setCart((prev) => {
        if (existing) {
          return prev.map((item) =>
            item.productId === product.id && item.sizeId === sizeId
              ? { ...item, quantity: nextQty, unitPrice: size.price, maxStock: size.stock }
              : item
          );
        }
        return [
          ...prev,
          {
            productId: product.id,
            productName: product.name,
            imageUrl: product.imageUrl,
            sizeId: size.id,
            sizeLabel: size.label,
            weightGrams: size.weightGrams,
            unitPrice: size.price,
            quantity: qty,
            maxStock: size.stock,
          },
        ];
      });
      notify('success', `${product.name[lang] || product.name.en} (${size.label}) added to cart.`);
      if (openDrawer) setCartOpen(true);
    },
    [cart, lang, notify]
  );

  const handleOrderNow = useCallback(
    (product: ProductRecord, sizeId: string, qty = 1) => {
      handleAddToCart(product, sizeId, qty, false);
      navigate('checkout');
    },
    [handleAddToCart, navigate]
  );

  const handleUpdateCartQty = (productId: string, sizeId: string, nextQty: number) => {
    if (nextQty <= 0) {
      setCart((prev) => prev.filter((c) => !(c.productId === productId && c.sizeId === sizeId)));
      return;
    }
    setCart((prev) =>
      prev.map((item) =>
        item.productId === productId && item.sizeId === sizeId
          ? { ...item, quantity: Math.min(nextQty, item.maxStock) }
          : item
      )
    );
  };

  const handleChangeCartSize = (productId: string, oldSizeId: string, newSizeId: string) => {
    if (oldSizeId === newSizeId) return;
    const product = products.find((p) => p.id === productId);
    const newSize = product?.sizes.find((s) => s.id === newSizeId);
    if (!product || !newSize || newSize.stock <= 0) return;

    setCart((prev) => {
      const target = prev.find((c) => c.productId === productId && c.sizeId === oldSizeId);
      if (!target) return prev;
      const withoutOld = prev.filter((c) => !(c.productId === productId && c.sizeId === oldSizeId));
      const already = withoutOld.find((c) => c.productId === productId && c.sizeId === newSizeId);
      if (already) {
        return withoutOld.map((item) =>
          item.productId === productId && item.sizeId === newSizeId
            ? {
                ...item,
                quantity: Math.min(item.quantity + target.quantity, newSize.stock),
              }
            : item
        );
      }
      return [
        ...withoutOld,
        {
          ...target,
          sizeId: newSize.id,
          sizeLabel: newSize.label,
          weightGrams: newSize.weightGrams,
          unitPrice: newSize.price,
          quantity: Math.min(target.quantity, newSize.stock),
          maxStock: newSize.stock,
        },
      ];
    });
  };

  const handleRemoveCartItem = (productId: string, sizeId: string) => {
    setCart((prev) => prev.filter((c) => !(c.productId === productId && c.sizeId === sizeId)));
  };

  const cartCount = cart.reduce((sum, item) => sum + item.quantity, 0);

  // Portal Views (Completely separated from public storefront chrome)
  if (view === 'ownerLogin') {
    return (
      <ErrorBoundary>
        <PortalLoginView
          role="OWNER"
          settings={settings}
          t={t}
          onBack={() => navigate('home')}
          onNotify={notify}
          onAuthenticated={(session) => {
            setPortalSession(session);
            navigate('ownerDashboard');
          }}
        />
        <ToastStack toasts={toasts} onDismiss={dismissToast} />
      </ErrorBoundary>
    );
  }

  if (view === 'masterLogin') {
    return (
      <ErrorBoundary>
        <PortalLoginView
          role="MASTER_ADMIN"
          settings={settings}
          t={t}
          onBack={() => navigate('home')}
          onNotify={notify}
          onAuthenticated={(session) => {
            setPortalSession(session);
            navigate('masterDashboard');
          }}
        />
        <ToastStack toasts={toasts} onDismiss={dismissToast} />
      </ErrorBoundary>
    );
  }

  if (view === 'ownerDashboard' && portalSession) {
    return (
      <ErrorBoundary>
        <PortalDashboard
          session={portalSession}
          settings={settings}
          customTranslations={customTranslations}
          lang={lang}
          t={t}
          onLanguageChange={setLang}
          onBackToStore={() => navigate('home')}
          onLogout={() => {
            setPortalSession(null);
            navigate('home');
          }}
          onPublicDataChanged={loadStoreData}
          onNotify={notify}
        />
        <ToastStack toasts={toasts} onDismiss={dismissToast} />
      </ErrorBoundary>
    );
  }

  if (view === 'masterDashboard' && portalSession?.role === 'MASTER_ADMIN') {
    return (
      <ErrorBoundary>
        <PortalDashboard
          session={portalSession}
          settings={settings}
          customTranslations={customTranslations}
          lang={lang}
          t={t}
          onLanguageChange={setLang}
          onBackToStore={() => navigate('home')}
          onLogout={() => {
            setPortalSession(null);
            navigate('home');
          }}
          onPublicDataChanged={loadStoreData}
          onNotify={notify}
        />
        <ToastStack toasts={toasts} onDismiss={dismissToast} />
      </ErrorBoundary>
    );
  }

  // Maintenance mode gate for public visitors
  if (settings.maintenanceMode) {
    return (
      <ErrorBoundary>
        <MaintenanceView
          lang={lang}
          settings={settings}
          t={t}
          onOpenMasterLogin={() => navigate('masterLogin')}
        />
        <ToastStack toasts={toasts} onDismiss={dismissToast} />
      </ErrorBoundary>
    );
  }

  // Public Customer Storefront (NO login required)
  return (
    <ErrorBoundary>
      <div className="min-h-screen flex flex-col bg-[#fcf9f2] text-[#231810]">
        <Header
          view={view}
          lang={lang}
          settings={settings}
          cartCount={cartCount}
          t={t}
          onNavigate={navigate}
          onBrandClick={handleBrandClick}
          onLanguageChange={setLang}
          onOpenCart={() => setCartOpen(true)}
        />

        <main className="flex-1">
          {view === 'home' && (
            <HomeView
              lang={lang}
              settings={settings}
              categories={categories}
              products={products}
              reviews={reviews}
              loading={loading}
              t={t}
              onNavigate={navigate}
              onViewProduct={(p) => {
                setSelectedProduct(p);
                navigate('product');
              }}
              onAddToCart={(p, szId) => handleAddToCart(p, szId, 1, true)}
              onOrderNow={(p, szId) => handleOrderNow(p, szId, 1)}
            />
          )}

          {(view === 'shop' || view === 'categories' || view === 'bestsellers') && (
            <ShopView
              mode={view}
              lang={lang}
              settings={settings}
              categories={categories}
              products={products}
              loading={loading}
              t={t}
              onViewProduct={(p) => {
                setSelectedProduct(p);
                navigate('product');
              }}
              onAddToCart={(p, szId) => handleAddToCart(p, szId, 1, true)}
              onOrderNow={(p, szId) => handleOrderNow(p, szId, 1)}
            />
          )}

          {view === 'product' && selectedProduct && (
            <ProductDetailView
              product={selectedProduct}
              category={categories.find((c) => c.id === selectedProduct.categoryId)}
              reviews={reviews}
              lang={lang}
              t={t}
              onBack={() => navigate('shop')}
              onAddToCart={(p, szId, q) => handleAddToCart(p, szId, q, true)}
              onOrderNow={(p, szId, q) => handleOrderNow(p, szId, q)}
              onNotify={notify}
            />
          )}

          {view === 'checkout' && (
            <CheckoutView
              items={cart}
              settings={settings}
              lang={lang}
              t={t}
              onOrderSuccess={() => setCart([])}
              onBrowse={() => navigate('shop')}
              onNotify={notify}
            />
          )}

          {view === 'howToOrder' && <HowToOrderView t={t} />}

          {view === 'reviews' && (
            <ReviewsView
              products={products}
              reviews={reviews}
              lang={lang}
              t={t}
              onNotify={notify}
            />
          )}

          {view === 'feedback' && <FeedbackView t={t} onNotify={notify} />}
          {view === 'faq' && <FaqView t={t} />}

          {view === 'contact' && (
            <ContactView settings={settings} t={t} onNotify={notify} />
          )}
        </main>

        <Footer lang={lang} settings={settings} t={t} onNavigate={navigate} />

        <CartDrawer
          open={cartOpen}
          items={cart}
          products={products}
          settings={settings}
          lang={lang}
          t={t}
          onClose={() => setCartOpen(false)}
          onUpdateQty={handleUpdateCartQty}
          onChangeSize={handleChangeCartSize}
          onRemove={handleRemoveCartItem}
          onCheckout={() => navigate('checkout')}
          onBrowse={() => navigate('shop')}
        />

        <ToastStack toasts={toasts} onDismiss={dismissToast} />
      </div>
    </ErrorBoundary>
  );
}
