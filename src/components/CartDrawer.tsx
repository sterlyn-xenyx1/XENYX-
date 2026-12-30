import { useState } from 'react';
import {
  AlertTriangle,
  CheckCircle2,
  Minus,
  Plus,
  ShoppingBag,
  Trash2,
  X,
} from 'lucide-react';
import { getLanguageMeta, getTranslations } from '../data/i18n';
import { useStore } from '../hooks/useStore';
import type { OrderRecord, PaymentMethodId } from '../types';
import {
  calculateCartTotals,
  formatMoney,
  validateEmail,
  validateShippingAddress,
} from '../utils/commerce';

const PAYMENT_OPTIONS: Array<{
  id: PaymentMethodId;
  label: string;
  desc: string;
}> = [
  {
    id: 'moncash',
    label: 'MonCash (Haïti)',
    desc: 'Intégration Digicel prévue — en attente de configuration marchand.',
  },
  {
    id: 'natcash',
    label: 'NatCash (Haïti)',
    desc: 'Intégration Natcom prévue — en attente de configuration marchand.',
  },
  {
    id: 'cod',
    label: 'Paiement à la livraison',
    desc: 'Disponible selon la zone en Haïti après confirmation téléphonique.',
  },
  {
    id: 'card',
    label: 'Cartes bancaires internationales',
    desc: 'Passerelle Visa / Mastercard à connecter côté serveur.',
  },
  {
    id: 'paypal',
    label: 'PayPal International',
    desc: 'Connexion API PayPal prévue — aucune transaction simulée.',
  },
];

