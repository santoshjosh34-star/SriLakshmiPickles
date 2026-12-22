import { useState, type FormEvent } from 'react';
import { ChevronDown, Mail, MessageCircle, Phone, Shield } from 'lucide-react';
import { DEFAULT_WHATSAPP_MESSAGE } from '../../constants/assets';
import {
  buildWhatsAppLink,
  formatIndianPhoneLink,
  getLocalizedText,
  validateIndianPhone,
} from '../../utils/commerce';
import {
  submitEnquiry,
  submitFeedback,
  submitProductReview,
} from '../../services/firestoreService';
import { StarRating } from '../ui/StarRating';
import type { Language, ProductRecord, PublicSettings, ReviewRecord } from '../../types';

export function HowToOrderView({ t }: { t: (key: string) => string }) {
  const steps = [
    { num: '01', title: t('step1Title'), desc: t('step1Desc') },
    { num: '02', title: t('step2Title'), desc: t('step2Desc') },
    { num: '03', title: t('step3Title'), desc: t('step3Desc') },
    { num: '04', title: t('step4Title'), desc: t('step4Desc') },
  ];

  return (
    <div className="max-w-5xl mx-auto px-4 sm:px-6 lg:px-8 py-14">
      <h1 className="font-display text-4xl sm:text-5xl font-bold text-[#231810] mb-3">
        {t('howToOrderTitle')}
      </h1>
      <p className="text-sm sm:text-base text-[#5c4838] mb-10">{t('noAccountNeeded')}</p>
      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        {steps.map((s) => (
          <div key={s.num} className="bg-white border border-[#e4d6be] rounded-xl p-6">
            <span className="font-mono text-xs font-semibold text-[#b88b38]">{s.num}</span>
            <h2 className="font-display text-2xl font-semibold text-[#231810] mt-2 mb-2">
              {s.title}
            </h2>
            <p className="text-sm text-[#5c4838] leading-relaxed">{s.desc}</p>
          </div>
        ))}
      </div>
    </div>
  );
}

