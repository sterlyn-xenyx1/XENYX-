import { useState } from 'react';
import { CreditCard, MapPin, Package, Search } from 'lucide-react';
import type { OrderRecord, OrderStatus } from '../../types';
import { ORDER_STATUSES } from '../../utils/admin';
import { adminFetch, formatDateTime, formatMoneyUsd } from '../../utils/adminApi';

interface AdminOrdersTabProps {
  token: string;
  orders: OrderRecord[];
  canManage: boolean;
  onRefresh: () => Promise<void>;
  onToast: (kind: 'success' | 'error' | 'info', text: string) => void;
}

const STATUS_BADGE: Record<OrderStatus, string> = {
  'En attente': 'border-[#FFD700]/45 bg-[#FFD700]/15 text-[#FFD700]',
  'Confirmée': 'border-[#007BFF]/45 bg-[#007BFF]/15 text-[#7cc0ff]',
  'En préparation': 'border-[#A100FF]/45 bg-[#A100FF]/15 text-[#d98aff]',
  'Expédiée': 'border-cyan-400/45 bg-cyan-500/15 text-cyan-200',
  'Livrée': 'border-emerald-400/45 bg-emerald-500/15 text-emerald-300',
  'Annulée': 'border-red-400/45 bg-red-500/15 text-red-300',
};

