import { useMemo, useState } from 'react';
import { Search, SlidersHorizontal } from 'lucide-react';
import { ProductCard } from '../components/ProductCard';
import { getLanguageMeta } from '../data/i18n';
import { useStore } from '../hooks/useStore';
import type { Product, ProductCategory } from '../types';
import { filterProducts, formatMoney } from '../utils/commerce';

interface ShopPageProps {
  onSelectProduct: (product: Product) => void;
}

const CATEGORIES: Array<{ id: 'all' | ProductCategory; label: string }> = [
  { id: 'all', label: 'Tout voir' },
  { id: 'clothing', label: 'Vêtements' },
  { id: 'shoes', label: 'Chaussures' },
  { id: 'accessories', label: 'Accessoires' },
  { id: 'premium', label: 'Produits Premium' },
  { id: 'digital', label: 'Digital Store' },
];

export function ShopPage({ onSelectProduct }: ShopPageProps) {
  const { currency, language, products } = useStore();
  const locale = getLanguageMeta(language).locale;

  const [category, setCategory] = useState<'all' | ProductCategory>('all');
  const [query, setQuery] = useState('');
  const [maxPriceUsd, setMaxPriceUsd] = useState(1500);
  const [size, setSize] = useState('all');
  const [color, setColor] = useState('all');
  const [sortBy, setSortBy] = useState<'featured' | 'price-asc' | 'price-desc'>('featured');

  const allSizes = useMemo(
    () => Array.from(new Set(products.flatMap((p) => p.sizes))),
    [products]
  );
  const allColors = useMemo(
    () => Array.from(new Set(products.flatMap((p) => p.colors))),
    [products]
  );

  const filtered = useMemo(
    () =>
      filterProducts(products, {
        category,
        query,
        maxPriceUsd,
        size,
        color,
        sortBy,
      }),
    [category, color, maxPriceUsd, products, query, size, sortBy]
  );

  const resetFilters = () => {
    setCategory('all');
    setQuery('');
    setMaxPriceUsd(1500);
    setSize('all');
    setColor('all');
    setSortBy('featured');
  };

  return (
    <div className="xenyx-page-enter max-w-[1440px] mx-auto px-4 sm:px-6 py-12 sm:py-16">
      <div className="flex flex-col md:flex-row md:items-end justify-between gap-6 pb-8 border-b border-white/10">
        <div>
          <p className="text-xs font-display tracking-[0.22em] text-[#FFD700] uppercase">
            Boutique Internationale
          </p>
          <h1 className="mt-2 font-display text-3xl sm:text-4xl font-bold text-white">
            Vêtements, Chaussures & Accessoires
          </h1>
          <p className="mt-2 text-sm text-slate-400 max-w-2xl">
            Pièces physiques sélectionnées et expédiées depuis Haïti vers l’international. Prix
            affichés dans la devise choisie via le globe.
          </p>
        </div>

        <p className="text-xs text-slate-400 font-mono tabular-nums whitespace-nowrap">
          {filtered.length} {filtered.length > 1 ? 'pièces disponibles' : 'pièce disponible'}
        </p>
      </div>

      {/* Category tabs & Search / Filters */}
      <div className="py-6 space-y-5">
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
          <div className="flex flex-wrap gap-2" role="tablist" aria-label="Catégories boutique">
            {CATEGORIES.map((cat) => (
              <button
                key={cat.id}
                type="button"
                role="tab"
                aria-selected={category === cat.id}
                onClick={() => setCategory(cat.id)}
                className={`px-4 py-2 text-xs font-medium border transition-colors whitespace-nowrap cursor-pointer ${
                  category === cat.id
                    ? 'bg-[#A100FF]/30 border-[#FFD700] text-white'
                    : 'bg-[#080818] border-white/15 text-slate-300 hover:border-[#007BFF]'
                }`}
              >
                {cat.label}
              </button>
            ))}
          </div>

          <div className="relative w-full lg:w-80">
            <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
            <input
              type="search"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Rechercher un article, matière..."
              aria-label="Rechercher dans la boutique"
              className="w-full pl-9 pr-4 py-2.5 text-sm bg-[#080818] border border-white/15 focus:border-[#FFD700] focus:outline-none text-white placeholder:text-slate-500"
            />
          </div>
        </div>

        {/* Advanced filters row */}
        <div className="xenyx-panel p-4 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-4 items-end">
          <div>
            <label htmlFor="filter-price" className="block text-xs text-slate-300 mb-1.5">
              Prix max :{' '}
              <span className="font-mono text-[#FFD700] tabular-nums">
                {formatMoney(maxPriceUsd, currency, locale)}
              </span>
            </label>
            <input
              id="filter-price"
              type="range"
              min={150}
              max={1500}
              step={25}
              value={maxPriceUsd}
              onChange={(e) => setMaxPriceUsd(Number(e.target.value))}
              className="w-full accent-[#A100FF]"
            />
          </div>

          <div>
            <label htmlFor="filter-size" className="block text-xs text-slate-300 mb-1.5">
              Taille / Format
            </label>
            <select
              id="filter-size"
              value={size}
              onChange={(e) => setSize(e.target.value)}
              className="w-full px-3 py-2 text-xs bg-[#050510] border border-white/15 text-slate-100 focus:border-[#007BFF] focus:outline-none"
            >
              <option value="all">Toutes les tailles</option>
              {allSizes.map((s) => (
                <option key={s} value={s}>
                  {s}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label htmlFor="filter-color" className="block text-xs text-slate-300 mb-1.5">
              Couleur
            </label>
            <select
              id="filter-color"
              value={color}
              onChange={(e) => setColor(e.target.value)}
              className="w-full px-3 py-2 text-xs bg-[#050510] border border-white/15 text-slate-100 focus:border-[#007BFF] focus:outline-none"
            >
              <option value="all">Toutes les couleurs</option>
              {allColors.map((c) => (
                <option key={c} value={c}>
                  {c}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label htmlFor="filter-sort" className="block text-xs text-slate-300 mb-1.5">
              Trier par
            </label>
            <select
              id="filter-sort"
              value={sortBy}
              onChange={(e) => setSortBy(e.target.value as typeof sortBy)}
              className="w-full px-3 py-2 text-xs bg-[#050510] border border-white/15 text-slate-100 focus:border-[#007BFF] focus:outline-none"
            >
              <option value="featured">Sélection Signature</option>
              <option value="price-asc">Prix croissant</option>
              <option value="price-desc">Prix décroissant</option>
            </select>
          </div>

          <button
            type="button"
            onClick={resetFilters}
            className="inline-flex items-center justify-center gap-1.5 px-3 py-2 text-xs text-slate-300 hover:text-[#FFD700] border border-white/15 hover:border-[#FFD700]/60 transition-colors cursor-pointer"
          >
            <SlidersHorizontal className="w-3.5 h-3.5" />
            Réinitialiser
          </button>
        </div>
      </div>

      {/* Product Grid */}
      {filtered.length === 0 ? (
        <div className="xenyx-panel py-16 text-center space-y-3">
          <p className="text-base text-slate-300">
            Aucun article ne correspond à ces critères de recherche.
          </p>
          <button
            type="button"
            onClick={resetFilters}
            className="px-5 py-2.5 text-xs font-medium text-white bg-[#A100FF]/35 border border-[#A100FF] cursor-pointer"
          >
            Afficher toute la collection
          </button>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-7 pt-2">
          {filtered.map((product) => (
            <ProductCard
              key={product.id}
              product={product}
              onSelect={onSelectProduct}
            />
          ))}
        </div>
      )}
    </div>
  );
}
