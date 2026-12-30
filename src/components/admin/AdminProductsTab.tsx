import { useRef, useState } from 'react';
import {
  Eye,
  EyeOff,
  ImagePlus,
  Pencil,
  Plus,
  Search,
  Star,
  Trash2,
  X,
} from 'lucide-react';
import type { Product, ProductCategory } from '../../types';
import { parseCsvList, PRODUCT_CATEGORY_LABELS } from '../../utils/admin';
import { adminFetch, formatMoneyUsd, uploadImageAsset } from '../../utils/adminApi';
import { ConfirmDialog } from './AdminUiPrimitives';

interface AdminProductsTabProps {
  token: string;
  products: Product[];
  canManage: boolean;
  onRefresh: () => Promise<void>;
  onToast: (kind: 'success' | 'error' | 'info', text: string) => void;
}

const ALL_CATEGORIES: ProductCategory[] = [
  'clothing',
  'shoes',
  'accessories',
  'premium',
  'digital',
];

interface ProductFormState {
  id: string | null;
  name: string;
  category: ProductCategory;
  priceUsd: string;
  stock: string;
  vendorName: string;
  material: string;
  edition: string;
  description: string;
  sizesRaw: string;
  colorsRaw: string;
  gallery: string[];
  primaryIndex: number;
  featured: boolean;
  published: boolean;
}

const EMPTY_FORM: ProductFormState = {
  id: null,
  name: '',
  category: 'clothing',
  priceUsd: '',
  stock: '10',
  vendorName: 'Maison XENYX Haïti',
  material: '',
  edition: '',
  description: '',
  sizesRaw: 'S, M, L, XL',
  colorsRaw: 'Obsidienne, Or',
  gallery: [],
  primaryIndex: 0,
  featured: false,
  published: true,
};

