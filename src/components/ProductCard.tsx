import { Heart, ShoppingBag } from 'lucide-react';
import { getLanguageMeta, getTranslations } from '../data/i18n';
import { useStore } from '../hooks/useStore';
import type { Product } from '../types';
import { formatMoney } from '../utils/commerce';

interface ProductCardProps {
  product: Product;
  onSelect: (product: Product) => void;
  floatDelay?: boolean;
}

const CATEGORY_LABEL: Record<Product['category'], string> = {
  clothing: 'Vêtements',
  shoes: 'Chaussures',
  accessories: 'Accessoires',
  premium: 'Produits Premium',
  digital: 'Digital Store',
};

export function ProductCard({ product, onSelect, floatDelay = false }: ProductCardProps) {
  const { currency, language, wishlist, toggleWishlist, addToCart } = useStore();
  const t = getTranslations(language);
  const locale = getLanguageMeta(language).locale;
  const isFav = wishlist.includes(product.id);

  return (
    <div className={`xenyx-tilt-wrap h-full ${floatDelay ? 'xenyx-float-delayed' : ''}`}>
      <article className="xenyx-tilt-card xenyx-panel xenyx-sheen group h-full flex flex-col">
        <div className="relative aspect-[4/3] w-full overflow-hidden bg-[#060616]">
          <button
            type="button"
            onClick={() => onSelect(product)}
            aria-label={`Voir la fiche de ${product.name}`}
            className="w-full h-full block cursor-pointer"
          >
            <img
              src={product.image}
              alt={product.name}
              referrerPolicy="no-referrer"
              className="w-full h-full object-cover transition-transform duration-700 group-hover:scale-105"
            />
          </button>

          <button
            type="button"
            onClick={() => toggleWishlist(product.id)}
            aria-label={
              isFav
                ? `Retirer ${product.name} des favoris`
                : `Ajouter ${product.name} aux favoris`
            }
            className={`absolute top-3 right-3 p-2.5 border transition-colors cursor-pointer ${
              isFav
                ? 'bg-[#A100FF]/80 border-[#FFD700] text-[#FFD700]'
                : 'bg-[#050510]/85 border-white/15 text-slate-200 hover:border-[#FFD700] hover:text-[#FFD700]'
            }`}
          >
            <Heart className="w-4 h-4" fill={isFav ? 'currentColor' : 'none'} />
          </button>

          <div className="pointer-events-none absolute inset-x-0 bottom-0 h-16 bg-gradient-to-t from-[#080818] to-transparent" />
        </div>

        <div className="p-5 flex-1 flex flex-col">
          <div className="text-xs text-slate-400 flex items-center gap-2">
            <span>{CATEGORY_LABEL[product.category]}</span>
            {product.edition && (
              <>
                <span aria-hidden="true">·</span>
                <span className="text-[#FFD700]">{product.edition}</span>
              </>
            )}
          </div>

          <h3 className="mt-2 font-display text-lg font-semibold text-white leading-snug">
            <button
              type="button"
              onClick={() => onSelect(product)}
              className="text-left hover:text-[#FFD700] transition-colors cursor-pointer"
            >
              {product.name}
            </button>
          </h3>

          <p className="mt-1.5 text-sm text-slate-400 line-clamp-2 leading-relaxed">
            {product.description}
          </p>

          <div className="mt-auto pt-5 flex items-center justify-between gap-3 border-t border-white/10">
            <div>
              <p className="font-mono text-base font-semibold text-white tabular-nums">
                {formatMoney(product.priceUsd, currency, locale)}
              </p>
              <p className="text-[11px] text-slate-400 tabular-nums">
                {product.stock > 0 ? `${product.stock} en stock` : 'Rupture'}
              </p>
            </div>

            <button
              type="button"
              disabled={product.stock <= 0}
              onClick={() =>
                addToCart({
                  key: `${product.id}-${product.sizes[0]}-${product.colors[0]}`,
                  itemId: product.id,
                  type: 'physical',
                  name: product.name,
                  priceUsd: product.priceUsd,
                  image: product.image,
                  size: product.sizes[0],
                  color: product.colors[0],
                })
              }
              className="inline-flex items-center gap-2 px-3.5 py-2 text-xs font-medium text-white bg-[#007BFF]/25 hover:bg-[#A100FF]/45 border border-[#007BFF]/70 hover:border-[#FFD700] transition-colors whitespace-nowrap shrink-0 cursor-pointer disabled:opacity-40"
            >
              <ShoppingBag className="w-3.5 h-3.5 text-[#FFD700]" />
              {t.addToCart}
            </button>
          </div>
        </div>
      </article>
    </div>
  );
}
