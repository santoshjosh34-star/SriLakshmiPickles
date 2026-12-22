import { useState } from 'react';
import { ShoppingBag, Star } from 'lucide-react';
import { SafeImage } from '../ui/SafeImage';
import {
  formatCurrencyINR,
  getAverageRating,
  getLocalizedText,
  getTotalStock,
} from '../../utils/commerce';
import type { CategoryRecord, Language, ProductRecord } from '../../types';

interface ProductCardProps {
  product: ProductRecord;
  category?: CategoryRecord;
  lang: Language;
  t: (key: string) => string;
  onViewProduct: (product: ProductRecord) => void;
  onAddToCart: (product: ProductRecord, sizeId: string) => void;
  onOrderNow: (product: ProductRecord, sizeId: string) => void;
}

export function ProductCard({
  product,
  category,
  lang,
  t,
  onViewProduct,
  onAddToCart,
  onOrderNow,
}: ProductCardProps) {
  const defaultSize = product.sizes.find((s) => s.stock > 0) || product.sizes[0];
  const [selectedSizeId, setSelectedSizeId] = useState(defaultSize?.id || '');
  const activeSize = product.sizes.find((s) => s.id === selectedSizeId) || product.sizes[0];
  const totalStock = getTotalStock(product);
  const canBuy = product.isAvailable && product.isEnabled && activeSize && activeSize.stock > 0;
  const avgRating = getAverageRating(product);
  const name = getLocalizedText(product.name, lang);
  const categoryName = category ? getLocalizedText(category.name, lang) : '';

  const spiceText =
    product.spiceLevel === 'hot'
      ? t('spiceHot')
      : product.spiceLevel === 'medium'
        ? t('spiceMedium')
        : t('spiceMild');

  return (
    <article className="group bg-white border border-[#e4d6be] rounded-xl overflow-hidden flex flex-col transition-transform duration-200 hover:-translate-y-0.5 hover:shadow-md">
      <button
        type="button"
        onClick={() => onViewProduct(product)}
        className="relative aspect-[4/3] w-full overflow-hidden bg-[#f5ede0] cursor-pointer text-left"
      >
        <SafeImage
          src={product.imageUrl}
          alt={name}
          fallbackTitle={name}
          className="w-full h-full object-cover transition-transform duration-300 group-hover:scale-[1.03]"
        />
      </button>

      <div className="p-5 flex-1 flex flex-col">
        {/* Clean unboxed metadata (Zero-Pill Discipline) */}
        <div className="flex items-center gap-2 text-xs text-[#7c6653] mb-1.5 flex-wrap">
          {categoryName && <span>{categoryName}</span>}
          {categoryName && <span aria-hidden="true">·</span>}
          <span>{spiceText}</span>
          {product.isBestSeller && (
            <>
              <span aria-hidden="true">·</span>
              <span className="text-[#8e1c1c] font-semibold">{t('bestSellerLabel')}</span>
            </>
          )}
        </div>

        <button
          type="button"
          onClick={() => onViewProduct(product)}
          className="text-left cursor-pointer"
        >
          <h3 className="font-display text-2xl font-semibold text-[#231810] leading-snug group-hover:text-[#8e1c1c] transition-colors">
            {name}
          </h3>
        </button>

        <p className="text-sm text-[#5c4838] line-clamp-2 mt-1.5 leading-relaxed">
          {getLocalizedText(product.description, lang)}
        </p>

        {avgRating > 0 && (
          <div className="flex items-center gap-1.5 mt-2.5 text-xs text-[#5c4838]">
            <Star className="h-3.5 w-3.5 fill-[#c98a1a] text-[#c98a1a]" aria-hidden="true" />
            <span className="font-mono tabular-nums font-semibold">{avgRating.toFixed(1)}</span>
            <span className="text-[#7c6653]">({product.ratingCount})</span>
          </div>
        )}

        {/* Size selector */}
        <div className="mt-4 pt-3 border-t border-[#f0e6d4]">
          <div className="flex flex-wrap gap-1.5 mb-3" role="group" aria-label={t('selectSize')}>
            {product.sizes.map((size) => {
              const selected = activeSize?.id === size.id;
              return (
                <button
                  key={size.id}
                  type="button"
                  onClick={() => setSelectedSizeId(size.id)}
                  className={`px-2.5 py-1 text-xs rounded-md border transition-colors cursor-pointer ${
                    selected
                      ? 'bg-[#231810] text-[#fcf9f2] border-[#231810] font-semibold'
                      : 'bg-[#fcf9f2] text-[#5c4838] border-[#dcc9aa] hover:border-[#8e1c1c]'
                  } ${size.stock <= 0 ? 'opacity-50' : ''}`}
                >
                  {size.label}
                </button>
              );
            })}
          </div>

          <div className="flex items-baseline justify-between mb-3.5">
            <span className="font-mono tabular-nums text-lg font-bold text-[#231810]">
              {activeSize ? formatCurrencyINR(activeSize.price) : '—'}
            </span>
            <span
              className={`text-xs font-semibold ${
                totalStock > 0 && product.isAvailable ? 'text-[#245c36]' : 'text-[#8e1c1c]'
              }`}
            >
              {totalStock > 0 && product.isAvailable ? t('inStock') : t('outOfStock')}
            </span>
          </div>

          <div className="grid grid-cols-2 gap-2">
            <button
              type="button"
              disabled={!canBuy}
              onClick={() => activeSize && onAddToCart(product, activeSize.id)}
              className="inline-flex items-center justify-center gap-1.5 px-3 py-2 text-xs font-semibold border border-[#8e1c1c] text-[#8e1c1c] rounded-lg hover:bg-[#f5ede0] disabled:opacity-40 disabled:cursor-not-allowed transition-colors cursor-pointer"
            >
              <ShoppingBag className="h-3.5 w-3.5" aria-hidden="true" />
              {t('addToCart')}
            </button>
            <button
              type="button"
              disabled={!canBuy}
              onClick={() => activeSize && onOrderNow(product, activeSize.id)}
              className="px-3 py-2 text-xs font-semibold bg-[#8e1c1c] text-[#fcf9f2] rounded-lg hover:bg-[#6f1414] disabled:opacity-40 disabled:cursor-not-allowed transition-colors cursor-pointer"
            >
              {t('orderNow')}
            </button>
          </div>
        </div>
      </div>
    </article>
  );
}
