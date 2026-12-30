import { lazy, Suspense, useEffect, useState } from 'react';
import { ShieldCheck, Wrench } from 'lucide-react';
import { CartDrawer } from './components/CartDrawer';
import { Footer } from './components/Footer';
import { Header } from './components/Header';
import { IntroSequence } from './components/IntroSequence';
import { LogoAnimated } from './components/LogoAnimated';
import { ProductModal } from './components/ProductModal';
import { getTranslations } from './data/i18n';
import { StoreProvider, useStore } from './hooks/useStore';
import { HomePage } from './pages/HomePage';
import type { Product } from './types';

const AccountPage = lazy(() => import('./pages/AccountPage').then((m) => ({ default: m.AccountPage })));
const AdminPage = lazy(() => import('./pages/AdminPage').then((m) => ({ default: m.AdminPage })));
const CommunityPage = lazy(() => import('./pages/CommunityPage').then((m) => ({ default: m.CommunityPage })));
const ContactPage = lazy(() => import('./pages/ContactPage').then((m) => ({ default: m.ContactPage })));
const DigitalStorePage = lazy(() => import('./pages/DigitalStorePage').then((m) => ({ default: m.DigitalStorePage })));
const GiftsPage = lazy(() => import('./pages/GiftsPage').then((m) => ({ default: m.GiftsPage })));
const PlatformPage = lazy(() => import('./pages/PlatformPage').then((m) => ({ default: m.PlatformPage })));
const PremiumPage = lazy(() => import('./pages/PremiumPage').then((m) => ({ default: m.PremiumPage })));
const ShopPage = lazy(() => import('./pages/ShopPage').then((m) => ({ default: m.ShopPage })));

function RouteFallback() {
  return (
    <div className="flex min-h-[50vh] items-center justify-center bg-[#050510] text-xs font-['Orbitron'] tracking-[0.2em] text-[#FFD700]/80">
      CHARGEMENT…
    </div>
  );
}

function shouldSkipIntro(): boolean {
  if (typeof window === 'undefined') return true;
  if (window.location.pathname.toLowerCase().startsWith('/admin')) return true;
  const params = new URLSearchParams(window.location.search);
  if (params.get('autostart') === '1') return true;
  if (window.matchMedia?.('(prefers-reduced-motion: reduce)').matches) return true;
  return false;
}

function AppShell() {
  const { activePage, language, toastMessage, siteConfig, navigate } = useStore();
  const t = getTranslations(language);
  const [introVisible, setIntroVisible] = useState(() => !shouldSkipIntro());
  const [selectedProduct, setSelectedProduct] = useState<Product | null>(null);

  useEffect(() => {
    document.body.dataset.page = activePage;
  }, [activePage]);

  // Separate standalone /admin space — completely decoupled from public site shell
  if (activePage === 'admin') {
    return (
      <div className="min-h-screen bg-[#050510] text-slate-100">
        <Suspense fallback={<RouteFallback />}>
          <AdminPage />
        </Suspense>
        {toastMessage && (
          <div
            role="status"
            aria-live="polite"
            className="fixed bottom-5 right-5 z-50 px-4 py-3 text-xs font-medium text-white bg-[#0a0a22] border border-[#FFD700]/75 shadow-2xl"
          >
            {toastMessage}
          </div>
        )}
      </div>
    );
  }

  // Real live Maintenance Mode controlled from /admin
  if (siteConfig.maintenanceMode) {
    return (
      <div className="min-h-screen flex flex-col items-center justify-center px-6 text-center xenyx-cosmos-bg text-slate-100">
        <div className="xenyx-hero-frame max-w-xl w-full p-10 space-y-6 bg-[#070a18]/95">
          <div className="flex justify-center">
            <LogoAnimated compact />
          </div>
          <Wrench className="w-10 h-10 text-[#FFD700] mx-auto" />
          <h1 className="font-display text-2xl sm:text-3xl font-bold text-white">
            Maintenance en cours
          </h1>
          <p className="text-sm text-slate-300 leading-relaxed">
            {siteConfig.maintenanceMessage}
          </p>
          <div className="pt-4 border-t border-white/10">
            <button
              type="button"
              onClick={() => navigate('admin')}
              className="inline-flex items-center gap-2 text-xs text-slate-400 hover:text-[#FFD700] transition-colors cursor-pointer"
            >
              <ShieldCheck className="w-3.5 h-3.5" />
              Accès administrateur
            </button>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen flex flex-col xenyx-cosmos-bg text-slate-100">
      {introVisible && (
        <IntroSequence
          skipLabel={t.skipIntro}
          onFinish={() => setIntroVisible(false)}
        />
      )}

      <Header />

      <main className="flex-1 w-full">
        <Suspense fallback={<RouteFallback />}>
          {activePage === 'home' && <HomePage onSelectProduct={setSelectedProduct} />}
          {activePage === 'shop' && <ShopPage onSelectProduct={setSelectedProduct} />}
          {activePage === 'premium' && <PremiumPage />}
          {activePage === 'platform' && <PlatformPage />}
          {activePage === 'community' && <CommunityPage />}
          {activePage === 'digital' && <DigitalStorePage />}
          {activePage === 'gifts' && <GiftsPage />}
          {activePage === 'account' && <AccountPage />}
          {activePage === 'contact' && <ContactPage />}
        </Suspense>
      </main>

      <Footer />

      <ProductModal
        product={selectedProduct}
        onClose={() => setSelectedProduct(null)}
      />

      <CartDrawer />

      {toastMessage && (
        <div
          role="status"
          aria-live="polite"
          className="fixed bottom-5 right-5 z-50 px-4 py-3 text-xs font-medium text-white bg-[#0a0a22] border border-[#FFD700]/75 shadow-2xl"
        >
          {toastMessage}
        </div>
      )}
    </div>
  );
}

export default function App() {
  return (
    <StoreProvider>
      <AppShell />
    </StoreProvider>
  );
}
