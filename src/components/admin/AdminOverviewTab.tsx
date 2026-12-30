import {
  Activity,
  AlertTriangle,
  ArrowUpRight,
  Bell,
  Crown,
  Globe,
  Package,
  ShieldCheck,
  ShoppingBag,
  TrendingUp,
  Users,
  Wallet,
} from 'lucide-react';
import type { AdminDashboardStats } from '../../types';
import { formatDateTime, formatMoneyUsd, formatShortDate } from '../../utils/adminApi';
import { AnimatedStatValue } from './AdminUiPrimitives';

interface AdminOverviewTabProps {
  stats: AdminDashboardStats | null;
  loading: boolean;
  onNavigateTab: (tab: string) => void;
  onOpenPublicSite: () => void;
}

function SalesEvolutionChart({
  series,
}: {
  series: AdminDashboardStats['salesSeries'];
}) {
  if (!series || series.length === 0) {
    return (
      <div className="flex h-56 flex-col items-center justify-center rounded-xl border border-dashed border-[#A100FF]/30 bg-[#050510]/60 px-6 text-center">
        <TrendingUp className="h-8 w-8 text-[#007BFF]/60" />
        <p className="mt-3 text-sm font-medium text-slate-200">
          Aucune vente confirmée pour le moment
        </p>
        <p className="mt-1 max-w-sm text-xs leading-relaxed text-slate-400">
          La courbe d’évolution se tracera automatiquement dès la confirmation des premières commandes réelles dans la base de données.
        </p>
      </div>
    );
  }

  const width = 640;
  const height = 220;
  const padX = 44;
  const padY = 24;
  const innerW = width - padX * 2;
  const innerH = height - padY * 2;
  const maxVal = Math.max(10, ...series.map((p) => p.amountUsd));

  const points = series.map((pt, i) => {
    const x = series.length === 1 ? padX + innerW / 2 : padX + (i / (series.length - 1)) * innerW;
    const y = padY + innerH - (pt.amountUsd / maxVal) * innerH;
    return { x, y, ...pt };
  });

  const linePath = points.map((p, i) => `${i === 0 ? 'M' : 'L'} ${p.x.toFixed(1)} ${p.y.toFixed(1)}`).join(' ');
  const areaPath =
    points.length > 1
      ? `${linePath} L ${points[points.length - 1].x.toFixed(1)} ${(padY + innerH).toFixed(1)} L ${points[0].x.toFixed(1)} ${(padY + innerH).toFixed(1)} Z`
      : '';

  return (
    <div className="w-full overflow-x-auto">
      <svg
        viewBox={`0 0 ${width} ${height}`}
        className="h-56 w-full min-w-[320px]"
        role="img"
        aria-label="Graphique d’évolution des ventes réelles"
      >
        <defs>
          <linearGradient id="xenyxSalesFill" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor="#A100FF" stopOpacity="0.45" />
            <stop offset="55%" stopColor="#007BFF" stopOpacity="0.16" />
            <stop offset="100%" stopColor="#050510" stopOpacity="0" />
          </linearGradient>
          <linearGradient id="xenyxSalesStroke" x1="0" y1="0" x2="1" y2="0">
            <stop offset="0%" stopColor="#A100FF" />
            <stop offset="50%" stopColor="#007BFF" />
            <stop offset="100%" stopColor="#FFD700" />
          </linearGradient>
        </defs>

        {[0, 0.25, 0.5, 0.75, 1].map((step) => {
          const y = padY + innerH * step;
          const labelVal = Math.round(maxVal * (1 - step));
          return (
            <g key={step}>
              <line
                x1={padX}
                y1={y}
                x2={width - padX}
                y2={y}
                stroke="rgba(255,255,255,0.07)"
                strokeDasharray="4 4"
              />
              <text
                x={padX - 8}
                y={y + 4}
                textAnchor="end"
                fill="#94a3b8"
                fontSize="10"
                fontFamily="JetBrains Mono, monospace"
              >
                ${labelVal}
              </text>
            </g>
          );
        })}

        {areaPath && <path d={areaPath} fill="url(#xenyxSalesFill)" />}
        {linePath && (
          <path
            d={linePath}
            fill="none"
            stroke="url(#xenyxSalesStroke)"
            strokeWidth="3"
            strokeLinecap="round"
            strokeLinejoin="round"
            className="drop-shadow-[0_0_8px_rgba(161,0,255,0.75)]"
          />
        )}

        {points.map((pt) => (
          <g key={pt.date}>
            <circle cx={pt.x} cy={pt.y} r="5.5" fill="#050510" stroke="#FFD700" strokeWidth="2.2" />
            <text
              x={pt.x}
              y={height - 6}
              textAnchor="middle"
              fill="#94a3b8"
              fontSize="10"
              fontFamily="JetBrains Mono, monospace"
            >
              {pt.date.slice(5)}
            </text>
            <title>
              {pt.date} : {formatMoneyUsd(pt.amountUsd)} ({pt.ordersCount} cmd.)
            </title>
          </g>
        ))}
      </svg>
    </div>
  );
}

