import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { Check, Copy, Crown, Gift, Shield, ShoppingBag } from 'lucide-react';
import { getLanguageMeta } from '../data/i18n';
import { useStore } from '../hooks/useStore';
import { formatMoney } from '../utils/commerce';
import {
  GIFT_PRIZES,
  SPIN_PRICE_USD,
  SPIN_TICKET_ITEM_ID,
  computeTargetRotationDeg,
  getPrizeChancePercent,
} from '../utils/spinWheel';
import type { GiftPrize } from '../utils/spinWheel';

interface GiftSpinRecord {
  id: string;
  priceUsd: number;
  prizeId: string;
  prizeLabel: string;
  prizeKind: string;
  prizeValue: string;
  rewardCode: string;
  paymentStatus: 'pending_provider' | 'confirmed';
  redeemed: boolean;
  createdAt: string;
}

const VISITOR_STORAGE_KEY = 'xenyx_gift_visitor_id_v1';

function getOrCreateVisitorId(): string {
  if (typeof window === 'undefined') return 'guest';
  try {
    const existing = window.localStorage.getItem(VISITOR_STORAGE_KEY);
    if (existing && /^[a-zA-Z0-9_-]{8,64}$/.test(existing)) return existing;
    const generated =
      typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function'
        ? `v-${crypto.randomUUID()}`
        : `v-${Date.now()}-${Math.random().toString(16).slice(2, 10)}`;
    window.localStorage.setItem(VISITOR_STORAGE_KEY, generated);
    return generated;
  } catch {
    return `v-${Date.now()}`;
  }
}

function polarToCartesian(cx: number, cy: number, radius: number, angleDeg: number) {
  const rad = ((angleDeg - 90) * Math.PI) / 180;
  return {
    x: cx + radius * Math.cos(rad),
    y: cy + radius * Math.sin(rad),
  };
}

function buildWedgePath(
  cx: number,
  cy: number,
  radius: number,
  startAngleDeg: number,
  endAngleDeg: number,
): string {
  const start = polarToCartesian(cx, cy, radius, endAngleDeg);
  const end = polarToCartesian(cx, cy, radius, startAngleDeg);
  const largeArc = endAngleDeg - startAngleDeg > 180 ? 1 : 0;
  return `M ${cx} ${cy} L ${end.x.toFixed(3)} ${end.y.toFixed(3)} A ${radius} ${radius} 0 ${largeArc} 1 ${start.x.toFixed(3)} ${start.y.toFixed(3)} Z`;
}

function accentColorClass(accent: GiftPrize['accent']): string {
  if (accent === 'gold') return 'text-[#FFD700]';
  if (accent === 'blue') return 'text-[#60a5fa]';
  return 'text-[#d8b4fe]';
}