export function AdminProductsTab({
  token,
  products,
  canManage,
  onRefresh,
  onToast,
}: AdminProductsTabProps) {
  const [search, setSearch] = useState('');
  const [filterCat, setFilterCat] = useState<'all' | ProductCategory>('all');
  const [formOpen, setFormOpen] = useState(false);
  const [form, setForm] = useState<ProductFormState>(EMPTY_FORM);
  const [uploading, setUploading] = useState(false);
  const [saving, setSaving] = useState(false);
  const [deleteTarget, setDeleteTarget] = useState<Product | null>(null);
  const photoInputRef = useRef<HTMLInputElement | null>(null);

  const filtered = products.filter((p) => {
    const matchesCat = filterCat === 'all' || p.category === filterCat;
    const q = search.trim().toLowerCase();
    const matchesSearch =
      !q ||
      p.name.toLowerCase().includes(q) ||
      p.vendorName.toLowerCase().includes(q) ||
      p.category.toLowerCase().includes(q);
    return matchesCat && matchesSearch;
  });

  const openCreate = () => {
    setForm(EMPTY_FORM);
    setFormOpen(true);
  };

  const openEdit = (p: Product) => {
    const gallery = p.gallery?.length > 0 ? p.gallery : [p.image];
    const primaryIndex = Math.max(0, gallery.indexOf(p.image));
    setForm({
      id: p.id,
      name: p.name,
      category: p.category,
      priceUsd: String(p.priceUsd),
      stock: String(p.stock),
      vendorName: p.vendorName,
      material: p.material,
      edition: p.edition || '',
      description: p.description,
      sizesRaw: p.sizes.join(', '),
      colorsRaw: p.colors.join(', '),
      gallery,
      primaryIndex,
      featured: Boolean(p.featured),
      published: p.published !== false,
    });
    setFormOpen(true);
  };

  const handleUploadPhotos = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const files = Array.from(e.target.files || []);
    e.target.value = '';
    if (files.length === 0) return;
    setUploading(true);
    try {
      const uploadedUrls: string[] = [];
      for (const f of files.slice(0, 6)) {
        const url = await uploadImageAsset(token, f);
        uploadedUrls.push(url);
      }
      setForm((prev) => ({
        ...prev,
        gallery: [...prev.gallery, ...uploadedUrls].slice(0, 10),
      }));
      onToast('success', `${uploadedUrls.length} photo(s) téléversée(s).`);
    } catch (err) {
      onToast('error', err instanceof Error ? err.message : 'Erreur d’upload photo.');
    } finally {
      setUploading(false);
    }
  };

  const removePhoto = (idx: number) => {
    setForm((prev) => {
      const next = prev.gallery.filter((_, i) => i !== idx);
      const nextPrimary = Math.min(prev.primaryIndex, Math.max(0, next.length - 1));
      return { ...prev, gallery: next, primaryIndex: nextPrimary };
    });
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const priceNum = Number(form.priceUsd);
    const stockNum = Math.floor(Number(form.stock));
    if (form.name.trim().length < 2 || !Number.isFinite(priceNum) || priceNum <= 0) {
      onToast('error', 'Veuillez saisir un nom et un prix USD valide.');
      return;
    }
    setSaving(true);
    try {
      const primaryImage = form.gallery[form.primaryIndex] || form.gallery[0] || '';
      const payload = {
        name: form.name.trim(),
        category: form.category,
        priceUsd: priceNum,
        stock: Math.max(0, stockNum),
        vendorName: form.vendorName.trim() || 'Maison XENYX Haïti',
        material: form.material.trim() || 'Matière signature',
        edition: form.edition.trim() || undefined,
        description: form.description.trim(),
        sizes: parseCsvList(form.sizesRaw, ['Unique']),
        colors: parseCsvList(form.colorsRaw, ['Obsidienne']),
        gallery: form.gallery,
        image: primaryImage || undefined,
        featured: form.featured,
        published: form.published,
      };
      if (form.id) {
        await adminFetch(`/api/admin/products/${form.id}`, token, {
          method: 'PUT',
          body: JSON.stringify(payload),
        });
        onToast('success', 'Produit mis à jour.');
      } else {
        await adminFetch('/api/admin/products', token, {
          method: 'POST',
          body: JSON.stringify(payload),
        });
        onToast('success', 'Nouveau produit ajouté au catalogue.');
      }
      setFormOpen(false);
      await onRefresh();
    } catch (err) {
      onToast('error', err instanceof Error ? err.message : 'Erreur de sauvegarde produit.');
    } finally {
      setSaving(false);
    }
  };

  const togglePublish = async (p: Product) => {
    try {
      await adminFetch(`/api/admin/products/${p.id}`, token, {
        method: 'PUT',
        body: JSON.stringify({ published: p.published === false }),
      });
      await onRefresh();
      onToast('info', p.published === false ? `${p.name} publié en boutique.` : `${p.name} dépublié.`);
    } catch (err) {
      onToast('error', err instanceof Error ? err.message : 'Action refusée.');
    }
  };

  const confirmDelete = async () => {
    if (!deleteTarget) return;
    setSaving(true);
    try {
      await adminFetch(`/api/admin/products/${deleteTarget.id}`, token, { method: 'DELETE' });
      setDeleteTarget(null);
      await onRefresh();
      onToast('success', 'Produit supprimé du catalogue.');
    } catch (err) {
      onToast('error', err instanceof Error ? err.message : 'Suppression impossible.');
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="space-y-5">
      {/* Header Controls */}
      <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-white/10 bg-[#0a0c20]/90 p-4">
        <div className="flex flex-1 flex-wrap items-center gap-2.5">
          <div className="relative min-w-[200px] flex-1 max-w-sm">
            <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Rechercher un produit…"
              className="w-full rounded-xl border border-white/15 bg-[#050510] py-2 pl-9 pr-3 text-xs text-white placeholder:text-slate-500 focus:border-[#A100FF] focus:outline-none"
            />
          </div>
          <select
            value={filterCat}
            onChange={(e) => setFilterCat(e.target.value as 'all' | ProductCategory)}
            className="rounded-xl border border-white/15 bg-[#050510] px-3 py-2 text-xs text-slate-200 focus:border-[#007BFF] focus:outline-none"
          >
            <option value="all">Toutes les catégories ({products.length})</option>
            {ALL_CATEGORIES.map((c) => (
              <option key={c} value={c}>
                {PRODUCT_CATEGORY_LABELS[c]}
              </option>
            ))}
          </select>
        </div>

        {canManage && (
          <button
            type="button"
            onClick={openCreate}
            className="inline-flex items-center gap-2 rounded-xl bg-gradient-to-r from-[#A100FF] to-[#007BFF] px-4 py-2 text-xs font-semibold text-white shadow-[0_0_20px_rgba(161,0,255,0.35)] transition hover:opacity-95"
          >
            <Plus className="h-4 w-4" />
            Ajouter un produit
          </button>
        )}
      </div>

      {/* Category Summary Chips */}
      <div className="flex flex-wrap gap-2">
        {ALL_CATEGORIES.map((cat) => {
          const count = products.filter((p) => p.category === cat).length;
          return (
            <button
              key={cat}
              type="button"
              onClick={() => setFilterCat(filterCat === cat ? 'all' : cat)}
              className={`rounded-lg border px-3 py-1.5 text-[11px] font-medium transition ${
                filterCat === cat
                  ? 'border-[#FFD700]/60 bg-[#FFD700]/15 text-[#FFD700]'
                  : 'border-white/10 bg-[#0a0c20]/70 text-slate-300 hover:border-[#A100FF]/45'
              }`}
            >
              {PRODUCT_CATEGORY_LABELS[cat]} · {count}
            </button>
          );
        })}
      </div>

      {/* Product Grid */}
      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
        {filtered.map((p) => {
          const isPublished = p.published !== false;
          return (
            <article
              key={p.id}
              className={`flex flex-col overflow-hidden rounded-2xl border bg-[#0a0c20]/90 transition ${
                isPublished ? 'border-white/10 hover:border-[#A100FF]/45' : 'border-[#FFD700]/30 opacity-80'
              }`}
            >
              <div className="relative h-44 w-full bg-[#050510]">
                <img src={p.image} alt={p.name} className="h-full w-full object-cover" />
                <div className="absolute left-2.5 top-2.5 flex flex-wrap gap-1.5">
                  <span className="rounded-md bg-[#050510]/85 px-2 py-0.5 text-[10px] font-medium text-[#7cc0ff] backdrop-blur">
                    {PRODUCT_CATEGORY_LABELS[p.category]}
                  </span>
                  {p.featured && (
                    <span className="inline-flex items-center gap-1 rounded-md bg-[#FFD700]/90 px-2 py-0.5 text-[10px] font-bold text-[#050510]">
                      <Star className="h-2.5 w-2.5" /> Vedette
                    </span>
                  )}
                </div>
                <span
                  className={`absolute right-2.5 top-2.5 rounded-md px-2 py-0.5 text-[10px] font-semibold backdrop-blur ${
                    isPublished
                      ? 'bg-emerald-950/90 text-emerald-300 border border-emerald-400/40'
                      : 'bg-amber-950/90 text-[#FFD700] border border-[#FFD700]/40'
                  }`}
                >
                  {isPublished ? 'Publié' : 'Masqué'}
                </span>
              </div>
              <div className="flex flex-1 flex-col p-4">
                <div className="flex items-start justify-between gap-2">
                  <h3 className="text-sm font-semibold text-white">{p.name}</h3>
                  <span className="shrink-0 font-['Orbitron'] text-xs font-bold text-[#FFD700]">
                    {formatMoneyUsd(p.priceUsd)}
                  </span>
                </div>
                <p className="mt-1 line-clamp-2 text-xs text-slate-400">{p.description}</p>
                <div className="mt-3 flex flex-wrap items-center justify-between gap-2 text-[11px] text-slate-400">
                  <span>Stock : {p.stock}</span>
                  <span>{p.gallery?.length || 1} photo(s)</span>
                </div>

                {canManage && (
                  <div className="mt-4 flex flex-wrap gap-2 border-t border-white/10 pt-3">
                    <button
                      type="button"
                      onClick={() => openEdit(p)}
                      className="flex-1 inline-flex items-center justify-center gap-1.5 rounded-lg border border-[#007BFF]/45 bg-[#007BFF]/15 py-1.5 text-xs font-medium text-sky-200 hover:bg-[#007BFF]/25"
                    >
                      <Pencil className="h-3.5 w-3.5" />
                      Modifier
                    </button>
                    <button
                      type="button"
                      onClick={() => togglePublish(p)}
                      className="inline-flex items-center justify-center rounded-lg border border-white/15 px-2.5 py-1.5 text-xs text-slate-200 hover:border-[#FFD700]/50 hover:text-[#FFD700]"
                      title={isPublished ? 'Dépublier' : 'Publier'}
                    >
                      {isPublished ? <EyeOff className="h-3.5 w-3.5" /> : <Eye className="h-3.5 w-3.5" />}
                    </button>
                    <button
                      type="button"
                      onClick={() => setDeleteTarget(p)}
                      className="inline-flex items-center justify-center rounded-lg border border-red-500/35 bg-red-500/10 px-2.5 py-1.5 text-xs text-red-300 hover:bg-red-500/20"
                      title="Supprimer"
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                    </button>
                  </div>
                )}
              </div>
            </article>
          );
        })}
      </div>

      {/* Product Modal Form */}
      {formOpen && (
        <div
          className="fixed inset-0 z-[110] flex items-center justify-center bg-[#050510]/85 p-4 backdrop-blur-md"
          role="dialog"
          aria-modal="true"
        >
          <form
            onSubmit={handleSubmit}
            className="max-h-[90vh] w-full max-w-2xl overflow-y-auto rounded-2xl border border-[#A100FF]/45 bg-[#0a0c20] p-6 shadow-[0_0_50px_rgba(161,0,255,0.28)]"
          >
            <div className="mb-5 flex items-center justify-between">
              <h2 className="font-['Orbitron'] text-sm font-bold text-white">
                {form.id ? 'Modifier le produit' : 'Nouveau produit XENYX'}
              </h2>
              <button
                type="button"
                onClick={() => setFormOpen(false)}
                className="rounded-lg p-1.5 text-slate-400 hover:bg-white/10 hover:text-white"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            <input
              ref={photoInputRef}
              type="file"
              accept="image/png,image/jpeg,image/webp"
              multiple
              className="hidden"
              onChange={handleUploadPhotos}
            />

            <div className="space-y-4">
              {/* Photos Upload */}
              <div>
                <div className="mb-2 flex items-center justify-between">
                  <span className="text-xs font-medium text-slate-200">
                    Photos du produit ({form.gallery.length}/10)
                  </span>
                  <button
                    type="button"
                    onClick={() => photoInputRef.current?.click()}
                    disabled={uploading}
                    className="inline-flex items-center gap-1.5 rounded-lg border border-[#A100FF]/50 bg-[#A100FF]/20 px-3 py-1.5 text-xs font-medium text-purple-100 hover:bg-[#A100FF]/30 disabled:opacity-50"
                  >
                    <ImagePlus className="h-3.5 w-3.5" />
                    {uploading ? 'Upload…' : 'Télécharger depuis téléphone / PC'}
                  </button>
                </div>
                {form.gallery.length === 0 ? (
                  <button
                    type="button"
                    onClick={() => photoInputRef.current?.click()}
                    className="flex h-24 w-full flex-col items-center justify-center rounded-xl border border-dashed border-[#A100FF]/45 bg-[#050510]/60 text-xs text-slate-400 hover:text-white"
                  >
                    <ImagePlus className="mb-1 h-5 w-5 text-[#A100FF]" />
                    Cliquez pour ajouter une ou plusieurs photos
                  </button>
                ) : (
                  <div className="grid grid-cols-3 gap-2.5 sm:grid-cols-4">
                    {form.gallery.map((url, idx) => (
                      <div
                        key={`${url}-${idx}`}
                        className={`group relative h-24 overflow-hidden rounded-xl border ${
                          form.primaryIndex === idx
                            ? 'border-[#FFD700] shadow-[0_0_12px_rgba(255,215,0,0.4)]'
                            : 'border-white/15'
                        }`}
                      >
                        <img src={url} alt={`Photo ${idx + 1}`} className="h-full w-full object-cover" />
                        <div className="absolute inset-x-0 bottom-0 flex justify-between bg-[#050510]/80 px-1.5 py-1 text-[10px]">
                          <button
                            type="button"
                            onClick={() => setForm((p) => ({ ...p, primaryIndex: idx }))}
                            className={form.primaryIndex === idx ? 'text-[#FFD700]' : 'text-slate-300'}
                          >
                            {form.primaryIndex === idx ? 'Principale' : 'Définir'}
                          </button>
                          <button
                            type="button"
                            onClick={() => removePhoto(idx)}
                            className="text-red-300 hover:text-red-200"
                            aria-label="Supprimer photo"
                          >
                            <Trash2 className="h-3 w-3" />
                          </button>
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </div>

              <div className="grid gap-3 sm:grid-cols-2">
                <label className="block text-xs">
                  <span className="text-slate-300">Nom du produit *</span>
                  <input
                    required
                    type="text"
                    value={form.name}
                    onChange={(e) => setForm((p) => ({ ...p, name: e.target.value }))}
                    className="mt-1 w-full rounded-xl border border-white/15 bg-[#050510] px-3 py-2 text-white focus:border-[#A100FF] focus:outline-none"
                  />
                </label>
                <label className="block text-xs">
                  <span className="text-slate-300">Catégorie *</span>
                  <select
                    value={form.category}
                    onChange={(e) =>
                      setForm((p) => ({ ...p, category: e.target.value as ProductCategory }))
                    }
                    className="mt-1 w-full rounded-xl border border-white/15 bg-[#050510] px-3 py-2 text-white focus:border-[#A100FF] focus:outline-none"
                  >
                    {ALL_CATEGORIES.map((c) => (
                      <option key={c} value={c}>
                        {PRODUCT_CATEGORY_LABELS[c]}
                      </option>
                    ))}
                  </select>
                </label>
              </div>

              <div className="grid gap-3 sm:grid-cols-3">
                <label className="block text-xs">
                  <span className="text-slate-300">Prix (USD) *</span>
                  <input
                    required
                    type="number"
                    step="0.01"
                    min="0.01"
                    value={form.priceUsd}
                    onChange={(e) => setForm((p) => ({ ...p, priceUsd: e.target.value }))}
                    className="mt-1 w-full rounded-xl border border-white/15 bg-[#050510] px-3 py-2 text-white focus:border-[#A100FF] focus:outline-none"
                  />
                </label>
                <label className="block text-xs">
                  <span className="text-slate-300">Stock *</span>
                  <input
                    required
                    type="number"
                    min="0"
                    value={form.stock}
                    onChange={(e) => setForm((p) => ({ ...p, stock: e.target.value }))}
                    className="mt-1 w-full rounded-xl border border-white/15 bg-[#050510] px-3 py-2 text-white focus:border-[#A100FF] focus:outline-none"
                  />
                </label>
                <label className="block text-xs">
                  <span className="text-slate-300">Édition (optionnel)</span>
                  <input
                    type="text"
                    value={form.edition}
                    onChange={(e) => setForm((p) => ({ ...p, edition: e.target.value }))}
                    placeholder="Ex: Limitée"
                    className="mt-1 w-full rounded-xl border border-white/15 bg-[#050510] px-3 py-2 text-white focus:border-[#A100FF] focus:outline-none"
                  />
                </label>
              </div>

              <div className="grid gap-3 sm:grid-cols-2">
                <label className="block text-xs">
                  <span className="text-slate-300">Tailles (séparées par virgule)</span>
                  <input
                    type="text"
                    value={form.sizesRaw}
                    onChange={(e) => setForm((p) => ({ ...p, sizesRaw: e.target.value }))}
                    className="mt-1 w-full rounded-xl border border-white/15 bg-[#050510] px-3 py-2 text-white focus:border-[#A100FF] focus:outline-none"
                  />
                </label>
                <label className="block text-xs">
                  <span className="text-slate-300">Couleurs (séparées par virgule)</span>
                  <input
                    type="text"
                    value={form.colorsRaw}
                    onChange={(e) => setForm((p) => ({ ...p, colorsRaw: e.target.value }))}
                    className="mt-1 w-full rounded-xl border border-white/15 bg-[#050510] px-3 py-2 text-white focus:border-[#A100FF] focus:outline-none"
                  />
                </label>
              </div>

              <div className="grid gap-3 sm:grid-cols-2">
                <label className="block text-xs">
                  <span className="text-slate-300">Maison / Vendeur</span>
                  <input
                    type="text"
                    value={form.vendorName}
                    onChange={(e) => setForm((p) => ({ ...p, vendorName: e.target.value }))}
                    className="mt-1 w-full rounded-xl border border-white/15 bg-[#050510] px-3 py-2 text-white focus:border-[#A100FF] focus:outline-none"
                  />
                </label>
                <label className="block text-xs">
                  <span className="text-slate-300">Matière</span>
                  <input
                    type="text"
                    value={form.material}
                    onChange={(e) => setForm((p) => ({ ...p, material: e.target.value }))}
                    className="mt-1 w-full rounded-xl border border-white/15 bg-[#050510] px-3 py-2 text-white focus:border-[#A100FF] focus:outline-none"
                  />
                </label>
              </div>

              <label className="block text-xs">
                <span className="text-slate-300">Description *</span>
                <textarea
                  rows={3}
                  required
                  value={form.description}
                  onChange={(e) => setForm((p) => ({ ...p, description: e.target.value }))}
                  className="mt-1 w-full rounded-xl border border-white/15 bg-[#050510] px-3 py-2 text-white focus:border-[#A100FF] focus:outline-none"
                />
              </label>

              <div className="flex flex-wrap gap-5 pt-1 text-xs">
                <label className="inline-flex cursor-pointer items-center gap-2 text-slate-200">
                  <input
                    type="checkbox"
                    checked={form.published}
                    onChange={(e) => setForm((p) => ({ ...p, published: e.target.checked }))}
                    className="accent-[#A100FF]"
                  />
                  Publier immédiatement en boutique
                </label>
                <label className="inline-flex cursor-pointer items-center gap-2 text-slate-200">
                  <input
                    type="checkbox"
                    checked={form.featured}
                    onChange={(e) => setForm((p) => ({ ...p, featured: e.target.checked }))}
                    className="accent-[#FFD700]"
                  />
                  Mettre en vedette
                </label>
              </div>
            </div>

            <div className="mt-6 flex justify-end gap-2.5">
              <button
                type="button"
                onClick={() => setFormOpen(false)}
                className="rounded-xl border border-white/15 px-4 py-2 text-xs text-slate-300 hover:text-white"
              >
                Annuler
              </button>
              <button
                type="submit"
                disabled={saving || uploading}
                className="rounded-xl bg-gradient-to-r from-[#A100FF] to-[#007BFF] px-5 py-2 text-xs font-semibold text-white shadow-[0_0_20px_rgba(161,0,255,0.35)] disabled:opacity-50"
              >
                {saving ? 'Enregistrement…' : form.id ? 'Enregistrer' : 'Créer le produit'}
              </button>
            </div>
          </form>
        </div>
      )}

      <ConfirmDialog
        open={Boolean(deleteTarget)}
        title="Supprimer ce produit ?"
        description={
          deleteTarget
            ? `« ${deleteTarget.name} » sera définitivement retiré du catalogue public et de la base de données.`
            : ''
        }
        confirmLabel="Supprimer"
        danger
        busy={saving}
        onCancel={() => setDeleteTarget(null)}
        onConfirm={confirmDelete}
      />
    </div>
  );
}