export function ReviewsView({
  products,
  reviews,
  lang,
  t,
  onNotify,
}: {
  products: ProductRecord[];
  reviews: ReviewRecord[];
  lang: Language;
  t: (key: string) => string;
  onNotify: (type: 'success' | 'error' | 'info', msg: string) => void;
}) {
  const [customerName, setCustomerName] = useState('');
  const [productId, setProductId] = useState('general');
  const [rating, setRating] = useState(5);
  const [comment, setComment] = useState('');
  const [submitting, setSubmitting] = useState(false);

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    if (customerName.trim().length < 2 || comment.trim().length < 3) {
      onNotify('error', 'Please fill your name and review comment.');
      return;
    }
    const chosen = products.find((p) => p.id === productId);
    setSubmitting(true);
    try {
      await submitProductReview({
        productId: chosen ? chosen.id : 'general',
        productName: chosen ? chosen.name.en : t('generalExperience'),
        customerName,
        rating,
        comment,
      });
      setCustomerName('');
      setComment('');
      setRating(5);
      onNotify('success', t('reviewSubmittedMsg'));
    } catch {
      onNotify('error', 'Unable to submit review right now.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 py-12">
      <h1 className="font-display text-4xl sm:text-5xl font-bold text-[#231810] mb-8">
        {t('reviewsTitle')}
      </h1>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
        <div className="lg:col-span-7 space-y-4">
          {reviews.length === 0 ? (
            <div className="bg-white border border-[#e4d6be] rounded-xl p-8 text-center">
              <h2 className="font-display text-2xl font-semibold text-[#231810]">
                {t('emptyReviewsTitle')}
              </h2>
              <p className="text-sm text-[#5c4838] mt-1.5">{t('emptyReviewsDesc')}</p>
            </div>
          ) : (
            reviews.map((rev) => (
              <article key={rev.id} className="bg-white border border-[#e4d6be] rounded-xl p-6">
                <div className="flex items-center justify-between gap-2 mb-2">
                  <div>
                    <h3 className="font-semibold text-sm text-[#231810]">{rev.customerName}</h3>
                    <p className="text-xs text-[#7c6653]">{rev.productName}</p>
                  </div>
                  <StarRating value={rev.rating} size="sm" />
                </div>
                <p className="text-sm text-[#3c2a1c] leading-relaxed mt-2">{rev.comment}</p>
                {rev.ownerReply && (
                  <div className="mt-3 pt-3 border-t border-[#f0e6d4] text-xs text-[#245c36]">
                    <span className="font-semibold">{t('brandName')}: </span>
                    {rev.ownerReply}
                  </div>
                )}
              </article>
            ))
          )}
        </div>

        <form
          onSubmit={handleSubmit}
          className="lg:col-span-5 bg-white border border-[#e4d6be] rounded-xl p-6 space-y-4"
        >
          <h2 className="font-display text-2xl font-semibold text-[#231810]">
            {t('writeReviewTitle')}
          </h2>
          <div>
            <label htmlFor="rev-name" className="block text-xs font-semibold text-[#5c4838] mb-1">
              {t('fullName')} *
            </label>
            <input
              id="rev-name"
              type="text"
              required
              value={customerName}
              onChange={(e) => setCustomerName(e.target.value)}
              className="w-full px-3.5 py-2 text-sm border border-[#dcc9aa] rounded-lg bg-[#fcf9f2]"
            />
          </div>
          <div>
            <label htmlFor="rev-product" className="block text-xs font-semibold text-[#5c4838] mb-1">
              {t('selectProduct')}
            </label>
            <select
              id="rev-product"
              value={productId}
              onChange={(e) => setProductId(e.target.value)}
              className="w-full px-3.5 py-2 text-sm border border-[#dcc9aa] rounded-lg bg-[#fcf9f2]"
            >
              <option value="general">{t('generalExperience')}</option>
              {products.map((p) => (
                <option key={p.id} value={p.id}>
                  {getLocalizedText(p.name, lang)}
                </option>
              ))}
            </select>
          </div>
          <div>
            <span className="block text-xs font-semibold text-[#5c4838] mb-1">{t('yourRating')}</span>
            <StarRating value={rating} onChange={setRating} label={t('yourRating')} />
          </div>
          <div>
            <label htmlFor="rev-comment" className="block text-xs font-semibold text-[#5c4838] mb-1">
              {t('reviewComment')} *
            </label>
            <textarea
              id="rev-comment"
              rows={4}
              required
              value={comment}
              onChange={(e) => setComment(e.target.value)}
              className="w-full px-3.5 py-2 text-sm border border-[#dcc9aa] rounded-lg bg-[#fcf9f2]"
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
      </div>
    </div>
  );
}

export function FeedbackView({
  t,
  onNotify,
}: {
  t: (key: string) => string;
  onNotify: (type: 'success' | 'error' | 'info', msg: string) => void;
}) {
  const [name, setName] = useState('');
  const [rating, setRating] = useState(5);
  const [category, setCategory] = useState('Taste & Quality');
  const [message, setMessage] = useState('');
  const [submitting, setSubmitting] = useState(false);

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    if (name.trim().length < 2 || message.trim().length < 3) {
      onNotify('error', 'Please fill your name and feedback message.');
      return;
    }
    setSubmitting(true);
    try {
      await submitFeedback({ customerName: name, rating, category, message });
      setName('');
      setRating(5);
      setMessage('');
      onNotify('success', t('feedbackSubmittedMsg'));
    } catch {
      onNotify('error', 'Could not send feedback right now.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="max-w-2xl mx-auto px-4 sm:px-6 lg:px-8 py-12">
      <h1 className="font-display text-4xl font-bold text-[#231810]">{t('feedbackTitle')}</h1>
      <p className="text-sm text-[#5c4838] mt-2 mb-8">{t('feedbackSubtitle')}</p>

      <form
        onSubmit={handleSubmit}
        className="bg-white border border-[#e4d6be] rounded-2xl p-6 sm:p-8 space-y-5"
      >
        <div>
          <label htmlFor="fb-name" className="block text-xs font-semibold text-[#5c4838] mb-1">
            {t('fullName')} *
          </label>
          <input
            id="fb-name"
            type="text"
            required
            value={name}
            onChange={(e) => setName(e.target.value)}
            className="w-full px-3.5 py-2.5 text-sm border border-[#dcc9aa] rounded-lg bg-[#fcf9f2]"
          />
        </div>
        <div>
          <label htmlFor="fb-cat" className="block text-xs font-semibold text-[#5c4838] mb-1">
            {t('feedbackCategory')}
          </label>
          <select
            id="fb-cat"
            value={category}
            onChange={(e) => setCategory(e.target.value)}
            className="w-full px-3.5 py-2.5 text-sm border border-[#dcc9aa] rounded-lg bg-[#fcf9f2]"
          >
            <option>Taste & Quality</option>
            <option>Website Experience</option>
            <option>Packaging & Delivery</option>
            <option>New Pickle Suggestion</option>
          </select>
        </div>
        <div>
          <span className="block text-xs font-semibold text-[#5c4838] mb-1">{t('yourRating')}</span>
          <StarRating value={rating} onChange={setRating} size="lg" label={t('yourRating')} />
        </div>
        <div>
          <label htmlFor="fb-msg" className="block text-xs font-semibold text-[#5c4838] mb-1">
            {t('enquiryMessage')} *
          </label>
          <textarea
            id="fb-msg"
            rows={4}
            required
            value={message}
            onChange={(e) => setMessage(e.target.value)}
            className="w-full px-3.5 py-2.5 text-sm border border-[#dcc9aa] rounded-lg bg-[#fcf9f2]"
          />
        </div>
        <button
          type="submit"
          disabled={submitting}
          className="w-full py-3 bg-[#8e1c1c] text-[#fcf9f2] rounded-lg text-sm font-semibold hover:bg-[#6f1414] disabled:opacity-50 cursor-pointer"
        >
          {submitting ? t('loadingText') : t('feedbackSubmitBtn')}
        </button>
      </form>
    </div>
  );
}

export function FaqView({ t }: { t: (key: string) => string }) {
  const [openIndex, setOpenIndex] = useState<number>(0);
  const items = [
    { q: t('faq1Q'), a: t('faq1A') },
    { q: t('faq2Q'), a: t('faq2A') },
    { q: t('faq3Q'), a: t('faq3A') },
    { q: t('faq4Q'), a: t('faq4A') },
  ];

  return (
    <div className="max-w-3xl mx-auto px-4 sm:px-6 lg:px-8 py-14">
      <h1 className="font-display text-4xl sm:text-5xl font-bold text-[#231810] mb-8">
        {t('faqTitle')}
      </h1>
      <div className="divide-y divide-[#e4d6be] border border-[#e4d6be] rounded-2xl bg-white overflow-hidden">
        {items.map((item, idx) => {
          const open = openIndex === idx;
          return (
            <div key={idx}>
              <button
                type="button"
                aria-expanded={open}
                onClick={() => setOpenIndex(open ? -1 : idx)}
                className="w-full flex items-center justify-between gap-4 px-6 py-5 text-left hover:bg-[#fcf9f2] transition-colors cursor-pointer"
              >
                <span className="font-semibold text-sm sm:text-base text-[#231810]">{item.q}</span>
                <ChevronDown
                  className={`h-4 w-4 text-[#8e1c1c] shrink-0 transition-transform ${open ? 'rotate-180' : ''}`}
                  aria-hidden="true"
                />
              </button>
              {open && (
                <div className="px-6 pb-5 text-sm text-[#5c4838] leading-relaxed">{item.a}</div>
              )}
            </div>
          );
        })}
      </div>
    </div>
  );
}

export function ContactView({
  settings,
  t,
  onNotify,
}: {
  settings: PublicSettings;
  t: (key: string) => string;
  onNotify: (type: 'success' | 'error' | 'info', msg: string) => void;
}) {
  const [name, setName] = useState('');
  const [phone, setPhone] = useState('');
  const [email, setEmail] = useState('');
  const [message, setMessage] = useState('');
  const [submitting, setSubmitting] = useState(false);

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    if (name.trim().length < 2 || !validateIndianPhone(phone) || message.trim().length < 5) {
      onNotify('error', 'Please enter a valid name, 10-digit mobile number, and message.');
      return;
    }
    setSubmitting(true);
    try {
      await submitEnquiry({ name, phone, email, message });
      setName('');
      setPhone('');
      setEmail('');
      setMessage('');
      onNotify('success', t('enquirySubmittedMsg'));
    } catch {
      onNotify('error', 'Unable to send enquiry right now. Please call or WhatsApp us.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 py-12">
      <h1 className="font-display text-4xl sm:text-5xl font-bold text-[#231810]">
        {t('contactTitle')}
      </h1>
      <p className="text-sm sm:text-base text-[#5c4838] mt-2 mb-10">{t('contactSubtitle')}</p>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
        <div className="lg:col-span-5 space-y-4">
          {[settings.primaryPhone, settings.secondaryPhone].map((num, idx) => (
            <div key={num} className="bg-white border border-[#e4d6be] rounded-xl p-6">
              <p className="text-xs font-semibold text-[#7c6653] mb-1">
                {idx === 0 ? '+91 Primary Contact' : '+91 Alternate Contact'}
              </p>
              <p className="font-mono tabular-nums text-2xl font-bold text-[#231810] mb-4">
                +91 {num}
              </p>
              <div className="flex flex-wrap gap-2.5">
                <a
                  href={formatIndianPhoneLink(num)}
                  className="inline-flex items-center gap-2 px-4 py-2 bg-[#8e1c1c] text-[#fcf9f2] rounded-lg text-xs font-semibold hover:bg-[#6f1414]"
                >
                  <Phone className="h-3.5 w-3.5" aria-hidden="true" />
                  {t('callNow')}
                </a>
                <a
                  href={buildWhatsAppLink(num, DEFAULT_WHATSAPP_MESSAGE)}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-2 px-4 py-2 bg-[#245c36] text-[#fcf9f2] rounded-lg text-xs font-semibold hover:bg-[#1a4528]"
                >
                  <MessageCircle className="h-3.5 w-3.5" aria-hidden="true" />
                  {t('whatsappNow')}
                </a>
              </div>
            </div>
          ))}

          <div className="bg-white border border-[#e4d6be] rounded-xl p-6">
            <p className="text-xs font-semibold text-[#7c6653] mb-1">{t('businessEmailLabel')}</p>
            <a
              href={`mailto:${settings.businessEmail}`}
              className="inline-flex items-center gap-2 text-sm font-medium text-[#8e1c1c] hover:underline break-all"
            >
              <Mail className="h-4 w-4 shrink-0" aria-hidden="true" />
              {settings.businessEmail}
            </a>
          </div>
        </div>

        <form
          onSubmit={handleSubmit}
          className="lg:col-span-7 bg-white border border-[#e4d6be] rounded-2xl p-6 sm:p-8 space-y-4"
        >
          <h2 className="font-display text-3xl font-semibold text-[#231810]">{t('enquiryTitle')}</h2>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label htmlFor="enq-name" className="block text-xs font-semibold text-[#5c4838] mb-1">
                {t('fullName')} *
              </label>
              <input
                id="enq-name"
                type="text"
                required
                value={name}
                onChange={(e) => setName(e.target.value)}
                className="w-full px-3.5 py-2.5 text-sm border border-[#dcc9aa] rounded-lg bg-[#fcf9f2]"
              />
            </div>
            <div>
              <label htmlFor="enq-phone" className="block text-xs font-semibold text-[#5c4838] mb-1">
                {t('mobileNumber')} *
              </label>
              <input
                id="enq-phone"
                type="tel"
                required
                value={phone}
                onChange={(e) => setPhone(e.target.value)}
                className="w-full px-3.5 py-2.5 text-sm border border-[#dcc9aa] rounded-lg bg-[#fcf9f2] font-mono"
              />
            </div>
          </div>
          <div>
            <label htmlFor="enq-email" className="block text-xs font-semibold text-[#5c4838] mb-1">
              {t('businessEmailLabel')} (optional)
            </label>
            <input
              id="enq-email"
              type="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              className="w-full px-3.5 py-2.5 text-sm border border-[#dcc9aa] rounded-lg bg-[#fcf9f2]"
            />
          </div>
          <div>
            <label htmlFor="enq-msg" className="block text-xs font-semibold text-[#5c4838] mb-1">
              {t('enquiryMessage')} *
            </label>
            <textarea
              id="enq-msg"
              rows={4}
              required
              value={message}
              onChange={(e) => setMessage(e.target.value)}
              className="w-full px-3.5 py-2.5 text-sm border border-[#dcc9aa] rounded-lg bg-[#fcf9f2]"
            />
          </div>
          <button
            type="submit"
            disabled={submitting}
            className="w-full py-3 bg-[#8e1c1c] text-[#fcf9f2] rounded-lg text-sm font-semibold hover:bg-[#6f1414] disabled:opacity-50 cursor-pointer"
          >
            {submitting ? t('loadingText') : t('sendEnquiryBtn')}
          </button>
        </form>
      </div>
    </div>
  );
}

export function MaintenanceView({
  lang,
  settings,
  t,
  onOpenMasterLogin,
}: {
  lang: Language;
  settings: PublicSettings;
  t: (key: string) => string;
  onOpenMasterLogin: () => void;
}) {
  return (
    <div className="min-h-screen heritage-pattern flex items-center justify-center p-6 relative">
      <button
        type="button"
        onClick={onOpenMasterLogin}
        title={t('masterLoginTooltip')}
        aria-label={t('masterLoginTooltip')}
        className="absolute top-4 right-4 p-2 text-[#7c6653] hover:text-[#8e1c1c] rounded-lg cursor-pointer"
      >
        <Shield className="h-4 w-4" aria-hidden="true" />
      </button>

      <div className="max-w-lg w-full bg-white border border-[#e4d6be] rounded-2xl p-8 sm:p-10 text-center shadow-md">
        <h1 className="font-display text-4xl font-bold text-[#8e1c1c]">
          {lang === 'en' ? settings.businessName : t('brandName')}
        </h1>
        <p className="font-display text-lg italic text-[#5c4838] mt-1">
          {getLocalizedText(settings.tagline, lang, t('tagline'))}
        </p>
        <p className="text-sm text-[#3c2a1c] leading-relaxed mt-6">
          {getLocalizedText(settings.maintenanceMessage, lang)}
        </p>
        <div className="mt-7 flex flex-wrap justify-center gap-3">
          <a
            href={formatIndianPhoneLink(settings.primaryPhone)}
            className="inline-flex items-center gap-2 px-5 py-2.5 bg-[#8e1c1c] text-[#fcf9f2] rounded-lg text-sm font-semibold"
          >
            <Phone className="h-4 w-4" aria-hidden="true" />
            {t('callNow')} · {settings.primaryPhone}
          </a>
          <a
            href={buildWhatsAppLink(settings.primaryPhone, DEFAULT_WHATSAPP_MESSAGE)}
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex items-center gap-2 px-5 py-2.5 bg-[#245c36] text-[#fcf9f2] rounded-lg text-sm font-semibold"
          >
            <MessageCircle className="h-4 w-4" aria-hidden="true" />
            {t('whatsappNow')}
          </a>
        </div>
      </div>
    </div>
  );
}
