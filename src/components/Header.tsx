import { useEffect, useRef, useState } from 'react';
import { Gift, Globe, Menu, ShoppingBag, X } from 'lucide-react';
import { SUPPORTED_LANGUAGES, getTranslations } from '../data/i18n';
import { useStore } from '../hooks/useStore';
import type { CurrencyCode, PublicPageId } from '../types';
import { CURRENCIES } from '../utils/commerce';
import { LogoAnimated } from './LogoAnimated';

const NAV_ORDER: PublicPageId[] = [
  'home',
  'shop',
  'premium',
  'platform',
  'community',
  'digital',
  'gifts',
  'account',
  'contact',
];

export function Header() {
  const {
    activePage,
    navigate,
    language,
    setLanguage,
    currency,
    setCurrency,
    cart,
    setCartOpen,
  } = useStore();
  const t = getTranslations(language);
  const [globeOpen, setGlobeOpen] = useState(false);
  const [mobileOpen, setMobileOpen] = useState(false);
  const globeRef = useRef<HTMLDivElement | null>(null);

  const itemCount = cart.reduce((sum, i) => sum + i.quantity, 0);

  useEffect(() => {
    function handleOutside(e: MouseEvent) {
      if (globeRef.current && !globeRef.current.contains(e.target as Node)) {
        setGlobeOpen(false);
      }
    }
    document.addEventListener('mousedown', handleOutside);
    return () => document.removeEventListener('mousedown', handleOutside);
  }, []);

  const handleNav = (page: PublicPageId) => {
    navigate(page);
    setMobileOpen(false);
  };

  return (
    <header className="sticky top-0 z-40 w-full bg-[#050510]/95 border-b border-white/10">
      <div className="max-w-[1440px] mx-auto px-4 sm:px-6 h-16 flex items-center justify-between gap-4">
        <LogoAnimated compact onClick={() => handleNav('home')} />

        {/* Desktop navigation — single-line */}
        <nav
          aria-label="Navigation principale"
          className="hidden xl:flex items-center gap-4"
        >
          {NAV_ORDER.map((pageId) => {
            const isActive = activePage === pageId;
            return (
              <button
                key={pageId}
                type="button"
                onClick={() => handleNav(pageId)}
                aria-current={isActive ? 'page' : undefined}
                className={`relative py-1 font-sans text-[12.5px] font-semibold tracking-[0.015em] whitespace-nowrap shrink-0 transition-colors cursor-pointer ${
                  isActive
                    ? 'text-[#FFD700]'
                    : 'text-[#b9c7e4] hover:text-white'
                }`}
              >
                {t.nav[pageId]}
                {isActive && (
                  <span
                    className="absolute left-0 right-0 -bottom-[21px] h-[2px]"
                    style={{
                      background:
                        'linear-gradient(90deg, #007BFF, #A100FF, #FFD700)',
                    }}
                  />
                )}
              </button>
            );
          })}
        </nav>

        {/* Right utility actions: Mobile Gift shortcut, Globe (Language + Currency) & Cart */}
        <div className="flex items-center gap-1.5 sm:gap-3 shrink-0">
          <button
            type="button"
            onClick={() => handleNav('gifts')}
            aria-label={t.nav.gifts}
            title={t.nav.gifts}
            className={`xl:hidden inline-flex items-center justify-center p-2 border transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
              activePage === 'gifts'
                ? 'border-[#FFD700] bg-[#FFD700]/15 text-[#FFD700]'
                : 'border-white/15 text-[#FFD700] hover:border-[#FFD700]/70'
            }`}
          >
            <Gift className="w-4 h-4" />
          </button>

          <div className="relative" ref={globeRef}>
            <button
              type="button"
              onClick={() => setGlobeOpen((v) => !v)}
              aria-expanded={globeOpen}
              aria-label="Choisir la langue et la devise"
              className="inline-flex items-center gap-1.5 px-2 sm:px-2.5 py-2 text-xs font-medium text-slate-200 hover:text-[#FFD700] border border-white/15 hover:border-[#007BFF]/60 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              <Globe className="w-4 h-4 text-[#007BFF]" />
              <span className="uppercase hidden sm:inline">{language}</span>
              <span className="text-slate-500 hidden sm:inline" aria-hidden="true">·</span>
              <span className="font-mono text-[#FFD700] hidden sm:inline">{currency}</span>
            </button>

            {globeOpen && (
              <div
                role="dialog"
                aria-label="Sélecteur de langue et devise"
                className="absolute right-0 mt-2 w-72 sm:w-80 bg-[#080818] border border-[#A100FF]/45 shadow-2xl p-4 z-50"
              >
                <div>
                  <p className="text-[11px] font-display tracking-[0.16em] text-slate-400 uppercase mb-2.5">
                    {t.languageLabel}
                  </p>
                  <div className="grid grid-cols-2 gap-1.5 max-h-48 overflow-y-auto pr-1">
                    {SUPPORTED_LANGUAGES.map((lang) => (
                      <button
                        key={lang.code}
                        type="button"
                        onClick={() => setLanguage(lang.code)}
                        className={`text-left px-2.5 py-1.5 text-xs transition-colors cursor-pointer ${
                          language === lang.code
                            ? 'bg-[#A100FF]/25 text-white border border-[#A100FF]'
                            : 'text-slate-300 hover:bg-white/5 border border-transparent'
                        }`}
                      >
                        {lang.nativeName}
                      </button>
                    ))}
                  </div>
                </div>

                <div className="xenyx-divider my-3.5" />

                <div>
                  <p className="text-[11px] font-display tracking-[0.16em] text-slate-400 uppercase mb-2.5">
                    {t.currencyLabel}
                  </p>
                  <div className="grid grid-cols-4 gap-1.5">
                    {(Object.keys(CURRENCIES) as CurrencyCode[]).map((code) => (
                      <button
                        key={code}
                        type="button"
                        onClick={() => {
                          setCurrency(code);
                          setGlobeOpen(false);
                        }}
                        className={`px-2 py-1.5 text-xs font-mono transition-colors cursor-pointer ${
                          currency === code
                            ? 'bg-[#FFD700]/20 text-[#FFD700] border border-[#FFD700]'
                            : 'text-slate-300 hover:bg-white/5 border border-white/10'
                        }`}
                      >
                        {code}
                      </button>
                    ))}
                  </div>
                </div>
              </div>
            )}
          </div>

          <button
            type="button"
            onClick={() => setCartOpen(true)}
            aria-label={`Ouvrir le panier (${itemCount} articles)`}
            className="relative inline-flex items-center gap-1.5 px-2.5 sm:px-3 py-2 text-xs font-medium text-white bg-[#A100FF]/25 hover:bg-[#A100FF]/40 border border-[#A100FF]/60 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
          >
            <ShoppingBag className="w-4 h-4 text-[#FFD700]" />
            <span className="font-mono tabular-nums" data-testid="cart-count">
              {itemCount}
            </span>
          </button>

          <button
            type="button"
            onClick={() => setMobileOpen((v) => !v)}
            aria-expanded={mobileOpen}
            aria-label="Ouvrir le menu de navigation"
            className="xl:hidden inline-flex items-center justify-center p-2 text-slate-200 hover:text-white border border-white/15 cursor-pointer shrink-0"
          >
            {mobileOpen ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
          </button>
        </div>
      </div>

      {/* Mobile & Tablet navigation drawer */}
      {mobileOpen && (
        <nav
          aria-label="Navigation mobile"
          className="xl:hidden bg-[#07071a] border-t border-white/10 px-4 py-4"
        >
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
            {NAV_ORDER.map((pageId) => {
              const isActive = activePage === pageId;
              return (
                <button
                  key={pageId}
                  type="button"
                  onClick={() => handleNav(pageId)}
                  aria-current={isActive ? 'page' : undefined}
                  className={`px-3 py-3 text-left text-sm font-medium border transition-colors cursor-pointer ${
                    isActive
                      ? 'bg-[#A100FF]/20 border-[#FFD700]/70 text-[#FFD700]'
                      : 'border-white/10 text-slate-200 hover:border-[#007BFF]/60 hover:text-white'
                  }`}
                >
                  {t.nav[pageId]}
                </button>
              );
            })}
          </div>
        </nav>
      )}
    </header>
  );
}
