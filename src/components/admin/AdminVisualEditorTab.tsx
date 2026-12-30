import { useRef, useState } from 'react';
import {
  ArrowDown,
  ArrowUp,
  Check,
  ExternalLink,
  Eye,
  EyeOff,
  ImagePlus,
  Palette,
  PenLine,
  Plus,
  RotateCcw,
  Save,
  Send,
  Trash2,
  Upload,
} from 'lucide-react';
import type {
  BuiltinSectionId,
  CustomSiteSection,
  PublicPageId,
  SiteContentConfig,
} from '../../types';
import { adminFetch, uploadImageAsset } from '../../utils/adminApi';
import { ConfirmDialog } from './AdminUiPrimitives';

interface AdminVisualEditorTabProps {
  token: string;
  mode: 'editor' | 'site';
  draft: SiteContentConfig | null;
  hasUnpublishedChanges: boolean;
  canEdit: boolean;
  canPublish: boolean;
  onDraftChange: (next: SiteContentConfig, dirty: boolean) => void;
  onPublished: (published: SiteContentConfig, draft: SiteContentConfig) => void;
  onOpenPublicPage: (page: PublicPageId) => void;
  onToast: (kind: 'success' | 'error' | 'info', text: string) => void;
}

const SECTION_LABELS: Record<BuiltinSectionId, string> = {
  hero: 'Bannière Hero (Accueil)',
  about: 'À propos de XENYX',
  featured: 'Sélection Vedette',
  mission: 'Mission & Vision',
  posters: 'Affiches & Campagnes',
  ecosystem: 'Écosystème Prime',
  cta: 'Appel à l’action final',
};

const PUBLIC_PAGES: Array<{ id: PublicPageId; label: string }> = [
  { id: 'home', label: 'Accueil' },
  { id: 'shop', label: 'Boutique' },
  { id: 'premium', label: 'Programme Premium' },
  { id: 'platform', label: 'Plateforme' },
  { id: 'community', label: 'Communauté' },
  { id: 'digital', label: 'Digital Store' },
  { id: 'account', label: 'Espace Client' },
  { id: 'contact', label: 'Contact' },
];

type EditableTextKey =
  | 'sloganMain'
  | 'heroBadge'
  | 'heroLine1'
  | 'heroLine2'
  | 'heroSubtitle'
  | 'heroRotatingSlogan'
  | 'heroPrimaryCta'
  | 'heroSecondaryCta'
  | 'aboutKicker'
  | 'aboutTitle'
  | 'aboutAccent'
  | 'aboutSubtitle'
  | 'aboutCardTitle'
  | 'aboutBody1'
  | 'aboutBody2'
  | 'featuredKicker'
  | 'featuredTitle'
  | 'featuredAccent'
  | 'featuredSubtitle'
  | 'missionKicker'
  | 'missionTitle'
  | 'missionAccent'
  | 'missionBody'
  | 'missionCta'
  | 'postersKicker'
  | 'postersTitle'
  | 'postersAccent'
  | 'postersSubtitle'
  | 'ecosystemKicker'
  | 'ecosystemTitle'
  | 'ecosystemAccent'
  | 'ecosystemSubtitle'
  | 'ctaKicker'
  | 'ctaTitle'
  | 'ctaAccent'
  | 'ctaBody'
  | 'ctaPrimary'
  | 'ctaSecondary';

function EditableInline({
  value,
  editing,
  multiline = false,
  className = '',
  active,
  onSelect,
  onChange,
}: {
  value: string;
  editing: boolean;
  multiline?: boolean;
  className?: string;
  active: boolean;
  onSelect: () => void;
  onChange: (next: string) => void;
}) {
  if (!editing) {
    return <span className={className}>{value}</span>;
  }
  if (active) {
    if (multiline) {
      return (
        <textarea
          autoFocus
          rows={3}
          value={value}
          onChange={(e) => onChange(e.target.value)}
          className={`w-full rounded-lg border-2 border-[#FFD700] bg-[#050510]/95 px-2.5 py-1.5 text-white outline-none shadow-[0_0_20px_rgba(255,215,0,0.3)] ${className}`}
        />
      );
    }
    return (
      <input
        autoFocus
        type="text"
        value={value}
        onChange={(e) => onChange(e.target.value)}
        className={`w-full rounded-lg border-2 border-[#FFD700] bg-[#050510]/95 px-2.5 py-1 text-white outline-none shadow-[0_0_20px_rgba(255,215,0,0.3)] ${className}`}
      />
    );
  }
  return (
    <button
      type="button"
      onClick={onSelect}
      title="Cliquer pour modifier ce texte"
      className={`group/edit relative inline-block rounded-md border border-dashed border-[#A100FF]/55 bg-[#A100FF]/5 px-1.5 py-0.5 text-left transition hover:border-[#FFD700] hover:bg-[#FFD700]/10 ${className}`}
    >
      {value || <em className="text-slate-400">Texte vide</em>}
    </button>
  );
}