export function AdminOrdersTab({
  token,
  orders,
  canManage,
  onRefresh,
  onToast,
}: AdminOrdersTabProps) {
  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState<'all' | OrderStatus>('all');
  const [updatingId, setUpdatingId] = useState<string | null>(null);

  const filtered = orders.filter((o) => {
    const matchStatus = statusFilter === 'all' || o.orderStatus === statusFilter;
    const q = search.trim().toLowerCase();
    const matchSearch =
      !q ||
      o.id.toLowerCase().includes(q) ||
      o.email.toLowerCase().includes(q) ||
      (o.customerName || '').toLowerCase().includes(q);
    return matchStatus && matchSearch;
  });

  const handleStatusChange = async (orderId: string, nextStatus: OrderStatus) => {
    setUpdatingId(orderId);
    try {
      await adminFetch(`/api/admin/orders/${orderId}/status`, token, {
        method: 'PUT',
        body: JSON.stringify({ orderStatus: nextStatus }),
      });
      await onRefresh();
      onToast('success', `Commande ${orderId} passée à « ${nextStatus} ».`);
    } catch (err) {
      onToast('error', err instanceof Error ? err.message : 'Erreur de mise à jour.');
    } finally {
      setUpdatingId(null);
    }
  };

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-white/10 bg-[#0a0c20]/90 p-4">
        <div className="relative min-w-[200px] flex-1 max-w-sm">
          <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Rechercher par ID, client ou e-mail…"
            className="w-full rounded-xl border border-white/15 bg-[#050510] py-2 pl-9 pr-3 text-xs text-white placeholder:text-slate-500 focus:border-[#A100FF] focus:outline-none"
          />
        </div>
        <select
          value={statusFilter}
          onChange={(e) => setStatusFilter(e.target.value as 'all' | OrderStatus)}
          className="rounded-xl border border-white/15 bg-[#050510] px-3 py-2 text-xs text-slate-200 focus:border-[#007BFF] focus:outline-none"
        >
          <option value="all">Tous les statuts ({orders.length})</option>
          {ORDER_STATUSES.map((s) => (
            <option key={s} value={s}>
              {s}
            </option>
          ))}
        </select>
      </div>

      {filtered.length === 0 ? (
        <div className="flex flex-col items-center justify-center rounded-2xl border border-dashed border-[#A100FF]/30 bg-[#0a0c20]/70 px-6 py-12 text-center">
          <Package className="h-9 w-9 text-[#A100FF]/60" />
          <p className="mt-3 text-sm font-medium text-white">Aucune commande enregistrée</p>
          <p className="mt-1 max-w-md text-xs text-slate-400">
            Les commandes passées sur la boutique publique apparaîtront ici en temps réel avec les coordonnées client, les articles et l’adresse de livraison.
          </p>
        </div>
      ) : (
        <div className="space-y-4">
          {filtered.map((ord) => (
            <article
              key={ord.id}
              className="rounded-2xl border border-white/10 bg-[#0a0c20]/90 p-5 transition hover:border-[#A100FF]/40"
            >
              <div className="flex flex-wrap items-start justify-between gap-3 border-b border-white/10 pb-3">
                <div>
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="font-['JetBrains_Mono'] text-sm font-semibold text-white">
                      {ord.id}
                    </span>
                    <span
                      className={`rounded-full border px-2.5 py-0.5 text-[11px] font-medium ${STATUS_BADGE[ord.orderStatus]}`}
                    >
                      {ord.orderStatus}
                    </span>
                  </div>
                  <p className="mt-1 text-xs text-slate-400">
                    {formatDateTime(ord.createdAt)} · {ord.customerName || 'Client'} ({ord.email})
                  </p>
                </div>
                <div className="text-right">
                  <p className="font-['Orbitron'] text-base font-bold text-[#FFD700]">
                    {formatMoneyUsd(ord.totalUsd)}
                  </p>
                  <p className="text-[11px] text-slate-400">
                    {ord.paymentStatus === 'confirmed' ? 'Paiement confirmé' : 'Paiement en attente'}
                  </p>
                </div>
              </div>

              <div className="mt-4 grid gap-4 md:grid-cols-3">
                <div className="space-y-1.5 text-xs md:col-span-2">
                  <p className="font-semibold text-slate-300">Produits commandés</p>
                  {ord.items.map((item) => (
                    <div
                      key={`${ord.id}-${item.key}`}
                      className="flex items-center justify-between rounded-lg bg-[#050510]/70 px-3 py-2 text-slate-200"
                    >
                      <span className="truncate">
                        {item.quantity}× {item.name}
                        {item.size ? ` · ${item.size}` : ''}
                        {item.color ? ` · ${item.color}` : ''}
                      </span>
                      <span className="shrink-0 font-['JetBrains_Mono'] text-slate-400">
                        {formatMoneyUsd(item.priceUsd * item.quantity)}
                      </span>
                    </div>
                  ))}
                </div>

                <div className="space-y-3 text-xs">
                  <div className="rounded-xl border border-white/10 bg-[#050510]/60 p-3">
                    <p className="flex items-center gap-1.5 font-semibold text-slate-300">
                      <CreditCard className="h-3.5 w-3.5 text-[#007BFF]" />
                      Paiement
                    </p>
                    <p className="mt-1 uppercase text-slate-400">{ord.paymentMethod}</p>
                  </div>
                  {ord.address && (
                    <div className="rounded-xl border border-white/10 bg-[#050510]/60 p-3">
                      <p className="flex items-center gap-1.5 font-semibold text-slate-300">
                        <MapPin className="h-3.5 w-3.5 text-[#A100FF]" />
                        Livraison
                      </p>
                      <p className="mt-1 leading-relaxed text-slate-400">
                        {ord.address.fullName} · {ord.address.phone}
                        <br />
                        {ord.address.street}, {ord.address.city}, {ord.address.country}
                      </p>
                    </div>
                  )}
                </div>
              </div>

              {canManage && (
                <div className="mt-4 flex flex-wrap items-center justify-between gap-3 border-t border-white/10 pt-3">
                  <span className="text-[11px] text-slate-400">Changer le statut :</span>
                  <div className="flex flex-wrap gap-1.5">
                    {ORDER_STATUSES.map((st) => (
                      <button
                        key={st}
                        type="button"
                        disabled={updatingId === ord.id || ord.orderStatus === st}
                        onClick={() => handleStatusChange(ord.id, st)}
                        className={`rounded-lg border px-2.5 py-1 text-[11px] font-medium transition ${
                          ord.orderStatus === st
                            ? 'border-[#FFD700] bg-[#FFD700]/20 text-[#FFD700]'
                            : 'border-white/10 bg-[#050510] text-slate-300 hover:border-[#A100FF]/60 hover:text-white'
                        } disabled:opacity-50`}
                      >
                        {st}
                      </button>
                    ))}
                  </div>
                </div>
              )}
            </article>
          ))}
        </div>
      )}
    </div>
  );
}
