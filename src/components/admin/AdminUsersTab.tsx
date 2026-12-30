import { useState } from 'react';
import {
  Ban,
  CheckCircle2,
  KeyRound,
  Plus,
  Search,
  Shield,
  UserCheck,
  Users,
  X,
} from 'lucide-react';
import type { AdminAccountView, CustomerAccountView, VipTierId } from '../../types';
import { adminFetch, formatDateTime, formatMoneyUsd, formatShortDate } from '../../utils/adminApi';
import { ADMIN_ROLE_LABELS } from '../../utils/adminRbac';
import type { AdminRole } from '../../utils/adminRbac';
import { ConfirmDialog } from './AdminUiPrimitives';

interface AdminUsersTabProps {
  token: string;
  currentAdminId: string;
  customers: CustomerAccountView[];
  admins: AdminAccountView[];
  canManageUsers: boolean;
  canManageAdmins: boolean;
  onRefresh: () => Promise<void>;
  onToast: (kind: 'success' | 'error' | 'info', text: string) => void;
}

const ALL_ROLES: AdminRole[] = [
  'SUPER_ADMIN',
  'ADMIN',
  'PRODUCT_MANAGER',
  'ORDER_MANAGER',
  'MODERATOR',
  'SUPPORT',
];

const VIP_TIERS: VipTierId[] = ['SILVER', 'GOLD', 'INFINITY'];