export function GiftsPage() {
  const { currency, language, customerToken, addToCart, showToast } = useStore();
  const locale = getLanguageMeta(language).locale;

  const [visitorId] = useState<string>(getOrCreateVisitorId);
  const [spins, setSpins] = useState<GiftSpinRecord[]>([]);
  const [loadingHistory, setLoadingHistory] = useState(true);
  const [historyError, setHistoryError] = useState<string | null>(null);

  const [rotationDeg, setRotationDeg] = useState(0);
  const [spinning, setSpinning] = useState(false);
  const [spinError, setSpinError] = useState<string | null>(null);
  const [latestWin, setLatestWin] = useState<GiftSpinRecord | null>(null);
  const [copiedCode, setCopiedCode] = useState<string | null>(null);

  const spinTimerRef = useRef<number | null>(null);
  const prefersReducedMotion = useMemo(() => {
    if (typeof window === 'undefined' || !window.matchMedia) return false;
    return window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  }, []);

  const authHeaders = useCallback((): Record<string, string> => {
    const h: Record<string, string> = { 'Content-Type': 'application/json' };
    if (customerToken) {
      h.Authorization = `Bearer ${customerToken}`;
    }
    return h;
  }, [customerToken]);

  const loadHistory = useCallback(async () => {
    setLoadingHistory(true);
    setHistoryError(null);
    try {
      const qs = new URLSearchParams({ visitorId });
      const res = await fetch(`/api/public/spins?${qs.toString()}`, {
        headers: authHeaders(),
        cache: 'no-store',
      });
      if (!res.ok) {
        setHistoryError('Impossible de charger votre historique de cadeaux.');
        return;
      }
      const data = await res.json();
      setSpins(Array.isArray(data.spins) ? data.spins : []);
    } catch {
      setHistoryError('Connexion momentanément indisponible.');
    } finally {
      setLoadingHistory(false);
    }
  }, [authHeaders, visitorId]);

  useEffect(() => {
    loadHistory();
  }, [loadHistory]);

  useEffect(() => {
    return () => {
      if (spinTimerRef.current !== null) {
        window.clearTimeout(spinTimerRef.current);
      }
    };
  }, []);

  const formattedSpinPrice = formatMoney(SPIN_PRICE_USD, currency, locale);
  const segAngle = 360 / GIFT_PRIZES.length;

  const handleSpin = async () => {
    if (spinning) return;
    setSpinError(null);
    setSpinning(true);

    try {
      const res = await fetch('/api/public/spins', {
        method: 'POST',
        headers: authHeaders(),
        body: JSON.stringify({ visitorId }),
      });
      const data = await res.json();
      if (!res.ok || !data.spin) {
        setSpinError(data.error || 'Le tirage n’a pas pu être effectué.');
        setSpinning(false);
        return;
      }

      const prizeIndex = Number.isInteger(data.prizeIndex) ? data.prizeIndex : 0;
      const wonSpin = data.spin as GiftSpinRecord;
      const nextAngle = computeTargetRotationDeg(
        rotationDeg,
        prizeIndex,
        GIFT_PRIZES.length,
        prefersReducedMotion ? 1 : 6,
      );

      setRotationDeg(nextAngle);

      const revealDelayMs = prefersReducedMotion ? 80 : 4500;
      spinTimerRef.current = window.setTimeout(() => {
        setLatestWin(wonSpin);
        setSpins((prev) => [wonSpin, ...prev.filter((s) => s.id !== wonSpin.id)]);
        setSpinning(false);
        showToast(`Félicitations ! Lot obtenu : ${wonSpin.prizeLabel}`);
      }, revealDelayMs);
    } catch {
      setSpinError('Serveur inaccessible pour le tirage. Veuillez réessayer.');
      setSpinning(false);
    }
  };

  const handleAddTicketToCart = () => {
    addToCart({
      key: SPIN_TICKET_ITEM_ID,
      itemId: SPIN_TICKET_ITEM_ID,
      type: 'digital',
      name: 'Ticket Spin — Mes cadeaux',
      priceUsd: SPIN_PRICE_USD,
      accent: 'gold',
    });
  };

  const handleCopyCode = async (code: string) => {
    try {
      await navigator.clipboard.writeText(code);
      setCopiedCode(code);
      showToast(`Code copié : ${code}`);
      window.setTimeout(() => setCopiedCode((c) => (c === code ? null : c)), 2200);
    } catch {
      showToast(`Code : ${code}`);
    }
  };

  const formatDate = (iso: string) => {
    try {
      return new Intl.DateTimeFormat(locale, {
        day: '2-digit',
        month: 'short',
        year: 'numeric',
        hour: '2-digit',
        minute: '2-digit',
      }).format(new Date(iso));
    } catch {
      return iso.slice(0, 10);
    }
  };

  return (
    <div className="xenyx-page-enter max-w-[1440px] mx-auto px-4 sm:px-6 py-8 sm:py-10 space-y-12">
      {/* Page header */}
      <div className="max-w-3xl space-y-2.5">
        <p className="text-xs font-display tracking-[0.24em] text-[#FFD700]">
          Mes cadeaux · Roue Signature
        </p>
        <h1
          className="font-display text-3xl sm:text-4xl font-bold text-white leading-tight"
          style={{ textWrap: 'balance' }}
        >
          Tentez le Spin à {formattedSpinPrice}.
        </h1>
        <p className="text-sm text-slate-300 leading-relaxed max-w-2xl">
          Chaque tour est garanti gagnant : bons d’achat, remises exclusives, points VIP,
          livraison offerte ou création digitale. Tous vos codes gagnés sont enregistrés
          instantanément dans votre espace Mes cadeaux.
        </p>
      </div>

      {/* Main 2-column split: Wheel (left) + Prize table & rules (right) */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-7 items-stretch">
        {/* Left: Interactive Luxury Spin Wheel */}
        <section
          aria-label="Roue Mes cadeaux"
          className="lg:col-span-7 xenyx-panel-gold p-6 sm:p-7 flex flex-col items-center justify-center gap-6"
        >
          <div className="relative w-full max-w-[360px] aspect-square flex items-center justify-center">
            {/* Ambient subtle halo */}
            <div
              aria-hidden="true"
              className="pointer-events-none absolute inset-4 rounded-full"
              style={{
                background:
                  'radial-gradient(circle, rgba(161,0,255,0.20) 0%, rgba(0,123,255,0.10) 48%, transparent 74%)',
              }}
            />

            {/* Stationary top pointer */}
            <div
              aria-hidden="true"
              className="absolute -top-2 left-1/2 -translate-x-1/2 z-20 pointer-events-none drop-shadow-[0_4px_12px_rgba(255,215,0,0.6)]"
            >
              <svg width="34" height="36" viewBox="0 0 34 36" fill="none">
                <defs>
                  <linearGradient id="xenyxPointerGold" x1="0" y1="0" x2="34" y2="36">
                    <stop offset="0%" stopColor="#fff4b8" />
                    <stop offset="50%" stopColor="#FFD700" />
                    <stop offset="100%" stopColor="#b88412" />
                  </linearGradient>
                </defs>
                <path
                  d="M17 34 L3 7 L17 2 L31 7 Z"
                  fill="url(#xenyxPointerGold)"
                  stroke="#050510"
                  strokeWidth="2"
                />
                <circle cx="17" cy="11" r="3" fill="#050510" />
              </svg>
            </div>

            {/* Rotating wheel SVG */}
            <div
              className="relative w-full h-full will-change-transform"
              style={{
                transform: `rotate(${rotationDeg}deg)`,
                transition: spinning && !prefersReducedMotion
                  ? 'transform 4.4s cubic-bezier(0.14, 0.85, 0.16, 1)'
                  : 'none',
              }}
              data-testid="spin-wheel-rotor"
              data-rotation={rotationDeg.toFixed(2)}
            >
              <svg
                viewBox="0 0 400 400"
                className="w-full h-full drop-shadow-[0_18px_48px_rgba(0,0,0,0.72)]"
                role="img"
                aria-label="Roue des 8 cadeaux XENYX INFINYX PRIME"
              >
                <defs>
                  <linearGradient id="xenyxBezel" x1="0%" y1="0%" x2="100%" y2="100%">
                    <stop offset="0%" stopColor="#FFD700" />
                    <stop offset="35%" stopColor="#A100FF" />
                    <stop offset="70%" stopColor="#007BFF" />
                    <stop offset="100%" stopColor="#FFD700" />
                  </linearGradient>
                  <radialGradient id="xenyxHub" cx="50%" cy="40%" r="60%">
                    <stop offset="0%" stopColor="#1b1b3a" />
                    <stop offset="100%" stopColor="#050510" />
                  </radialGradient>
                </defs>

                {/* Outer bezel ring */}
                <circle cx="200" cy="200" r="196" fill="#050510" stroke="url(#xenyxBezel)" strokeWidth="4" />
                <circle cx="200" cy="200" r="184" fill="none" stroke="rgba(255,215,0,0.28)" strokeWidth="1" />

                {/* 24 perimeter gold markers */}
                {Array.from({ length: 24 }).map((_, i) => {
                  const pt = polarToCartesian(200, 200, 189.5, i * 15);
                  return (
                    <circle
                      key={i}
                      cx={pt.x}
                      cy={pt.y}
                      r={i % 3 === 0 ? 2.6 : 1.6}
                      fill={i % 3 === 0 ? '#FFD700' : 'rgba(255,215,0,0.5)'}
                    />
                  );
                })}

                {/* 8 prize segments */}
                {GIFT_PRIZES.map((prize, i) => {
                  const startAngle = i * segAngle;
                  const endAngle = (i + 1) * segAngle;
                  const midAngle = startAngle + segAngle / 2;
                  const labelPos = polarToCartesian(200, 200, 114, midAngle);
                  const dotPos = polarToCartesian(200, 200, 162, midAngle);
                  const dotColor =
                    prize.accent === 'gold'
                      ? '#FFD700'
                      : prize.accent === 'blue'
                      ? '#007BFF'
                      : '#A100FF';
                  const spokeAngle = midAngle <= 180 ? midAngle - 90 : midAngle + 90;

                  return (
                    <g key={prize.id}>
                      <path
                        d={buildWedgePath(200, 200, 178, startAngle, endAngle)}
                        fill={prize.fill}
                        stroke="rgba(255,215,0,0.34)"
                        strokeWidth="1.2"
                      />
                      <circle cx={dotPos.x} cy={dotPos.y} r="3.2" fill={dotColor} opacity="0.9" />
                      <g transform={`translate(${labelPos.x.toFixed(2)}, ${labelPos.y.toFixed(2)}) rotate(${spokeAngle})`}>
                        <text
                          textAnchor="middle"
                          dominantBaseline="central"
                          fill={prize.textColor}
                          fontSize="13.5"
                          fontWeight="700"
                          fontFamily="Orbitron, sans-serif"
                          letterSpacing="0.04em"
                        >
                          {prize.shortLabel}
                        </text>
                      </g>
                    </g>
                  );
                })}

                {/* Inner hub ring */}
                <circle cx="200" cy="200" r="46" fill="url(#xenyxHub)" stroke="url(#xenyxBezel)" strokeWidth="2.5" />
                <circle cx="200" cy="200" r="39" fill="none" stroke="rgba(255,215,0,0.35)" strokeWidth="1" />
              </svg>
            </div>

            {/* Stationary center crown button */}
            <button
              type="button"
              onClick={handleSpin}
              disabled={spinning}
              aria-label={`Lancer le Spin à ${formattedSpinPrice}`}
              className="absolute z-10 w-[74px] h-[74px] rounded-full flex items-center justify-center bg-[#080818] border border-[#FFD700]/75 hover:border-[#FFD700] transition-transform duration-150 hover:scale-105 disabled:opacity-75 disabled:hover:scale-100 cursor-pointer"
            >
              <Crown className="w-7 h-7 text-[#FFD700]" />
            </button>
          </div>

          {/* Primary actions */}
          <div className="w-full max-w-md space-y-4">
            <div className="flex flex-col sm:flex-row gap-3">
              <button
                type="button"
                onClick={handleSpin}
                disabled={spinning}
                data-testid="spin-launch-btn"
                className="flex-1 xenyx-btn-primary py-3.5 px-6 text-sm font-semibold inline-flex items-center justify-center gap-2 whitespace-nowrap cursor-pointer disabled:opacity-60 disabled:cursor-wait"
              >
                <Gift className="w-4 h-4 shrink-0" />
                {spinning ? 'Rotation en cours…' : `Tourner la roue · ${formattedSpinPrice}`}
              </button>
              <button
                type="button"
                onClick={handleAddTicketToCart}
                data-testid="spin-add-cart-btn"
                className="xenyx-btn-gold py-3.5 px-5 text-sm font-medium inline-flex items-center justify-center gap-2 whitespace-nowrap cursor-pointer"
              >
                <ShoppingBag className="w-4 h-4 shrink-0" />
                Ajouter au panier
              </button>
            </div>

            {spinError && (
              <p
                role="alert"
                className="text-xs text-red-300 border border-red-500/40 bg-red-950/35 px-4 py-2.5 text-center"
              >
                {spinError}
              </p>
            )}

            {/* Revealed gift result */}
            {latestWin && (
              <div
                role="status"
                aria-live="polite"
                data-testid="spin-result-card"
                className="border border-[#FFD700]/60 bg-[#0d0c24] p-5 text-center space-y-3"
              >
                <p className="text-xs font-display tracking-[0.2em] text-[#FFD700]">
                  Cadeau remporté
                </p>
                <p className="font-display text-2xl font-bold text-white">
                  {latestWin.prizeLabel}
                </p>
                <p className="text-xs text-slate-300">
                  Valeur : <span className="font-mono text-[#FFD700]">{latestWin.prizeValue}</span>
                  {' · '}
                  Enregistré dans votre historique
                </p>
                <div className="pt-2 flex items-center justify-center gap-3">
                  <span className="font-mono text-sm tracking-[0.12em] text-white tabular-nums">
                    {latestWin.rewardCode}
                  </span>
                  <button
                    type="button"
                    onClick={() => handleCopyCode(latestWin.rewardCode)}
                    className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs text-[#FFD700] border border-[#FFD700]/40 hover:border-[#FFD700] transition-colors cursor-pointer whitespace-nowrap"
                  >
                    {copiedCode === latestWin.rewardCode ? (
                      <>
                        <Check className="w-3.5 h-3.5" />
                        Copié
                      </>
                    ) : (
                      <>
                        <Copy className="w-3.5 h-3.5" />
                        Copier
                      </>
                    )}
                  </button>
                </div>
              </div>
            )}
          </div>
        </section>

        {/* Right: Transparent Prize Table & Rules */}
        <section
          aria-label="Lots et probabilités"
          className="lg:col-span-5 xenyx-panel p-6 sm:p-7 flex flex-col justify-between gap-5"
        >
          <div className="space-y-3">
            <div className="flex items-baseline justify-between gap-3 border-b border-white/10 pb-3">
              <h2 className="font-display text-lg font-bold text-white">
                Lots disponibles
              </h2>
              <span className="font-mono text-xs text-[#FFD700] tabular-nums">
                {formattedSpinPrice} / Spin
              </span>
            </div>

            <div className="divide-y divide-white/8">
              {GIFT_PRIZES.map((prize) => (
                <div
                  key={prize.id}
                  className="py-2.5 flex items-center justify-between gap-4"
                >
                  <div className="min-w-0">
                    <p className={`text-sm font-semibold ${accentColorClass(prize.accent)}`}>
                      {prize.label}
                    </p>
                    <p className="text-xs text-slate-400 mt-0.5 truncate">
                      {prize.description}
                    </p>
                  </div>
                  <span className="font-mono text-xs text-slate-200 tabular-nums shrink-0">
                    {getPrizeChancePercent(prize)} %
                  </span>
                </div>
              ))}
            </div>
          </div>

          <div className="pt-5 border-t border-white/10 flex items-start gap-3">
            <Shield className="w-5 h-5 text-[#007BFF] shrink-0 mt-0.5" />
            <div className="space-y-1">
              <p className="text-xs font-semibold text-white">
                Tirage serveur équitable &amp; paiement transparent
              </p>
              <p className="text-xs text-slate-400 leading-relaxed">
                Chaque lot est tiré aléatoirement côté serveur (somme des chances : 100 %).
                Aucun prélèvement bancaire réel n’est exécuté tant que les passerelles de
                paiement ne sont pas activées.
              </p>
            </div>
          </div>
        </section>
      </div>

      {/* History section: Mes cadeaux gagnés */}
      <section aria-label="Historique de mes cadeaux" className="space-y-5">
        <div className="flex flex-wrap items-baseline justify-between gap-3 border-b border-white/10 pb-4">
          <div className="space-y-1">
            <h2 className="font-display text-2xl font-bold text-white">
              Mes cadeaux gagnés
            </h2>
            <p className="text-xs text-slate-400">
              {spins.length} {spins.length > 1 ? 'tirages enregistrés' : 'tirage enregistré'}
            </p>
          </div>
        </div>

        {loadingHistory ? (
          <div className="xenyx-panel p-8 text-center text-sm text-slate-400">
            Chargement de vos cadeaux…
          </div>
        ) : historyError ? (
          <div className="xenyx-panel p-8 text-center space-y-3">
            <p className="text-sm text-red-300">{historyError}</p>
            <button
              type="button"
              onClick={loadHistory}
              className="px-4 py-2 text-xs text-white border border-white/20 hover:border-[#FFD700] cursor-pointer"
            >
              Réessayer
            </button>
          </div>
        ) : spins.length === 0 ? (
          <div className="xenyx-panel p-10 text-center space-y-3">
            <Gift className="w-8 h-8 text-[#FFD700]/75 mx-auto" />
            <p className="text-sm text-slate-200 font-medium">
              Aucun cadeau remporté pour l’instant.
            </p>
            <p className="text-xs text-slate-400 max-w-md mx-auto">
              Lancez la roue ci-dessus pour tenter un Spin à {formattedSpinPrice} et recevoir
              votre premier code cadeau XENYX.
            </p>
          </div>
        ) : (
          <div className="xenyx-panel overflow-x-auto">
            <table className="w-full text-left border-collapse min-w-[640px]">
              <thead>
                <tr className="border-b border-white/10 text-xs text-slate-400 font-medium">
                  <th className="py-3.5 px-5">Cadeau</th>
                  <th className="py-3.5 px-5">Code</th>
                  <th className="py-3.5 px-5">Valeur</th>
                  <th className="py-3.5 px-5">Date</th>
                  <th className="py-3.5 px-5">Statut</th>
                  <th className="py-3.5 px-5 text-right">Action</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-white/8 text-sm">
                {spins.map((spin) => (
                  <tr key={spin.id} className="hover:bg-white/[0.02] transition-colors">
                    <td className="py-4 px-5 font-semibold text-white">
                      {spin.prizeLabel}
                    </td>
                    <td className="py-4 px-5 font-mono text-xs text-[#FFD700] tabular-nums">
                      {spin.rewardCode}
                    </td>
                    <td className="py-4 px-5 font-mono text-xs text-slate-200 tabular-nums">
                      {spin.prizeValue}
                    </td>
                    <td className="py-4 px-5 text-xs text-slate-400 whitespace-nowrap">
                      {formatDate(spin.createdAt)}
                    </td>
                    <td className="py-4 px-5 text-xs text-slate-300 whitespace-nowrap">
                      {spin.redeemed
                        ? 'Utilisé'
                        : spin.paymentStatus === 'confirmed'
                        ? 'Confirmé'
                        : 'En attente de validation'}
                    </td>
                    <td className="py-4 px-5 text-right">
                      <button
                        type="button"
                        onClick={() => handleCopyCode(spin.rewardCode)}
                        className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs text-slate-200 hover:text-[#FFD700] border border-white/15 hover:border-[#FFD700]/60 transition-colors cursor-pointer whitespace-nowrap"
                      >
                        {copiedCode === spin.rewardCode ? (
                          <>
                            <Check className="w-3.5 h-3.5 text-[#FFD700]" />
                            Copié
                          </>
                        ) : (
                          <>
                            <Copy className="w-3.5 h-3.5" />
                            Copier
                          </>
                        )}
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </section>
    </div>
  );
}
