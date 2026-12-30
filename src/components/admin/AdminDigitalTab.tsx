import { useRef, useState } from 'react';
import {
  Crown,
  Download,
  FileUp,
  Pencil,
  Plus,
  Save,
  Trash2,
  X,
} from 'lucide-react';
import type {
  CustomerAccountView,
  DigitalCategory,
  DigitalProduct,
  OrderRecord,
  VipTierRecord,
} from '../../types';
import {
  adminDownloadFile,
  adminFetch,
  fileToBase64,
  formatMoneyUsd,
} from '../../utils/adminApi';
import { ConfirmDialog } from './AdminUiPrimitives';

interface AdminPremiumTabProps {
  token: string;
  tiers: VipTierRecord[];
  members: CustomerAccountView[];
  canManage: boolean;
  onRefresh: () => Promise<void>;
  onToast: (kind: 'success' | 'error' | 'info', text: string) => void;
}

export function AdminPremiumTab({
  token,
  tiers,
  members,
  canManage,
  onRefresh,
  onToast,
}: AdminPremiumTabProps) {
  const [editing, setEditing] = useState<Record<string, VipTierRecord>>({});
  const [savingId, setSavingId] = useState<string | null>(null);

  const getDraft = (t: VipTierRecord): VipTierRecord => editing[t.id] ?? t;

  const updateTier = (tier: VipTierRecord, patch: Partial<VipTierRecord>) => {
    setEditing((prev) => ({
      ...prev,
      [tier.id]: { ...getDraft(tier), ...patch },
    }));
  };

  const saveTier = async (tier: VipTierRecord) => {
    const data = getDraft(tier);
    setSavingId(tier.id);
    try {
      await adminFetch(`/api/admin/premium/${tier.id}`, token, {
        method: 'PUT',
        body: JSON.stringify({
          discountPercent: data.discountPercent,
          monthlyFeeUsd: data.monthlyFeeUsd,
          tagline: data.tagline,
          exclusiveNote: data.exclusiveNote,
          perks: data.perks,
        }),
      });
      await onRefresh();
      setEditing((prev) => {
        const next = { ...prev };
        delete next[tier.id];
        return next;
      });
      onToast('success', `Niveau ${tier.id} mis à jour en direct.`);
    } catch (err) {
      onToast('error', err instanceof Error ? err.message : 'Erreur de mise à jour.');
    } finally {
      setSavingId(null);
    }
  };

  return (
    <div className="space-y-6">
      <div className="grid gap-5 lg:grid-cols-3">
        {tiers.map((tier) => {
          const d = getDraft(tier);
          const count = members.filter((m) => m.vipTier === tier.id).length;
          const border =
            tier.id === 'INFINITY'
              ? 'border-[#A100FF]/55 shadow-[0_0_28px_rgba(161,0,255,0.16)]'
              : tier.id === 'GOLD'
              ? 'border-[#FFD700]/55 shadow-[0_0_28px_rgba(255,215,0,0.12)]'
              : 'border-[#007BFF]/45';
          return (
            <div key={tier.id} className={`rounded-2xl border bg-[#0a0c20]/90 p-5 ${border}`}>
              <div className="mb-4 flex items-center justify-between">
                <div className="flex items-center gap-2">
                  <Crown className="h-5 w-5 text-[#FFD700]" />
                  <h3 className="font-['Orbitron'] text-sm font-bold text-white">{tier.id}</h3>
                </div>
                <span className="rounded-full border border-white/15 bg-[#050510] px-2.5 py-0.5 text-[11px] text-slate-300">
                  {count} membre(s)
                </span>
              </div>

              <div className="space-y-3 text-xs">
                <div className="grid grid-cols-2 gap-2.5">
                  <label className="block">
                    <span className="text-slate-400">Remise (%)</span>
                    <input
                      type="number"
                      min={0}
                      max={80}
                      disabled={!canManage}
                      value={d.discountPercent}
                      onChange={(e) =>
                        updateTier(tier, { discountPercent: Number(e.target.value) })
                      }
                      className="mt-1 w-full rounded-xl border border-white/15 bg-[#050510] px-3 py-1.5 text-white"
                    />
                  </label>
                  <label className="block">
                    <span className="text-slate-400">Tarif / mois ($)</span>
                    <input
                      type="number"
                      min={0}
                      disabled={!canManage}
                      value={d.monthlyFeeUsd}
                      onChange={(e) =>
                        updateTier(tier, { monthlyFeeUsd: Number(e.target.value) })
                      }
                      className="mt-1 w-full rounded-xl border border-white/15 bg-[#050510] px-3 py-1.5 text-white"
                    />
                  </label>
                </div>

                <label className="block">
                  <span className="text-slate-400">Slogan</span>
                  <input
                    type="text"
                    disabled={!canManage}
                    value={d.tagline}
                    onChange={(e) => updateTier(tier, { tagline: e.target.value })}
                    className="mt-1 w-full rounded-xl border border-white/15 bg-[#050510] px-3 py-1.5 text-white"
                  />
                </label>

                <label className="block">
                  <span className="text-slate-400">Avantages (1 par ligne)</span>
                  <textarea
                    rows={4}
                    disabled={!canManage}
                    value={d.perks.join('\n')}
                    onChange={(e) =>
                      updateTier(tier, {
                        perks: e.target.value.split('\n'),
                      })
                    }
                    className="mt-1 w-full rounded-xl border border-white/15 bg-[#050510] px-3 py-1.5 text-white"
                  />
                </label>

                <label className="block">
                  <span className="text-slate-400">Note exclusive / promo privée</span>
                  <input
                    type="text"
                    disabled={!canManage}
                    value={d.exclusiveNote || ''}
                    onChange={(e) => updateTier(tier, { exclusiveNote: e.target.value })}
                    placeholder="Ex: Accès anticipé drop limité"
                    className="mt-1 w-full rounded-xl border border-white/15 bg-[#050510] px-3 py-1.5 text-white"
                  />
                </label>

                {canManage && (
                  <button
                    type="button"
                    disabled={savingId === tier.id}
                    onClick={() => saveTier(tier)}
                    className="mt-2 inline-flex w-full items-center justify-center gap-1.5 rounded-xl bg-gradient-to-r from-[#A100FF] to-[#007BFF] py-2 text-xs font-semibold text-white disabled:opacity-50"
                  >
                    <Save className="h-3.5 w-3.5" />
                    {savingId === tier.id ? 'Enregistrement…' : `Enregistrer ${tier.id}`}
                  </button>
                )}
              </div>
            </div>
          );
        })}
      </div>

      <div className="rounded-2xl border border-white/10 bg-[#0a0c20]/90 p-5">
        <h3 className="font-['Orbitron'] text-xs font-semibold uppercase tracking-wider text-white">
          Répertoire des membres VIP ({members.length})
        </h3>
        {members.length === 0 ? (
          <p className="mt-3 text-xs text-slate-400">
            Aucun membre inscrit pour le moment. Les membres apparaîtront dès leur inscription sur le site public.
          </p>
        ) : (
          <div className="mt-3 grid gap-2.5 sm:grid-cols-2 lg:grid-cols-3">
            {members.map((m) => (
              <div
                key={m.id}
                className="flex items-center justify-between rounded-xl border border-white/10 bg-[#050510]/65 px-3.5 py-2.5 text-xs"
              >
                <div className="min-w-0">
                  <p className="truncate font-medium text-white">{m.name}</p>
                  <p className="truncate text-[11px] text-slate-400">{m.rewardPoints} pts</p>
                </div>
                <span className="rounded border border-[#FFD700]/40 bg-[#FFD700]/10 px-2 py-0.5 font-['Orbitron'] text-[10px] text-[#FFD700]">
                  {m.vipTier}
                </span>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}

interface AdminDigitalTabProps {
  token: string;
  items: DigitalProduct[];
  orders: OrderRecord[];
  canManage: boolean;
  onRefresh: () => Promise<void>;
  onToast: (kind: 'success' | 'error' | 'info', text: string) => void;
}

const DIG_CATS: Array<{ id: DigitalCategory; label: string }> = [
  { id: 'ebooks', label: 'E-books' },
  { id: 'guides', label: 'Guides' },
  { id: 'templates', label: 'Templates' },
  { id: 'wallpapers', label: 'Fonds d’écran' },
  { id: 'designs', label: 'Designs' },
];

export function AdminDigitalTab({
  token,
  items,
  orders,
  canManage,
  onRefresh,
  onToast,
}: AdminDigitalTabProps) {
  const [modalOpen, setModalOpen] = useState(false);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [title, setTitle] = useState('');
  const [category, setCategory] = useState<DigitalCategory>('templates');
  const [priceUsd, setPriceUsd] = useState('19');
  const [format, setFormat] = useState('PDF');
  const [fileSize, setFileSize] = useState('');
  const [license, setLicense] = useState('Usage personnel');
  const [description, setDescription] = useState('');
  const [accent, setAccent] = useState<'violet' | 'blue' | 'gold'>('violet');
  const [fileId, setFileId] = useState<string | undefined>(undefined);
  const [fileName, setFileName] = useState<string | undefined>(undefined);
  const [published, setPublished] = useState(true);
  const [uploading, setUploading] = useState(false);
  const [saving, setSaving] = useState(false);
  const [deleteTarget, setDeleteTarget] = useState<DigitalProduct | null>(null);
  const fileRef = useRef<HTMLInputElement | null>(null);

  const digitalOrders = orders.filter((o) => o.items.some((i) => i.type === 'digital'));

  const openCreate = () => {
    setEditingId(null);
    setTitle('');
    setCategory('templates');
    setPriceUsd('19');
    setFormat('PDF');
    setFileSize('');
    setLicense('Usage personnel');
    setDescription('');
    setAccent('violet');
    setFileId(undefined);
    setFileName(undefined);
    setPublished(true);
    setModalOpen(true);
  };

  const openEdit = (d: DigitalProduct) => {
    setEditingId(d.id);
    setTitle(d.title);
    setCategory(d.category);
    setPriceUsd(String(d.priceUsd));
    setFormat(d.format);
    setFileSize(d.fileSize);
    setLicense(d.license);
    setDescription(d.description);
    setAccent(d.accent);
    setFileId(d.fileId);
    setFileName(d.fileName);
    setPublished(d.published !== false);
    setModalOpen(true);
  };

  const handleUploadFile = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const f = e.target.files?.[0];
    e.target.value = '';
    if (!f) return;
    setUploading(true);
    try {
      const dataBase64 = await fileToBase64(f);
      const res = await adminFetch<{
        file: { id: string; originalName: string; sizeBytes: number };
      }>('/api/admin/upload-digital', token, {
        method: 'POST',
        body: JSON.stringify({
          dataBase64,
          fileName: f.name,
          mimeType: f.type || 'application/octet-stream',
        }),
      });
      setFileId(res.file.id);
      setFileName(res.file.originalName);
      setFileSize(`${Math.max(1, Math.round(res.file.sizeBytes / 1024))} Ko`);
      onToast('success', `Fichier « ${res.file.originalName} » téléversé en zone sécurisée.`);
    } catch (err) {
      onToast('error', err instanceof Error ? err.message : 'Erreur d’upload du fichier.');
    } finally {
      setUploading(false);
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    try {
      const payload = {
        title: title.trim(),
        category,
        priceUsd: Number(priceUsd),
        format: format.trim(),
        fileSize: fileSize.trim() || '—',
        license: license.trim(),
        description: description.trim(),
        accent,
        fileId,
        fileName,
        published,
      };
      if (editingId) {
        await adminFetch(`/api/admin/digital/${editingId}`, token, {
          method: 'PUT',
          body: JSON.stringify(payload),
        });
        onToast('success', 'Produit numérique mis à jour.');
      } else {
        await adminFetch('/api/admin/digital', token, {
          method: 'POST',
          body: JSON.stringify(payload),
        });
        onToast('success', 'Produit numérique ajouté.');
      }
      setModalOpen(false);
      await onRefresh();
    } catch (err) {
      onToast('error', err instanceof Error ? err.message : 'Erreur de sauvegarde.');
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async () => {
    if (!deleteTarget) return;
    setSaving(true);
    try {
      await adminFetch(`/api/admin/digital/${deleteTarget.id}`, token, { method: 'DELETE' });
      setDeleteTarget(null);
      await onRefresh();
      onToast('success', 'Produit numérique supprimé.');
    } catch (err) {
      onToast('error', err instanceof Error ? err.message : 'Suppression impossible.');
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-white/10 bg-[#0a0c20]/90 p-4">
        <div>
          <h2 className="font-['Orbitron'] text-sm font-bold text-white">
            Digital Store & livraison sécurisée ({items.length})
          </h2>
          <p className="text-xs text-slate-400">
            Les fichiers ne sont accessibles qu’après paiement confirmé (ou par l’administration).
          </p>
        </div>
        {canManage && (
          <button
            type="button"
            onClick={openCreate}
            className="inline-flex items-center gap-1.5 rounded-xl bg-gradient-to-r from-[#A100FF] to-[#007BFF] px-4 py-2 text-xs font-semibold text-white"
          >
            <Plus className="h-4 w-4" />
            Ajouter un produit numérique
          </button>
        )}
      </div>

      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
        {items.map((d) => (
          <div
            key={d.id}
            className="flex flex-col rounded-2xl border border-white/10 bg-[#0a0c20]/90 p-5"
          >
            <div className="flex items-start justify-between gap-2">
              <span className="rounded bg-[#007BFF]/15 px-2 py-0.5 text-[10px] uppercase text-[#7cc0ff]">
                {d.category} · {d.format}
              </span>
              <span className="font-['Orbitron'] text-xs font-bold text-[#FFD700]">
                {formatMoneyUsd(d.priceUsd)}
              </span>
            </div>
            <h3 className="mt-3 text-sm font-semibold text-white">{d.title}</h3>
            <p className="mt-1 line-clamp-2 flex-1 text-xs text-slate-400">{d.description}</p>
            <div className="mt-3 rounded-lg bg-[#050510]/70 px-3 py-2 text-[11px] text-slate-300">
              {d.fileId ? (
                <span>Fichier : {d.fileName || 'Attaché'} ({d.fileSize})</span>
              ) : (
                <span className="text-amber-300">Aucun fichier téléversé</span>
              )}
            </div>
            <div className="mt-4 flex flex-wrap gap-2">
              {d.fileId && (
                <button
                  type="button"
                  onClick={() =>
                    adminDownloadFile(
                      `/api/digital/download/${d.id}`,
                      token,
                      d.fileName || `${d.id}.bin`
                    ).catch((err) => onToast('error', err.message))
                  }
                  className="inline-flex items-center gap-1 rounded-lg border border-emerald-500/40 bg-emerald-500/10 px-2.5 py-1.5 text-xs text-emerald-200 hover:bg-emerald-500/20"
                >
                  <Download className="h-3.5 w-3.5" />
                  Tester
                </button>
              )}
              {canManage && (
                <>
                  <button
                    type="button"
                    onClick={() => openEdit(d)}
                    className="flex-1 inline-flex items-center justify-center gap-1 rounded-lg border border-[#007BFF]/45 bg-[#007BFF]/15 py-1.5 text-xs text-sky-200"
                  >
                    <Pencil className="h-3.5 w-3.5" />
                    Modifier
                  </button>
                  <button
                    type="button"
                    onClick={() => setDeleteTarget(d)}
                    className="inline-flex items-center justify-center rounded-lg border border-red-500/35 bg-red-500/10 px-2.5 py-1.5 text-xs text-red-300"
                  >
                    <Trash2 className="h-3.5 w-3.5" />
                  </button>
                </>
              )}
            </div>
          </div>
        ))}
      </div>

      {/* Digital Orders */}
      <div className="rounded-2xl border border-white/10 bg-[#0a0c20]/90 p-5">
        <h3 className="font-['Orbitron'] text-xs font-semibold uppercase tracking-wider text-white">
          Commandes numériques ({digitalOrders.length})
        </h3>
        {digitalOrders.length === 0 ? (
          <p className="mt-2 text-xs text-slate-400">Aucune commande numérique pour le moment.</p>
        ) : (
          <div className="mt-3 space-y-2 text-xs">
            {digitalOrders.map((o) => (
              <div
                key={o.id}
                className="flex items-center justify-between rounded-xl border border-white/10 bg-[#050510]/65 px-3 py-2"
              >
                <span className="font-['JetBrains_Mono'] text-white">
                  {o.id} · {o.email}
                </span>
                <span className="text-[#FFD700]">{o.paymentStatus === 'confirmed' ? 'Livraison débloquée' : 'En attente paiement'}</span>
              </div>
            ))}
          </div>
        )}
      </div>

      {modalOpen && (
        <div
          className="fixed inset-0 z-[110] flex items-center justify-center bg-[#050510]/85 p-4 backdrop-blur-md"
          role="dialog"
          aria-modal="true"
        >
          <form
            onSubmit={handleSubmit}
            className="max-h-[90vh] w-full max-w-lg overflow-y-auto rounded-2xl border border-[#A100FF]/45 bg-[#0a0c20] p-6"
          >
            <div className="mb-4 flex items-center justify-between">
              <h3 className="font-['Orbitron'] text-sm font-bold text-white">
                {editingId ? 'Modifier le produit numérique' : 'Nouveau produit numérique'}
              </h3>
              <button
                type="button"
                onClick={() => setModalOpen(false)}
                className="rounded-lg p-1 text-slate-400 hover:text-white"
              >
                <X className="h-4 w-4" />
              </button>
            </div>
            <input ref={fileRef} type="file" className="hidden" onChange={handleUploadFile} />
            <div className="space-y-3 text-xs">
              <label className="block">
                <span className="text-slate-300">Titre *</span>
                <input
                  required
                  type="text"
                  value={title}
                  onChange={(e) => setTitle(e.target.value)}
                  className="mt-1 w-full rounded-xl border border-white/15 bg-[#050510] px-3 py-2 text-white"
                />
              </label>
              <div className="grid grid-cols-2 gap-3">
                <label className="block">
                  <span className="text-slate-300">Catégorie</span>
                  <select
                    value={category}
                    onChange={(e) => setCategory(e.target.value as DigitalCategory)}
                    className="mt-1 w-full rounded-xl border border-white/15 bg-[#050510] px-3 py-2 text-white"
                  >
                    {DIG_CATS.map((c) => (
                      <option key={c.id} value={c.id}>
                        {c.label}
                      </option>
                    ))}
                  </select>
                </label>
                <label className="block">
                  <span className="text-slate-300">Prix (USD) *</span>
                  <input
                    required
                    type="number"
                    step="0.01"
                    min="0.01"
                    value={priceUsd}
                    onChange={(e) => setPriceUsd(e.target.value)}
                    className="mt-1 w-full rounded-xl border border-white/15 bg-[#050510] px-3 py-2 text-white"
                  />
                </label>
              </div>
              <div className="grid grid-cols-2 gap-3">
                <label className="block">
                  <span className="text-slate-300">Format</span>
                  <input
                    type="text"
                    value={format}
                    onChange={(e) => setFormat(e.target.value)}
                    className="mt-1 w-full rounded-xl border border-white/15 bg-[#050510] px-3 py-2 text-white"
                  />
                </label>
                <label className="block">
                  <span className="text-slate-300">Licence</span>
                  <input
                    type="text"
                    value={license}
                    onChange={(e) => setLicense(e.target.value)}
                    className="mt-1 w-full rounded-xl border border-white/15 bg-[#050510] px-3 py-2 text-white"
                  />
                </label>
              </div>
              <label className="block">
                <span className="text-slate-300">Description *</span>
                <textarea
                  rows={3}
                  required
                  value={description}
                  onChange={(e) => setDescription(e.target.value)}
                  className="mt-1 w-full rounded-xl border border-white/15 bg-[#050510] px-3 py-2 text-white"
                />
              </label>
              <div className="rounded-xl border border-dashed border-[#007BFF]/45 bg-[#050510]/65 p-3">
                <div className="flex items-center justify-between gap-2">
                  <span className="truncate text-slate-300">
                    {fileName ? `Fichier : ${fileName}` : 'Aucun fichier attaché'}
                  </span>
                  <button
                    type="button"
                    disabled={uploading}
                    onClick={() => fileRef.current?.click()}
                    className="inline-flex shrink-0 items-center gap-1.5 rounded-lg border border-[#007BFF]/45 bg-[#007BFF]/20 px-3 py-1.5 text-sky-100"
                  >
                    <FileUp className="h-3.5 w-3.5" />
                    {uploading ? 'Upload…' : 'Téléverser'}
                  </button>
                </div>
              </div>
              <label className="inline-flex items-center gap-2 text-slate-200">
                <input
                  type="checkbox"
                  checked={published}
                  onChange={(e) => setPublished(e.target.checked)}
                  className="accent-[#A100FF]"
                />
                Publié sur le Digital Store
              </label>
            </div>
            <div className="mt-5 flex justify-end gap-2">
              <button
                type="button"
                onClick={() => setModalOpen(false)}
                className="rounded-xl border border-white/15 px-4 py-2 text-xs text-slate-300"
              >
                Annuler
              </button>
              <button
                type="submit"
                disabled={saving || uploading}
                className="rounded-xl bg-gradient-to-r from-[#A100FF] to-[#007BFF] px-4 py-2 text-xs font-semibold text-white disabled:opacity-50"
              >
                {saving ? 'Sauvegarde…' : 'Enregistrer'}
              </button>
            </div>
          </form>
        </div>
      )}

      <ConfirmDialog
        open={Boolean(deleteTarget)}
        title="Supprimer ce produit numérique ?"
        description={deleteTarget ? `« ${deleteTarget.title} » sera supprimé du Digital Store.` : ''}
        confirmLabel="Supprimer"
        danger
        busy={saving}
        onCancel={() => setDeleteTarget(null)}
        onConfirm={handleDelete}
      />
    </div>
  );
}