export function CartDrawer() {
  const {
    cart,
    cartOpen,
    setCartOpen,
    updateCartQty,
    removeFromCart,
    currency,
    language,
    activeVipTier,
    user,
    createOrderDraft,
    navigate,
  } = useStore();

  const t = getTranslations(language);
  const locale = getLanguageMeta(language).locale;
  const totals = calculateCartTotals(cart, activeVipTier);

  const [step, setStep] = useState<'bag' | 'checkout' | 'confirmed'>('bag');
  const [email, setEmail] = useState(user?.email ?? '');
  const [fullName, setFullName] = useState(user?.name ?? '');
  const [phone, setPhone] = useState(user?.phone ?? '');
  const [street, setStreet] = useState('');
  const [city, setCity] = useState('');
  const [country, setCountry] = useState(user?.country ?? 'Haïti');
  const [postalCode, setPostalCode] = useState('');
  const [paymentMethod, setPaymentMethod] = useState<PaymentMethodId>('moncash');
  const [notes, setNotes] = useState('');
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [createdOrder, setCreatedOrder] = useState<OrderRecord | null>(null);

  if (!cartOpen) return null;

  const handleClose = () => {
    setCartOpen(false);
    if (step === 'confirmed') setStep('bag');
    setErrorMsg(null);
  };

  const handleSubmitOrder = (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg(null);

    if (!validateEmail(email)) {
      setErrorMsg('Veuillez saisir une adresse e-mail valide.');
      return;
    }

    let addressObj;
    if (totals.hasPhysical) {
      const check = validateShippingAddress({
        fullName,
        phone,
        street,
        city,
        country,
        postalCode,
      });
      if (!check.valid) {
        setErrorMsg(check.error ?? 'Adresse incomplète.');
        return;
      }
      addressObj = {
        id: `addr-${Date.now()}`,
        label: 'Livraison commande',
        fullName: fullName.trim(),
        phone: phone.trim(),
        street: street.trim(),
        city: city.trim(),
        country: country.trim(),
        postalCode: postalCode.trim(),
      };
    }

    const order = createOrderDraft({
      email,
      paymentMethod,
      address: addressObj,
      notes,
    });
    setCreatedOrder(order);
    setStep('confirmed');
  };

  return (
    <div
      className="fixed inset-0 z-50 flex justify-end bg-black/75"
      role="dialog"
      aria-modal="true"
      aria-label={t.cartTitle}
    >
      <div className="w-full max-w-md bg-[#080818] border-l border-[#A100FF]/40 h-full flex flex-col">
        <div className="px-6 py-5 border-b border-white/10 flex items-center justify-between">
          <div className="flex items-center gap-2.5">
            <ShoppingBag className="w-5 h-5 text-[#FFD700]" />
            <h2 className="font-display text-lg font-semibold text-white">
              {step === 'bag'
                ? t.cartTitle
                : step === 'checkout'
                ? 'Validation de commande'
                : 'Récapitulatif enregistré'}
            </h2>
          </div>
          <button
            type="button"
            onClick={handleClose}
            aria-label="Fermer le panier"
            className="p-2 text-slate-300 hover:text-white border border-white/15 cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="flex-1 overflow-y-auto px-6 py-5">
          {step === 'bag' && (
            <>
              {cart.length === 0 ? (
                <div className="py-16 text-center space-y-4">
                  <p className="text-sm text-slate-400">{t.emptyCart}</p>
                  <button
                    type="button"
                    onClick={() => {
                      handleClose();
                      navigate('shop');
                    }}
                    className="px-5 py-2.5 text-xs font-medium text-white bg-[#A100FF]/35 border border-[#A100FF] hover:border-[#FFD700] cursor-pointer"
                  >
                    {t.exploreShop}
                  </button>
                </div>
              ) : (
                <div className="space-y-4">
                  {cart.map((item) => (
                    <div
                      key={item.key}
                      className="flex gap-3.5 pb-4 border-b border-white/10"
                    >
                      <div className="w-20 h-16 shrink-0 bg-[#050510] border border-white/10 overflow-hidden flex items-center justify-center">
                        {item.image ? (
                          <img
                            src={item.image}
                            alt={item.name}
                            referrerPolicy="no-referrer"
                            className="w-full h-full object-cover"
                          />
                        ) : (
                          <span className="font-display text-[10px] tracking-widest text-[#FFD700]">
                            DIGITAL
                          </span>
                        )}
                      </div>
                      <div className="flex-1 min-w-0">
                        <p className="text-sm font-medium text-white truncate">
                          {item.name}
                        </p>
                        <p className="text-xs text-slate-400 mt-0.5">
                          {item.type === 'digital'
                            ? 'Création numérique'
                            : [item.size, item.color].filter(Boolean).join(' · ')}
                        </p>
                        <div className="mt-2.5 flex items-center justify-between">
                          <div className="inline-flex items-center border border-white/15">
                            <button
                              type="button"
                              onClick={() => updateCartQty(item.key, -1)}
                              aria-label={`Diminuer la quantité de ${item.name}`}
                              className="p-1.5 text-slate-300 hover:text-white cursor-pointer"
                            >
                              <Minus className="w-3 h-3" />
                            </button>
                            <span className="px-2.5 text-xs font-mono tabular-nums text-white">
                              {item.quantity}
                            </span>
                            <button
                              type="button"
                              onClick={() => updateCartQty(item.key, 1)}
                              aria-label={`Augmenter la quantité de ${item.name}`}
                              className="p-1.5 text-slate-300 hover:text-white cursor-pointer"
                            >
                              <Plus className="w-3 h-3" />
                            </button>
                          </div>

                          <div className="flex items-center gap-2.5">
                            <span className="font-mono text-xs text-[#FFD700] tabular-nums">
                              {formatMoney(item.priceUsd * item.quantity, currency, locale)}
                            </span>
                            <button
                              type="button"
                              onClick={() => removeFromCart(item.key)}
                              aria-label={`Retirer ${item.name}`}
                              className="text-slate-500 hover:text-red-400 cursor-pointer"
                            >
                              <Trash2 className="w-4 h-4" />
                            </button>
                          </div>
                        </div>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </>
          )}

          {step === 'checkout' && (
            <form id="xenyx-checkout-form" onSubmit={handleSubmitOrder} className="space-y-4">
              <div className="p-3.5 bg-[#12122d] border border-[#FFD700]/40 text-xs text-slate-200 flex items-start gap-2.5">
                <AlertTriangle className="w-4 h-4 text-[#FFD700] shrink-0 mt-0.5" />
                <p className="leading-relaxed">
                  <strong>Transparence paiement :</strong> aucun prestataire (MonCash, NatCash,
                  Carte, PayPal) n’est encore connecté. Cette étape enregistre un brouillon de
                  commande local « En attente de paiement » sans aucun débit réel.
                </p>
              </div>

              {errorMsg && (
                <div className="p-3 bg-red-950/60 border border-red-500/60 text-xs text-red-200">
                  {errorMsg}
                </div>
              )}

              <div>
                <label className="block text-xs text-slate-300 mb-1" htmlFor="chk-email">
                  Adresse e-mail
                </label>
                <input
                  id="chk-email"
                  type="email"
                  required
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  className="w-full px-3 py-2.5 text-sm bg-[#050510] border border-white/15 focus:border-[#FFD700] focus:outline-none text-white"
                  placeholder="vous@exemple.com"
                />
              </div>

              {totals.hasPhysical && (
                <div className="space-y-3 pt-2 border-t border-white/10">
                  <p className="text-xs font-display tracking-[0.12em] text-[#FFD700] uppercase">
                    Adresse de livraison
                  </p>
                  <input
                    type="text"
                    required
                    value={fullName}
                    onChange={(e) => setFullName(e.target.value)}
                    placeholder="Nom complet"
                    aria-label="Nom complet"
                    className="w-full px-3 py-2.5 text-sm bg-[#050510] border border-white/15 focus:border-[#007BFF] focus:outline-none text-white"
                  />
                  <input
                    type="tel"
                    required
                    value={phone}
                    onChange={(e) => setPhone(e.target.value)}
                    placeholder="Téléphone / WhatsApp"
                    aria-label="Téléphone"
                    className="w-full px-3 py-2.5 text-sm bg-[#050510] border border-white/15 focus:border-[#007BFF] focus:outline-none text-white"
                  />
                  <input
                    type="text"
                    required
                    value={street}
                    onChange={(e) => setStreet(e.target.value)}
                    placeholder="Rue, numéro, quartier"
                    aria-label="Adresse rue"
                    className="w-full px-3 py-2.5 text-sm bg-[#050510] border border-white/15 focus:border-[#007BFF] focus:outline-none text-white"
                  />
                  <div className="grid grid-cols-2 gap-2.5">
                    <input
                      type="text"
                      required
                      value={city}
                      onChange={(e) => setCity(e.target.value)}
                      placeholder="Ville"
                      aria-label="Ville"
                      className="w-full px-3 py-2.5 text-sm bg-[#050510] border border-white/15 focus:border-[#007BFF] focus:outline-none text-white"
                    />
                    <input
                      type="text"
                      required
                      value={country}
                      onChange={(e) => setCountry(e.target.value)}
                      placeholder="Pays"
                      aria-label="Pays"
                      className="w-full px-3 py-2.5 text-sm bg-[#050510] border border-white/15 focus:border-[#007BFF] focus:outline-none text-white"
                    />
                  </div>
                </div>
              )}

              <div className="space-y-2 pt-2 border-t border-white/10">
                <p className="text-xs font-display tracking-[0.12em] text-[#FFD700] uppercase">
                  Moyen de paiement souhaité
                </p>
                {PAYMENT_OPTIONS.map((opt) => (
                  <label
                    key={opt.id}
                    className={`block p-3 border cursor-pointer transition-colors ${
                      paymentMethod === opt.id
                        ? 'bg-[#A100FF]/20 border-[#FFD700]'
                        : 'bg-[#050510] border-white/10 hover:border-white/25'
                    }`}
                  >
                    <div className="flex items-center gap-2.5">
                      <input
                        type="radio"
                        name="paymentMethod"
                        checked={paymentMethod === opt.id}
                        onChange={() => setPaymentMethod(opt.id)}
                        className="accent-[#FFD700]"
                      />
                      <span className="text-xs font-semibold text-white">{opt.label}</span>
                    </div>
                    <p className="mt-1 pl-6 text-[11px] text-slate-400">{opt.desc}</p>
                  </label>
                ))}
              </div>

              <div>
                <label className="block text-xs text-slate-300 mb-1" htmlFor="chk-notes">
                  Instructions optionnelles
                </label>
                <textarea
                  id="chk-notes"
                  rows={2}
                  value={notes}
                  onChange={(e) => setNotes(e.target.value)}
                  className="w-full px-3 py-2 text-sm bg-[#050510] border border-white/15 focus:border-[#007BFF] focus:outline-none text-white"
                />
              </div>
            </form>
          )}

          {step === 'confirmed' && createdOrder && (
            <div className="py-6 space-y-5">
              <div className="flex items-center gap-3">
                <CheckCircle2 className="w-8 h-8 text-[#FFD700] shrink-0" />
                <div>
                  <p className="font-display text-lg font-semibold text-white">
                    Dossier {createdOrder.id} enregistré
                  </p>
                  <p className="text-xs text-slate-400">
                    {createdOrder.paymentStatus === 'cod_pending_confirmation'
                      ? 'Paiement à la livraison — en attente de confirmation'
                      : 'En attente de paiement — prestataire non configuré'}
                  </p>
                </div>
              </div>

              <div className="p-4 bg-[#050510] border border-white/15 space-y-2 text-xs text-slate-300">
                <p>
                  <strong>Aucun paiement réel n’a été prélevé.</strong> Votre commande est
                  consultable dans l’onglet <em>Mon compte</em> (stockage local navigateur).
                </p>
                <p className="font-mono text-[#FFD700] tabular-nums pt-2 border-t border-white/10">
                  Total estimé : {formatMoney(createdOrder.totalUsd, currency, locale)}
                </p>
              </div>

              <button
                type="button"
                onClick={() => {
                  handleClose();
                  navigate('account');
                }}
                className="w-full py-3 text-sm font-semibold text-white bg-[#007BFF]/35 hover:bg-[#A100FF]/45 border border-[#007BFF] cursor-pointer"
              >
                Suivre ma commande dans Mon compte
              </button>
            </div>
          )}
        </div>

        {/* Sticky totals footer */}
        {step !== 'confirmed' && cart.length > 0 && (
          <div className="px-6 py-5 border-t border-white/10 bg-[#050510] space-y-2.5 text-xs">
            <div className="flex justify-between text-slate-400">
              <span>Sous-total</span>
              <span className="font-mono tabular-nums text-slate-200">
                {formatMoney(totals.subtotalUsd, currency, locale)}
              </span>
            </div>
            <div className="flex justify-between text-slate-400">
              <span>Remise VIP ({activeVipTier})</span>
              <span className="font-mono tabular-nums text-[#007BFF]">
                -{formatMoney(totals.discountUsd, currency, locale)}
              </span>
            </div>
            <div className="flex justify-between text-slate-400">
              <span>Livraison internationale</span>
              <span className="font-mono tabular-nums text-slate-200">
                {totals.shippingUsd === 0
                  ? 'Offerte'
                  : formatMoney(totals.shippingUsd, currency, locale)}
              </span>
            </div>
            <div className="pt-2.5 border-t border-white/10 flex justify-between text-sm font-semibold text-white">
              <span>Total</span>
              <span className="font-mono tabular-nums text-[#FFD700]">
                {formatMoney(totals.totalUsd, currency, locale)}
              </span>
            </div>

            {step === 'bag' ? (
              <button
                type="button"
                onClick={() => setStep('checkout')}
                className="w-full mt-2 py-3 text-sm font-semibold text-white bg-[#A100FF] hover:bg-[#8c00db] transition-colors cursor-pointer"
              >
                {t.checkout}
              </button>
            ) : (
              <div className="flex gap-2 mt-2">
                <button
                  type="button"
                  onClick={() => setStep('bag')}
                  className="px-4 py-3 text-xs text-slate-300 border border-white/20 hover:border-white cursor-pointer"
                >
                  Retour
                </button>
                <button
                  type="submit"
                  form="xenyx-checkout-form"
                  className="flex-1 py-3 text-sm font-semibold text-[#050510] bg-[#FFD700] hover:bg-[#e5c100] transition-colors cursor-pointer"
                >
                  Enregistrer la commande
                </button>
              </div>
            )}
          </div>
        )}
      </div>
    </div>
  );
}
