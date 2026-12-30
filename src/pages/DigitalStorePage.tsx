import { useMemo, useState } from 'react';
import { Check, Lock, ShoppingBag, X } from 'lucide-react';
import { DigitalArtPreview } from '../components/DigitalArtPreview';
import { getLanguageMeta } from '../data/i18n';
import { useStore } from '../hooks/useStore';
import type { DigitalCategory, DigitalProduct } from '../types';
import { formatMoney } from '../utils/commerce';

const CATEGORIES: Array<{ id: 'all' | DigitalCategory; label: string }> = [
  { id: 'all', label: 'Tout le Digital Store' },
  { id: 'ebooks', label: 'E-books' },
  { id: 'guides', label: 'Guides' },
  { id: 'templates', label: 'Templates' },
  { id: 'wallpapers', label: 'Wallpapers' },
  { id: 'designs', label: 'Designs & 3D' },
];

export function DigitalStorePage() {
  const { currency, language, addToCart, digitalProducts } = useStore();
  const locale = getLanguageMeta(language).locale;

  const [category, setCategory] = useState<'all' | DigitalCategory>('all');
  const [selected, setSelected] = useState<DigitalProduct | null>(null);

  const items = useMemo(
    () =>
      category === 'all'
        ? digitalProducts
        : digitalProducts.filter((d) => d.category === category),
    [category, digitalProducts]
  );

  return (
    <div className="xenyx-page-enter max-w-[1440px] mx-auto px-4 sm:px-6 py-12 sm:py-16 space-y-10">
      <div className="flex flex-col md:flex-row md:items-end justify-between gap-6 pb-8 border-b border-white/10">
        <div>
          <p className="text-xs font-display tracking-[0.24em] text-[#007BFF] uppercase">
            Boutique Numérique Distincte
          </p>
          <h1 className="mt-2 font-display text-3xl sm:text-5xl font-bold text-white">
            Digital Store
          </h1>
          <p className="mt-2 text-sm sm:text-base text-slate-300 max-w-2xl">
            E-books, guides numériques, templates, wallpapers 8K et ressources de design.
            Livraison numérique sécurisée prévue après validation du prestataire de paiement.
          </p>
        </div>

        <p className="inline-flex items-center gap-2 text-xs text-slate-400 whitespace-nowrap">
          <Lock className="w-3.5 h-3.5 text-[#FFD700]" />
          <span>Liens de téléchargement signés (après paiement)</span>
        </p>
      </div>

      {/* Category tabs */}
      <div className="flex flex-wrap gap-2" role="tablist" aria-label="Catégories Digital Store">
        {CATEGORIES.map((cat) => (
          <button
            key={cat.id}
            type="button"
            role="tab"
            aria-selected={category === cat.id}
            onClick={() => setCategory(cat.id)}
            className={`px-4 py-2 text-xs font-medium border transition-colors cursor-pointer ${
              category === cat.id
                ? 'bg-[#007BFF]/30 border-[#FFD700] text-white'
                : 'bg-[#080818] border-white/15 text-slate-300 hover:border-[#A100FF]'
            }`}
          >
            {cat.label}
          </button>
        ))}
      </div>

      {/* Digital cards */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-7">
        {items.map((item) => (
          <div key={item.id} className="xenyx-tilt-wrap h-full">
            <article className="xenyx-tilt-card xenyx-panel-blue xenyx-sheen group h-full flex flex-col">
              <button
                type="button"
                onClick={() => setSelected(item)}
                aria-label={`Aperçu de ${item.title}`}
                className="aspect-[4/3] w-full block cursor-pointer"
              >
                <DigitalArtPreview item={item} className="w-full h-full" />
              </button>

              <div className="p-5 flex-1 flex flex-col">
                <div className="text-xs text-slate-400 flex items-center gap-2">
                  <span className="capitalize">{item.category}</span>
                  <span aria-hidden="true">·</span>
                  <span>{item.fileSize}</span>
                </div>

                <h2 className="mt-2 font-display text-lg font-semibold text-white">
                  <button
                    type="button"
                    onClick={() => setSelected(item)}
                    className="text-left hover:text-[#FFD700] transition-colors cursor-pointer"
                  >
                    {item.title}
                  </button>
                </h2>

                <p className="mt-1.5 text-sm text-slate-400 line-clamp-2 leading-relaxed">
                  {item.description}
                </p>

                <div className="mt-auto pt-5 border-t border-white/10 flex items-center justify-between gap-3">
                  <div>
                    <p className="font-mono text-base font-semibold text-[#FFD700] tabular-nums">
                      {formatMoney(item.priceUsd, currency, locale)}
                    </p>
                    <p className="text-[11px] text-slate-400">{item.format}</p>
                  </div>

                  <button
                    type="button"
                    onClick={() =>
                      addToCart({
                        key: item.id,
                        itemId: item.id,
                        type: 'digital',
                        name: item.title,
                        priceUsd: item.priceUsd,
                        image: item.coverImage,
                        accent: item.accent,
                      })
                    }
                    className="inline-flex items-center gap-2 px-3.5 py-2 text-xs font-medium text-white bg-[#007BFF]/30 hover:bg-[#A100FF]/45 border border-[#007BFF] hover:border-[#FFD700] transition-colors whitespace-nowrap shrink-0 cursor-pointer"
                  >
                    <ShoppingBag className="w-3.5 h-3.5 text-[#FFD700]" />
                    Ajouter
                  </button>
                </div>
              </div>
            </article>
          </div>
        ))}
      </div>

      {/* Digital item preview modal */}
      {selected && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/80 p-4 overflow-y-auto"
          role="dialog"
          aria-modal="true"
          aria-label={selected.title}
        >
          <div className="relative w-full max-w-3xl bg-[#070718] border border-[#007BFF]/55 shadow-2xl my-auto">
            <button
              type="button"
              onClick={() => setSelected(null)}
              aria-label="Fermer la fiche numérique"
              className="absolute top-4 right-4 z-10 p-2 bg-[#050510] border border-white/20 text-slate-200 hover:border-[#FFD700] cursor-pointer"
            >
              <X className="w-5 h-5" />
            </button>

            <div className="grid grid-cols-1 md:grid-cols-12">
              <div className="md:col-span-5 min-h-[240px]">
                <DigitalArtPreview item={selected} className="w-full h-full min-h-[240px]" />
              </div>

              <div className="md:col-span-7 p-6 sm:p-7 space-y-4">
                <p className="text-xs text-[#007BFF] uppercase font-display tracking-[0.16em]">
                  {selected.category} · {selected.format}
                </p>
                <h2 className="font-display text-2xl font-bold text-white">
                  {selected.title}
                </h2>
                <p className="font-mono text-2xl font-semibold text-[#FFD700] tabular-nums">
                  {formatMoney(selected.priceUsd, currency, locale)}
                </p>
                <p className="text-sm text-slate-300 leading-relaxed">
                  {selected.description}
                </p>

                <ul className="space-y-2 text-xs text-slate-200">
                  {selected.highlights.map((h) => (
                    <li key={h} className="flex items-center gap-2">
                      <Check className="w-4 h-4 text-[#FFD700] shrink-0" />
                      <span>{h}</span>
                    </li>
                  ))}
                </ul>

                <p className="text-[11px] text-slate-400">
                  Licence : {selected.license} · Poids : {selected.fileSize}
                </p>

                <button
                  type="button"
                  onClick={() => {
                    addToCart({
                      key: selected.id,
                      itemId: selected.id,
                      type: 'digital',
                      name: selected.title,
                      priceUsd: selected.priceUsd,
                      image: selected.coverImage,
                      accent: selected.accent,
                    });
                    setSelected(null);
                  }}
                  className="w-full inline-flex items-center justify-center gap-2 py-3 text-sm font-semibold text-white bg-[#007BFF] hover:bg-[#A100FF] transition-colors cursor-pointer"
                >
                  <ShoppingBag className="w-4 h-4 text-[#FFD700]" />
                  Ajouter au panier
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
