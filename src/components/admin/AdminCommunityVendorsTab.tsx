import { useRef, useState } from 'react';
import {
  AlertTriangle,
  CheckCircle2,
  Download,
  History,
  ImagePlus,
  MessageSquare,
  Power,
  Save,
  Search,
  ShieldAlert,
  Trash2,
} from 'lucide-react';
import type {
  AuditLogEntry,
  CommunityPost,
  CurrencyCode,
  LanguageCode,
  SiteContentConfig,
} from '../../types';
import {
  adminDownloadFile,
  adminFetch,
  formatDateTime,
  uploadImageAsset,
} from '../../utils/adminApi';
import { ConfirmDialog } from './AdminUiPrimitives';

interface AdminCommunityTabProps {
  token: string;
  posts: CommunityPost[];
  onRefresh: () => Promise<void>;
  onToast: (kind: 'success' | 'error' | 'info', text: string) => void;
}

export function AdminCommunityTab({
  token,
  posts,
  onRefresh,
  onToast,
}: AdminCommunityTabProps) {
  const [onlyReported, setOnlyReported] = useState(false);
  const [deleteTarget, setDeleteTarget] = useState<CommunityPost | null>(null);
  const [busy, setBusy] = useState(false);

  const visible = onlyReported ? posts.filter((p) => p.reports > 0) : posts;

  const clearReports = async (postId: string) => {
    try {
      await adminFetch(`/api/admin/community/${postId}/clear-reports`, token, { method: 'POST' });
      await onRefresh();
      onToast('success', 'Signalements levés.');
    } catch (err) {
      onToast('error', err instanceof Error ? err.message : 'Action refusée.');
    }
  };

  const deletePost = async () => {
    if (!deleteTarget) return;
    setBusy(true);
    try {
      await adminFetch(`/api/admin/community/${deleteTarget.id}`, token, { method: 'DELETE' });
      setDeleteTarget(null);
      await onRefresh();
      onToast('success', 'Publication supprimée.');
    } catch (err) {
      onToast('error', err instanceof Error ? err.message : 'Suppression impossible.');
    } finally {
      setBusy(false);
    }
  };

  const deleteComment = async (postId: string, commentId: string) => {
    try {
      await adminFetch(`/api/admin/community/${postId}/comments/${commentId}`, token, {
        method: 'DELETE',
      });
      await onRefresh();
      onToast('info', 'Commentaire retiré.');
    } catch (err) {
      onToast('error', err instanceof Error ? err.message : 'Erreur suppression.');
    }
  };

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-white/10 bg-[#0a0c20]/90 p-4">
        <div className="flex items-center gap-2.5">
          <MessageSquare className="h-5 w-5 text-[#A100FF]" />
          <div>
            <h2 className="font-['Orbitron'] text-sm font-bold text-white">
              Modération Communauté ({posts.length})
            </h2>
            <p className="text-xs text-slate-400">
              {posts.filter((p) => p.reports > 0).length} publication(s) signalée(s)
            </p>
          </div>
        </div>
        <button
          type="button"
          onClick={() => setOnlyReported((v) => !v)}
          className={`rounded-xl border px-3.5 py-2 text-xs font-medium transition ${
            onlyReported
              ? 'border-[#FFD700] bg-[#FFD700]/20 text-[#FFD700]'
              : 'border-white/15 bg-[#050510] text-slate-300'
          }`}
        >
          {onlyReported ? 'Afficher tout' : 'Voir uniquement les signalements'}
        </button>
      </div>

      {visible.length === 0 ? (
        <div className="rounded-2xl border border-dashed border-white/15 bg-[#0a0c20]/60 p-10 text-center text-xs text-slate-400">
          Aucune publication dans cette vue.
        </div>
      ) : (
        <div className="space-y-4">
          {visible.map((post) => (
            <article
              key={post.id}
              className={`rounded-2xl border bg-[#0a0c20]/90 p-5 ${
                post.reports > 0 ? 'border-[#FFD700]/50' : 'border-white/10'
              }`}
            >
              <div className="flex flex-wrap items-start justify-between gap-3">
                <div>
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="rounded bg-[#A100FF]/20 px-2 py-0.5 text-[10px] text-[#d98aff]">
                      {post.topic}
                    </span>
                    <span className="font-['Orbitron'] text-[10px] text-[#FFD700]">{post.tier}</span>
                    {post.reports > 0 && (
                      <span className="inline-flex items-center gap-1 rounded bg-red-500/20 px-2 py-0.5 text-[10px] text-red-200">
                        <AlertTriangle className="h-3 w-3" /> {post.reports} signalement(s)
                      </span>
                    )}
                  </div>
                  <h3 className="mt-2 text-sm font-semibold text-white">{post.title}</h3>
                  <p className="mt-0.5 text-[11px] text-slate-400">
                    Par {post.author} · {formatDateTime(post.createdAt)}
                  </p>
                </div>
                <div className="flex gap-2">
                  {post.reports > 0 && (
                    <button
                      type="button"
                      onClick={() => clearReports(post.id)}
                      className="inline-flex items-center gap-1 rounded-lg border border-emerald-500/40 bg-emerald-500/10 px-2.5 py-1.5 text-xs text-emerald-200"
                    >
                      <CheckCircle2 className="h-3.5 w-3.5" />
                      Valider
                    </button>
                  )}
                  <button
                    type="button"
                    onClick={() => setDeleteTarget(post)}
                    className="inline-flex items-center gap-1 rounded-lg border border-red-500/40 bg-red-500/10 px-2.5 py-1.5 text-xs text-red-300"
                  >
                    <Trash2 className="h-3.5 w-3.5" />
                    Supprimer
                  </button>
                </div>
              </div>
              <p className="mt-3 text-xs leading-relaxed text-slate-200">{post.body}</p>
              {post.comments.length > 0 && (
                <div className="mt-4 space-y-2 border-t border-white/10 pt-3">
                  <p className="text-[11px] font-medium text-slate-400">
                    Commentaires ({post.comments.length})
                  </p>
                  {post.comments.map((c) => (
                    <div
                      key={c.id}
                      className="flex items-start justify-between gap-3 rounded-xl bg-[#050510]/70 px-3 py-2 text-xs"
                    >
                      <div>
                        <span className="font-semibold text-white">{c.author}</span>{' '}
                        <span className="text-slate-300">{c.content}</span>
                      </div>
                      <button
                        type="button"
                        onClick={() => deleteComment(post.id, c.id)}
                        className="shrink-0 text-red-400 hover:text-red-200"
                        title="Supprimer le commentaire"
                      >
                        <Trash2 className="h-3.5 w-3.5" />
                      </button>
                    </div>
                  ))}
                </div>
              )}
            </article>
          ))}
        </div>
      )}

      <ConfirmDialog
        open={Boolean(deleteTarget)}
        title="Supprimer cette publication ?"
        description={deleteTarget ? `« ${deleteTarget.title} » sera retirée définitivement.` : ''}
        confirmLabel="Supprimer"
        danger
        busy={busy}
        onCancel={() => setDeleteTarget(null)}
        onConfirm={deletePost}
      />
    </div>
  );
}

