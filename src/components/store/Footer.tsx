import { Mail, MessageCircle, Phone } from 'lucide-react';
import { DEFAULT_WHATSAPP_MESSAGE } from '../../constants/assets';
import {
  buildWhatsAppLink,
  formatIndianPhoneLink,
  getLocalizedText,
} from '../../utils/commerce';
import type { AppView, Language, PublicSettings } from '../../types';

interface FooterProps {
  lang: Language;
  settings: PublicSettings;
  t: (key: string) => string;
  onNavigate: (view: AppView) => void;
}

export function Footer({ lang, settings, t, onNavigate }: FooterProps) {
  const waPrimary = buildWhatsAppLink(settings.primaryPhone, DEFAULT_WHATSAPP_MESSAGE);
  const year = new Date().getFullYear();

  return (
    <footer className="bg-[#231810] text-[#f5ede0] border-t border-[#423020]">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-14">
        <div className="grid grid-cols-1 md:grid-cols-3 gap-10">
          {/* Brand */}
          <div>
            <h2 className="font-display text-2xl font-bold text-[#fcf9f2] tracking-tight mb-2">
              {lang === 'en' ? settings.businessName : t('brandName')}
            </h2>
            <p className="text-sm text-[#e0cfa8] italic mb-5">
              {getLocalizedText(settings.tagline, lang, t('tagline'))}
            </p>
            <div className="flex flex-wrap gap-2.5">
              <a
                href={formatIndianPhoneLink(settings.primaryPhone)}
                className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-semibold bg-[#8e1c1c] text-[#fcf9f2] rounded-lg hover:bg-[#a62424] transition-colors"
              >
                <Phone className="h-3.5 w-3.5" aria-hidden="true" />
                {t('callNow')}
              </a>
              <a
                href={waPrimary}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-semibold bg-[#245c36] text-[#fcf9f2] rounded-lg hover:bg-[#2d7042] transition-colors"
              >
                <MessageCircle className="h-3.5 w-3.5" aria-hidden="true" />
                {t('whatsappNow')}
              </a>
            </div>
          </div>

          {/* Navigation */}
          <div>
            <h3 className="text-sm font-semibold text-[#e0cfa8] mb-4">{t('navShop')}</h3>
            <ul className="grid grid-cols-2 gap-2.5 text-sm text-[#d9cbb3]">
              {(
                [
                  ['home', 'navHome'],
                  ['shop', 'navShop'],
                  ['categories', 'navCategories'],
                  ['bestsellers', 'navBestSellers'],
                  ['howToOrder', 'navHowToOrder'],
                  ['reviews', 'navReviews'],
                  ['feedback', 'navFeedback'],
                  ['faq', 'navFaq'],
                ] as [AppView, string][]
              ).map(([viewId, labelKey]) => (
                <li key={viewId}>
                  <button
                    type="button"
                    onClick={() => onNavigate(viewId)}
                    className="hover:text-[#fcf9f2] transition-colors cursor-pointer text-left"
                  >
                    {t(labelKey)}
                  </button>
                </li>
              ))}
            </ul>
          </div>

          {/* Contact */}
          <div>
            <h3 className="text-sm font-semibold text-[#e0cfa8] mb-4">{t('navContact')}</h3>
            <div className="space-y-3 text-sm text-[#d9cbb3]">
              <a
                href={formatIndianPhoneLink(settings.primaryPhone)}
                className="flex items-center gap-2 hover:text-[#fcf9f2] transition-colors font-mono tabular-nums"
              >
                <Phone className="h-4 w-4 text-[#c98a1a] shrink-0" aria-hidden="true" />
                +91 {settings.primaryPhone}
              </a>
              <a
                href={formatIndianPhoneLink(settings.secondaryPhone)}
                className="flex items-center gap-2 hover:text-[#fcf9f2] transition-colors font-mono tabular-nums"
              >
                <Phone className="h-4 w-4 text-[#c98a1a] shrink-0" aria-hidden="true" />
                +91 {settings.secondaryPhone}
              </a>
              <a
                href={`mailto:${settings.businessEmail}`}
                className="flex items-center gap-2 hover:text-[#fcf9f2] transition-colors break-all"
              >
                <Mail className="h-4 w-4 text-[#c98a1a] shrink-0" aria-hidden="true" />
                {settings.businessEmail}
              </a>
            </div>
          </div>
        </div>

        <div className="mt-12 pt-6 border-t border-[#3a2a1c] flex flex-col sm:flex-row items-center justify-between gap-3 text-xs text-[#b8a58a]">
          <p>
            © {year} {settings.businessName}. {t('footerRights')}
          </p>
          <p>{getLocalizedText(settings.tagline, lang, t('tagline'))}</p>
        </div>
      </div>
    </footer>
  );
}
