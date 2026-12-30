import { useEffect, useState } from 'react';
import { Heart, ShieldCheck, ShoppingBag, X } from 'lucide-react';
import { getLanguageMeta, getTranslations } from '../data/i18n';
import { useStore } from '../hooks/useStore';
import type { Product } from '../types';
import { formatMoney } from '../utils/commerce';

interface ProductModalProps {
  product: Product | null;
  onClose: () => void;
}

export function ProductModal({ product, onClose }: ProductModalProps) {
  const { currency, language, wishlist, toggleWishlist, addToCart } = useStore();
  const t = getTranslations(language);
  const locale = getLanguageMeta(language).locale;

  const [selectedImage, setSelectedImage] = useState(0);
  const [selectedSize, setSelectedSize] = useState('');
  const [selectedColor, setSelectedColor] = useState('');

  useEffect(() => {
    if (!product) return;
    setSelectedImage(0);
    setSelectedSize(product.sizes[0] ?? 'Unique');
    setSelectedColor(product.colors[0] ?? 'Obsidienne');
  }, [product]);

  if (!product) return null;
  const isFav = wishlist.includes(product.id);
  const gallery = product.gallery.length > 0 ? product.gallery : [product.image];

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/80 p-4 overflow-y-auto"
      role="dialog"
      aria-modal="true"
      aria-label={product.name}
    >
      <div className="relative w-full max-w-4xl bg-[#070718] border border-[#A100FF]/45 shadow-2xl my-auto">
        <button
          type="button"
          onClick={onClose}
          aria-label="Fermer la fiche produit"
          className="absolute top-4 right-4 z-10 p-2 bg-[#050510] border border-white/20 text-slate-200 hover:border-[#FFD700] hover:text-white cursor-pointer"
        >
          <X className="w-5 h-5" />
        </button>

        <div className="grid grid-cols-1 md:grid-cols-12">
          {/* Gallery */}
          <div className="md:col-span-6 p-5 bg-[#050510] border-b md:border-b-0 md:border-r border-white/10">
            <div className="aspect-[4/3] w-full overflow-hidden border border-white/10">
              <img
                src={gallery[selectedImage]}
                alt={product.name}
                referrerPolicy="no-referrer"
                className="w-full h-full object-cover"
              />
            </div>

            {gallery.length > 1 && (
              <div className="mt-3 flex gap-2.5">
                {gallery.map((img, idx) => (
                  <button
                    key={img + idx}
                    type="button"
                    onClick={() => setSelectedImage(idx)}
                    aria-label={`Afficher l’image ${idx + 1}`}
                    className={`w-20 h-16 overflow-hidden border cursor-pointer ${
                      selectedImage === idx
                        ? 'border-[#FFD700]'
                        : 'border-white/15 opacity-65 hover:opacity-100'
                    }`}
                  >
                    <img
                      src={img}
                      alt=""
                      referrerPolicy="no-referrer"
                      className="w-full h-full object-cover"
                    />
                  </button>
                ))}
              </div>
            )}
          </div>

          {/* Contiguous Purchase Module */}
          <div className="md:col-span-6 p-6 sm:p-7 flex flex-col">
            <div className="text-xs text-slate-400 flex items-center gap-2">
              <span>{product.vendorName}</span>
              <span aria-hidden="true">·</span>
              <span className="text-[#FFD700]">{product.edition ?? 'Collection Prime'}</span>
            </div>

            <h2 className="mt-2 font-display text-2xl font-bold text-white">
              {product.name}
            </h2>

            <p className="mt-3 font-mono text-2xl font-semibold text-[#FFD700] tabular-nums">
              {formatMoney(product.priceUsd, currency, locale)}
            </p>

            <p className="mt-4 text-sm text-slate-300 leading-relaxed">
              {product.description}
            </p>

            <div className="mt-4 text-xs text-slate-400">
              <span>Matière : </span>
              <span className="text-slate-200">{product.material}</span>
            </div>

            {/* Size selector */}
            <div className="mt-5">
              <p className="text-xs font-display tracking-[0.14em] text-slate-300 uppercase mb-2">
                Taille / Format
              </p>
              <div className="flex flex-wrap gap-2">
                {product.sizes.map((size) => (
                  <button
                    key={size}
                    type="button"
                    onClick={() => setSelectedSize(size)}
                    className={`min-w-[44px] px-3 py-2 text-xs font-medium border transition-colors cursor-pointer ${
                      selectedSize === size
                        ? 'bg-[#A100FF]/30 border-[#FFD700] text-white'
                        : 'border-white/15 text-slate-300 hover:border-[#007BFF]'
                    }`}
                  >
                    {size}
                  </button>
                ))}
              </div>
            </div>

            {/* Color selector */}
            <div className="mt-4">
              <p className="text-xs font-display tracking-[0.14em] text-slate-300 uppercase mb-2">
                Variante / Couleur
              </p>
              <div className="flex flex-wrap gap-2">
                {product.colors.map((color) => (
                  <button
                    key={color}
                    type="button"
                    onClick={() => setSelectedColor(color)}
                    className={`px-3 py-2 text-xs font-medium border transition-colors cursor-pointer ${
                      selectedColor === color
                        ? 'bg-[#007BFF]/30 border-[#FFD700] text-white'
                        : 'border-white/15 text-slate-300 hover:border-[#A100FF]'
                    }`}
                  >
                    {color}
                  </button>
                ))}
              </div>
            </div>

            <div className="mt-6 pt-5 border-t border-white/10 flex items-center gap-3">
              <button
                type="button"
                onClick={() => {
                  addToCart({
                    key: `${product.id}-${selectedSize}-${selectedColor}`,
                    itemId: product.id,
                    type: 'physical',
                    name: product.name,
                    priceUsd: product.priceUsd,
                    image: product.image,
                    size: selectedSize,
                    color: selectedColor,
                  });
                  onClose();
                }}
                className="flex-1 inline-flex items-center justify-center gap-2 px-5 py-3 text-sm font-semibold text-white bg-[#A100FF] hover:bg-[#8900d9] transition-colors cursor-pointer"
              >
                <ShoppingBag className="w-4 h-4 text-[#FFD700]" />
                {t.addToCart}
              </button>

              <button
                type="button"
                onClick={() => toggleWishlist(product.id)}
                aria-label={isFav ? 'Retirer des favoris' : 'Ajouter aux favoris'}
                className={`p-3 border transition-colors cursor-pointer ${
                  isFav
                    ? 'bg-[#A100FF]/35 border-[#FFD700] text-[#FFD700]'
                    : 'border-white/20 text-slate-200 hover:border-[#FFD700]'
                }`}
              >
                <Heart className="w-5 h-5" fill={isFav ? 'currentColor' : 'none'} />
              </button>
            </div>

            <p className="mt-3 text-[11px] text-slate-400 flex items-center gap-1.5">
              <ShieldCheck className="w-3.5 h-3.5 text-[#007BFF]" />
              <span>
                Disponibilité : {product.stock} unités · Expédition internationale depuis Haïti
              </span>
            </p>
          </div>
        </div>
      </div>
    </div>
  );
}
