import { Check, Crown, Shield } from 'lucide-react';
import { getLanguageMeta } from '../data/i18n';
import { useStore } from '../hooks/useStore';
import { formatMoney } from '../utils/commerce';

export function PremiumPage() {
  const { currency, language, activeVipTier, setVipTierIntent, navigate, vipTiers } = useStore();
  const locale = getLanguageMeta(language).locale;

  return (
    <div className="xenyx-page-enter max-w-[1440px] mx-auto px-4 sm:px-6 py-12 sm:py-16 space-y-14">
      <div className="max-w-3xl space-y-4">
        <p className="text-xs font-display tracking-[0.24em] text-[#FFD700] uppercase">
          Programme VIP Exclusif
        </p>
        <h1
          className="font-display text-3xl sm:text-5xl font-bold text-white leading-tight"
          style={{ textWrap: 'balance' }}
        >
          Le prestige n’a pas de limites.
        </h1>
        <p className="text-sm sm:text-base text-slate-300 leading-relaxed">
          Rejoignez l’un des trois niveaux du programme XENYX INFINYX PRIME : SILVER, GOLD ou
          INFINITY. Les réductions ci-dessous sont immédiatement prises en compte dans le calcul
          du panier pour tester vos avantages.
        </p>
      </div>

      {/* Three luxury tiers */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-7 items-stretch">
        {vipTiers.map((tier) => {
          const isActive = activeVipTier === tier.id;
          const borderClass =
            tier.accent === 'gold'
              ? 'xenyx-panel-gold'
              : tier.accent === 'blue'
              ? 'xenyx-panel-blue'
              : 'xenyx-panel';
          const accentText =
            tier.accent === 'gold'
              ? 'text-[#FFD700]'
              : tier.accent === 'blue'
              ? 'text-[#60a5fa]'
              : 'text-[#d8b4fe]';
          const btnClass =
            tier.accent === 'gold'
              ? 'bg-[#FFD700] text-[#050510] hover:bg-[#ffe14a]'
              : tier.accent === 'blue'
              ? 'bg-[#007BFF] text-white hover:bg-[#1a8aff]'
              : 'bg-[#A100FF] text-white hover:bg-[#b229ff]';

          return (
            <article
              key={tier.id}
              className={`${borderClass} p-7 sm:p-8 flex flex-col transition-transform duration-300 hover:-translate-y-1 ${
                isActive ? 'ring-1 ring-[#FFD700]' : ''
              }`}
            >
              <div className="flex items-center justify-between gap-2">
                <span className={`font-display text-2xl font-bold tracking-[0.14em] ${accentText}`}>
                  {tier.name}
                </span>
                <Crown className={`w-6 h-6 ${accentText}`} />
              </div>

              <p className="mt-3 text-sm text-slate-300 leading-relaxed min-h-[2.75rem]">
                {tier.tagline}
              </p>

              <div className="mt-6 pb-6 border-b border-white/10">
                <p className="font-mono text-3xl font-semibold text-white tabular-nums">
                  {formatMoney(tier.monthlyFeeUsd, currency, locale)}
                  <span className="text-xs font-sans font-normal text-slate-400"> / mois</span>
                </p>
                <p className={`mt-1 text-xs font-medium ${accentText}`}>
                  -{tier.discountPercent} % permanent sur la boutique
                </p>
              </div>

              <ul className="mt-6 space-y-3 flex-1">
                {tier.perks.map((perk) => (
                  <li key={perk} className="flex items-start gap-2.5 text-sm text-slate-200">
                    <Check className={`w-4 h-4 shrink-0 mt-0.5 ${accentText}`} />
                    <span>{perk}</span>
                  </li>
                ))}
              </ul>

              <button
                type="button"
                onClick={() => setVipTierIntent(tier.id)}
                className={`mt-8 w-full py-3.5 text-sm font-semibold transition-colors cursor-pointer ${btnClass}`}
              >
                {isActive
                  ? `Niveau actif (aperçu local) : ${tier.name}`
                  : `Activer l’aperçu ${tier.name}`}
              </button>
            </article>
          );
        })}
      </div>

      {/* Honest billing note */}
      <div className="xenyx-panel p-6 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div className="flex items-start gap-3">
          <Shield className="w-5 h-5 text-[#007BFF] shrink-0 mt-0.5" />
          <div className="space-y-1">
            <h2 className="font-display text-base font-semibold text-white">
              Abonnements réels en attente de passerelle
            </h2>
            <p className="text-xs text-slate-400 leading-relaxed max-w-2xl">
              La sélection d’un niveau VIP applique immédiatement sa grille tarifaire dans votre
              panier local afin d’évaluer l’expérience client. Aucun prélèvement mensuel n’est
              activé tant que les prestataires de paiement ne sont pas connectés.
            </p>
          </div>
        </div>
        <button
          type="button"
          onClick={() => navigate('shop')}
          className="px-5 py-2.5 text-xs font-medium text-white border border-white/20 hover:border-[#FFD700] whitespace-nowrap cursor-pointer"
        >
          Tester ma remise en boutique
        </button>
      </div>
    </div>
  );
}
