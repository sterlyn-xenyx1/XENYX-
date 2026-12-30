import { useEffect, useState } from 'react';
import {
  ArrowRight,
  Crown,
  Layers,
  Mail,
  MessageSquare,
  ShieldCheck,
  ShoppingBag,
  Sparkles,
  User,
} from 'lucide-react';
import { DigitalArtPreview } from '../components/DigitalArtPreview';
import { HeroSphere3D } from '../components/HeroSphere3D';
import { ProductCard } from '../components/ProductCard';
import { BRAND_SLOGANS } from '../data/catalog';
import { getLanguageMeta } from '../data/i18n';
import { useStore } from '../hooks/useStore';
import type { BuiltinSectionId, PageId, Product } from '../types';
import { formatMoney } from '../utils/commerce';

interface HomePageProps {
  onSelectProduct: (product: Product) => void;
}

const PLATFORM_TILES: Array<{
  num: string;
  page: PageId;
  title: string;
  description: string;
  cta: string;
  icon: typeof ShoppingBag;
  accent: string;
}> = [
  {
    num: '01',
    page: 'shop',
    title: 'Boutique Signature',
    description: 'Vêtements sculpturaux, chaussures futuristes et accessoires de luxe.',
    cta: 'Explorer la boutique →',
    icon: ShoppingBag,
    accent: '#45D7FF',
  },
  {
    num: '02',
    page: 'digital',
    title: 'Digital Store',
    description: 'E-books, templates, fonds d’écran 8K et ressources 3D exclusives.',
    cta: 'Ouvrir le store →',
    icon: Sparkles,
    accent: '#A100FF',
  },
  {
    num: '03',
    page: 'premium',
    title: 'Programme Premium',
    description: 'Niveaux SILVER, GOLD et INFINITY avec avantages et ventes privées.',
    cta: 'Découvrir Premium →',
    icon: Crown,
    accent: '#FFD700',
  },
  {
    num: '04',
    page: 'platform',
    title: 'Plateforme & Partenaires',
    description: 'Suivi commandes, fidélité et espace dédié aux vendeurs partenaires.',
    cta: 'Voir la plateforme →',
    icon: Layers,
    accent: '#007BFF',
  },
  {
    num: '05',
    page: 'community',
    title: 'Communauté XENYX',
    description: 'Échangez, réagissez aux créations et partagez votre vision.',
    cta: 'Rejoindre →',
    icon: MessageSquare,
    accent: '#45D7FF',
  },
  {
    num: '06',
    page: 'account',
    title: 'Mon compte',
    description: 'Tableau de bord client animé, favoris, commandes et portefeuille.',
    cta: 'Accéder au compte →',
    icon: User,
    accent: '#F5D887',
  },
];

