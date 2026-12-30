import { ShieldCheck } from 'lucide-react';
import { getTranslations } from '../data/i18n';
import { useStore } from '../hooks/useStore';
import type { PublicPageId } from '../types';
import { LogoAnimated } from './LogoAnimated';
import { QrAccessCard } from './QrAccessCard';

const LINKS: PublicPageId[] = [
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

export function Footer() {
  const { language, navigate } = useStore();
  const t = getTranslations(language);

  return (
    <footer className="relative bg-[#050510] border-t border-white/10 mt-20">
      <div className="xenyx-divider" />
      <div className="max-w-[1440px] mx-auto px-4 sm:px-6 py-14 grid grid-cols-1 md:grid-cols-12 gap-10">
        <div className="md:col-span-5 space-y-4">
          <LogoAnimated compact onClick={() => navigate('home')} />
          <p className="font-display text-xs tracking-[0.22em] text-[#FFD700]">
            BEYOND LUXURY. BEYOND INFINITY.
          </p>
          <p className="text-sm text-slate-400 leading-relaxed max-w-md">
            Maison e-commerce internationale futuriste basée en Haïti. Mode sculpturale,
            chaussures avant-gardistes, accessoires, créations numériques et communauté privée.
          </p>
        </div>

        <div className="md:col-span-4 space-y-3">
          <h3 className="text-xs font-display tracking-[0.18em] text-slate-300 uppercase">
            Navigation
          </h3>
          <div className="grid grid-cols-2 gap-y-2 gap-x-4 text-sm">
            {LINKS.map((id) => (
              <button
                key={id}
                type="button"
                onClick={() => navigate(id)}
                className="text-left text-slate-400 hover:text-[#FFD700] transition-colors cursor-pointer"
              >
                {t.nav[id]}
              </button>
            ))}
          </div>
        </div>

        <div className="md:col-span-3 space-y-3">
          <h3 className="text-xs font-display tracking-[0.18em] text-slate-300 uppercase">
            Paiements prévus
          </h3>
          <p className="text-xs text-slate-400 leading-relaxed">
            Intégrations sous réserve d’activation prestataire : MonCash · NatCash ·
            Paiement à la livraison · Cartes bancaires · PayPal.
          </p>
          <p className="text-xs text-slate-500 leading-relaxed">
            Aucune transaction réelle n’est exécutée tant que les passerelles ne sont pas
            configurées côté serveur.
          </p>
        </div>
      </div>

      {/* Quick QR Access Card matching reference */}
      <div className="max-w-[1440px] mx-auto px-4 sm:px-6 pb-12">
        <QrAccessCard />
      </div>

      <div className="border-t border-white/5 py-5">
        <div className="max-w-[1440px] mx-auto px-4 sm:px-6 flex flex-col sm:flex-row items-center justify-between gap-3 text-xs text-slate-500">
          <span>© 2026 XENYX INFINYX PRIME. Tous droits réservés.</span>
          <div className="flex flex-wrap items-center gap-4">
            <span>Haïti · Rayonnement International</span>
            <button
              type="button"
              onClick={() => navigate('admin')}
              className="inline-flex items-center gap-1.5 text-slate-400 hover:text-[#45D7FF] transition-colors cursor-pointer"
            >
              <ShieldCheck className="w-3.5 h-3.5 text-[#F5D887]/80" />
              Espace administrateur
            </button>
          </div>
        </div>
      </div>
    </footer>
  );
}
