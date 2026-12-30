import { useState } from 'react';
import {
  ArrowRight,
  Award,
  Crown,
  Lock,
  MessageSquare,
  PackageSearch,
  Store,
  Tag,
} from 'lucide-react';
import { getLanguageMeta } from '../data/i18n';
import { useStore } from '../hooks/useStore';
import { formatMoney } from '../utils/commerce';

export function PlatformPage() {
  const { orders, posts, navigate, activeVipTier, user, currency, language, vendors } = useStore();
  const locale = getLanguageMeta(language).locale;
  const [trackingQuery, setTrackingQuery] = useState('');

  const matchedOrder = trackingQuery.trim()
    ? orders.find(
        (o) =>
          o.id.toLowerCase() === trackingQuery.trim().toLowerCase() ||
          o.email.toLowerCase() === trackingQuery.trim().toLowerCase()
      )
    : orders[0];

  return (
    <div className="xenyx-page-enter max-w-[1440px] mx-auto px-4 sm:px-6 py-12 sm:py-16 space-y-14">
      <div className="max-w-3xl space-y-4">
        <p className="text-xs font-display tracking-[0.24em] text-[#007BFF] uppercase">
          Écosystème XENYX
        </p>
        <h1 className="font-display text-3xl sm:text-5xl font-bold text-white leading-tight">
          Plateforme Clients, Communauté & Partenaires
        </h1>
        <p className="text-sm sm:text-base text-slate-300 leading-relaxed">
          Un espace centralisé reliant le programme VIP, la fidélité, le suivi de vos commandes,
          les discussions communautaires et l’architecture multi-vendeurs à accès cloisonné.
        </p>
      </div>

      {/* Pillars grid */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-5">
        <div className="xenyx-panel-gold p-6 space-y-3">
          <Crown className="w-5 h-5 text-[#FFD700]" />
          <h2 className="font-display text-lg font-semibold text-white">Programme VIP</h2>
          <p className="text-xs text-slate-400 leading-relaxed">
            Niveau actuel : <strong className="text-[#FFD700]">{activeVipTier}</strong>. Privilèges
            SILVER, GOLD et INFINITY synchronisés avec le panier.
          </p>
        </div>

        <div className="xenyx-panel-blue p-6 space-y-3">
          <Award className="w-5 h-5 text-[#007BFF]" />
          <h2 className="font-display text-lg font-semibold text-white">Fidélité & Points</h2>
          <p className="text-xs text-slate-400 leading-relaxed">
            Solde client local :{' '}
            <strong className="text-white font-mono tabular-nums">
              {user?.rewardPoints ?? 0} pts
            </strong>
            . 1 $ estimé équivaut à 1 point de fidélité enregistré.
          </p>
        </div>

        <div className="xenyx-panel p-6 space-y-3">
          <Tag className="w-5 h-5 text-[#A100FF]" />
          <h2 className="font-display text-lg font-semibold text-white">Ventes Privées</h2>
          <p className="text-xs text-slate-400 leading-relaxed">
            Calendrier saisonnier réservé aux membres VIP avec accès anticipé de 12h à 72h selon
            le rang.
          </p>
        </div>

        <div className="xenyx-panel p-6 space-y-3">
          <MessageSquare className="w-5 h-5 text-[#d8b4fe]" />
          <h2 className="font-display text-lg font-semibold text-white">Discussions</h2>
          <p className="text-xs text-slate-400 leading-relaxed">
            <strong className="text-white font-mono tabular-nums">{posts.length}</strong>{' '}
            publications actives dans la communauté modérée.
          </p>
        </div>
      </div>

      {/* Interactive Order Tracking Lookup */}
      <section className="xenyx-panel-blue p-6 sm:p-8 space-y-5">
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
          <div className="flex items-center gap-3">
            <PackageSearch className="w-6 h-6 text-[#007BFF]" />
            <div>
              <h2 className="font-display text-xl font-semibold text-white">
                Suivi des commandes
              </h2>
              <p className="text-xs text-slate-400">
                Recherchez un dossier local par numéro (ex. XIP-123456) ou adresse e-mail.
              </p>
            </div>
          </div>
          <input
            type="search"
            value={trackingQuery}
            onChange={(e) => setTrackingQuery(e.target.value)}
            placeholder="Numéro XIP-... ou e-mail"
            aria-label="Rechercher une commande"
            className="w-full md:w-72 px-3.5 py-2.5 text-sm bg-[#050510] border border-white/15 focus:border-[#FFD700] focus:outline-none text-white"
          />
        </div>

        {matchedOrder ? (
          <div className="p-5 bg-[#050510] border border-white/15 grid grid-cols-1 md:grid-cols-4 gap-4 text-xs">
            <div>
              <p className="text-slate-500">Référence</p>
              <p className="mt-1 font-mono text-sm text-[#FFD700]">{matchedOrder.id}</p>
            </div>
            <div>
              <p className="text-slate-500">Statut commande</p>
              <p className="mt-1 text-white font-medium">{matchedOrder.orderStatus}</p>
            </div>
            <div>
              <p className="text-slate-500">Statut paiement</p>
              <p className="mt-1 text-slate-300">
                {matchedOrder.paymentStatus === 'cod_pending_confirmation'
                  ? 'Paiement à la livraison (en attente)'
                  : 'En attente de prestataire'}
              </p>
            </div>
            <div>
              <p className="text-slate-500">Montant estimé</p>
              <p className="mt-1 font-mono text-sm text-white tabular-nums">
                {formatMoney(matchedOrder.totalUsd, currency, locale)}
              </p>
            </div>
          </div>
        ) : (
          <p className="text-xs text-slate-400">
            Aucune commande trouvée localement pour cette recherche. Passez un brouillon de
            commande depuis la Boutique pour tester le suivi.
          </p>
        )}
      </section>

      {/* Partner Vendors Architecture */}
      <section className="space-y-6">
        <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
          <div className="space-y-2">
            <div className="flex items-center gap-2 text-[#FFD700] text-xs font-display tracking-[0.18em] uppercase">
              <Store className="w-4 h-4" />
              <span>Vendeurs Partenaires</span>
            </div>
            <h2 className="font-display text-2xl sm:text-3xl font-bold text-white">
              Maisons & Ateliers associés
            </h2>
          </div>

          <p className="inline-flex items-center gap-2 text-xs text-slate-400">
            <Lock className="w-3.5 h-3.5 text-[#007BFF]" />
            <span>Accès vendeur restreint à ses propres articles et commandes</span>
          </p>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
          {vendors.map((vendor) => (
            <div key={vendor.id} className="xenyx-panel p-6 flex flex-col justify-between gap-4">
              <div className="flex items-start justify-between gap-3">
                <div>
                  <h3 className="font-display text-lg font-semibold text-white">
                    {vendor.name}
                  </h3>
                  <p className="text-xs text-slate-400 mt-1">
                    {vendor.specialty} · {vendor.origin}
                  </p>
                </div>
                <span
                  className={`text-xs font-medium whitespace-nowrap ${
                    vendor.status === 'Approuvé' ? 'text-[#FFD700]' : 'text-slate-400'
                  }`}
                >
                  {vendor.status}
                </span>
              </div>

              <div className="pt-4 border-t border-white/10 flex flex-wrap items-center justify-between gap-2 text-xs text-slate-400">
                <span className="font-mono tabular-nums">
                  {vendor.productCount} {vendor.productCount > 1 ? 'articles' : 'article'}
                </span>
                <span>{vendor.commissionModel}</span>
              </div>
            </div>
          ))}
        </div>

        <div className="flex flex-wrap gap-3 pt-2">
          <button
            type="button"
            onClick={() => navigate('community')}
            className="inline-flex items-center gap-2 px-5 py-3 text-sm font-medium text-white bg-[#A100FF]/35 hover:bg-[#A100FF]/55 border border-[#A100FF] cursor-pointer"
          >
            Rejoindre la Communauté
            <ArrowRight className="w-4 h-4" />
          </button>
          <button
            type="button"
            onClick={() => navigate('contact')}
            className="inline-flex items-center gap-2 px-5 py-3 text-sm font-medium text-slate-200 hover:text-[#FFD700] border border-white/20 cursor-pointer"
          >
            Proposer un partenariat
          </button>
        </div>
      </section>
    </div>
  );
}
