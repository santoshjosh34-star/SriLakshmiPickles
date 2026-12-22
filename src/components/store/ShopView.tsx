import { useMemo, useState } from 'react';
import { MessageCircle, Phone, Search } from 'lucide-react';
import { DEFAULT_WHATSAPP_MESSAGE } from '../../constants/assets';
import {
  buildWhatsAppLink,
  formatIndianPhoneLink,
  getLocalizedText,
  getStartingPrice,
  getTotalStock,
} from '../../utils/commerce';
import { ProductCard } from './ProductCard';
import { SafeImage } from '../ui/SafeImage';
import type { CategoryRecord, Language, ProductRecord, PublicSettings } from '../../types';

interface ShopViewProps {
  mode: 'shop' | 'categories' | 'bestsellers';
  lang: Language;
  settings: PublicSettings;
  categories: CategoryRecord[];
  products: ProductRecord[];
  loading: boolean;
  t: (key: string) => string;
  onViewProduct: (product: ProductRecord) => void;
  onAddToCart: (product: ProductRecord, sizeId: string) => void;
  onOrderNow: (product: ProductRecord, sizeId: string) => void;
}

export function ShopView({
  mode,
  lang,
  settings,
  categories,
  products,
  loading,
  t,
  onViewProduct,
  onAddToCart,
  onOrderNow,
}: ShopViewProps) {
  const [searchTerm, setSearchTerm] = useState('');
  const [selectedCategory, setSelectedCategory] = useState('all');
  const [sortBy, setSortBy] = useState<'featured' | 'priceLow' | 'priceHigh' | 'popular'>('featured');
  const [availableOnly, setAvailableOnly] = useState(false);

  const filtered = useMemo(() => {
    const q = searchTerm.trim().toLowerCase();
    const list = products.filter((p) => {
      if (!p.isEnabled) return false;
      if (mode === 'bestsellers' && !p.isBestSeller) return false;
      if (selectedCategory !== 'all' && p.categoryId !== selectedCategory) return false;
      if (availableOnly && (!p.isAvailable || getTotalStock(p) <= 0)) return false;
      if (!q) return true;
      const haystack = [
        p.name.en,
        p.name.te,
        p.name.hi,
        p.description.en,
        p.description.te,
        p.description.hi,
        p.ingredients.en,
        p.ingredients.te,
        p.ingredients.hi,
      ]
        .join(' ')
        .toLowerCase();
      return haystack.includes(q);
    });

    if (sortBy === 'priceLow') {
      list.sort((a, b) => getStartingPrice(a) - getStartingPrice(b));
    } else if (sortBy === 'priceHigh') {
      list.sort((a, b) => getStartingPrice(b) - getStartingPrice(a));
    } else if (sortBy === 'popular') {
      list.sort((a, b) => (b.soldCount || 0) - (a.soldCount || 0));
    } else {
      list.sort((a, b) => Number(b.isFeatured) - Number(a.isFeatured));
    }
    return list;
  }, [products, searchTerm, selectedCategory, sortBy, availableOnly, mode]);

  const title =
    mode === 'categories'
      ? t('navCategories')
      : mode === 'bestsellers'
        ? t('navBestSellers')
        : t('navShop');

  const waLink = buildWhatsAppLink(settings.primaryPhone, DEFAULT_WHATSAPP_MESSAGE);

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-12">
      <div className="mb-8">
        <h1 className="font-display text-4xl sm:text-5xl font-bold text-[#231810]">{title}</h1>
        <p className="text-sm sm:text-base text-[#5c4838] mt-2">{t('varietiesSubtitle')}</p>
      </div>

      {/* Category visual cards in Categories mode */}
      {mode === 'categories' && categories.length > 0 && (
        <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-4 mb-10">
          {categories.map((cat) => {
            const active = selectedCategory === cat.id;
            return (
              <button
                key={cat.id}
                type="button"
                onClick={() => setSelectedCategory(active ? 'all' : cat.id)}
                className={`text-left rounded-xl overflow-hidden border transition-all cursor-pointer ${
                  active
                    ? 'border-[#8e1c1c] ring-2 ring-[#8e1c1c]/20 bg-white'
                    : 'border-[#e4d6be] bg-white hover:border-[#b88b38]'
                }`}
              >
                <div className="aspect-[4/3] w-full bg-[#f5ede0]">
                  <SafeImage
                    src={cat.imageUrl}
                    alt={getLocalizedText(cat.name, lang)}
                    className="w-full h-full object-cover"
                  />
                </div>
                <div className="p-3">
                  <p className="font-display text-lg font-semibold text-[#231810] truncate">
                    {getLocalizedText(cat.name, lang)}
                  </p>
                </div>
              </button>
            );
          })}
        </div>
      )}

      {/* Filter & Sort Toolbar */}
      <div className="bg-white border border-[#e4d6be] rounded-xl p-4 mb-8 flex flex-col lg:flex-row gap-4 items-stretch lg:items-center justify-between">
        <div className="relative flex-1 max-w-md">
          <Search className="h-4 w-4 text-[#7c6653] absolute left-3 top-1/2 -translate-y-1/2" aria-hidden="true" />
          <input
            type="search"
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            placeholder={t('searchPlaceholder')}
            aria-label={t('searchPlaceholder')}
            className="w-full pl-9 pr-3 py-2 text-sm bg-[#fcf9f2] border border-[#dcc9aa] rounded-lg focus:outline-none focus:ring-2 focus:ring-[#8e1c1c]/30 focus:border-[#8e1c1c]"
          />
        </div>

        <div className="flex flex-wrap items-center gap-3">
          <select
            value={selectedCategory}
            onChange={(e) => setSelectedCategory(e.target.value)}
            aria-label={t('allCategories')}
            className="text-sm bg-[#fcf9f2] border border-[#dcc9aa] rounded-lg px-3 py-2 text-[#231810]"
          >
            <option value="all">{t('allCategories')}</option>
            {categories.map((cat) => (
              <option key={cat.id} value={cat.id}>
                {getLocalizedText(cat.name, lang)}
              </option>
            ))}
          </select>

          <select
            value={sortBy}
            onChange={(e) => setSortBy(e.target.value as typeof sortBy)}
            aria-label={t('sortLabel')}
            className="text-sm bg-[#fcf9f2] border border-[#dcc9aa] rounded-lg px-3 py-2 text-[#231810]"
          >
            <option value="featured">{t('sortDefault')}</option>
            <option value="priceLow">{t('sortPriceLow')}</option>
            <option value="priceHigh">{t('sortPriceHigh')}</option>
            <option value="popular">{t('sortPopular')}</option>
          </select>

          <label className="inline-flex items-center gap-2 text-sm text-[#3c2a1c] cursor-pointer px-2">
            <input
              type="checkbox"
              checked={availableOnly}
              onChange={(e) => setAvailableOnly(e.target.checked)}
              className="rounded border-[#dcc9aa] text-[#8e1c1c] focus:ring-[#8e1c1c]"
            />
            {t('availableOnly')}
          </label>
        </div>
      </div>

      {/* Product Grid / Skeleton / Empty */}
      {loading ? (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {[1, 2, 3].map((i) => (
            <div key={i} className="bg-white border border-[#e4d6be] rounded-xl overflow-hidden animate-pulse">
              <div className="aspect-[4/3] bg-[#efe5d4]" />
              <div className="p-5 space-y-3">
                <div className="h-4 w-24 bg-[#efe5d4] rounded" />
                <div className="h-6 w-2/3 bg-[#efe5d4] rounded" />
                <div className="h-12 w-full bg-[#efe5d4] rounded" />
              </div>
            </div>
          ))}
        </div>
      ) : filtered.length === 0 ? (
        <div className="bg-[#f5ede0]/70 border border-[#e4d6be] rounded-2xl p-10 text-center max-w-2xl mx-auto">
          <h2 className="font-display text-3xl font-semibold text-[#231810] mb-3">
            {t('emptyCatalogTitle')}
          </h2>
          <p className="text-sm text-[#5c4838] leading-relaxed mb-6">{t('emptyCatalogDesc')}</p>
          <div className="flex flex-wrap justify-center gap-3">
            <a
              href={formatIndianPhoneLink(settings.primaryPhone)}
              className="inline-flex items-center gap-2 px-5 py-2.5 bg-[#8e1c1c] text-[#fcf9f2] rounded-lg text-sm font-semibold hover:bg-[#6f1414]"
            >
              <Phone className="h-4 w-4" aria-hidden="true" />
              {t('callNow')}
            </a>
            <a
              href={waLink}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-2 px-5 py-2.5 bg-[#245c36] text-[#fcf9f2] rounded-lg text-sm font-semibold hover:bg-[#1a4528]"
            >
              <MessageCircle className="h-4 w-4" aria-hidden="true" />
              {t('whatsappNow')}
            </a>
          </div>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {filtered.map((product) => (
            <ProductCard
              key={product.id}
              product={product}
              category={categories.find((c) => c.id === product.categoryId)}
              lang={lang}
              t={t}
              onViewProduct={onViewProduct}
              onAddToCart={onAddToCart}
              onOrderNow={onOrderNow}
            />
          ))}
        </div>
      )}
    </div>
  );
}