export function AdminOverviewTab({
  stats,
  loading,
  onNavigateTab,
  onOpenPublicSite,
}: AdminOverviewTabProps) {
  if (loading && !stats) {
    return (
      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        {[1, 2, 3, 4].map((i) => (
          <div
            key={i}
            className="h-32 animate-pulse rounded-2xl border border-[#A100FF]/20 bg-[#0a0c20]/70"
          />
        ))}
      </div>
    );
  }

  const s = stats ?? {
    totalSalesUsd: 0,
    registeredUsers: 0,
    totalOrders: 0,
    pendingOrders: 0,
    premiumMembers: 0,
    publishedProducts: 0,
    totalProducts: 0,
    digitalProductsCount: 0,
    reportedPostsCount: 0,
    salesSeries: [],
    recentOrders: [],
    recentMembers: [],
    recentActivities: [],
    maintenanceMode: false,
    hasUnpublishedChanges: false,
  };

  const kpis = [
    {
      label: 'Total des ventes',
      value: s.totalSalesUsd,
      format: (v: number) => formatMoneyUsd(v),
      icon: Wallet,
      sub: 'Commandes confirmées',
      accent: 'from-[#FFD700]/20 to-transparent border-[#FFD700]/40 text-[#FFD700]',
      glow: 'hover:shadow-[0_0_28px_rgba(255,215,0,0.2)]',
      target: 'orders',
    },
    {
      label: 'Utilisateurs inscrits',
      value: s.registeredUsers,
      format: (v: number) => Math.round(v).toLocaleString('fr-FR'),
      icon: Users,
      sub: 'Comptes clients enregistrés',
      accent: 'from-[#007BFF]/20 to-transparent border-[#007BFF]/45 text-[#66b0ff]',
      glow: 'hover:shadow-[0_0_28px_rgba(0,123,255,0.22)]',
      target: 'users',
    },
    {
      label: 'Commandes',
      value: s.totalOrders,
      format: (v: number) => Math.round(v).toLocaleString('fr-FR'),
      icon: ShoppingBag,
      sub: `${s.pendingOrders} en attente`,
      accent: 'from-[#A100FF]/25 to-transparent border-[#A100FF]/45 text-[#d98aff]',
      glow: 'hover:shadow-[0_0_28px_rgba(161,0,255,0.25)]',
      target: 'orders',
    },
    {
      label: 'Membres Premium',
      value: s.premiumMembers,
      format: (v: number) => Math.round(v).toLocaleString('fr-FR'),
      icon: Crown,
      sub: 'SILVER · GOLD · INFINITY',
      accent: 'from-[#FFD700]/20 via-[#A100FF]/10 to-transparent border-[#FFD700]/35 text-[#FFD700]',
      glow: 'hover:shadow-[0_0_28px_rgba(255,215,0,0.18)]',
      target: 'premium',
    },
  ];

  const notifications: Array<{ id: string; text: string; tone: 'gold' | 'violet' | 'blue'; tab: string }> = [];
  if (s.maintenanceMode) {
    notifications.push({
      id: 'maint',
      text: 'Le mode maintenance est actif : le site public est temporairement masqué.',
      tone: 'gold',
      tab: 'settings',
    });
  }
  if (s.hasUnpublishedChanges) {
    notifications.push({
      id: 'draft',
      text: 'Des modifications sont enregistrées en brouillon dans l’éditeur visuel (non publiées).',
      tone: 'violet',
      tab: 'editor',
    });
  }
  if (s.pendingOrders > 0) {
    notifications.push({
      id: 'orders',
      text: `${s.pendingOrders} commande(s) attendent une confirmation administrative.`,
      tone: 'blue',
      tab: 'orders',
    });
  }
  if (s.reportedPostsCount > 0) {
    notifications.push({
      id: 'reports',
      text: `${s.reportedPostsCount} publication(s) signalée(s) dans la communauté.`,
      tone: 'gold',
      tab: 'community',
    });
  }

  return (
    <div className="space-y-6">
      {/* KPI Cards */}
      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        {kpis.map((card) => {
          const Icon = card.icon;
          return (
            <button
              key={card.label}
              type="button"
              onClick={() => onNavigateTab(card.target)}
              className={`group relative overflow-hidden rounded-2xl border bg-[#0a0c20]/90 bg-gradient-to-br p-5 text-left transition duration-300 hover:-translate-y-0.5 ${card.accent} ${card.glow}`}
            >
              <div className="flex items-start justify-between gap-3">
                <div className="min-w-0">
                  <p className="text-[11px] font-medium uppercase tracking-[0.16em] text-slate-400">
                    {card.label}
                  </p>
                  <p className="mt-2 font-['Orbitron'] text-2xl font-bold text-white">
                    <AnimatedStatValue value={card.value} format={card.format} />
                  </p>
                </div>
                <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl border border-white/10 bg-[#050510]/80">
                  <Icon className="h-5 w-5" />
                </div>
              </div>
              <div className="mt-4 flex items-center justify-between text-xs text-slate-400">
                <span className="truncate">{card.sub}</span>
                <ArrowUpRight className="h-4 w-4 shrink-0 opacity-60 transition group-hover:translate-x-0.5 group-hover:-translate-y-0.5 group-hover:opacity-100" />
              </div>
            </button>
          );
        })}
      </div>

      {/* Main Chart + Site Status / Notifications */}
      <div className="grid gap-5 xl:grid-cols-3">
        <div className="rounded-2xl border border-[#A100FF]/35 bg-[#0a0c20]/90 p-5 shadow-[0_0_32px_rgba(161,0,255,0.1)] xl:col-span-2">
          <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
            <div>
              <h2 className="font-['Orbitron'] text-sm font-semibold tracking-wider text-white">
                Évolution des ventes
              </h2>
              <p className="mt-0.5 text-xs text-slate-400">
                Statistiques en temps réel calculées depuis les commandes confirmées
              </p>
            </div>
            <span className="rounded-full border border-[#007BFF]/40 bg-[#007BFF]/15 px-3 py-1 font-['JetBrains_Mono'] text-[11px] text-[#7cc0ff]">
              Base réelle · USD
            </span>
          </div>
          <SalesEvolutionChart series={s.salesSeries} />
        </div>

        <div className="flex flex-col gap-5">
          {/* Site Status */}
          <div className="rounded-2xl border border-[#007BFF]/35 bg-[#0a0c20]/90 p-5">
            <div className="flex items-center justify-between gap-2">
              <div className="flex items-center gap-2.5">
                <Globe className="h-4 w-4 text-[#007BFF]" />
                <h2 className="font-['Orbitron'] text-xs font-semibold uppercase tracking-wider text-white">
                  Statut du site
                </h2>
              </div>
              <span
                className={`inline-flex items-center gap-1.5 rounded-full px-2.5 py-0.5 text-[11px] font-medium ${
                  s.maintenanceMode
                    ? 'border border-[#FFD700]/45 bg-[#FFD700]/15 text-[#FFD700]'
                    : 'border border-emerald-400/40 bg-emerald-500/15 text-emerald-300'
                }`}
              >
                <span
                  className={`h-2 w-2 rounded-full ${
                    s.maintenanceMode ? 'bg-[#FFD700] animate-pulse' : 'bg-emerald-400 animate-pulse'
                  }`}
                />
                {s.maintenanceMode ? 'Maintenance' : 'En ligne'}
              </span>
            </div>

            <div className="mt-4 grid grid-cols-2 gap-3 text-xs">
              <div className="rounded-xl border border-white/10 bg-[#050510]/65 p-3">
                <p className="text-slate-400">Produits publiés</p>
                <p className="mt-1 font-['Orbitron'] text-base font-bold text-white">
                  {s.publishedProducts}/{s.totalProducts}
                </p>
              </div>
              <div className="rounded-xl border border-white/10 bg-[#050510]/65 p-3">
                <p className="text-slate-400">Digital Store</p>
                <p className="mt-1 font-['Orbitron'] text-base font-bold text-[#d98aff]">
                  {s.digitalProductsCount}
                </p>
              </div>
            </div>

            <div className="mt-4 flex flex-wrap gap-2">
              <button
                type="button"
                onClick={onOpenPublicSite}
                className="flex-1 rounded-xl border border-[#007BFF]/45 bg-[#007BFF]/15 px-3 py-2 text-xs font-medium text-sky-200 transition hover:bg-[#007BFF]/25"
              >
                Voir le site en direct
              </button>
              <button
                type="button"
                onClick={() => onNavigateTab('editor')}
                className="flex-1 rounded-xl border border-[#A100FF]/45 bg-[#A100FF]/15 px-3 py-2 text-xs font-medium text-purple-200 transition hover:bg-[#A100FF]/25"
              >
                Éditeur visuel
              </button>
            </div>
          </div>

          {/* Notifications */}
          <div className="flex-1 rounded-2xl border border-[#FFD700]/30 bg-[#0a0c20]/90 p-5">
            <div className="flex items-center gap-2.5">
              <Bell className="h-4 w-4 text-[#FFD700]" />
              <h2 className="font-['Orbitron'] text-xs font-semibold uppercase tracking-wider text-white">
                Notifications
              </h2>
            </div>
            <div className="mt-3 space-y-2.5">
              {notifications.length === 0 ? (
                <div className="flex items-center gap-2.5 rounded-xl border border-emerald-500/25 bg-emerald-500/10 p-3 text-xs text-emerald-200">
                  <ShieldCheck className="h-4 w-4 shrink-0" />
                  <span>Tout est opérationnel. Aucune alerte critique.</span>
                </div>
              ) : (
                notifications.map((n) => (
                  <button
                    key={n.id}
                    type="button"
                    onClick={() => onNavigateTab(n.tab)}
                    className="flex w-full items-start gap-2.5 rounded-xl border border-white/10 bg-[#050510]/65 p-3 text-left text-xs text-slate-200 transition hover:border-[#A100FF]/50"
                  >
                    <AlertTriangle
                      className={`mt-0.5 h-4 w-4 shrink-0 ${
                        n.tone === 'gold'
                          ? 'text-[#FFD700]'
                          : n.tone === 'violet'
                          ? 'text-[#A100FF]'
                          : 'text-[#007BFF]'
                      }`}
                    />
                    <span className="leading-relaxed">{n.text}</span>
                  </button>
                ))
              )}
            </div>
          </div>
        </div>
      </div>

      {/* Bottom 3 Columns: Recent Orders / New Members / Recent Activity */}
      <div className="grid gap-5 lg:grid-cols-3">
        {/* Recent Orders */}
        <div className="rounded-2xl border border-white/10 bg-[#0a0c20]/90 p-5">
          <div className="mb-3 flex items-center justify-between">
            <h3 className="flex items-center gap-2 font-['Orbitron'] text-xs font-semibold uppercase tracking-wider text-white">
              <Package className="h-4 w-4 text-[#A100FF]" />
              Commandes récentes
            </h3>
            <button
              type="button"
              onClick={() => onNavigateTab('orders')}
              className="text-[11px] text-[#7cc0ff] hover:underline"
            >
              Tout voir
            </button>
          </div>
          {s.recentOrders.length === 0 ? (
            <p className="rounded-xl border border-dashed border-white/15 bg-[#050510]/50 p-4 text-xs text-slate-400">
              Aucune commande enregistrée pour l’instant.
            </p>
          ) : (
            <div className="space-y-2">
              {s.recentOrders.map((o) => (
                <div
                  key={o.id}
                  className="flex items-center justify-between gap-2 rounded-xl border border-white/10 bg-[#050510]/60 px-3 py-2.5 text-xs"
                >
                  <div className="min-w-0">
                    <p className="truncate font-['JetBrains_Mono'] text-white">{o.id}</p>
                    <p className="truncate text-slate-400">{o.customerName || o.email}</p>
                  </div>
                  <div className="shrink-0 text-right">
                    <p className="font-semibold text-[#FFD700]">{formatMoneyUsd(o.totalUsd)}</p>
                    <p className="text-[10px] text-slate-400">{o.orderStatus}</p>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>

        {/* New Members */}
        <div className="rounded-2xl border border-white/10 bg-[#0a0c20]/90 p-5">
          <div className="mb-3 flex items-center justify-between">
            <h3 className="flex items-center gap-2 font-['Orbitron'] text-xs font-semibold uppercase tracking-wider text-white">
              <Users className="h-4 w-4 text-[#007BFF]" />
              Nouveaux membres
            </h3>
            <button
              type="button"
              onClick={() => onNavigateTab('users')}
              className="text-[11px] text-[#7cc0ff] hover:underline"
            >
              Tout voir
            </button>
          </div>
          {s.recentMembers.length === 0 ? (
            <p className="rounded-xl border border-dashed border-white/15 bg-[#050510]/50 p-4 text-xs text-slate-400">
              Aucun compte client inscrit pour l’instant.
            </p>
          ) : (
            <div className="space-y-2">
              {s.recentMembers.map((m) => (
                <div
                  key={m.id}
                  className="flex items-center justify-between gap-2 rounded-xl border border-white/10 bg-[#050510]/60 px-3 py-2.5 text-xs"
                >
                  <div className="min-w-0">
                    <p className="truncate font-medium text-white">{m.name}</p>
                    <p className="truncate text-slate-400">{m.email}</p>
                  </div>
                  <div className="shrink-0 text-right">
                    <span className="rounded border border-[#FFD700]/35 bg-[#FFD700]/10 px-2 py-0.5 font-['Orbitron'] text-[9px] text-[#FFD700]">
                      {m.vipTier}
                    </span>
                    <p className="mt-1 text-[10px] text-slate-500">{formatShortDate(m.memberSince)}</p>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>

        {/* Recent Activities */}
        <div className="rounded-2xl border border-white/10 bg-[#0a0c20]/90 p-5">
          <div className="mb-3 flex items-center justify-between">
            <h3 className="flex items-center gap-2 font-['Orbitron'] text-xs font-semibold uppercase tracking-wider text-white">
              <Activity className="h-4 w-4 text-[#FFD700]" />
              Activités récentes
            </h3>
            <button
              type="button"
              onClick={() => onNavigateTab('audit')}
              className="text-[11px] text-[#7cc0ff] hover:underline"
            >
              Journal
            </button>
          </div>
          {s.recentActivities.length === 0 ? (
            <p className="rounded-xl border border-dashed border-white/15 bg-[#050510]/50 p-4 text-xs text-slate-400">
              Aucune activité administrative enregistrée.
            </p>
          ) : (
            <div className="space-y-2">
              {s.recentActivities.slice(0, 5).map((log) => (
                <div
                  key={log.id}
                  className="rounded-xl border border-white/10 bg-[#050510]/60 px-3 py-2 text-xs"
                >
                  <div className="flex items-center justify-between gap-2">
                    <span className="truncate font-semibold text-[#d98aff]">{log.action}</span>
                    <span className="shrink-0 font-['JetBrains_Mono'] text-[10px] text-slate-500">
                      {formatDateTime(log.at)}
                    </span>
                  </div>
                  <p className="mt-0.5 truncate text-slate-300">
                    {log.actorName} · {log.target}
                  </p>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
