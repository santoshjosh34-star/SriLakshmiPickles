import { useState, type FormEvent } from 'react';
import { ArrowLeft, Minus, Plus, ShoppingBag } from 'lucide-react';
import { SafeImage } from '../ui/SafeImage';
import { StarRating } from '../ui/StarRating';
import { formatCurrencyINR, getAverageRating, getLocalizedText } from '../../utils/commerce';
import { submitProductReview } from '../../services/firestoreService';
import type { CategoryRecord, Language, ProductRecord, ReviewRecord } from '../../types';

interface ProductDetailViewProps {
  product: ProductRecord;
  category?: CategoryRecord;
  reviews: ReviewRecord[];
  lang: Language;
  t: (key: string) => string;
  onBack: () => void;
  onAddToCart: (product: ProductRecord, sizeId: string, qty: number) => void;
  onOrderNow: (product: ProductRecord, sizeId: string, qty: number) => void;
  onNotify: (type: 'success' | 'error' | 'info', msg: string) => void;
}

export function ProductDetailView({
  product,
  category,
  reviews,
  lang,
  t,
  onBack,
  onAddToCart,
  onOrderNow,
  onNotify,
}: ProductDetailViewProps) {
  const defaultSize = product.sizes.find((s) => s.stock > 0) || product.sizes[0];
  const [sizeId, setSizeId] = useState(defaultSize?.id || '');
  const [qty, setQty] = useState(1);

  const [reviewerName, setReviewerName] = useState('');
  const [rating, setRating] = useState(5);
  const [comment, setComment] = useState('');
  const [submitting, setSubmitting] = useState(false);

  const activeSize = product.sizes.find((s) => s.id === sizeId) || product.sizes[0];
  const canBuy = product.isEnabled && product.isAvailable && activeSize && activeSize.stock > 0;
  const productReviews = reviews.filter((r) => r.productId === product.id);
  const avgRating = getAverageRating(product);
  const name = getLocalizedText(product.name, lang);

  const handleSubmitReview = async (e: FormEvent) => {
    e.preventDefault();
    if (reviewerName.trim().length < 2 || comment.trim().length < 3) {
      onNotify('error', 'Please enter your name and review message.');
      return;
    }
    setSubmitting(true);
    try {
      await submitProductReview({
        productId: product.id,
        productName: product.name.en || name,
        customerName: reviewerName,
        rating,
        comment,
      });
      setReviewerName('');
      setComment('');
      setRating(5);
      onNotify('success', t('reviewSubmittedMsg'));
    } catch {
      onNotify('error', 'Could not submit review right now. Please try again.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-10">
      <button
        type="button"
        onClick={onBack}
        className="inline-flex items-center gap-1.5 text-sm font-medium text-[#5c4838] hover:text-[#8e1c1c] mb-8 cursor-pointer"
      >
        <ArrowLeft className="h-4 w-4" aria-hidden="true" />
        {t('navShop')}
      </button>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 items-start">
        {/* Sticky Image Left */}
        <div className="lg:col-span-6 lg:sticky lg:top-24">
          <div className="aspect-[4/3] w-full rounded-2xl overflow-hidden border border-[#e4d6be] bg-[#f5ede0] shadow-sm">
            <SafeImage
              src={product.imageUrl}
              alt={name}
              fallbackTitle={name}
              className="w-full h-full object-cover"
            />
          </div>
        </div>

        {/* Contiguous Purchase Module Right */}
        <div className="lg:col-span-6 bg-white border border-[#e4d6be] rounded-2xl p-6 sm:p-8">
          <div className="flex items-center gap-2 text-xs text-[#7c6653] mb-2">
            {category && <span>{getLocalizedText(category.name, lang)}</span>}
            {category && <span aria-hidden="true">·</span>}
            <span>
              {product.spiceLevel === 'hot'
                ? t('spiceHot')
                : product.spiceLevel === 'medium'
                  ? t('spiceMedium')
                  : t('spiceMild')}
            </span>
          </div>

          <h1 className="font-display text-3xl sm:text-4xl font-bold text-[#231810]">{name}</h1>

          {avgRating > 0 && (
            <div className="flex items-center gap-2 mt-3">
              <StarRating value={avgRating} size="sm" />
              <span className="text-xs font-mono tabular-nums text-[#5c4838]">
                {avgRating.toFixed(1)} ({product.ratingCount})
              </span>
            </div>
          )}

          <div className="mt-5 flex items-baseline gap-3">
            <span className="font-mono tabular-nums text-3xl font-bold text-[#8e1c1c]">
              {activeSize ? formatCurrencyINR(activeSize.price) : '—'}
            </span>
            <span
              className={`text-xs font-semibold ${
                canBuy ? 'text-[#245c36]' : 'text-[#8e1c1c]'
              }`}
            >
              {canBuy ? `${t('inStock')} (${activeSize.stock})` : t('outOfStock')}
            </span>
          </div>

          <div className="mt-6">
            <p className="text-xs font-semibold text-[#5c4838] mb-2">{t('selectSize')}</p>
            <div className="flex flex-wrap gap-2">
              {product.sizes.map((sz) => (
                <button
                  key={sz.id}
                  type="button"
                  onClick={() => {
                    setSizeId(sz.id);
                    setQty(1);
                  }}
                  className={`px-4 py-2 rounded-lg text-sm border transition-colors cursor-pointer ${
                    activeSize?.id === sz.id
                      ? 'bg-[#231810] text-[#fcf9f2] border-[#231810] font-semibold'
                      : 'bg-[#fcf9f2] text-[#231810] border-[#dcc9aa] hover:border-[#8e1c1c]'
                  } ${sz.stock <= 0 ? 'opacity-45' : ''}`}
                >
                  {sz.label} · {formatCurrencyINR(sz.price)}
                </button>
              ))}
            </div>
          </div>

          <div className="mt-6">
            <p className="text-xs font-semibold text-[#5c4838] mb-2">{t('quantity')}</p>
            <div className="inline-flex items-center border border-[#dcc9aa] rounded-lg bg-[#fcf9f2]">
              <button
                type="button"
                onClick={() => setQty((q) => Math.max(1, q - 1))}
                aria-label="Decrease quantity"
                className="p-2.5 text-[#231810] hover:bg-[#f5ede0] rounded-l-lg cursor-pointer"
              >
                <Minus className="h-4 w-4" />
              </button>
              <span className="px-5 text-sm font-mono tabular-nums font-semibold">{qty}</span>
              <button
                type="button"
                onClick={() => setQty((q) => Math.min(activeSize?.stock || 1, q + 1))}
                disabled={!activeSize || qty >= activeSize.stock}
                aria-label="Increase quantity"
                className="p-2.5 text-[#231810] hover:bg-[#f5ede0] disabled:opacity-40 rounded-r-lg cursor-pointer"
              >
                <Plus className="h-4 w-4" />
              </button>
            </div>
          </div>

          <div className="mt-7 grid grid-cols-1 sm:grid-cols-2 gap-3">
            <button
              type="button"
              disabled={!canBuy}
              onClick={() => activeSize && onAddToCart(product, activeSize.id, qty)}
              className="inline-flex items-center justify-center gap-2 px-5 py-3 border border-[#8e1c1c] text-[#8e1c1c] rounded-lg text-sm font-semibold hover:bg-[#f5ede0] disabled:opacity-40 cursor-pointer"
            >
              <ShoppingBag className="h-4 w-4" aria-hidden="true" />
              {t('addToCart')}
            </button>
            <button
              type="button"
              disabled={!canBuy}
              onClick={() => activeSize && onOrderNow(product, activeSize.id, qty)}
              className="px-5 py-3 bg-[#8e1c1c] text-[#fcf9f2] rounded-lg text-sm font-semibold hover:bg-[#6f1414] disabled:opacity-40 cursor-pointer"
            >
              {t('orderNow')}
            </button>
          </div>

          <div className="mt-8 pt-6 border-t border-[#e4d6be] space-y-5">
            <div>
              <h2 className="text-sm font-semibold text-[#231810] mb-1.5">{t('description')}</h2>
              <p className="text-sm text-[#5c4838] leading-relaxed">
                {getLocalizedText(product.description, lang)}
              </p>
            </div>
            <div>
              <h2 className="text-sm font-semibold text-[#231810] mb-1.5">{t('ingredients')}</h2>
              <p className="text-sm text-[#5c4838] leading-relaxed">
                {getLocalizedText(product.ingredients, lang)}
              </p>
            </div>
          </div>
        </div>
      </div>

      {/* Product Reviews Section */}
      <section className="mt-16 grid grid-cols-1 lg:grid-cols-12 gap-8">
        <div className="lg:col-span-7">
          <h2 className="font-display text-3xl font-bold text-[#231810] mb-5">
            {t('reviewsTitle')}
          </h2>
          {productReviews.length === 0 ? (
            <div className="bg-white border border-[#e4d6be] rounded-xl p-6 text-sm text-[#5c4838]">
              {t('emptyReviewsDesc')}
            </div>
          ) : (
            <div className="space-y-4">
              {productReviews.map((rev) => (
                <div key={rev.id} className="bg-white border border-[#e4d6be] rounded-xl p-5">
                  <div className="flex items-center justify-between gap-2 mb-2">
                    <span className="font-semibold text-sm text-[#231810]">{rev.customerName}</span>
                    <StarRating value={rev.rating} size="sm" />
                  </div>
                  <p className="text-sm text-[#5c4838] leading-relaxed">{rev.comment}</p>
                  {rev.ownerReply && (
                    <div className="mt-3 pt-3 border-t border-[#f0e6d4] text-xs text-[#245c36]">
                      <span className="font-semibold">{t('brandName')}: </span>
                      {rev.ownerReply}
                    </div>
                  )}
                </div>
              ))}
            </div>
          )}
        </div>

        <form
          onSubmit={handleSubmitReview}
          className="lg:col-span-5 bg-white border border-[#e4d6be] rounded-xl p-6 space-y-4 h-fit"
        >
          <h3 className="font-display text-2xl font-semibold text-[#231810]">
            {t('writeReviewTitle')}
          </h3>
          <div>
            <label htmlFor="pdp-reviewer-name" className="block text-xs font-semibold text-[#5c4838] mb-1">
              {t('fullName')}
            </label>
            <input
              id="pdp-reviewer-name"
              type="text"
              required
              value={reviewerName}
              onChange={(e) => setReviewerName(e.target.value)}
              className="w-full px-3 py-2 text-sm border border-[#dcc9aa] rounded-lg bg-[#fcf9f2]"
            />
          </div>
          <div>
            <span className="block text-xs font-semibold text-[#5c4838] mb-1">{t('yourRating')}</span>
            <StarRating value={rating} onChange={setRating} label={t('yourRating')} />
          </div>
          <div>
            <label htmlFor="pdp-review-comment" className="block text-xs font-semibold text-[#5c4838] mb-1">
              {t('reviewComment')}
            </label>
            <textarea
              id="pdp-review-comment"
              rows={3}
              required
              value={comment}
              onChange={(e) => setComment(e.target.value)}
              className="w-full px-3 py-2 text-sm border border-[#dcc9aa] rounded-lg bg-[#fcf9f2]"
            />
          </div>
          <button
            type="submit"
            disabled={submitting}
            className="w-full py-2.5 bg-[#8e1c1c] text-[#fcf9f2] rounded-lg text-sm font-semibold hover:bg-[#6f1414] disabled:opacity-50 cursor-pointer"
          >
            {submitting ? t('loadingText') : t('submitReviewBtn')}
          </button>
        </form>
      </section>
    </div>
  );
}