export function AdminAuditTab({ logs }: { logs: AuditLogEntry[] }) {
  const [search, setSearch] = useState('');
  const filtered = logs.filter((l) => {
    const q = search.trim().toLowerCase();
    return (
      !q ||
      l.action.toLowerCase().includes(q) ||
      l.actorName.toLowerCase().includes(q) ||
      l.target.toLowerCase().includes(q) ||
      l.details.toLowerCase().includes(q)
    );
  });

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-white/10 bg-[#0a0c20]/90 p-4">
        <div className="flex items-center gap-2.5">
          <History className="h-5 w-5 text-[#FFD700]" />
          <div>
            <h2 className="font-['Orbitron'] text-sm font-bold text-white">
              Journal des activités administratives
            </h2>
            <p className="text-xs text-slate-400">
              Traçabilité serveur complète de chaque action sensible ({logs.length} entrée(s))
            </p>
          </div>
        </div>
        <div className="relative min-w-[200px] flex-1 max-w-xs">
          <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Filtrer le journal…"
            className="w-full rounded-xl border border-white/15 bg-[#050510] py-2 pl-9 pr-3 text-xs text-white focus:border-[#FFD700] focus:outline-none"
          />
        </div>
      </div>

      <div className="overflow-x-auto rounded-2xl border border-white/10 bg-[#0a0c20]/90 p-4">
        <table className="w-full text-left text-xs">
          <thead className="border-b border-white/10 text-[11px] uppercase tracking-wider text-slate-400">
            <tr>
              <th className="py-2.5 pr-3">Date</th>
              <th className="py-2.5 pr-3">Administrateur</th>
              <th className="py-2.5 pr-3">Action</th>
              <th className="py-2.5 pr-3">Cible</th>
              <th className="py-2.5">Détails</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-white/5">
            {filtered.map((entry) => (
              <tr key={entry.id}>
                <td className="py-2.5 pr-3 font-['JetBrains_Mono'] text-[11px] text-slate-400 whitespace-nowrap">
                  {formatDateTime(entry.at)}
                </td>
                <td className="py-2.5 pr-3 text-white whitespace-nowrap">{entry.actorName}</td>
                <td className="py-2.5 pr-3">
                  <span className="rounded bg-[#A100FF]/20 px-2 py-0.5 text-[10px] font-semibold text-[#d98aff] whitespace-nowrap">
                    {entry.action}
                  </span>
                </td>
                <td className="py-2.5 pr-3 text-slate-200">{entry.target}</td>
                <td className="py-2.5 text-slate-400">{entry.details}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}

interface AdminSettingsTabProps {
  token: string;
  draft: SiteContentConfig | null;
  published: SiteContentConfig | null;
  canEditSite: boolean;
  canPublish: boolean;
  canToggleMaintenance: boolean;
  canExportBackup: boolean;
  onDraftChange: (next: SiteContentConfig, dirty: boolean) => void;
  onMaintenanceUpdated: (published: SiteContentConfig, draft: SiteContentConfig) => void;
  onToast: (kind: 'success' | 'error' | 'info', text: string) => void;
}

const LANGUAGES: LanguageCode[] = ['fr', 'en', 'es', 'pt', 'de', 'it', 'nl', 'ar', 'zh', 'ja', 'ko', 'ru'];
const CURRENCIES: CurrencyCode[] = ['USD', 'EUR', 'HTG', 'GBP', 'CAD', 'CHF', 'JPY', 'BRL'];

export function AdminSettingsTab({
  token,
  draft,
  published,
  canEditSite,
  canPublish,
  canToggleMaintenance,
  canExportBackup,
  onDraftChange,
  onMaintenanceUpdated,
  onToast,
}: AdminSettingsTabProps) {
  const [saving, setSaving] = useState(false);
  const [confirmMaint, setConfirmMaint] = useState(false);
  const logoInputRef = useRef<HTMLInputElement | null>(null);

  if (!draft || !published) return null;

  const isMaint = published.maintenanceMode;

  const toggleArr = <T extends string>(arr: T[], item: T): T[] =>
    arr.includes(item) ? (arr.length > 1 ? arr.filter((x) => x !== item) : arr) : [...arr, item];

  const handleSaveSettings = async () => {
    setSaving(true);
    try {
      const res = await adminFetch<{ draft: SiteContentConfig }>('/api/admin/site/draft', token, {
        method: 'PUT',
        body: JSON.stringify(draft),
      });
      onDraftChange(res.draft, true);
      if (canPublish) {
        const pub = await adminFetch<{
          draft: SiteContentConfig;
          published: SiteContentConfig;
        }>('/api/admin/site/publish', token, { method: 'POST' });
        onMaintenanceUpdated(pub.published, pub.draft);
        onToast('success', 'Paramètres enregistrés et publiés sur le site.');
      } else {
        onToast('success', 'Paramètres enregistrés en brouillon.');
      }
    } catch (err) {
      onToast('error', err instanceof Error ? err.message : 'Erreur de sauvegarde.');
    } finally {
      setSaving(false);
    }
  };

  const handleToggleMaintenance = async () => {
    setSaving(true);
    try {
      const res = await adminFetch<{ published: SiteContentConfig; draft: SiteContentConfig }>(
        '/api/admin/site/maintenance',
        token,
        {
          method: 'PUT',
          body: JSON.stringify({
            maintenanceMode: !isMaint,
            maintenanceMessage: draft.maintenanceMessage,
          }),
        }
      );
      setConfirmMaint(false);
      onMaintenanceUpdated(res.published, res.draft);
      onToast(
        'info',
        !isMaint ? 'Mode maintenance activé sur le site public.' : 'Site public remis en ligne.'
      );
    } catch (err) {
      onToast('error', err instanceof Error ? err.message : 'Action refusée.');
    } finally {
      setSaving(false);
    }
  };

  const handleLogoUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const f = e.target.files?.[0];
    e.target.value = '';
    if (!f) return;
    try {
      const url = await uploadImageAsset(token, f);
      onDraftChange({ ...draft, logoUrl: url }, true);
      onToast('success', 'Logo téléversé. Pensez à enregistrer les paramètres.');
    } catch (err) {
      onToast('error', err instanceof Error ? err.message : 'Upload logo refusé.');
    }
  };

  const handleBackup = async () => {
    try {
      await adminDownloadFile(
        '/api/admin/backup',
        token,
        `xenyx-backup-${new Date().toISOString().slice(0, 10)}.json`
      );
      onToast('success', 'Sauvegarde JSON téléchargée (sans aucun mot de passe).');
    } catch (err) {
      onToast('error', err instanceof Error ? err.message : 'Export impossible.');
    }
  };

  return (
    <div className="space-y-6">
      <input
        ref={logoInputRef}
        type="file"
        accept="image/png,image/jpeg,image/webp"
        className="hidden"
        onChange={handleLogoUpload}
      />

      {/* General & Brand Settings */}
      <section className="rounded-2xl border border-white/10 bg-[#0a0c20]/90 p-5">
        <h2 className="font-['Orbitron'] text-sm font-bold text-white">
          Paramètres généraux & identité
        </h2>
        <div className="mt-4 grid gap-4 md:grid-cols-2 text-xs">
          <label className="block">
            <span className="text-slate-300">Nom du site</span>
            <input
              type="text"
              disabled={!canEditSite}
              value={draft.siteName}
              onChange={(e) => onDraftChange({ ...draft, siteName: e.target.value }, true)}
              className="mt-1 w-full rounded-xl border border-white/15 bg-[#050510] px-3 py-2 text-white"
            />
          </label>
          <label className="block">
            <span className="text-slate-300">Slogan principal</span>
            <input
              type="text"
              disabled={!canEditSite}
              value={draft.sloganMain}
              onChange={(e) => onDraftChange({ ...draft, sloganMain: e.target.value }, true)}
              className="mt-1 w-full rounded-xl border border-white/15 bg-[#050510] px-3 py-2 text-white"
            />
          </label>
          <label className="block">
            <span className="text-slate-300">Texte du logo</span>
            <input
              type="text"
              disabled={!canEditSite}
              value={draft.logoText}
              onChange={(e) => onDraftChange({ ...draft, logoText: e.target.value }, true)}
              className="mt-1 w-full rounded-xl border border-white/15 bg-[#050510] px-3 py-2 text-white"
            />
          </label>
          <div className="flex items-end gap-2">
            <label className="flex-1 block">
              <span className="text-slate-300">Logo image (URL sécurisée)</span>
              <input
                type="text"
                disabled={!canEditSite}
                value={draft.logoUrl}
                onChange={(e) => onDraftChange({ ...draft, logoUrl: e.target.value }, true)}
                placeholder="/uploads/..."
                className="mt-1 w-full rounded-xl border border-white/15 bg-[#050510] px-3 py-2 text-white"
              />
            </label>
            {canEditSite && (
              <button
                type="button"
                onClick={() => logoInputRef.current?.click()}
                className="inline-flex h-[34px] items-center gap-1 rounded-xl border border-[#A100FF]/45 bg-[#A100FF]/15 px-3 text-purple-100"
              >
                <ImagePlus className="h-3.5 w-3.5" />
                Upload
              </button>
            )}
          </div>
        </div>

        {/* Languages & Currencies */}
        <div className="mt-5 grid gap-4 md:grid-cols-2 text-xs">
          <div>
            <p className="mb-2 text-slate-300">Langues activées</p>
            <div className="flex flex-wrap gap-1.5">
              {LANGUAGES.map((lang) => {
                const active = draft.enabledLanguages.includes(lang);
                return (
                  <button
                    key={lang}
                    type="button"
                    disabled={!canEditSite}
                    onClick={() =>
                      onDraftChange(
                        { ...draft, enabledLanguages: toggleArr(draft.enabledLanguages, lang) },
                        true
                      )
                    }
                    className={`rounded-lg border px-2.5 py-1 uppercase transition ${
                      active
                        ? 'border-[#007BFF] bg-[#007BFF]/20 text-sky-200'
                        : 'border-white/10 bg-[#050510] text-slate-500'
                    }`}
                  >
                    {lang}
                  </button>
                );
              })}
            </div>
          </div>
          <div>
            <p className="mb-2 text-slate-300">Devises activées</p>
            <div className="flex flex-wrap gap-1.5">
              {CURRENCIES.map((cur) => {
                const active = draft.enabledCurrencies.includes(cur);
                return (
                  <button
                    key={cur}
                    type="button"
                    disabled={!canEditSite}
                    onClick={() =>
                      onDraftChange(
                        { ...draft, enabledCurrencies: toggleArr(draft.enabledCurrencies, cur) },
                        true
                      )
                    }
                    className={`rounded-lg border px-2.5 py-1 transition ${
                      active
                        ? 'border-[#FFD700] bg-[#FFD700]/20 text-[#FFD700]'
                        : 'border-white/10 bg-[#050510] text-slate-500'
                    }`}
                  >
                    {cur}
                  </button>
                );
              })}
            </div>
          </div>
        </div>

        <label className="mt-4 block text-xs">
          <span className="text-slate-300">Note sur les paiements (affichée côté boutique)</span>
          <textarea
            rows={2}
            disabled={!canEditSite}
            value={draft.paymentsNote}
            onChange={(e) => onDraftChange({ ...draft, paymentsNote: e.target.value }, true)}
            className="mt-1 w-full rounded-xl border border-white/15 bg-[#050510] px-3 py-2 text-white"
          />
        </label>

        {canEditSite && (
          <div className="mt-4 flex justify-end">
            <button
              type="button"
              disabled={saving}
              onClick={handleSaveSettings}
              className="inline-flex items-center gap-2 rounded-xl bg-gradient-to-r from-[#A100FF] to-[#007BFF] px-5 py-2 text-xs font-semibold text-white"
            >
              <Save className="h-4 w-4" />
              {saving ? 'Sauvegarde…' : 'Enregistrer les paramètres'}
            </button>
          </div>
        )}
      </section>

      {/* Maintenance Mode & Backups */}
      <div className="grid gap-5 md:grid-cols-2">
        <section
          className={`rounded-2xl border p-5 ${
            isMaint
              ? 'border-[#FFD700]/60 bg-[#FFD700]/5'
              : 'border-white/10 bg-[#0a0c20]/90'
          }`}
        >
          <div className="flex items-center justify-between gap-2">
            <h3 className="flex items-center gap-2 font-['Orbitron'] text-xs font-bold uppercase text-white">
              <Power className={`h-4 w-4 ${isMaint ? 'text-[#FFD700]' : 'text-emerald-400'}`} />
              Mode maintenance
            </h3>
            <span
              className={`rounded-full px-2.5 py-0.5 text-[10px] font-semibold ${
                isMaint ? 'bg-[#FFD700]/20 text-[#FFD700]' : 'bg-emerald-500/15 text-emerald-300'
              }`}
            >
              {isMaint ? 'Actif' : 'Site ouvert'}
            </span>
          </div>
          <label className="mt-3 block text-xs">
            <span className="text-slate-300">Message affiché aux visiteurs</span>
            <textarea
              rows={2}
              disabled={!canToggleMaintenance}
              value={draft.maintenanceMessage}
              onChange={(e) =>
                onDraftChange({ ...draft, maintenanceMessage: e.target.value }, true)
              }
              className="mt-1 w-full rounded-xl border border-white/15 bg-[#050510] px-3 py-2 text-white"
            />
          </label>
          {canToggleMaintenance && (
            <button
              type="button"
              onClick={() => setConfirmMaint(true)}
              className={`mt-4 w-full rounded-xl px-4 py-2 text-xs font-semibold transition ${
                isMaint
                  ? 'bg-emerald-500 text-[#050510] hover:bg-emerald-400'
                  : 'border border-[#FFD700]/50 bg-[#FFD700]/15 text-[#FFD700] hover:bg-[#FFD700]/25'
              }`}
            >
              {isMaint ? 'Désactiver la maintenance et rouvrir le site' : 'Activer le mode maintenance'}
            </button>
          )}
        </section>

        <section className="rounded-2xl border border-[#007BFF]/35 bg-[#0a0c20]/90 p-5">
          <h3 className="flex items-center gap-2 font-['Orbitron'] text-xs font-bold uppercase text-white">
            <ShieldAlert className="h-4 w-4 text-[#007BFF]" />
            Sécurité & sauvegardes
          </h3>
          <p className="mt-2 text-xs leading-relaxed text-slate-300">
            Les mots de passe sont chiffrés avec <code className="text-[#d98aff]">scrypt</code> côté serveur, les sessions sont stockées en mémoire et révocables instantanément.
          </p>
          {canExportBackup && (
            <button
              type="button"
              onClick={handleBackup}
              className="mt-5 inline-flex w-full items-center justify-center gap-2 rounded-xl border border-[#007BFF]/50 bg-[#007BFF]/20 px-4 py-2.5 text-xs font-semibold text-sky-100 hover:bg-[#007BFF]/30"
            >
              <Download className="h-4 w-4" />
              Exporter une sauvegarde JSON
            </button>
          )}
        </section>
      </div>

      <ConfirmDialog
        open={confirmMaint}
        title={isMaint ? 'Rouvrir le site public ?' : 'Activer le mode maintenance ?'}
        description={
          isMaint
            ? 'Le site public redevient immédiatement accessible à tous les visiteurs.'
            : 'Le site public sera temporairement remplacé par votre page de maintenance. L’espace /admin reste accessible.'
        }
        confirmLabel={isMaint ? 'Rouvrir le site' : 'Activer maintenance'}
        danger={!isMaint}
        busy={saving}
        onCancel={() => setConfirmMaint(false)}
        onConfirm={handleToggleMaintenance}
      />
    </div>
  );
}
