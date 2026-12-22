import { useState, useRef, useEffect } from 'react';
import {
  ChevronDown,
  Globe,
  Lock,
  Menu,
  Shield,
  ShoppingBag,
  X,
} from 'lucide-react';
import type { AppView, Language, PublicSettings } from '../../types';

interface HeaderProps {
  view: AppView;
  lang: Language;
  settings: PublicSettings;
  cartCount: number;
  t: (key: string) => string;
  onNavigate: (next: AppView) => void;
  onBrandClick: () => void;
  onLanguageChange: (lang: Language) => void;
  onOpenCart: () => void;
}

const LANGUAGES: { code: Language; short: string; label: string }[] = [
  { code: 'en', short: 'EN', label: 'English' },
  { code: 'te', short: 'తె', label: 'తెలుగు' },
  { code: 'hi', short: 'हि', label: 'हिंदी' },
];

export function Header({
  view,
  lang,
  settings,
  cartCount,
  t,
  onNavigate,
  onBrandClick,
  onLanguageChange,
  onOpenCart,
}: HeaderProps) {
  const [mobileOpen, setMobileOpen] = useState(false);
  const [moreOpen, setMoreOpen] = useState(false);
  const [langOpen, setLangOpen] = useState(false);
  const moreRef = useRef<HTMLDivElement>(null);
  const langRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    function handleOutside(e: MouseEvent) {
      if (moreRef.current && !moreRef.current.contains(e.target as Node)) {
        setMoreOpen(false);
      }
      if (langRef.current && !langRef.current.contains(e.target as Node)) {
        setLangOpen(false);
      }
    }
    document.addEventListener('mousedown', handleOutside);
    return () => document.removeEventListener('mousedown', handleOutside);
  }, []);

  const primaryLinks: { id: AppView; label: string }[] = [
    { id: 'home', label: t('navHome') },
    { id: 'shop', label: t('navShop') },
    { id: 'categories', label: t('navCategories') },
    { id: 'bestsellers', label: t('navBestSellers') },
    { id: 'contact', label: t('navContact') },
  ];

  const secondaryLinks: { id: AppView; label: string }[] = [
    { id: 'howToOrder', label: t('navHowToOrder') },
    { id: 'reviews', label: t('navReviews') },
    { id: 'feedback', label: t('navFeedback') },
    { id: 'faq', label: t('navFaq') },
  ];

  const navigateAndClose = (target: AppView) => {
    setMobileOpen(false);
    setMoreOpen(false);
    onNavigate(target);
  };

  return (
    <header className="sticky top-0 z-50 glass-surface border-b border-[#e4d6be]">
      <div className="max-w-7xl mx-auto px-3 sm:px-6 lg:px-8 h-16 flex items-center justify-between gap-2 sm:gap-4">
        {/* Zone 1: Clickable Brand Wordmark */}
        <button
          type="button"
          onClick={onBrandClick}
          className="font-display text-[17px] sm:text-2xl font-bold tracking-tight text-[#8e1c1c] hover:text-[#6f1414] transition-colors whitespace-nowrap truncate min-w-0 cursor-pointer text-left"
          aria-label={`${settings.businessName} — ${t('navHome')}`}
        >
          {lang === 'en' ? settings.businessName : t('brandName')}
        </button>

        {/* Zone 2: Clean single-line navigation links (Desktop) */}
        <nav className="hidden lg:flex items-center gap-4 xl:gap-6 text-sm font-medium text-[#3c2a1c]" aria-label="Main navigation">
          {primaryLinks.map((item) => {
            const active = view === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => navigateAndClose(item.id)}
                className={`relative py-1 whitespace-nowrap shrink-0 transition-colors cursor-pointer ${
                  active ? 'text-[#8e1c1c] font-semibold' : 'hover:text-[#8e1c1c]'
                }`}
              >
                {item.label}
                {active && (
                  <span className="absolute left-0 right-0 -bottom-0.5 h-[2px] bg-[#8e1c1c] rounded-full" />
                )}
              </button>
            );
          })}

          <div className="relative" ref={moreRef}>
            <button
              type="button"
              onClick={() => setMoreOpen((prev) => !prev)}
              aria-expanded={moreOpen}
              className="inline-flex items-center gap-1 py-1 whitespace-nowrap shrink-0 hover:text-[#8e1c1c] transition-colors cursor-pointer"
            >
              {t('navMore')}
              <ChevronDown className="h-3.5 w-3.5" aria-hidden="true" />
            </button>
            {moreOpen && (
              <div className="absolute left-0 mt-2 w-56 bg-[#fcf9f2] border border-[#e4d6be] rounded-xl shadow-lg py-1.5 z-50">
                {secondaryLinks.map((item) => (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => navigateAndClose(item.id)}
                    className={`w-full text-left px-4 py-2.5 text-sm transition-colors cursor-pointer ${
                      view === item.id
                        ? 'bg-[#f5ede0] text-[#8e1c1c] font-semibold'
                        : 'text-[#3c2a1c] hover:bg-[#f5ede0]'
                    }`}
                  >
                    {item.label}
                  </button>
                ))}
              </div>
            )}
          </div>
        </nav>

        {/* Zone 3: Language Switcher, Cart, Discreet Portal Icons */}
        <div className="flex items-center gap-1.5 sm:gap-2.5 shrink-0">
          {/* Language Dropdown */}
          <div className="relative" ref={langRef}>
            <button
              type="button"
              onClick={() => setLangOpen((prev) => !prev)}
              aria-label="Select language"
              aria-expanded={langOpen}
              className="inline-flex items-center gap-1 px-2 sm:px-2.5 py-1.5 sm:py-2 text-xs font-semibold text-[#3c2a1c] border border-[#dcc9aa] rounded-lg hover:border-[#b88b38] hover:bg-[#f5ede0] transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              <Globe className="h-3.5 w-3.5 text-[#8e1c1c]" aria-hidden="true" />
              <span>{LANGUAGES.find((l) => l.code === lang)?.short}</span>
            </button>
            {langOpen && (
              <div className="absolute right-0 mt-2 w-36 bg-[#fcf9f2] border border-[#e4d6be] rounded-xl shadow-lg py-1 z-50">
                {LANGUAGES.map((l) => (
                  <button
                    key={l.code}
                    type="button"
                    onClick={() => {
                      onLanguageChange(l.code);
                      setLangOpen(false);
                    }}
                    className={`w-full text-left px-3.5 py-2 text-sm flex items-center justify-between cursor-pointer ${
                      lang === l.code
                        ? 'bg-[#f5ede0] text-[#8e1c1c] font-semibold'
                        : 'text-[#3c2a1c] hover:bg-[#f5ede0]'
                    }`}
                  >
                    <span>{l.label}</span>
                    <span className="text-xs opacity-60">{l.short}</span>
                  </button>
                ))}
              </div>
            )}
          </div>

          {/* Cart Button */}
          <button
            type="button"
            onClick={onOpenCart}
            aria-label={`${t('navCart')} (${cartCount})`}
            className="inline-flex items-center gap-1 sm:gap-1.5 px-2 sm:px-3 py-1.5 sm:py-2 text-xs font-semibold bg-[#8e1c1c] text-[#fcf9f2] rounded-lg hover:bg-[#6f1414] transition-colors whitespace-nowrap shrink-0 cursor-pointer"
          >
            <ShoppingBag className="h-3.5 w-3.5" aria-hidden="true" />
            <span className="hidden sm:inline">{t('navCart')}</span>
            <span className="font-mono tabular-nums">({cartCount})</span>
          </button>

          {/* Discreet Owner & Master Admin Corner Icons */}
          <div className="hidden sm:flex items-center gap-1 pl-1 border-l border-[#e4d6be]">
            <button
              type="button"
              onClick={() => navigateAndClose('ownerLogin')}
              title={t('ownerLoginTooltip')}
              aria-label={t('ownerLoginTooltip')}
              className="p-2 text-[#7c6653] hover:text-[#8e1c1c] hover:bg-[#f5ede0] rounded-lg transition-colors cursor-pointer"
            >
              <Lock className="h-4 w-4" aria-hidden="true" />
            </button>
            <button
              type="button"
              onClick={() => navigateAndClose('masterLogin')}
              title={t('masterLoginTooltip')}
              aria-label={t('masterLoginTooltip')}
              className="p-2 text-[#7c6653] hover:text-[#8e1c1c] hover:bg-[#f5ede0] rounded-lg transition-colors cursor-pointer"
            >
              <Shield className="h-4 w-4" aria-hidden="true" />
            </button>
          </div>

          {/* Mobile Menu Toggle */}
          <button
            type="button"
            onClick={() => setMobileOpen((prev) => !prev)}
            aria-label={mobileOpen ? 'Close menu' : 'Open menu'}
            aria-expanded={mobileOpen}
            className="lg:hidden p-2 text-[#3c2a1c] hover:bg-[#f5ede0] rounded-lg transition-colors cursor-pointer"
          >
            {mobileOpen ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
          </button>
        </div>
      </div>

      {/* Mobile Navigation Drawer */}
      {mobileOpen && (
        <div className="lg:hidden bg-[#fcf9f2] border-t border-[#e4d6be] px-4 py-4 shadow-lg">
          <nav className="grid grid-cols-1 gap-1" aria-label="Mobile navigation">
            {[...primaryLinks, ...secondaryLinks].map((item) => (
              <button
                key={item.id}
                type="button"
                onClick={() => navigateAndClose(item.id)}
                className={`text-left px-3 py-2.5 rounded-lg text-sm font-medium transition-colors cursor-pointer ${
                  view === item.id
                    ? 'bg-[#f5ede0] text-[#8e1c1c] font-semibold'
                    : 'text-[#3c2a1c] hover:bg-[#f5ede0]'
                }`}
              >
                {item.label}
              </button>
            ))}
          </nav>
          <div className="mt-4 pt-3 border-t border-[#e4d6be] flex items-center gap-2">
            <button
              type="button"
              onClick={() => navigateAndClose('ownerLogin')}
              className="flex-1 inline-flex items-center justify-center gap-1.5 px-3 py-2.5 text-xs font-medium text-[#5c4838] border border-[#dcc9aa] rounded-lg hover:bg-[#f5ede0] cursor-pointer"
            >
              <Lock className="h-3.5 w-3.5" aria-hidden="true" />
              {t('ownerPortalTitle')}
            </button>
            <button
              type="button"
              onClick={() => navigateAndClose('masterLogin')}
              className="flex-1 inline-flex items-center justify-center gap-1.5 px-3 py-2.5 text-xs font-medium text-[#5c4838] border border-[#dcc9aa] rounded-lg hover:bg-[#f5ede0] cursor-pointer"
            >
              <Shield className="h-3.5 w-3.5" aria-hidden="true" />
              {t('masterPortalTitle')}
            </button>
          </div>
        </div>
      )}
    </header>
  );
}