export function AdminVisualEditorTab({
  token,
  mode,
  draft,
  hasUnpublishedChanges,
  canEdit,
  canPublish,
  onDraftChange,
  onPublished,
  onOpenPublicPage,
  onToast,
}: AdminVisualEditorTabProps) {
  const [viewMode, setViewMode] = useState<'edit' | 'preview'>(mode === 'editor' ? 'edit' : 'edit');
  const [activeField, setActiveField] = useState<EditableTextKey | null>(null);
  const [localDirty, setLocalDirty] = useState(false);
  const [saving, setSaving] = useState(false);
  const [publishing, setPublishing] = useState(false);
  const [uploadingKey, setUploadingKey] = useState<string | null>(null);
  const [confirmPublish, setConfirmPublish] = useState(false);
  const [confirmDiscard, setConfirmDiscard] = useState(false);
  const [sideTab, setSideTab] = useState<'sections' | 'colors' | 'pages'>(
    mode === 'site' ? 'pages' : 'sections'
  );
  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const uploadTargetRef = useRef<{ type: 'heroBgImage' | 'missionBgImage' | 'custom'; customId?: string } | null>(null);

  if (!draft) {
    return (
      <div className="rounded-2xl border border-white/10 bg-[#0a0c20] p-8 text-center text-sm text-slate-400">
        Chargement de la configuration du site…
      </div>
    );
  }

  const isEditing = canEdit && viewMode === 'edit';

  const updateField = <K extends keyof SiteContentConfig>(key: K, value: SiteContentConfig[K]) => {
    setLocalDirty(true);
    onDraftChange({ ...draft, [key]: value }, true);
  };

  const handleSaveDraft = async () => {
    setSaving(true);
    try {
      const res = await adminFetch<{ draft: SiteContentConfig; hasUnpublishedChanges: boolean }>(
        '/api/admin/site/draft',
        token,
        { method: 'PUT', body: JSON.stringify(draft) }
      );
      setLocalDirty(false);
      onDraftChange(res.draft, res.hasUnpublishedChanges);
      onToast('success', 'Brouillon enregistré. Le site public reste inchangé tant que vous ne publiez pas.');
    } catch (err) {
      onToast('error', err instanceof Error ? err.message : 'Erreur lors de la sauvegarde.');
    } finally {
      setSaving(false);
    }
  };

  const handlePublish = async () => {
    setPublishing(true);
    try {
      if (localDirty) {
        await adminFetch('/api/admin/site/draft', token, {
          method: 'PUT',
          body: JSON.stringify(draft),
        });
      }
      const res = await adminFetch<{
        draft: SiteContentConfig;
        published: SiteContentConfig;
      }>('/api/admin/site/publish', token, { method: 'POST' });
      setLocalDirty(false);
      setConfirmPublish(false);
      onPublished(res.published, res.draft);
      onToast('success', `Version v${res.published.publishedVersion} publiée en direct sur le site public !`);
    } catch (err) {
      onToast('error', err instanceof Error ? err.message : 'Impossible de publier.');
    } finally {
      setPublishing(false);
    }
  };

  const handleDiscardDraft = async () => {
    setSaving(true);
    try {
      const res = await adminFetch<{ draft: SiteContentConfig }>('/api/admin/site/discard-draft', token, {
        method: 'POST',
      });
      setLocalDirty(false);
      setConfirmDiscard(false);
      onDraftChange(res.draft, false);
      onToast('info', 'Brouillon annulé et restauré sur la version publiée.');
    } catch (err) {
      onToast('error', err instanceof Error ? err.message : 'Impossible d’annuler le brouillon.');
    } finally {
      setSaving(false);
    }
  };

  const triggerImagePick = (target: { type: 'heroBgImage' | 'missionBgImage' | 'custom'; customId?: string }) => {
    if (!canEdit) return;
    uploadTargetRef.current = target;
    fileInputRef.current?.click();
  };

  const handleImageFileSelected = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    const target = uploadTargetRef.current;
    if (!file || !target) return;
    const key = target.type === 'custom' ? `custom-${target.customId}` : target.type;
    setUploadingKey(key);
    try {
      const url = await uploadImageAsset(token, file);
      if (target.type === 'custom' && target.customId) {
        const nextCustom = draft.customSections.map((s) =>
          s.id === target.customId ? { ...s, image: url } : s
        );
        updateField('customSections', nextCustom);
      } else if (target.type === 'heroBgImage' || target.type === 'missionBgImage') {
        updateField(target.type, url);
      }
      onToast('success', 'Image téléversée. Pensez à enregistrer et publier.');
    } catch (err) {
      onToast('error', err instanceof Error ? err.message : 'Erreur d’envoi de l’image.');
    } finally {
      setUploadingKey(null);
    }
  };

  const moveBuiltinSection = (id: BuiltinSectionId, direction: -1 | 1) => {
    const order = [...draft.sectionOrder];
    const idx = order.indexOf(id);
    if (idx === -1) return;
    const nextIdx = idx + direction;
    if (nextIdx < 0 || nextIdx >= order.length) return;
    const [item] = order.splice(idx, 1);
    order.splice(nextIdx, 0, item);
    updateField('sectionOrder', order);
  };

  const toggleBuiltinVisibility = (id: BuiltinSectionId) => {
    if (id === 'hero') return;
    const hidden = draft.hiddenSections.includes(id)
      ? draft.hiddenSections.filter((s) => s !== id)
      : [...draft.hiddenSections, id];
    updateField('hiddenSections', hidden);
  };

  const addCustomSection = () => {
    const next: CustomSiteSection = {
      id: `sec-${Date.now().toString(36)}`,
      kicker: 'Nouveauté Prime',
      title: 'Nouvelle section personnalisée',
      body: 'Décrivez votre nouvelle campagne, collection exclusive ou annonce officielle.',
      buttonLabel: 'Découvrir',
      buttonTarget: 'shop',
      visible: true,
    };
    updateField('customSections', [...draft.customSections, next]);
    onToast('info', 'Section ajoutée au brouillon.');
  };

  const updateCustomSection = (id: string, patch: Partial<CustomSiteSection>) => {
    updateField(
      'customSections',
      draft.customSections.map((s) => (s.id === id ? { ...s, ...patch } : s))
    );
  };

  const removeCustomSection = (id: string) => {
    updateField(
      'customSections',
      draft.customSections.filter((s) => s.id !== id)
    );
  };

  return (
    <div className="space-y-5">
      <input
        ref={fileInputRef}
        type="file"
        accept="image/png,image/jpeg,image/webp"
        className="hidden"
        onChange={handleImageFileSelected}
      />

      {/* Top Toolbar */}
      <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-[#A100FF]/35 bg-[#0a0c20]/95 p-4 shadow-[0_0_24px_rgba(161,0,255,0.12)]">
        <div className="flex flex-wrap items-center gap-2">
          <div className="inline-flex rounded-xl border border-white/10 bg-[#050510] p-1">
            <button
              type="button"
              onClick={() => {
                setViewMode('edit');
              }}
              className={`inline-flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-medium transition ${
                viewMode === 'edit'
                  ? 'bg-gradient-to-r from-[#A100FF] to-[#007BFF] text-white shadow-[0_0_16px_rgba(161,0,255,0.4)]'
                  : 'text-slate-400 hover:text-white'
              }`}
            >
              <PenLine className="h-3.5 w-3.5" />
              Mode édition
            </button>
            <button
              type="button"
              onClick={() => {
                setActiveField(null);
                setViewMode('preview');
              }}
              className={`inline-flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-medium transition ${
                viewMode === 'preview'
                  ? 'bg-[#FFD700] text-[#050510] shadow-[0_0_16px_rgba(255,215,0,0.4)]'
                  : 'text-slate-400 hover:text-white'
              }`}
            >
              <Eye className="h-3.5 w-3.5" />
              Mode aperçu
            </button>
          </div>

          {(localDirty || hasUnpublishedChanges) && (
            <span className="rounded-full border border-[#FFD700]/45 bg-[#FFD700]/15 px-3 py-1 text-[11px] font-medium text-[#FFD700]">
              Brouillon non publié
            </span>
          )}
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={() => onOpenPublicPage('home')}
            className="inline-flex items-center gap-1.5 rounded-xl border border-white/15 bg-white/5 px-3 py-2 text-xs font-medium text-slate-200 transition hover:border-[#007BFF]/60 hover:text-white"
          >
            <ExternalLink className="h-3.5 w-3.5" />
            Site public
          </button>

          {canEdit && (hasUnpublishedChanges || localDirty) && (
            <button
              type="button"
              onClick={() => setConfirmDiscard(true)}
              disabled={saving || publishing}
              className="inline-flex items-center gap-1.5 rounded-xl border border-white/15 px-3 py-2 text-xs font-medium text-slate-300 transition hover:border-red-400/50 hover:text-red-300 disabled:opacity-50"
            >
              <RotateCcw className="h-3.5 w-3.5" />
              Annuler
            </button>
          )}

          {canEdit && (
            <button
              type="button"
              onClick={handleSaveDraft}
              disabled={saving || publishing}
              className="inline-flex items-center gap-1.5 rounded-xl border border-[#007BFF]/55 bg-[#007BFF]/20 px-3.5 py-2 text-xs font-semibold text-sky-100 transition hover:bg-[#007BFF]/30 disabled:opacity-50"
            >
              <Save className="h-3.5 w-3.5" />
              {saving ? 'Sauvegarde…' : 'Enregistrer brouillon'}
            </button>
          )}

          {canPublish && (
            <button
              type="button"
              onClick={() => setConfirmPublish(true)}
              disabled={saving || publishing}
              className="inline-flex items-center gap-1.5 rounded-xl bg-gradient-to-r from-[#A100FF] via-[#007BFF] to-[#FFD700] px-4 py-2 text-xs font-bold text-white shadow-[0_0_24px_rgba(161,0,255,0.4)] transition hover:opacity-95 disabled:opacity-50"
            >
              <Send className="h-3.5 w-3.5" />
              {publishing ? 'Publication…' : 'Publier sur le site'}
            </button>
          )}
        </div>
      </div>

      {/* Main Split: Live Visual Preview Canvas + Control Sidebar */}
      <div className="grid gap-5 xl:grid-cols-12">
        {/* Live Preview */}
        <div
          className="overflow-hidden rounded-2xl border border-[#A100FF]/35 xl:col-span-8"
          style={{ backgroundColor: draft.theme.obsidian }}
        >
          <div className="flex items-center justify-between border-b border-white/10 bg-[#080a1c] px-4 py-2.5 text-[11px] text-slate-400">
            <span className="font-['JetBrains_Mono']">
              Aperçu {isEditing ? 'interactif (cliquez sur un texte ou une image)' : 'propre'} · v
              {draft.publishedVersion}
            </span>
            <div className="flex gap-1.5">
              <span className="h-2.5 w-2.5 rounded-full bg-[#A100FF]/70" />
              <span className="h-2.5 w-2.5 rounded-full bg-[#007BFF]/70" />
              <span className="h-2.5 w-2.5 rounded-full bg-[#FFD700]/70" />
            </div>
          </div>

          <div className="max-h-[76vh] space-y-6 overflow-y-auto p-5">
            {draft.sectionOrder.map((sectionId) => {
              const isHidden = draft.hiddenSections.includes(sectionId);
              if (isHidden && !isEditing) return null;

              if (sectionId === 'hero') {
                return (
                  <section
                    key="hero"
                    className="relative overflow-hidden rounded-2xl border border-[#A100FF]/40 p-6 md:p-8"
                    style={{
                      background: `linear-gradient(135deg, ${draft.theme.obsidian} 0%, ${draft.theme.violet}28 50%, ${draft.theme.blue}25 100%)`,
                    }}
                  >
                    <div
                      className="pointer-events-none absolute inset-0 bg-cover bg-center opacity-25"
                      style={{ backgroundImage: `url(${draft.heroBgImage})` }}
                    />
                    <div className="relative space-y-4">
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <span className="inline-block rounded-full border border-[#FFD700]/45 bg-[#050510]/70 px-3 py-1 font-['Orbitron'] text-[10px] tracking-[0.2em] text-[#FFD700]">
                          <EditableInline
                            value={draft.heroBadge}
                            editing={isEditing}
                            active={activeField === 'heroBadge'}
                            onSelect={() => setActiveField('heroBadge')}
                            onChange={(v) => updateField('heroBadge', v)}
                          />
                        </span>
                        {isEditing && (
                          <button
                            type="button"
                            onClick={() => triggerImagePick({ type: 'heroBgImage' })}
                            disabled={uploadingKey === 'heroBgImage'}
                            className="inline-flex items-center gap-1.5 rounded-lg border border-[#FFD700]/50 bg-[#050510]/85 px-2.5 py-1.5 text-[11px] font-medium text-[#FFD700] hover:bg-[#FFD700]/15"
                          >
                            <ImagePlus className="h-3.5 w-3.5" />
                            {uploadingKey === 'heroBgImage' ? 'Envoi…' : 'Changer l’image de fond'}
                          </button>
                        )}
                      </div>

                      <h1 className="font-['Orbitron'] text-2xl font-bold leading-tight text-white md:text-3xl">
                        <div>
                          <EditableInline
                            value={draft.heroLine1}
                            editing={isEditing}
                            active={activeField === 'heroLine1'}
                            onSelect={() => setActiveField('heroLine1')}
                            onChange={(v) => updateField('heroLine1', v)}
                          />
                        </div>
                        <div style={{ color: draft.theme.gold }}>
                          <EditableInline
                            value={draft.heroLine2}
                            editing={isEditing}
                            active={activeField === 'heroLine2'}
                            onSelect={() => setActiveField('heroLine2')}
                            onChange={(v) => updateField('heroLine2', v)}
                          />
                        </div>
                      </h1>

                      <p className="max-w-xl text-sm leading-relaxed text-slate-200">
                        <EditableInline
                          value={draft.heroSubtitle}
                          editing={isEditing}
                          multiline
                          active={activeField === 'heroSubtitle'}
                          onSelect={() => setActiveField('heroSubtitle')}
                          onChange={(v) => updateField('heroSubtitle', v)}
                        />
                      </p>

                      <p className="text-xs italic text-[#d98aff]">
                        «{' '}
                        <EditableInline
                          value={draft.heroRotatingSlogan}
                          editing={isEditing}
                          active={activeField === 'heroRotatingSlogan'}
                          onSelect={() => setActiveField('heroRotatingSlogan')}
                          onChange={(v) => updateField('heroRotatingSlogan', v)}
                        />{' '}
                        »
                      </p>

                      <div className="flex flex-wrap gap-3 pt-2">
                        <span
                          className="rounded-xl px-4 py-2 text-xs font-semibold text-white"
                          style={{ background: `linear-gradient(90deg, ${draft.theme.violet}, ${draft.theme.blue})` }}
                        >
                          <EditableInline
                            value={draft.heroPrimaryCta}
                            editing={isEditing}
                            active={activeField === 'heroPrimaryCta'}
                            onSelect={() => setActiveField('heroPrimaryCta')}
                            onChange={(v) => updateField('heroPrimaryCta', v)}
                          />
                        </span>
                        <span className="rounded-xl border border-[#FFD700]/50 bg-[#050510]/60 px-4 py-2 text-xs font-semibold text-[#FFD700]">
                          <EditableInline
                            value={draft.heroSecondaryCta}
                            editing={isEditing}
                            active={activeField === 'heroSecondaryCta'}
                            onSelect={() => setActiveField('heroSecondaryCta')}
                            onChange={(v) => updateField('heroSecondaryCta', v)}
                          />
                        </span>
                      </div>
                    </div>
                  </section>
                );
              }

              if (sectionId === 'about') {
                return (
                  <section
                    key="about"
                    className={`rounded-2xl border border-white/10 bg-[#0b0d21] p-6 ${
                      isHidden ? 'opacity-45' : ''
                    }`}
                  >
                    {isHidden && <span className="mb-2 inline-block text-[10px] uppercase text-[#FFD700]">Masquée publiquement</span>}
                    <p className="text-[11px] uppercase tracking-[0.2em]" style={{ color: draft.theme.blue }}>
                      <EditableInline
                        value={draft.aboutKicker}
                        editing={isEditing}
                        active={activeField === 'aboutKicker'}
                        onSelect={() => setActiveField('aboutKicker')}
                        onChange={(v) => updateField('aboutKicker', v)}
                      />
                    </p>
                    <h2 className="mt-1 font-['Orbitron'] text-lg font-bold text-white">
                      <EditableInline
                        value={draft.aboutTitle}
                        editing={isEditing}
                        active={activeField === 'aboutTitle'}
                        onSelect={() => setActiveField('aboutTitle')}
                        onChange={(v) => updateField('aboutTitle', v)}
                      />{' '}
                      <span style={{ color: draft.theme.gold }}>
                        <EditableInline
                          value={draft.aboutAccent}
                          editing={isEditing}
                          active={activeField === 'aboutAccent'}
                          onSelect={() => setActiveField('aboutAccent')}
                          onChange={(v) => updateField('aboutAccent', v)}
                        />
                      </span>
                    </h2>
                    <p className="mt-2 text-xs text-slate-300">
                      <EditableInline
                        value={draft.aboutSubtitle}
                        editing={isEditing}
                        multiline
                        active={activeField === 'aboutSubtitle'}
                        onSelect={() => setActiveField('aboutSubtitle')}
                        onChange={(v) => updateField('aboutSubtitle', v)}
                      />
                    </p>
                    <div className="mt-4 rounded-xl border border-white/10 bg-[#050510]/60 p-4 text-xs text-slate-300 space-y-2">
                      <p className="font-semibold text-white">
                        <EditableInline
                          value={draft.aboutCardTitle}
                          editing={isEditing}
                          active={activeField === 'aboutCardTitle'}
                          onSelect={() => setActiveField('aboutCardTitle')}
                          onChange={(v) => updateField('aboutCardTitle', v)}
                        />
                      </p>
                      <p>
                        <EditableInline
                          value={draft.aboutBody1}
                          editing={isEditing}
                          multiline
                          active={activeField === 'aboutBody1'}
                          onSelect={() => setActiveField('aboutBody1')}
                          onChange={(v) => updateField('aboutBody1', v)}
                        />
                      </p>
                      <p>
                        <EditableInline
                          value={draft.aboutBody2}
                          editing={isEditing}
                          multiline
                          active={activeField === 'aboutBody2'}
                          onSelect={() => setActiveField('aboutBody2')}
                          onChange={(v) => updateField('aboutBody2', v)}
                        />
                      </p>
                    </div>
                  </section>
                );
              }

              if (sectionId === 'mission') {
                return (
                  <section
                    key="mission"
                    className={`relative overflow-hidden rounded-2xl border border-[#007BFF]/35 p-6 ${
                      isHidden ? 'opacity-45' : ''
                    }`}
                  >
                    <div
                      className="pointer-events-none absolute inset-0 bg-cover bg-center opacity-25"
                      style={{ backgroundImage: `url(${draft.missionBgImage})` }}
                    />
                    <div className="relative space-y-3">
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <p className="text-[11px] uppercase tracking-[0.2em]" style={{ color: draft.theme.gold }}>
                          <EditableInline
                            value={draft.missionKicker}
                            editing={isEditing}
                            active={activeField === 'missionKicker'}
                            onSelect={() => setActiveField('missionKicker')}
                            onChange={(v) => updateField('missionKicker', v)}
                          />
                        </p>
                        {isEditing && (
                          <button
                            type="button"
                            onClick={() => triggerImagePick({ type: 'missionBgImage' })}
                            className="inline-flex items-center gap-1 rounded-lg border border-white/25 bg-[#050510]/80 px-2.5 py-1 text-[11px] text-white"
                          >
                            <Upload className="h-3 w-3" />
                            Remplacer image
                          </button>
                        )}
                      </div>
                      <h2 className="font-['Orbitron'] text-lg font-bold text-white">
                        <EditableInline
                          value={draft.missionTitle}
                          editing={isEditing}
                          active={activeField === 'missionTitle'}
                          onSelect={() => setActiveField('missionTitle')}
                          onChange={(v) => updateField('missionTitle', v)}
                        />{' '}
                        <span style={{ color: draft.theme.violet }}>
                          <EditableInline
                            value={draft.missionAccent}
                            editing={isEditing}
                            active={activeField === 'missionAccent'}
                            onSelect={() => setActiveField('missionAccent')}
                            onChange={(v) => updateField('missionAccent', v)}
                          />
                        </span>
                      </h2>
                      <p className="text-xs leading-relaxed text-slate-200">
                        <EditableInline
                          value={draft.missionBody}
                          editing={isEditing}
                          multiline
                          active={activeField === 'missionBody'}
                          onSelect={() => setActiveField('missionBody')}
                          onChange={(v) => updateField('missionBody', v)}
                        />
                      </p>
                      <span className="inline-block rounded-xl border border-[#007BFF]/50 bg-[#007BFF]/20 px-3 py-1.5 text-xs text-white">
                        <EditableInline
                          value={draft.missionCta}
                          editing={isEditing}
                          active={activeField === 'missionCta'}
                          onSelect={() => setActiveField('missionCta')}
                          onChange={(v) => updateField('missionCta', v)}
                        />
                      </span>
                    </div>
                  </section>
                );
              }

              if (sectionId === 'featured' || sectionId === 'posters' || sectionId === 'ecosystem') {
                const k = `${sectionId}Kicker` as EditableTextKey;
                const t = `${sectionId}Title` as EditableTextKey;
                const a = `${sectionId}Accent` as EditableTextKey;
                const sub = `${sectionId}Subtitle` as EditableTextKey;
                return (
                  <section
                    key={sectionId}
                    className={`rounded-2xl border border-white/10 bg-[#0b0d21] p-6 ${
                      isHidden ? 'opacity-45' : ''
                    }`}
                  >
                    <p className="text-[11px] uppercase tracking-[0.2em] text-slate-400">
                      <EditableInline
                        value={draft[k]}
                        editing={isEditing}
                        active={activeField === k}
                        onSelect={() => setActiveField(k)}
                        onChange={(v) => updateField(k, v)}
                      />
                    </p>
                    <h2 className="mt-1 font-['Orbitron'] text-lg font-bold text-white">
                      <EditableInline
                        value={draft[t]}
                        editing={isEditing}
                        active={activeField === t}
                        onSelect={() => setActiveField(t)}
                        onChange={(v) => updateField(t, v)}
                      />{' '}
                      <span style={{ color: draft.theme.gold }}>
                        <EditableInline
                          value={draft[a]}
                          editing={isEditing}
                          active={activeField === a}
                          onSelect={() => setActiveField(a)}
                          onChange={(v) => updateField(a, v)}
                        />
                      </span>
                    </h2>
                    <p className="mt-2 text-xs text-slate-300">
                      <EditableInline
                        value={draft[sub]}
                        editing={isEditing}
                        multiline
                        active={activeField === sub}
                        onSelect={() => setActiveField(sub)}
                        onChange={(v) => updateField(sub, v)}
                      />
                    </p>
                  </section>
                );
              }

              // CTA
              return (
                <section
                  key="cta"
                  className={`rounded-2xl border border-[#FFD700]/35 bg-gradient-to-r from-[#A100FF]/20 via-[#050510] to-[#007BFF]/20 p-6 text-center ${
                    isHidden ? 'opacity-45' : ''
                  }`}
                >
                  <p className="text-[11px] uppercase tracking-[0.2em] text-[#FFD700]">
                    <EditableInline
                      value={draft.ctaKicker}
                      editing={isEditing}
                      active={activeField === 'ctaKicker'}
                      onSelect={() => setActiveField('ctaKicker')}
                      onChange={(v) => updateField('ctaKicker', v)}
                    />
                  </p>
                  <h2 className="mt-2 font-['Orbitron'] text-xl font-bold text-white">
                    <EditableInline
                      value={draft.ctaTitle}
                      editing={isEditing}
                      active={activeField === 'ctaTitle'}
                      onSelect={() => setActiveField('ctaTitle')}
                      onChange={(v) => updateField('ctaTitle', v)}
                    />{' '}
                    <span style={{ color: draft.theme.gold }}>
                      <EditableInline
                        value={draft.ctaAccent}
                        editing={isEditing}
                        active={activeField === 'ctaAccent'}
                        onSelect={() => setActiveField('ctaAccent')}
                        onChange={(v) => updateField('ctaAccent', v)}
                      />
                    </span>
                  </h2>
                  <p className="mx-auto mt-2 max-w-lg text-xs text-slate-300">
                    <EditableInline
                      value={draft.ctaBody}
                      editing={isEditing}
                      multiline
                      active={activeField === 'ctaBody'}
                      onSelect={() => setActiveField('ctaBody')}
                      onChange={(v) => updateField('ctaBody', v)}
                    />
                  </p>
                  <div className="mt-4 flex flex-wrap justify-center gap-3">
                    <span className="rounded-xl bg-[#A100FF] px-4 py-2 text-xs font-semibold text-white">
                      <EditableInline
                        value={draft.ctaPrimary}
                        editing={isEditing}
                        active={activeField === 'ctaPrimary'}
                        onSelect={() => setActiveField('ctaPrimary')}
                        onChange={(v) => updateField('ctaPrimary', v)}
                      />
                    </span>
                    <span className="rounded-xl border border-[#FFD700]/50 px-4 py-2 text-xs font-semibold text-[#FFD700]">
                      <EditableInline
                        value={draft.ctaSecondary}
                        editing={isEditing}
                        active={activeField === 'ctaSecondary'}
                        onSelect={() => setActiveField('ctaSecondary')}
                        onChange={(v) => updateField('ctaSecondary', v)}
                      />
                    </span>
                  </div>
                </section>
              );
            })}

            {/* Custom Sections */}
            {draft.customSections.map((sec) => {
              if (!sec.visible && !isEditing) return null;
              return (
                <section
                  key={sec.id}
                  className={`rounded-2xl border border-[#A100FF]/40 bg-[#0d102a] p-6 ${
                    sec.visible ? '' : 'opacity-45'
                  }`}
                >
                  <div className="flex flex-wrap items-start justify-between gap-3">
                    <div className="min-w-0 flex-1 space-y-2">
                      {isEditing ? (
                        <>
                          <input
                            type="text"
                            value={sec.kicker}
                            onChange={(e) => updateCustomSection(sec.id, { kicker: e.target.value })}
                            className="w-full rounded-lg border border-white/15 bg-[#050510] px-2.5 py-1 text-[11px] uppercase tracking-wider text-[#FFD700]"
                            placeholder="Surtitre"
                          />
                          <input
                            type="text"
                            value={sec.title}
                            onChange={(e) => updateCustomSection(sec.id, { title: e.target.value })}
                            className="w-full rounded-lg border border-white/15 bg-[#050510] px-2.5 py-1.5 font-['Orbitron'] text-base font-bold text-white"
                            placeholder="Titre de la section"
                          />
                          <textarea
                            rows={2}
                            value={sec.body}
                            onChange={(e) => updateCustomSection(sec.id, { body: e.target.value })}
                            className="w-full rounded-lg border border-white/15 bg-[#050510] px-2.5 py-1.5 text-xs text-slate-200"
                            placeholder="Description…"
                          />
                          <div className="flex flex-wrap gap-2">
                            <input
                              type="text"
                              value={sec.buttonLabel}
                              onChange={(e) => updateCustomSection(sec.id, { buttonLabel: e.target.value })}
                              className="rounded-lg border border-white/15 bg-[#050510] px-2.5 py-1 text-xs text-white"
                              placeholder="Texte bouton"
                            />
                            <select
                              value={sec.buttonTarget}
                              onChange={(e) =>
                                updateCustomSection(sec.id, {
                                  buttonTarget: e.target.value as PublicPageId,
                                })
                              }
                              className="rounded-lg border border-white/15 bg-[#050510] px-2.5 py-1 text-xs text-white"
                            >
                              {PUBLIC_PAGES.map((p) => (
                                <option key={p.id} value={p.id}>
                                  → {p.label}
                                </option>
                              ))}
                            </select>
                            <button
                              type="button"
                              onClick={() => triggerImagePick({ type: 'custom', customId: sec.id })}
                              className="inline-flex items-center gap-1 rounded-lg border border-[#007BFF]/45 bg-[#007BFF]/15 px-2.5 py-1 text-xs text-sky-200"
                            >
                              <ImagePlus className="h-3.5 w-3.5" />
                              {sec.image ? 'Changer image' : 'Ajouter image'}
                            </button>
                          </div>
                        </>
                      ) : (
                        <>
                          <p className="text-[11px] uppercase tracking-[0.2em] text-[#FFD700]">{sec.kicker}</p>
                          <h3 className="font-['Orbitron'] text-lg font-bold text-white">{sec.title}</h3>
                          <p className="text-xs text-slate-300">{sec.body}</p>
                          <span className="inline-block rounded-xl bg-[#A100FF] px-3 py-1.5 text-xs text-white">
                            {sec.buttonLabel}
                          </span>
                        </>
                      )}
                    </div>
                    {sec.image && (
                      <img
                        src={sec.image}
                        alt={sec.title}
                        className="h-24 w-32 rounded-xl border border-white/15 object-cover"
                      />
                    )}
                  </div>
                </section>
              );
            })}
          </div>
        </div>

        {/* Control Panel */}
        <div className="flex flex-col rounded-2xl border border-white/10 bg-[#0a0c20]/95 xl:col-span-4">
          <div className="grid grid-cols-3 border-b border-white/10 p-1.5">
            {[
              { id: 'sections' as const, label: 'Sections' },
              { id: 'colors' as const, label: 'Couleurs' },
              { id: 'pages' as const, label: 'Pages' },
            ].map((t) => (
              <button
                key={t.id}
                type="button"
                onClick={() => setSideTab(t.id)}
                className={`rounded-lg py-2 text-xs font-medium transition ${
                  sideTab === t.id
                    ? 'bg-[#A100FF]/25 text-white border border-[#A100FF]/45'
                    : 'text-slate-400 hover:text-white'
                }`}
              >
                {t.label}
              </button>
            ))}
          </div>

          <div className="flex-1 space-y-4 p-4">
            {sideTab === 'sections' && (
              <>
                <div className="flex items-center justify-between">
                  <p className="font-['Orbitron'] text-[11px] uppercase tracking-wider text-slate-300">
                    Ordre & visibilité
                  </p>
                  {canEdit && (
                    <button
                      type="button"
                      onClick={addCustomSection}
                      className="inline-flex items-center gap-1 rounded-lg border border-[#A100FF]/45 bg-[#A100FF]/15 px-2.5 py-1 text-[11px] font-medium text-purple-200 hover:bg-[#A100FF]/25"
                    >
                      <Plus className="h-3.5 w-3.5" />
                      Section
                    </button>
                  )}
                </div>

                <div className="space-y-2">
                  {draft.sectionOrder.map((id, index) => {
                    const hidden = draft.hiddenSections.includes(id);
                    return (
                      <div
                        key={id}
                        className="flex items-center justify-between gap-2 rounded-xl border border-white/10 bg-[#050510]/70 px-3 py-2 text-xs"
                      >
                        <span className={hidden ? 'text-slate-500 line-through' : 'text-slate-200'}>
                          {SECTION_LABELS[id]}
                        </span>
                        {canEdit && (
                          <div className="flex items-center gap-1">
                            <button
                              type="button"
                              onClick={() => moveBuiltinSection(id, -1)}
                              disabled={index === 0}
                              className="rounded p-1 text-slate-400 hover:bg-white/10 hover:text-white disabled:opacity-30"
                              aria-label="Monter"
                            >
                              <ArrowUp className="h-3.5 w-3.5" />
                            </button>
                            <button
                              type="button"
                              onClick={() => moveBuiltinSection(id, 1)}
                              disabled={index === draft.sectionOrder.length - 1}
                              className="rounded p-1 text-slate-400 hover:bg-white/10 hover:text-white disabled:opacity-30"
                              aria-label="Descendre"
                            >
                              <ArrowDown className="h-3.5 w-3.5" />
                            </button>
                            {id !== 'hero' && (
                              <button
                                type="button"
                                onClick={() => toggleBuiltinVisibility(id)}
                                className="rounded p-1 text-slate-400 hover:bg-white/10 hover:text-[#FFD700]"
                                aria-label={hidden ? 'Afficher' : 'Masquer'}
                              >
                                {hidden ? <EyeOff className="h-3.5 w-3.5" /> : <Eye className="h-3.5 w-3.5" />}
                              </button>
                            )}
                          </div>
                        )}
                      </div>
                    );
                  })}
                </div>

                {draft.customSections.length > 0 && (
                  <div className="space-y-2 border-t border-white/10 pt-3">
                    <p className="font-['Orbitron'] text-[11px] uppercase tracking-wider text-[#FFD700]">
                      Sections ajoutées ({draft.customSections.length})
                    </p>
                    {draft.customSections.map((sec) => (
                      <div
                        key={sec.id}
                        className="flex items-center justify-between gap-2 rounded-xl border border-[#A100FF]/30 bg-[#050510]/70 px-3 py-2 text-xs"
                      >
                        <span className="truncate text-slate-200">{sec.title}</span>
                        {canEdit && (
                          <div className="flex items-center gap-1">
                            <button
                              type="button"
                              onClick={() => updateCustomSection(sec.id, { visible: !sec.visible })}
                              className="rounded p-1 text-slate-400 hover:text-[#FFD700]"
                              aria-label="Visibilité"
                            >
                              {sec.visible ? <Eye className="h-3.5 w-3.5" /> : <EyeOff className="h-3.5 w-3.5" />}
                            </button>
                            <button
                              type="button"
                              onClick={() => removeCustomSection(sec.id)}
                              className="rounded p-1 text-red-400 hover:bg-red-500/15"
                              aria-label="Supprimer"
                            >
                              <Trash2 className="h-3.5 w-3.5" />
                            </button>
                          </div>
                        )}
                      </div>
                    ))}
                  </div>
                )}
              </>
            )}

            {sideTab === 'colors' && (
              <div className="space-y-4">
                <div className="flex items-center gap-2 text-xs text-slate-300">
                  <Palette className="h-4 w-4 text-[#A100FF]" />
                  <span>Identité chromatique officielle</span>
                </div>
                {(
                  [
                    { key: 'obsidian', label: 'Noir profond', defaultHex: '#050510' },
                    { key: 'violet', label: 'Violet néon', defaultHex: '#A100FF' },
                    { key: 'blue', label: 'Bleu électrique', defaultHex: '#007BFF' },
                    { key: 'gold', label: 'Or impérial', defaultHex: '#FFD700' },
                  ] as const
                ).map((item) => (
                  <label
                    key={item.key}
                    className="flex items-center justify-between gap-3 rounded-xl border border-white/10 bg-[#050510]/70 p-3 text-xs"
                  >
                    <div>
                      <p className="font-medium text-white">{item.label}</p>
                      <p className="font-['JetBrains_Mono'] text-[11px] text-slate-400">
                        {draft.theme[item.key]}
                      </p>
                    </div>
                    <input
                      type="color"
                      disabled={!canEdit}
                      value={draft.theme[item.key]}
                      onChange={(e) =>
                        updateField('theme', {
                          ...draft.theme,
                          [item.key]: e.target.value,
                        })
                      }
                      className="h-9 w-12 cursor-pointer rounded border border-white/20 bg-transparent"
                    />
                  </label>
                ))}
                {canEdit && (
                  <button
                    type="button"
                    onClick={() =>
                      updateField('theme', {
                        obsidian: '#050510',
                        violet: '#A100FF',
                        blue: '#007BFF',
                        gold: '#FFD700',
                      })
                    }
                    className="w-full rounded-xl border border-white/15 py-2 text-xs text-slate-300 hover:border-[#FFD700]/45 hover:text-[#FFD700]"
                  >
                    Restaurer les couleurs officielles
                  </button>
                )}
              </div>
            )}

            {sideTab === 'pages' && (
              <div className="space-y-2.5">
                <p className="text-xs text-slate-400">
                  Ouvrir une page publique pour vérifier vos modifications publiées en direct :
                </p>
                {PUBLIC_PAGES.map((p) => (
                  <button
                    key={p.id}
                    type="button"
                    onClick={() => onOpenPublicPage(p.id)}
                    className="flex w-full items-center justify-between rounded-xl border border-white/10 bg-[#050510]/70 px-3.5 py-2.5 text-xs font-medium text-slate-200 transition hover:border-[#007BFF]/55 hover:text-white"
                  >
                    <span>{p.label}</span>
                    <ExternalLink className="h-3.5 w-3.5 text-[#007BFF]" />
                  </button>
                ))}
                <div className="mt-4 rounded-xl border border-emerald-500/25 bg-emerald-500/10 p-3 text-[11px] leading-relaxed text-emerald-200">
                  <Check className="mb-1 inline h-3.5 w-3.5 mr-1" />
                  Les modifications non publiées restent strictement privées dans votre brouillon.
                </div>
              </div>
            )}
          </div>
        </div>
      </div>

      <ConfirmDialog
        open={confirmPublish}
        title="Publier sur le site public ?"
        description="Toutes les modifications du brouillon (textes, images, ordre des sections et couleurs) deviendront immédiatement visibles par les visiteurs."
        confirmLabel="Publier maintenant"
        danger={false}
        busy={publishing}
        onCancel={() => setConfirmPublish(false)}
        onConfirm={handlePublish}
      />

      <ConfirmDialog
        open={confirmDiscard}
        title="Annuler le brouillon ?"
        description="Toutes vos modifications non publiées seront remplacées par la version actuellement en ligne."
        confirmLabel="Annuler le brouillon"
        danger
        busy={saving}
        onCancel={() => setConfirmDiscard(false)}
        onConfirm={handleDiscardDraft}
      />
    </div>
  );
}