export function HomePage({ onSelectProduct }: HomePageProps) {
  const { navigate, language, currency, products, digitalProducts, siteConfig } = useStore();
  const locale = getLanguageMeta(language).locale;
  const secondarySlogans = [
    siteConfig.heroRotatingSlogan,
    ...BRAND_SLOGANS.slice(1).filter((s) => s !== siteConfig.heroRotatingSlogan),
  ].filter(Boolean);
  const [sloganIndex, setSloganIndex] = useState(0);

  useEffect(() => {
    const id = window.setInterval(() => {
      setSloganIndex((i) => (i + 1) % Math.max(1, secondarySlogans.length));
    }, 4500);
    return () => window.clearInterval(id);
  }, [secondarySlogans.length]);

  const featuredList = products.filter((p) => p.featured);
  const featuredProducts = (featuredList.length > 0 ? featuredList : products).slice(0, 3);
  const digitalSpot = digitalProducts[0];
  const watchSpot = products.find((p) => p.category === 'accessories') ?? products[2] ?? products[0];
  const jacketSpot = products.find((p) => p.category === 'clothing') ?? products[0];

  const isVisible = (id: BuiltinSectionId) =>
    id === 'hero' || !siteConfig.hiddenSections.includes(id);

  const renderBuiltinSection = (id: BuiltinSectionId) => {
    if (!isVisible(id)) return null;

    if (id === 'hero') {
      return (
        <section key="hero" className="max-w-[1440px] mx-auto px-4 sm:px-6 pt-6 pb-10 sm:pt-8 sm:pb-14">
          <div
            className="xenyx-hero-frame overflow-hidden"
            style={{
              backgroundImage: `linear-gradient(105deg, rgba(5,7,17,0.94) 18%, rgba(5,7,17,0.72) 55%, rgba(8,13,30,0.88) 100%), url("${siteConfig.heroBgImage}")`,
              backgroundSize: 'cover',
              backgroundPosition: 'center',
            }}
          >
            <div
              aria-hidden="true"
              className="h-[2px] w-full"
              style={{
                background:
                  'linear-gradient(90deg, rgba(69,215,255,0.2) 0%, #45D7FF 30%, #813CFF 62%, #FFD700 100%)',
              }}
            />

            <div className="px-2 py-6 sm:px-8 sm:py-10 lg:px-14 lg:py-10">
              <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-center">
                <div className="lg:col-span-5 z-10 space-y-6 order-2 lg:order-1 px-4 sm:px-0">
                  <p className="inline-flex items-center gap-2 font-display text-[10px] sm:text-[11px] font-semibold tracking-[0.16em] text-[#45D7FF] uppercase">
                    <span
                      className="w-1.5 h-1.5 rounded-full bg-[#45D7FF]"
                      style={{ boxShadow: '0 0 8px #45D7FF' }}
                      aria-hidden="true"
                    />
                    {siteConfig.heroBadge}
                  </p>

                  <h1 className="font-display text-[26px] sm:text-4xl lg:text-[34px] xl:text-[40px] font-bold tracking-[-0.025em] leading-[1.24] text-white">
                    <span className="block text-white whitespace-nowrap">{siteConfig.heroLine1}</span>
                    <span className="block xenyx-hero-gradient whitespace-nowrap">{siteConfig.heroLine2}</span>
                  </h1>

                  <p className="font-sans text-[15px] text-[#aaa0bd] leading-[1.85] max-w-xl">
                    {siteConfig.heroSubtitle}
                  </p>

                  <p className="font-sans text-xs sm:text-sm font-medium text-[#d8b4fe] min-h-[1.5rem] transition-opacity duration-500">
                    {secondarySlogans[sloganIndex % secondarySlogans.length]}
                  </p>

                  <div className="flex flex-wrap items-center gap-3.5 pt-1">
                    <button
                      type="button"
                      onClick={() => navigate('shop')}
                      className="xenyx-btn-primary inline-flex items-center gap-2.5 px-6 py-3.5 font-display text-[11.5px] font-bold tracking-[0.06em] whitespace-nowrap shrink-0 cursor-pointer"
                    >
                      <ShoppingBag className="w-4 h-4" />
                      {siteConfig.heroPrimaryCta}
                    </button>
                    <button
                      type="button"
                      onClick={() => navigate('digital')}
                      className="xenyx-btn-gold inline-flex items-center gap-2 px-6 py-3.5 font-display text-[11.5px] font-bold tracking-[0.06em] whitespace-nowrap shrink-0 cursor-pointer"
                    >
                      {siteConfig.heroSecondaryCta}
                      <ArrowRight className="w-4 h-4" />
                    </button>
                  </div>

                  <div className="pt-2">
                    <div className="inline-flex flex-wrap items-center gap-3 px-4 py-2.5 border border-[#F5D887]/25 bg-[#050711]/75 font-display text-[9.5px] sm:text-[10px] tracking-[0.18em] text-[#F5D887]/90 uppercase">
                      <span>Innovations</span>
                      <span className="text-[#45D7FF]" aria-hidden="true">·</span>
                      <span>Technology</span>
                      <span className="text-[#A100FF]" aria-hidden="true">·</span>
                      <span>Community</span>
                    </div>
                  </div>
                </div>

                {/* Right 3D Interactive Sphere — EXACT UNTOUCHED ANIMATION */}
                <div className="lg:col-span-7 order-1 lg:order-2 h-[380px] sm:h-[500px] lg:h-[560px]">
                  <HeroSphere3D />
                </div>
              </div>
            </div>
          </div>
        </section>
      );
    }

    if (id === 'about') {
      return (
        <section key="about" className="max-w-[1440px] mx-auto px-4 sm:px-6 py-14 sm:py-20">
          <div className="text-center max-w-2xl mx-auto mb-10">
            <p className="font-display text-[10px] sm:text-[11px] font-semibold tracking-[0.18em] text-[#45D7FF] uppercase">
              {siteConfig.aboutKicker}
            </p>
            <h2 className="mt-2 font-display text-2xl sm:text-[38px] font-bold leading-[1.3] text-white">
              {siteConfig.aboutTitle} <span className="xenyx-hero-gradient">{siteConfig.aboutAccent}</span>
            </h2>
            <p className="mt-3 font-sans text-[15px] text-[#aaa0bd]">
              {siteConfig.aboutSubtitle}
            </p>
          </div>

          <div className="xenyx-eco-card max-w-5xl mx-auto p-7 sm:p-10 flex flex-col md:flex-row items-center gap-8">
            <div className="shrink-0 w-28 h-28 sm:w-32 sm:h-32 flex items-center justify-center rounded-full bg-[#0b0b24] border border-[#A100FF]/45 shadow-[0_0_50px_rgba(161,0,255,0.28)]">
              <svg width="64" height="64" viewBox="0 0 48 48" fill="none" aria-hidden="true">
                <defs>
                  <linearGradient id="homeAboutHex" x1="0" y1="0" x2="48" y2="48" gradientUnits="userSpaceOnUse">
                    <stop offset="0%" stopColor="#45D7FF" />
                    <stop offset="50%" stopColor="#A100FF" />
                    <stop offset="100%" stopColor="#FFD700" />
                  </linearGradient>
                </defs>
                <polygon
                  points="24,3 43,14 43,34 24,45 5,34 5,14"
                  stroke="url(#homeAboutHex)"
                  strokeWidth="2"
                  fill="#060618"
                />
                <path d="M16 17L32 31M32 17L16 31" stroke="#FFFFFF" strokeWidth="2.4" strokeLinecap="square" />
                <circle cx="24" cy="24" r="3" fill="#FFD700" />
              </svg>
            </div>
            <div className="space-y-3 text-center md:text-left">
              <h3 className="font-display text-[19px] font-bold text-[#F5D887]">
                {siteConfig.aboutCardTitle}
              </h3>
              <p className="font-sans text-[15px] text-[#aaa0bd] leading-[1.8]">
                {siteConfig.aboutBody1}
              </p>
              <p className="font-sans text-sm text-slate-400 leading-[1.75]">
                {siteConfig.aboutBody2}
              </p>
            </div>
          </div>
        </section>
      );
    }

    if (id === 'featured') {
      return (
        <section key="featured" className="max-w-[1440px] mx-auto px-4 sm:px-6 py-14 sm:py-18">
          <div className="text-center max-w-2xl mx-auto mb-10">
            <p className="font-display text-[10px] sm:text-[11px] font-semibold tracking-[0.18em] text-[#45D7FF] uppercase">
              {siteConfig.featuredKicker}
            </p>
            <h2 className="mt-2 font-display text-2xl sm:text-[38px] font-bold leading-[1.3] text-white">
              {siteConfig.featuredTitle} <span className="xenyx-hero-gradient">{siteConfig.featuredAccent}</span>
            </h2>
            <p className="mt-3 font-sans text-[15px] text-[#aaa0bd]">
              {siteConfig.featuredSubtitle}
            </p>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-7">
            {featuredProducts.map((product, idx) => (
              <ProductCard
                key={product.id}
                product={product}
                onSelect={onSelectProduct}
                floatDelay={idx === 1}
              />
            ))}
          </div>

          <div className="text-center mt-10">
            <button
              type="button"
              onClick={() => navigate('shop')}
              className="xenyx-btn-gold inline-flex items-center gap-2 px-6 py-3 font-display text-[11.5px] font-bold tracking-[0.06em] cursor-pointer"
            >
              Voir toute la boutique
              <ArrowRight className="w-4 h-4" />
            </button>
          </div>
        </section>
      );
    }

    if (id === 'mission') {
      return (
        <section key="mission" className="max-w-[1440px] mx-auto px-4 sm:px-6 py-12 sm:py-16">
          <div
            className="relative overflow-hidden border border-[#A100FF]/40 px-6 py-14 sm:px-14 sm:py-20 text-center"
            style={{
              backgroundImage: `linear-gradient(125deg, rgba(5,7,17,0.9) 0%, rgba(18,8,44,0.8) 55%, rgba(5,7,17,0.92) 100%), url("${siteConfig.missionBgImage}")`,
              backgroundSize: 'cover',
              backgroundPosition: 'center',
            }}
          >
            <p className="font-display text-[10px] sm:text-[11px] font-semibold tracking-[0.18em] text-[#45D7FF] uppercase">
              {siteConfig.missionKicker}
            </p>
            <h2 className="mt-4 font-display text-2xl sm:text-4xl lg:text-[42px] font-bold leading-[1.3] text-white max-w-3xl mx-auto">
              {siteConfig.missionTitle}{' '}
              <span className="xenyx-hero-gradient">{siteConfig.missionAccent}</span>
            </h2>
            <p className="mt-4 font-sans text-[15px] text-[#aaa0bd] max-w-xl mx-auto leading-[1.8]">
              {siteConfig.missionBody}
            </p>
            <div className="mt-8">
              <button
                type="button"
                onClick={() => navigate('premium')}
                className="xenyx-btn-primary inline-flex items-center gap-2 px-7 py-3.5 font-display text-[11.5px] font-bold tracking-[0.06em] cursor-pointer"
              >
                {siteConfig.missionCta}
                <ArrowRight className="w-4 h-4" />
              </button>
            </div>
            <span
              aria-hidden="true"
              className="pointer-events-none select-none hidden sm:block absolute right-8 -bottom-6 font-display text-[120px] font-extrabold leading-none tracking-[-0.04em] xenyx-hero-gradient opacity-25"
            >
              XP
            </span>
          </div>
        </section>
      );
    }

    if (id === 'posters') {
      return (
        <section key="posters" className="max-w-[1440px] mx-auto px-4 sm:px-6 py-14 sm:py-18">
          <div className="text-center max-w-2xl mx-auto mb-10">
            <p className="font-display text-[10px] sm:text-[11px] font-semibold tracking-[0.18em] text-[#45D7FF] uppercase">
              {siteConfig.postersKicker}
            </p>
            <h2 className="mt-2 font-display text-2xl sm:text-[38px] font-bold leading-[1.3] text-white">
              {siteConfig.postersTitle} <span className="xenyx-hero-gradient">{siteConfig.postersAccent}</span>
            </h2>
            <p className="mt-3 font-sans text-[15px] text-[#aaa0bd]">
              {siteConfig.postersSubtitle}
            </p>
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
            <button
              type="button"
              onClick={() => navigate('digital')}
              className="xenyx-eco-card text-left group flex flex-col cursor-pointer"
            >
              <div className="relative h-52 w-full overflow-hidden">
                {digitalSpot && (
                  <DigitalArtPreview
                    item={digitalSpot}
                    className="w-full h-full transition-transform duration-500 group-hover:scale-105"
                  />
                )}
                <div className="absolute inset-0 bg-gradient-to-t from-[#050711] via-[#050711]/40 to-transparent" />
              </div>
              <div className="p-6 flex-1 flex flex-col justify-between gap-3">
                <div>
                  <p className="font-display text-[10px] font-semibold tracking-[0.16em] text-[#45D7FF] uppercase">
                    Digital Store
                  </p>
                  <h3 className="mt-1.5 font-display text-[18px] font-bold text-white group-hover:text-[#F5D887] transition-colors">
                    Créations & Artefacts Digitaux
                  </h3>
                  <p className="mt-2 font-sans text-sm text-[#aaa0bd] leading-relaxed">
                    E-books, templates éditoriaux, fonds d’écran 8K et ressources 3D dès{' '}
                    {formatMoney(12, currency, locale)}.
                  </p>
                </div>
                <span className="font-display text-[11px] font-semibold text-[#45D7FF] tracking-[0.06em]">
                  Explorer le Store →
                </span>
              </div>
            </button>

            <button
              type="button"
              onClick={() => navigate('premium')}
              className="xenyx-eco-card text-left group flex flex-col cursor-pointer"
            >
              <div className="relative h-52 w-full overflow-hidden bg-[#060618]">
                {watchSpot && (
                  <img
                    src={watchSpot.image}
                    alt={watchSpot.name}
                    className="w-full h-full object-cover transition-transform duration-500 group-hover:scale-105"
                  />
                )}
                <div className="absolute inset-0 bg-gradient-to-t from-[#050711] via-[#050711]/45 to-transparent" />
              </div>
              <div className="p-6 flex-1 flex flex-col justify-between gap-3">
                <div>
                  <p className="font-display text-[10px] font-semibold tracking-[0.16em] text-[#FFD700] uppercase">
                    XENYX Premium
                  </p>
                  <h3 className="mt-1.5 font-display text-[18px] font-bold text-white group-hover:text-[#F5D887] transition-colors">
                    Accès Prestige Or & Violet
                  </h3>
                  <p className="mt-2 font-sans text-sm text-[#aaa0bd] leading-relaxed">
                    Remises permanentes, ventes privées et accès anticipés avec SILVER, GOLD et INFINITY.
                  </p>
                </div>
                <span className="font-display text-[11px] font-semibold text-[#F5D887] tracking-[0.06em]">
                  Découvrir Premium →
                </span>
              </div>
            </button>

            <button
              type="button"
              onClick={() => navigate('platform')}
              className="xenyx-eco-card text-left group flex flex-col cursor-pointer"
            >
              <div className="relative h-52 w-full overflow-hidden bg-[#060618]">
                {jacketSpot && (
                  <img
                    src={jacketSpot.image}
                    alt={jacketSpot.name}
                    className="w-full h-full object-cover transition-transform duration-500 group-hover:scale-105"
                  />
                )}
                <div className="absolute inset-0 bg-gradient-to-t from-[#050711] via-[#050711]/45 to-transparent" />
              </div>
              <div className="p-6 flex-1 flex flex-col justify-between gap-3">
                <div>
                  <p className="font-display text-[10px] font-semibold tracking-[0.16em] text-[#A100FF] uppercase">
                    Plateforme & Partenaires
                  </p>
                  <h3 className="mt-1.5 font-display text-[18px] font-bold text-white group-hover:text-[#F5D887] transition-colors">
                    Écosystème & Vendeurs
                  </h3>
                  <p className="mt-2 font-sans text-sm text-[#aaa0bd] leading-relaxed">
                    Suivi des commandes, fidélité client et architecture dédiée aux vendeurs partenaires.
                  </p>
                </div>
                <span className="font-display text-[11px] font-semibold text-[#d8b4fe] tracking-[0.06em]">
                  Voir la plateforme →
                </span>
              </div>
            </button>
          </div>
        </section>
      );
    }

    if (id === 'ecosystem') {
      return (
        <section key="ecosystem" className="max-w-[1440px] mx-auto px-4 sm:px-6 py-14 sm:py-18">
          <div className="text-center max-w-2xl mx-auto mb-10">
            <p className="font-display text-[10px] sm:text-[11px] font-semibold tracking-[0.18em] text-[#45D7FF] uppercase">
              {siteConfig.ecosystemKicker}
            </p>
            <h2 className="mt-2 font-display text-2xl sm:text-[38px] font-bold leading-[1.3] text-white">
              {siteConfig.ecosystemTitle} <span className="xenyx-hero-gradient">{siteConfig.ecosystemAccent}</span>
            </h2>
            <p className="mt-3 font-sans text-[15px] text-[#aaa0bd]">
              {siteConfig.ecosystemSubtitle}
            </p>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            {PLATFORM_TILES.map((tile) => {
              const Icon = tile.icon;
              return (
                <button
                  key={tile.num}
                  type="button"
                  onClick={() => navigate(tile.page)}
                  className="xenyx-eco-card p-6 sm:p-7 text-left group cursor-pointer flex flex-col justify-between gap-5"
                >
                  <div>
                    <div className="flex items-center justify-between mb-4">
                      <span
                        className="w-10 h-10 inline-flex items-center justify-center border border-white/15 bg-white/[0.04]"
                        style={{ color: tile.accent }}
                      >
                        <Icon className="w-5 h-5" />
                      </span>
                      <span className="font-mono text-xs text-slate-500">{tile.num}</span>
                    </div>
                    <h3 className="font-display text-[17px] font-bold text-[#F5D887] group-hover:text-white transition-colors">
                      {tile.title}
                    </h3>
                    <p className="mt-2 font-sans text-sm text-[#aaa0bd] leading-relaxed">
                      {tile.description}
                    </p>
                  </div>
                  <span className="font-display text-[11px] font-semibold text-[#45D7FF] tracking-[0.04em]">
                    {tile.cta}
                  </span>
                </button>
              );
            })}
          </div>
        </section>
      );
    }

    if (id === 'cta') {
      return (
        <section key="cta" className="max-w-[1440px] mx-auto px-4 sm:px-6 pt-12 pb-20 text-center">
          <div className="xenyx-divider mb-16" />
          <p className="font-display text-[10px] sm:text-[11px] font-semibold tracking-[0.18em] text-[#45D7FF] uppercase">
            {siteConfig.ctaKicker}
          </p>
          <h2 className="mt-3 font-display text-2xl sm:text-4xl font-bold leading-[1.3] text-white">
            {siteConfig.ctaTitle} <span className="xenyx-hero-gradient">{siteConfig.ctaAccent}</span>
          </h2>
          <p className="mt-3 font-sans text-[15px] text-[#aaa0bd] max-w-lg mx-auto">
            {siteConfig.ctaBody}
          </p>
          <div className="mt-8 flex flex-wrap items-center justify-center gap-4">
            <button
              type="button"
              onClick={() => navigate('shop')}
              className="xenyx-btn-primary inline-flex items-center gap-2 px-7 py-3.5 font-display text-[11.5px] font-bold tracking-[0.06em] cursor-pointer"
            >
              <ShoppingBag className="w-4 h-4" />
              {siteConfig.ctaPrimary}
            </button>
            <button
              type="button"
              onClick={() => navigate('contact')}
              className="xenyx-btn-gold inline-flex items-center gap-2 px-7 py-3.5 font-display text-[11.5px] font-bold tracking-[0.06em] cursor-pointer"
            >
              <Mail className="w-4 h-4" />
              {siteConfig.ctaSecondary}
            </button>
          </div>
          <div className="mt-8 inline-flex items-center gap-2 text-xs font-sans text-slate-400">
            <ShieldCheck className="w-4 h-4 text-[#45D7FF]" />
            Paiements sécurisés dès activation prestataire · Livraison internationale
          </div>
        </section>
      );
    }

    return null;
  };

  return (
    <div className="xenyx-page-enter">
      {siteConfig.sectionOrder.map((secId) => renderBuiltinSection(secId))}

      {siteConfig.customSections
        .filter((s) => s.visible)
        .map((sec) => (
          <section key={sec.id} className="max-w-[1440px] mx-auto px-4 sm:px-6 py-12">
            <div className="xenyx-eco-card p-8 sm:p-12 grid grid-cols-1 md:grid-cols-12 gap-8 items-center">
              <div className={`${sec.image ? 'md:col-span-7' : 'md:col-span-12 text-center'} space-y-4`}>
                <p className="font-display text-[10px] font-semibold tracking-[0.18em] text-[#45D7FF] uppercase">
                  {sec.kicker}
                </p>
                <h2 className="font-display text-2xl sm:text-3xl font-bold text-white">
                  {sec.title}
                </h2>
                <p className="font-sans text-sm sm:text-[15px] text-[#aaa0bd] leading-relaxed">
                  {sec.body}
                </p>
                {sec.buttonLabel && (
                  <button
                    type="button"
                    onClick={() => navigate(sec.buttonTarget)}
                    className="xenyx-btn-gold inline-flex items-center gap-2 px-6 py-3 font-display text-[11px] font-bold cursor-pointer"
                  >
                    {sec.buttonLabel}
                    <ArrowRight className="w-4 h-4" />
                  </button>
                )}
              </div>
              {sec.image && (
                <div className="md:col-span-5">
                  <img
                    src={sec.image}
                    alt={sec.title}
                    className="w-full h-60 object-cover border border-white/15"
                  />
                </div>
              )}
            </div>
          </section>
        ))}
    </div>
  );
}
