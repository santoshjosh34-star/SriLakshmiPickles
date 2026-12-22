import { ArrowRight, CheckCircle2, MessageCircle, Phone, Sparkles } from 'lucide-react';
import { BRAND_IMAGES, DEFAULT_WHATSAPP_MESSAGE } from '../../constants/assets';
import {
  buildWhatsAppLink,
  formatIndianPhoneLink,
  getLocalizedText,
} from '../../utils/commerce';
import { SafeImage } from '../ui/SafeImage';
import { StarRating } from '../ui/StarRating';
import { ProductCard } from './ProductCard';
import type {
  AppView,
  CategoryRecord,
  Language,
  ProductRecord,
  PublicSettings,
  ReviewRecord,
} from '../../types';

interface HomeViewProps {
  lang: Language;
  settings: PublicSettings;
  categories: CategoryRecord[];
  products: ProductRecord[];
  reviews: ReviewRecord[];
  loading: boolean;
  t: (key: string) => string;
  onNavigate: (view: AppView) => void;
  onViewProduct: (product: ProductRecord) => void;
  onAddToCart: (product: ProductRecord, sizeId: string) => void;
  onOrderNow: (product: ProductRecord, sizeId: string) => void;
}

export function HomeView({
  lang,
  settings,
  categories,
  products,
  reviews,
  loading,
  t,
  onNavigate,
  onViewProduct,
  onAddToCart,
  onOrderNow,
}: HomeViewProps) {
  const waLink = buildWhatsAppLink(settings.primaryPhone, DEFAULT_WHATSAPP_MESSAGE);
  const featured = products.filter((p) => p.isFeatured && p.isEnabled).slice(0, 3);
  const popular = products.filter((p) => p.isBestSeller && p.isEnabled).slice(0, 3);
  const displayProducts = popular.length > 0 ? popular : featured.length > 0 ? featured : products.slice(0, 3);

  const signatureVarieties = [
    { key: 'mango', image: BRAND_IMAGES.mango, title: t('varietyMango'), desc: t('varietyMangoDesc') },
    { key: 'lemon', image: BRAND_IMAGES.lemon, title: t('varietyLemon'), desc: t('varietyLemonDesc') },
    { key: 'chilli', image: BRAND_IMAGES.chilli, title: t('varietyChilli'), desc: t('varietyChilliDesc') },
    { key: 'tomato', image: BRAND_IMAGES.tomato, title: t('varietyTomato'), desc: t('varietyTomatoDesc') },
    { key: 'mixed', image: BRAND_IMAGES.mixed, title: t('varietyMixed'), desc: t('varietyMixedDesc') },
  ];

  return (
    <div>
      {/* Hero Banner */}
      <section className="relative overflow-hidden border-b border-[#e4d6be] heritage-pattern">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-12 lg:py-16">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-12 items-stretch">
            <div className="lg:col-span-6 flex flex-col justify-center">
              <p className="text-xs font-semibold tracking-wider text-[#b88b38] uppercase mb-3">
                {t('heroBadge')}
              </p>
              <h1
                className="font-display text-4xl sm:text-5xl lg:text-[3.5rem] font-bold text-[#231810] leading-[1.08] tracking-tight"
                style={{ textWrap: 'balance' }}
              >
                {getLocalizedText(settings.heroTitle, lang)}
              </h1>
              <p className="font-display text-xl sm:text-2xl italic text-[#8e1c1c] mt-3">
                {getLocalizedText(settings.tagline, lang, t('tagline'))}
              </p>
              <p className="text-base text-[#5c4838] leading-relaxed mt-5 max-w-xl">
                {getLocalizedText(settings.heroSubtitle, lang)}
              </p>

              <div className="mt-8 flex flex-wrap items-center gap-3">
                <button
                  type="button"
                  onClick={() => onNavigate('shop')}
                  className="inline-flex items-center gap-2 px-6 py-3 bg-[#8e1c1c] text-[#fcf9f2] rounded-lg text-sm font-semibold hover:bg-[#6f1414] transition-colors shadow-sm cursor-pointer"
                >
                  {t('heroCtaPrimary')}
                  <ArrowRight className="h-4 w-4" aria-hidden="true" />
                </button>
                <a
                  href={waLink}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-2 px-6 py-3 bg-[#245c36] text-[#fcf9f2] rounded-lg text-sm font-semibold hover:bg-[#1a4528] transition-colors"
                >
                  <MessageCircle className="h-4 w-4" aria-hidden="true" />
                  {t('heroCtaSecondary')}
                </a>
              </div>
            </div>

            <div className="lg:col-span-6">
              <div className="relative h-72 sm:h-96 lg:h-full lg:min-h-[420px] rounded-2xl overflow-hidden border border-[#dcc9aa] shadow-lg bg-[#f5ede0]">
                <SafeImage
                  src={settings.heroImageUrl || BRAND_IMAGES.hero}
                  alt={settings.businessName}
                  fallbackTitle={settings.businessName}
                  className="w-full h-full object-cover"
                />
                <div className="absolute inset-0 bg-gradient-to-t from-[#231810]/85 via-[#231810]/25 to-transparent pointer-events-none" />
                <div className="absolute bottom-5 left-5 right-5 text-[#fcf9f2]">
                  <p className="font-display text-2xl font-semibold leading-tight">
                    {lang === 'en' ? settings.businessName : t('brandName')}
                  </p>
                  <p className="text-xs text-[#f5ede0]/90 mt-1">
                    {getLocalizedText(settings.tagline, lang, t('tagline'))}
                  </p>
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Signature Varieties Photographic Showcase (Editorial, zero fake prices) */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-16">
        <div className="flex flex-col md:flex-row md:items-end justify-between gap-4 mb-10">
          <div>
            <h2 className="font-display text-3xl sm:text-4xl font-bold text-[#231810]">
              {t('varietiesHeading')}
            </h2>
            <p className="text-sm sm:text-base text-[#5c4838] mt-2 max-w-2xl">
              {t('varietiesSubtitle')}
            </p>
          </div>
          <button
            type="button"
            onClick={() => onNavigate('shop')}
            className="inline-flex items-center gap-1.5 text-sm font-semibold text-[#8e1c1c] hover:text-[#6f1414] cursor-pointer whitespace-nowrap shrink-0"
          >
            {t('navShop')}
            <ArrowRight className="h-4 w-4" aria-hidden="true" />
          </button>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-5">
          {signatureVarieties.map((item) => (
            <button
              key={item.key}
              type="button"
              onClick={() => onNavigate('shop')}
              className="group text-left bg-white border border-[#e4d6be] rounded-xl overflow-hidden hover:shadow-md transition-transform duration-200 hover:-translate-y-0.5 cursor-pointer flex flex-col"
            >
              <div className="aspect-[4/3] w-full overflow-hidden bg-[#f5ede0]">
                <SafeImage
                  src={item.image}
                  alt={item.title}
                  fallbackTitle={item.title}
                  className="w-full h-full object-cover transition-transform duration-300 group-hover:scale-105"
                />
              </div>
              <div className="p-4 flex-1">
                <h3 className="font-display text-xl font-semibold text-[#231810] group-hover:text-[#8e1c1c] transition-colors">
                  {item.title}
                </h3>
                <p className="text-xs text-[#5c4838] mt-1.5 leading-relaxed line-clamp-3">
                  {item.desc}
                </p>
              </div>
            </button>
          ))}
        </div>
      </section>

      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="heritage-band" />
      </div>

      {/* Live Featured / Popular Products from Firestore */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-16">
        <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 mb-10">
          <h2 className="font-display text-3xl sm:text-4xl font-bold text-[#231810]">
            {popular.length > 0 ? t('popularHeading') : t('featuredHeading')}
          </h2>
          {products.length > 0 && (
            <button
              type="button"
              onClick={() => onNavigate('bestsellers')}
              className="inline-flex items-center gap-1.5 text-sm font-semibold text-[#8e1c1c] hover:text-[#6f1414] cursor-pointer whitespace-nowrap"
            >
              {t('navBestSellers')}
              <ArrowRight className="h-4 w-4" aria-hidden="true" />
            </button>
          )}
        </div>

        {loading ? (
          <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
            {[1, 2, 3].map((idx) => (
              <div key={idx} className="bg-white border border-[#e4d6be] rounded-xl overflow-hidden animate-pulse">
                <div className="aspect-[4/3] bg-[#efe5d4]" />
                <div className="p-5 space-y-3">
                  <div className="h-4 w-24 bg-[#efe5d4] rounded" />
                  <div className="h-6 w-3/4 bg-[#efe5d4] rounded" />
                  <div className="h-10 w-full bg-[#efe5d4] rounded" />
                </div>
              </div>
            ))}
          </div>
        ) : displayProducts.length === 0 ? (
          <div className="bg-[#f5ede0]/70 border border-[#e4d6be] rounded-2xl p-8 sm:p-12 text-center max-w-3xl mx-auto">
            <h3 className="font-display text-2xl sm:text-3xl font-semibold text-[#231810] mb-3">
              {t('emptyCatalogTitle')}
            </h3>
            <p className="text-sm sm:text-base text-[#5c4838] leading-relaxed mb-7">
              {t('emptyCatalogDesc')}
            </p>
            <div className="flex flex-wrap items-center justify-center gap-3">
              <a
                href={formatIndianPhoneLink(settings.primaryPhone)}
                className="inline-flex items-center gap-2 px-5 py-2.5 bg-[#8e1c1c] text-[#fcf9f2] rounded-lg text-sm font-semibold hover:bg-[#6f1414] transition-colors"
              >
                <Phone className="h-4 w-4" aria-hidden="true" />
                {t('callNow')} · {settings.primaryPhone}
              </a>
              <a
                href={waLink}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-2 px-5 py-2.5 bg-[#245c36] text-[#fcf9f2] rounded-lg text-sm font-semibold hover:bg-[#1a4528] transition-colors"
              >
                <MessageCircle className="h-4 w-4" aria-hidden="true" />
                {t('whatsappNow')}
              </a>
            </div>
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            {displayProducts.map((product) => (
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
      </section>

      {/* Why Choose Us */}
      <section className="bg-[#f5ede0] border-y border-[#e4d6be] py-16">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="text-center max-w-2xl mx-auto mb-12">
            <h2 className="font-display text-3xl sm:text-4xl font-bold text-[#231810]">
              {t('whyChooseHeading')}
            </h2>
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
            {[
              { title: t('why1Title'), desc: t('why1Desc'), num: '01' },
              { title: t('why2Title'), desc: t('why2Desc'), num: '02' },
              { title: t('why3Title'), desc: t('why3Desc'), num: '03' },
              { title: t('why4Title'), desc: t('why4Desc'), num: '04' },
            ].map((item) => (
              <div key={item.num} className="bg-[#fcf9f2] border border-[#e4d6be] rounded-xl p-6">
                <span className="font-mono text-xs font-semibold text-[#b88b38]">{item.num}</span>
                <h3 className="font-display text-2xl font-semibold text-[#231810] mt-2 mb-2">
                  {item.title}
                </h3>
                <p className="text-sm text-[#5c4838] leading-relaxed">{item.desc}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Approved Customer Testimonials */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-16">
        <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 mb-10">
          <h2 className="font-display text-3xl sm:text-4xl font-bold text-[#231810]">
            {t('testimonialsHeading')}
          </h2>
          <button
            type="button"
            onClick={() => onNavigate('reviews')}
            className="inline-flex items-center gap-1.5 text-sm font-semibold text-[#8e1c1c] hover:text-[#6f1414] cursor-pointer"
          >
            {t('writeReviewTitle')}
            <ArrowRight className="h-4 w-4" aria-hidden="true" />
          </button>
        </div>

        {reviews.length === 0 ? (
          <div className="border border-[#e4d6be] bg-white rounded-xl p-8 text-center">
            <Sparkles className="h-6 w-6 text-[#b88b38] mx-auto mb-2" aria-hidden="true" />
            <h3 className="font-display text-2xl font-semibold text-[#231810]">
              {t('emptyReviewsTitle')}
            </h3>
            <p className="text-sm text-[#5c4838] mt-1.5 mb-5">{t('emptyReviewsDesc')}</p>
            <button
              type="button"
              onClick={() => onNavigate('reviews')}
              className="px-5 py-2.5 text-xs font-semibold border border-[#8e1c1c] text-[#8e1c1c] rounded-lg hover:bg-[#f5ede0] transition-colors cursor-pointer"
            >
              {t('writeReviewTitle')}
            </button>
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
            {reviews.slice(0, 3).map((review) => (
              <blockquote
                key={review.id}
                className="bg-white border border-[#e4d6be] rounded-xl p-6 flex flex-col"
              >
                <StarRating value={review.rating} size="sm" />
                <p className="text-sm text-[#3c2a1c] leading-relaxed mt-3 flex-1">
                  “{review.comment}”
                </p>
                <footer className="mt-4 pt-3 border-t border-[#f0e6d4] text-xs text-[#7c6653]">
                  <span className="font-semibold text-[#231810]">{review.customerName}</span>
                  {review.productName && (
                    <>
                      <span className="mx-1.5" aria-hidden="true">·</span>
                      <span>{review.productName}</span>
                    </>
                  )}
                </footer>
              </blockquote>
            ))}
          </div>
        )}
      </section>

      {/* Direct Contact Strip */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 pb-16">
        <div className="bg-[#8e1c1c] text-[#fcf9f2] rounded-2xl p-8 sm:p-10 flex flex-col lg:flex-row items-start lg:items-center justify-between gap-6">
          <div>
            <h2 className="font-display text-3xl font-bold">{t('contactTitle')}</h2>
            <p className="text-sm text-[#f5ede0]/90 mt-1.5 max-w-xl">{t('contactSubtitle')}</p>
            <div className="flex flex-wrap items-center gap-x-5 gap-y-2 mt-4 text-sm font-mono tabular-nums text-[#f5ede0]">
              <span className="inline-flex items-center gap-1.5">
                <CheckCircle2 className="h-4 w-4 text-[#e8c56b]" aria-hidden="true" />
                +91 {settings.primaryPhone}
              </span>
              <span className="inline-flex items-center gap-1.5">
                <CheckCircle2 className="h-4 w-4 text-[#e8c56b]" aria-hidden="true" />
                +91 {settings.secondaryPhone}
              </span>
            </div>
          </div>
          <div className="flex flex-wrap gap-3 shrink-0">
            <a
              href={formatIndianPhoneLink(settings.primaryPhone)}
              className="inline-flex items-center gap-2 px-5 py-3 bg-[#fcf9f2] text-[#8e1c1c] rounded-lg text-sm font-semibold hover:bg-[#f5ede0] transition-colors"
            >
              <Phone className="h-4 w-4" aria-hidden="true" />
              {t('callNow')}
            </a>
            <a
              href={waLink}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-2 px-5 py-3 bg-[#245c36] text-[#fcf9f2] rounded-lg text-sm font-semibold hover:bg-[#1a4528] transition-colors"
            >
              <MessageCircle className="h-4 w-4" aria-hidden="true" />
              {t('whatsappNow')}
            </a>
          </div>
        </div>
      </section>
    </div>
  );
}