export function AdminUsersTab({
  token,
  currentAdminId,
  customers,
  admins,
  canManageUsers,
  canManageAdmins,
  onRefresh,
  onToast,
}: AdminUsersTabProps) {
  const [search, setSearch] = useState('');
  const [addAdminOpen, setAddAdminOpen] = useState(false);
  const [newName, setNewName] = useState('');
  const [newEmail, setNewEmail] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [newRole, setNewRole] = useState<AdminRole>('MODERATOR');
  const [busy, setBusy] = useState(false);
  const [confirmAction, setConfirmAction] = useState<{
    title: string;
    description: string;
    confirmLabel: string;
    danger?: boolean;
    run: () => Promise<void>;
  } | null>(null);

  const filteredCustomers = customers.filter((c) => {
    const q = search.trim().toLowerCase();
    return (
      !q ||
      c.name.toLowerCase().includes(q) ||
      c.email.toLowerCase().includes(q) ||
      c.country.toLowerCase().includes(q)
    );
  });

  const handleUpdateCustomer = async (
    id: string,
    patch: { active?: boolean; vipTier?: VipTierId }
  ) => {
    try {
      await adminFetch(`/api/admin/customers/${id}`, token, {
        method: 'PUT',
        body: JSON.stringify(patch),
      });
      await onRefresh();
      onToast('success', 'Compte client mis à jour.');
    } catch (err) {
      onToast('error', err instanceof Error ? err.message : 'Action impossible.');
    }
  };

  const handleCreateAdmin = async (e: React.FormEvent) => {
    e.preventDefault();
    if (newPassword.length < 8) {
      onToast('error', 'Le mot de passe doit contenir au moins 8 caractères.');
      return;
    }
    setBusy(true);
    try {
      await adminFetch('/api/admin/admins', token, {
        method: 'POST',
        body: JSON.stringify({
          name: newName.trim(),
          email: newEmail.trim(),
          password: newPassword,
          role: newRole,
        }),
      });
      setNewName('');
      setNewEmail('');
      setNewPassword('');
      setNewRole('MODERATOR');
      setAddAdminOpen(false);
      await onRefresh();
      onToast('success', 'Administrateur créé avec mot de passe chiffré.');
    } catch (err) {
      onToast('error', err instanceof Error ? err.message : 'Erreur création administrateur.');
    } finally {
      setBusy(false);
    }
  };

  const handleUpdateAdmin = async (
    target: AdminAccountView,
    patch: { role?: AdminRole; active?: boolean }
  ) => {
    setBusy(true);
    try {
      await adminFetch(`/api/admin/admins/${target.id}`, token, {
        method: 'PUT',
        body: JSON.stringify(patch),
      });
      await onRefresh();
      onToast('success', `Compte administrateur ${target.email} mis à jour.`);
    } catch (err) {
      onToast('error', err instanceof Error ? err.message : 'Modification refusée.');
    } finally {
      setBusy(false);
      setConfirmAction(null);
    }
  };

  const handleRevokeSessions = async (target: AdminAccountView) => {
    setBusy(true);
    try {
      await adminFetch(`/api/admin/admins/${target.id}/revoke`, token, { method: 'POST' });
      onToast('info', `Sessions actives de ${target.email} révoquées.`);
    } catch (err) {
      onToast('error', err instanceof Error ? err.message : 'Impossible de révoquer.');
    } finally {
      setBusy(false);
      setConfirmAction(null);
    }
  };

  return (
    <div className="space-y-6">
      {/* Customers Section */}
      <section className="rounded-2xl border border-white/10 bg-[#0a0c20]/90 p-5">
        <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-2.5">
            <Users className="h-5 w-5 text-[#007BFF]" />
            <div>
              <h2 className="font-['Orbitron'] text-sm font-bold text-white">
                Clients inscrits ({customers.length})
              </h2>
              <p className="text-xs text-slate-400">
                Aucun mot de passe n’est jamais exposé. Les données proviennent de la base réelle.
              </p>
            </div>
          </div>
          <div className="relative min-w-[210px] flex-1 max-w-xs">
            <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Rechercher un client…"
              className="w-full rounded-xl border border-white/15 bg-[#050510] py-2 pl-9 pr-3 text-xs text-white focus:border-[#007BFF] focus:outline-none"
            />
          </div>
        </div>

        {filteredCustomers.length === 0 ? (
          <div className="rounded-xl border border-dashed border-white/15 bg-[#050510]/55 p-8 text-center text-xs text-slate-400">
            Aucun compte client enregistré pour le moment.
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead className="border-b border-white/10 text-[11px] uppercase tracking-wider text-slate-400">
                <tr>
                  <th className="py-2.5 pr-3">Client</th>
                  <th className="py-2.5 pr-3">Pays</th>
                  <th className="py-2.5 pr-3">Commandes</th>
                  <th className="py-2.5 pr-3">Niveau VIP</th>
                  <th className="py-2.5 pr-3">Statut</th>
                  {canManageUsers && <th className="py-2.5 text-right">Actions</th>}
                </tr>
              </thead>
              <tbody className="divide-y divide-white/5">
                {filteredCustomers.map((c) => (
                  <tr key={c.id} className="hover:bg-white/[0.02]">
                    <td className="py-3 pr-3">
                      <p className="font-medium text-white">{c.name}</p>
                      <p className="text-[11px] text-slate-400">{c.email}</p>
                      <p className="text-[10px] text-slate-500">Inscrit le {formatShortDate(c.memberSince)}</p>
                    </td>
                    <td className="py-3 pr-3 text-slate-300">{c.country}</td>
                    <td className="py-3 pr-3">
                      <p className="text-white">{c.ordersCount} cmd.</p>
                      <p className="text-[11px] text-[#FFD700]">{formatMoneyUsd(c.totalSpentUsd)}</p>
                    </td>
                    <td className="py-3 pr-3">
                      {canManageUsers ? (
                        <select
                          value={c.vipTier}
                          onChange={(e) =>
                            handleUpdateCustomer(c.id, { vipTier: e.target.value as VipTierId })
                          }
                          className="rounded-lg border border-[#FFD700]/35 bg-[#050510] px-2 py-1 font-['Orbitron'] text-[10px] text-[#FFD700]"
                        >
                          {VIP_TIERS.map((t) => (
                            <option key={t} value={t}>
                              {t}
                            </option>
                          ))}
                        </select>
                      ) : (
                        <span className="font-['Orbitron'] text-[10px] text-[#FFD700]">{c.vipTier}</span>
                      )}
                    </td>
                    <td className="py-3 pr-3">
                      <span
                        className={`inline-flex items-center gap-1 rounded-full px-2.5 py-0.5 text-[10px] font-medium ${
                          c.active
                            ? 'bg-emerald-500/15 text-emerald-300'
                            : 'bg-red-500/15 text-red-300'
                        }`}
                      >
                        {c.active ? 'Actif' : 'Désactivé'}
                      </span>
                    </td>
                    {canManageUsers && (
                      <td className="py-3 text-right">
                        <button
                          type="button"
                          onClick={() =>
                            setConfirmAction({
                              title: c.active ? 'Désactiver ce compte client ?' : 'Réactiver ce compte ?',
                              description: c.active
                                ? `Les sessions de ${c.email} seront immédiatement révoquées.`
                                : `${c.email} pourra à nouveau se connecter.`,
                              confirmLabel: c.active ? 'Désactiver' : 'Réactiver',
                              danger: c.active,
                              run: async () => {
                                await handleUpdateCustomer(c.id, { active: !c.active });
                                setConfirmAction(null);
                              },
                            })
                          }
                          className={`rounded-lg border px-2.5 py-1 text-[11px] font-medium ${
                            c.active
                              ? 'border-red-500/35 text-red-300 hover:bg-red-500/15'
                              : 'border-emerald-500/35 text-emerald-300 hover:bg-emerald-500/15'
                          }`}
                        >
                          {c.active ? 'Désactiver' : 'Réactiver'}
                        </button>
                      </td>
                    )}
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </section>

      {/* Administrators RBAC Section */}
      {canManageAdmins && (
        <section className="rounded-2xl border border-[#A100FF]/35 bg-[#0a0c20]/90 p-5 shadow-[0_0_28px_rgba(161,0,255,0.1)]">
          <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
            <div className="flex items-center gap-2.5">
              <Shield className="h-5 w-5 text-[#A100FF]" />
              <div>
                <h2 className="font-['Orbitron'] text-sm font-bold text-white">
                  Équipe d’administration & rôles ({admins.length})
                </h2>
                <p className="text-xs text-slate-400">
                  Contrôle d’accès granulaire — 6 rôles officiels avec révocation immédiate des sessions.
                </p>
              </div>
            </div>
            <button
              type="button"
              onClick={() => setAddAdminOpen(true)}
              className="inline-flex items-center gap-1.5 rounded-xl bg-gradient-to-r from-[#A100FF] to-[#007BFF] px-4 py-2 text-xs font-semibold text-white shadow-[0_0_18px_rgba(161,0,255,0.35)]"
            >
              <Plus className="h-4 w-4" />
              Ajouter un administrateur
            </button>
          </div>

          <div className="space-y-3">
            {admins.map((a) => {
              const isSelf = a.id === currentAdminId;
              return (
                <div
                  key={a.id}
                  className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-white/10 bg-[#050510]/70 p-4"
                >
                  <div className="min-w-0">
                    <div className="flex flex-wrap items-center gap-2">
                      <p className="font-semibold text-white">{a.name}</p>
                      {isSelf && (
                        <span className="rounded bg-[#FFD700]/20 px-2 py-0.5 text-[10px] font-semibold text-[#FFD700]">
                          Vous
                        </span>
                      )}
                      <span
                        className={`rounded-full px-2 py-0.5 text-[10px] font-medium ${
                          a.active
                            ? 'bg-emerald-500/15 text-emerald-300'
                            : 'bg-red-500/15 text-red-300'
                        }`}
                      >
                        {a.active ? 'Actif' : 'Désactivé'}
                      </span>
                    </div>
                    <p className="text-xs text-slate-400">{a.email}</p>
                    <p className="mt-0.5 text-[10px] text-slate-500">
                      Dernière connexion : {a.lastLoginAt ? formatDateTime(a.lastLoginAt) : 'Jamais'}
                    </p>
                  </div>

                  <div className="flex flex-wrap items-center gap-2">
                    <select
                      value={a.role}
                      disabled={isSelf}
                      onChange={(e) =>
                        setConfirmAction({
                          title: 'Modifier le rôle administrateur ?',
                          description: `Les permissions et sessions actives de ${a.email} seront immédiatement mises à jour.`,
                          confirmLabel: 'Appliquer le rôle',
                          danger: false,
                          run: () => handleUpdateAdmin(a, { role: e.target.value as AdminRole }),
                        })
                      }
                      className="rounded-xl border border-[#A100FF]/40 bg-[#0a0c20] px-3 py-1.5 text-xs text-white disabled:opacity-60"
                    >
                      {ALL_ROLES.map((r) => (
                        <option key={r} value={r}>
                          {ADMIN_ROLE_LABELS[r]}
                        </option>
                      ))}
                    </select>

                    <button
                      type="button"
                      onClick={() =>
                        setConfirmAction({
                          title: 'Révoquer les sessions actives ?',
                          description: `Toutes les connexions ouvertes de ${a.email} seront immédiatement fermées.`,
                          confirmLabel: 'Révoquer',
                          danger: true,
                          run: () => handleRevokeSessions(a),
                        })
                      }
                      className="inline-flex items-center gap-1 rounded-xl border border-[#FFD700]/40 bg-[#FFD700]/10 px-3 py-1.5 text-xs font-medium text-[#FFD700] hover:bg-[#FFD700]/20"
                    >
                      <KeyRound className="h-3.5 w-3.5" />
                      Révoquer
                    </button>

                    {!isSelf && (
                      <button
                        type="button"
                        onClick={() =>
                          setConfirmAction({
                            title: a.active ? 'Désactiver cet administrateur ?' : 'Réactiver cet administrateur ?',
                            description: a.active
                              ? `${a.email} perdra immédiatement tout accès au panneau d’administration.`
                              : `${a.email} pourra se reconnecter avec son rôle actuel.`,
                            confirmLabel: a.active ? 'Désactiver' : 'Réactiver',
                            danger: a.active,
                            run: () => handleUpdateAdmin(a, { active: !a.active }),
                          })
                        }
                        className={`inline-flex items-center gap-1 rounded-xl border px-3 py-1.5 text-xs font-medium ${
                          a.active
                            ? 'border-red-500/35 bg-red-500/10 text-red-300 hover:bg-red-500/20'
                            : 'border-emerald-500/35 bg-emerald-500/10 text-emerald-300 hover:bg-emerald-500/20'
                        }`}
                      >
                        {a.active ? <Ban className="h-3.5 w-3.5" /> : <UserCheck className="h-3.5 w-3.5" />}
                        {a.active ? 'Désactiver' : 'Activer'}
                      </button>
                    )}
                  </div>
                </div>
              );
            })}
          </div>
        </section>
      )}

      {/* Add Admin Modal */}
      {addAdminOpen && (
        <div
          className="fixed inset-0 z-[110] flex items-center justify-center bg-[#050510]/85 p-4 backdrop-blur-md"
          role="dialog"
          aria-modal="true"
        >
          <form
            onSubmit={handleCreateAdmin}
            className="w-full max-w-md rounded-2xl border border-[#A100FF]/45 bg-[#0a0c20] p-6 shadow-[0_0_50px_rgba(161,0,255,0.28)]"
          >
            <div className="mb-4 flex items-center justify-between">
              <h3 className="font-['Orbitron'] text-sm font-bold text-white">
                Nouvel administrateur
              </h3>
              <button
                type="button"
                onClick={() => setAddAdminOpen(false)}
                className="rounded-lg p-1 text-slate-400 hover:text-white"
              >
                <X className="h-4 w-4" />
              </button>
            </div>
            <div className="space-y-3 text-xs">
              <label className="block">
                <span className="text-slate-300">Nom complet *</span>
                <input
                  required
                  type="text"
                  value={newName}
                  onChange={(e) => setNewName(e.target.value)}
                  className="mt-1 w-full rounded-xl border border-white/15 bg-[#050510] px-3 py-2 text-white focus:border-[#A100FF] focus:outline-none"
                />
              </label>
              <label className="block">
                <span className="text-slate-300">E-mail professionnel *</span>
                <input
                  required
                  type="email"
                  value={newEmail}
                  onChange={(e) => setNewEmail(e.target.value)}
                  className="mt-1 w-full rounded-xl border border-white/15 bg-[#050510] px-3 py-2 text-white focus:border-[#A100FF] focus:outline-none"
                />
              </label>
              <label className="block">
                <span className="text-slate-300">Mot de passe initial (min. 8 car.) *</span>
                <input
                  required
                  type="password"
                  minLength={8}
                  value={newPassword}
                  onChange={(e) => setNewPassword(e.target.value)}
                  className="mt-1 w-full rounded-xl border border-white/15 bg-[#050510] px-3 py-2 text-white focus:border-[#A100FF] focus:outline-none"
                />
              </label>
              <label className="block">
                <span className="text-slate-300">Rôle & permissions *</span>
                <select
                  value={newRole}
                  onChange={(e) => setNewRole(e.target.value as AdminRole)}
                  className="mt-1 w-full rounded-xl border border-white/15 bg-[#050510] px-3 py-2 text-white focus:border-[#A100FF] focus:outline-none"
                >
                  {ALL_ROLES.map((r) => (
                    <option key={r} value={r}>
                      {ADMIN_ROLE_LABELS[r]}
                    </option>
                  ))}
                </select>
              </label>
              <p className="flex items-start gap-2 rounded-xl border border-emerald-500/25 bg-emerald-500/10 p-2.5 text-[11px] text-emerald-200">
                <CheckCircle2 className="mt-0.5 h-3.5 w-3.5 shrink-0" />
                Le mot de passe est chiffré côté serveur et n’est jamais stocké ni affiché en clair.
              </p>
            </div>
            <div className="mt-5 flex justify-end gap-2">
              <button
                type="button"
                onClick={() => setAddAdminOpen(false)}
                className="rounded-xl border border-white/15 px-4 py-2 text-xs text-slate-300"
              >
                Annuler
              </button>
              <button
                type="submit"
                disabled={busy}
                className="rounded-xl bg-gradient-to-r from-[#A100FF] to-[#007BFF] px-4 py-2 text-xs font-semibold text-white disabled:opacity-50"
              >
                {busy ? 'Création…' : 'Créer le compte'}
              </button>
            </div>
          </form>
        </div>
      )}

      <ConfirmDialog
        open={Boolean(confirmAction)}
        title={confirmAction?.title || ''}
        description={confirmAction?.description || ''}
        confirmLabel={confirmAction?.confirmLabel || 'Confirmer'}
        danger={confirmAction?.danger ?? true}
        busy={busy}
        onCancel={() => setConfirmAction(null)}
        onConfirm={() => {
          confirmAction?.run();
        }}
      />
    </div>
  );
}
