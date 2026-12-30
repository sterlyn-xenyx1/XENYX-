import { useState } from 'react';
import {
  Award,
  Bell,
  Crown,
  Eye,
  EyeOff,
  Heart,
  LogOut,
  MapPin,
  Package,
  Trash2,
  User,
} from 'lucide-react';
import { AnimatedCounter } from '../components/AnimatedCounter';
import { getLanguageMeta } from '../data/i18n';
import { useStore } from '../hooks/useStore';
import { formatMoney, validateEmail, validateShippingAddress } from '../utils/commerce';

type AccountTab = 'overview' | 'orders' | 'wishlist' | 'addresses' | 'profile';

export function AccountPage() {
  const {
    user,
    loginCustomer,
    registerCustomer,
    updateProfile,
    signOutLocal,
    orders,
    wishlist,
    toggleWishlist,
    addresses,
    addAddress,
    removeAddress,
    notifications,
    markAllNotificationsRead,
    currency,
    language,
    navigate,
    products,
  } = useStore();
  const locale = getLanguageMeta(language).locale;

  const [tab, setTab] = useState<AccountTab>('overview');
  const [authMode, setAuthMode] = useState<'login' | 'register'>('login');
  const [nameInput, setNameInput] = useState('');
  const [emailInput, setEmailInput] = useState('');
  const [passwordInput, setPasswordInput] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [showForgotInfo, setShowForgotInfo] = useState(false);
  const [countryInput, setCountryInput] = useState('Haïti');
  const [authError, setAuthError] = useState<string | null>(null);

  const [editName, setEditName] = useState(user?.name ?? '');
  const [editPhone, setEditPhone] = useState(user?.phone ?? '');
  const [editCountry, setEditCountry] = useState(user?.country ?? 'Haïti');

  const [addrLabel, setAddrLabel] = useState('Domicile');
  const [addrFullName, setAddrFullName] = useState(user?.name ?? '');
  const [addrPhone, setAddrPhone] = useState('');
  const [addrStreet, setAddrStreet] = useState('');
  const [addrCity, setAddrCity] = useState('');
  const [addrCountry, setAddrCountry] = useState('Haïti');
  const [addrPostal, setAddrPostal] = useState('');
  const [addrError, setAddrError] = useState<string | null>(null);

  const favoriteProducts = products.filter((p) => wishlist.includes(p.id));
  const unreadCount = notifications.filter((n) => !n.read).length;

  const handleAuthSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const rawId = emailInput.trim();
    if (!rawId) {
      setAuthError('Veuillez saisir votre adresse e-mail.');
      return;
    }

    if (!validateEmail(rawId)) {
      setAuthError('Veuillez saisir une adresse e-mail valide.');
      return;
    }

    if (passwordInput.trim().length < 6) {
      setAuthError('Veuillez saisir un mot de passe (au moins 6 caractères).');
      return;
    }

    setAuthError(null);
    setShowForgotInfo(false);

    if (authMode === 'register') {
      const finalName = nameInput.trim();
      if (finalName.length < 2) {
        setAuthError('Veuillez indiquer votre nom complet.');
        return;
      }
      const res = await registerCustomer({
        name: finalName,
        email: rawId,
        password: passwordInput,
        country: countryInput,
      });
      if (!res.ok) {
        setAuthError(res.error ?? 'Impossible de créer le compte.');
        return;
      }
      setEditName(finalName);
      setEditCountry(countryInput);
    } else {
      const res = await loginCustomer({
        email: rawId,
        password: passwordInput,
      });
      if (!res.ok) {
        setAuthError(res.error ?? 'Identifiants incorrects.');
        return;
      }
    }
    setPasswordInput('');
  };

  const handleAddAddress = (e: React.FormEvent) => {
    e.preventDefault();
    const check = validateShippingAddress({
      fullName: addrFullName,
      phone: addrPhone,
      street: addrStreet,
      city: addrCity,
      country: addrCountry,
      postalCode: addrPostal,
    });
    if (!check.valid) {
      setAddrError(check.error ?? 'Veuillez compléter tous les champs requis.');
      return;
    }
    setAddrError(null);
    addAddress({
      label: addrLabel.trim() || 'Adresse',
      fullName: addrFullName.trim(),
      phone: addrPhone.trim(),
      street: addrStreet.trim(),
      city: addrCity.trim(),
      country: addrCountry.trim(),
      postalCode: addrPostal.trim(),
    });
    setAddrStreet('');
    setAddrCity('');
    setAddrPostal('');
  };

  if (!user) {
    return (
      <div className="xenyx-page-enter relative overflow-hidden">
        {/* Ambient cosmic backdrop matching reference login portal */}
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-0"
          style={{
            background:
              'radial-gradient(60% 45% at 15% 15%, rgba(22,139,255,0.14), transparent 65%), radial-gradient(50% 45% at 85% 20%, rgba(161,0,255,0.16), transparent 65%), radial-gradient(45% 40% at 65% 90%, rgba(7,91,60,0.18), transparent 65%)',
          }}
        />

        <div className="relative max-w-[1140px] mx-auto px-4 sm:px-6 pt-12 pb-20 sm:pt-16 sm:pb-24">
          {/* Centered header matching reference */}
          <div className="text-center max-w-xl mx-auto mb-10 sm:mb-12">
            <p className="font-display text-[10px] sm:text-[11px] font-semibold tracking-[0.18em] text-[#45D7FF] uppercase">
              Accès client // XENYX INFINYX PRIME
            </p>
            <h1 className="mt-3 font-display text-3xl sm:text-[46px] font-bold tracking-[-0.025em] leading-[1.2] text-white">
              {authMode === 'login' ? 'Connexion' : 'Inscription'}
            </h1>
            <p className="mt-3 font-sans text-[15px] text-[#aaa0bd]">
              {authMode === 'login'
                ? 'Accédez à votre espace personnel XENYX INFINYX PRIME.'
                : 'Créez votre profil client local pour retrouver vos favoris et commandes.'}
            </p>
          </div>

          {/* Two-column symmetric glass portal cards */}
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-stretch">
            {/* LEFT PANEL — Portail d'accès unifié */}
            <aside
              aria-label="Présentation XENYX INFINYX PRIME"
              className="lg:col-span-6 rounded-2xl border border-white/10 p-7 sm:p-9 flex flex-col justify-between gap-7"
              style={{
                background:
                  'radial-gradient(85% 55% at 18% 0%, rgba(129,60,255,0.28), transparent 60%), radial-gradient(75% 50% at 88% 100%, rgba(7,91,60,0.28), transparent 62%), linear-gradient(165deg, rgba(11,13,34,0.94), rgba(5,7,17,0.98))',
                boxShadow: '0 22px 60px rgba(0,0,0,0.5)',
              }}
            >
              <div className="space-y-6">
                <div className="flex items-center gap-4">
                  <div className="shrink-0 w-16 h-16 rounded-full border border-dashed border-[#45D7FF]/55 bg-[#070a1c] flex items-center justify-center shadow-[0_0_28px_rgba(69,215,255,0.18)]">
                    <svg width="34" height="34" viewBox="0 0 48 48" fill="none" aria-hidden="true">
                      <defs>
                        <linearGradient id="authPortalHex" x1="0" y1="0" x2="48" y2="48" gradientUnits="userSpaceOnUse">
                          <stop offset="0%" stopColor="#45D7FF" />
                          <stop offset="55%" stopColor="#A100FF" />
                          <stop offset="100%" stopColor="#FFD700" />
                        </linearGradient>
                      </defs>
                      <polygon
                        points="24,3 43,14 43,34 24,45 5,34 5,14"
                        stroke="url(#authPortalHex)"
                        strokeWidth="2.2"
                        fill="#050711"
                      />
                      <path d="M16 17L32 31M32 17L16 31" stroke="#FFFFFF" strokeWidth="2.4" strokeLinecap="square" />
                      <circle cx="24" cy="24" r="3" fill="#FFD700" />
                    </svg>
                  </div>
                  <div>
                    <p className="font-display text-[10px] font-semibold tracking-[0.16em] text-[#45D7FF] uppercase">
                      XENYX INFINYX PRIME
                    </p>
                    <h2 className="mt-1 font-display text-xl sm:text-[23px] font-bold text-white leading-snug">
                      Portail d’accès unifié
                    </h2>
                  </div>
                </div>

                <p className="font-sans text-[14.5px] text-[#b9c0d8] leading-[1.75]">
                  Connectez-vous avec votre adresse e-mail ou votre nom d’utilisateur pour retrouver
                  vos commandes, vos favoris, vos créations du Digital Store et vos privilèges VIP.
                </p>

                <ul className="space-y-3.5">
                  <li className="rounded-xl border border-white/10 bg-[#050711]/55 p-4 flex items-start gap-3.5">
                    <span
                      aria-hidden="true"
                      className="mt-1.5 w-2.5 h-2.5 rounded-full bg-[#45D7FF] shrink-0"
                      style={{ boxShadow: '0 0 10px #45D7FF' }}
                    />
                    <div>
                      <strong className="block font-sans text-sm font-bold text-white">
                        Connexion E-mail ou Pseudo
                      </strong>
                      <span className="mt-1 block font-sans text-xs text-[#aaa0bd] leading-relaxed">
                        Identifiant flexible acceptant votre adresse e-mail ou votre nom d’utilisateur.
                      </span>
                    </div>
                  </li>

                  <li className="rounded-xl border border-white/10 bg-[#050711]/55 p-4 flex items-start gap-3.5">
                    <span
                      aria-hidden="true"
                      className="mt-1.5 w-2.5 h-2.5 rounded-full bg-[#A100FF] shrink-0"
                      style={{ boxShadow: '0 0 10px #A100FF' }}
                    />
                    <div>
                      <strong className="block font-sans text-sm font-bold text-white">
                        Tableau de bord client complet
                      </strong>
                      <span className="mt-1 block font-sans text-xs text-[#aaa0bd] leading-relaxed">
                        Suivi de commandes, liste de favoris, adresses, points fidélité et statut VIP.
                      </span>
                    </div>
                  </li>

                  <li className="rounded-xl border border-white/10 bg-[#050711]/55 p-4 flex items-start gap-3.5">
                    <span
                      aria-hidden="true"
                      className="mt-1.5 w-2.5 h-2.5 rounded-full bg-[#FFD700] shrink-0"
                      style={{ boxShadow: '0 0 10px #FFD700' }}
                    />
                    <div>
                      <strong className="block font-sans text-sm font-bold text-white">
                        Mode Aperçu Local
                      </strong>
                      <span className="mt-1 block font-sans text-xs text-[#aaa0bd] leading-relaxed">
                        Aucun serveur cloud actif : vos données sont enregistrées uniquement dans ce navigateur.
                      </span>
                    </div>
                  </li>
                </ul>
              </div>

              <div className="pt-5 border-t border-white/10">
                <p className="font-display text-[11px] font-semibold tracking-[0.16em] text-[#F5D887] uppercase">
                  BEYOND LUXURY. BEYOND INFINITY.
                </p>
              </div>
            </aside>

            {/* RIGHT PANEL — Connexion / Inscription form */}
            <section
              aria-label="Formulaire d’accès client"
              className="lg:col-span-6 rounded-2xl border border-[#45D7FF]/30 bg-[#070a18]/95 p-7 sm:p-9 flex flex-col justify-between gap-6"
              style={{
                boxShadow: '0 22px 60px rgba(0,0,0,0.55), inset 0 1px 0 rgba(69,215,255,0.14)',
              }}
            >
              <div className="space-y-6">
                {/* Brand mini badge matching reference */}
                <div className="space-y-3">
                  <div className="inline-flex items-center gap-2.5">
                    <span
                      className="w-7 h-7 rounded-md inline-flex items-center justify-center font-display text-[10px] font-bold text-white"
                      style={{
                        background: 'linear-gradient(135deg, #168bff 0%, #813cff 100%)',
                      }}
                    >
                      XP
                    </span>
                    <span className="font-display text-[11px] font-semibold tracking-[0.14em] text-[#b9c7e4] uppercase">
                      XENYX INFINYX PRIME
                    </span>
                  </div>
                  <div>
                    <h2 className="font-display text-2xl sm:text-[28px] font-bold text-white">
                      {authMode === 'login' ? 'Connexion' : 'Créer un compte'}
                    </h2>
                    <p className="mt-1 font-sans text-sm text-[#aaa0bd]">
                      {authMode === 'login'
                        ? 'Entrez vos identifiants pour ouvrir votre session.'
                        : 'Renseignez vos informations pour ouvrir votre espace client.'}
                    </p>
                  </div>
                </div>

                {authError && (
                  <div
                    role="alert"
                    className="rounded-lg p-3 bg-red-950/60 border border-red-500/50 font-sans text-xs text-red-200"
                  >
                    {authError}
                  </div>
                )}

                {showForgotInfo && (
                  <div className="rounded-lg p-3 bg-[#091830] border border-[#45D7FF]/45 font-sans text-xs text-[#b9e6ff] leading-relaxed">
                    La réinitialisation par e-mail nécessite un serveur d’authentification cloud
                    (non configuré dans cet aperçu local). Vous pouvez ouvrir une nouvelle session
                    directement depuis ce formulaire.
                  </div>
                )}

                <form onSubmit={handleAuthSubmit} className="space-y-4">
                  {authMode === 'register' && (
                    <div>
                      <label htmlFor="acc-name" className="block font-sans text-xs font-semibold text-slate-200 mb-1.5">
                        Nom complet
                      </label>
                      <input
                        id="acc-name"
                        type="text"
                        required
                        value={nameInput}
                        onChange={(e) => setNameInput(e.target.value)}
                        className="w-full rounded-lg px-4 py-3 font-sans text-sm bg-[#050711] border border-white/15 focus:border-[#45D7FF] focus:outline-none text-white placeholder:text-slate-500"
                        placeholder="ex. Marie Jean"
                      />
                    </div>
                  )}

                  <div>
                    <label htmlFor="acc-email" className="block font-sans text-xs font-semibold text-slate-200 mb-1.5">
                      {authMode === 'login'
                        ? 'Adresse e-mail ou nom d’utilisateur'
                        : 'Adresse e-mail'}
                    </label>
                    <input
                      id="acc-email"
                      type={authMode === 'login' ? 'text' : 'email'}
                      required
                      value={emailInput}
                      onChange={(e) => setEmailInput(e.target.value)}
                      className="w-full rounded-lg px-4 py-3 font-sans text-sm bg-[#050711] border border-white/15 focus:border-[#45D7FF] focus:outline-none text-white placeholder:text-slate-500"
                      placeholder={
                        authMode === 'login'
                          ? 'ex. membre@exemple.com ou nom_utilisateur'
                          : 'ex. membre@exemple.com'
                      }
                    />
                  </div>

                  <div>
                    <div className="flex items-center justify-between gap-2 mb-1.5">
                      <label htmlFor="acc-password" className="block font-sans text-xs font-semibold text-slate-200">
                        Mot de passe
                      </label>
                      {authMode === 'login' && (
                        <button
                          type="button"
                          onClick={() => setShowForgotInfo((v) => !v)}
                          className="font-sans text-xs font-medium text-[#45D7FF] hover:text-white transition-colors cursor-pointer"
                        >
                          Mot de passe oublié ?
                        </button>
                      )}
                    </div>
                    <div className="flex items-stretch gap-2">
                      <input
                        id="acc-password"
                        type={showPassword ? 'text' : 'password'}
                        required
                        value={passwordInput}
                        onChange={(e) => setPasswordInput(e.target.value)}
                        className="flex-1 min-w-0 rounded-lg px-4 py-3 font-sans text-sm bg-[#050711] border border-white/15 focus:border-[#45D7FF] focus:outline-none text-white placeholder:text-slate-500"
                        placeholder="••••••••"
                      />
                      <button
                        type="button"
                        onClick={() => setShowPassword((v) => !v)}
                        aria-label={showPassword ? 'Masquer le mot de passe' : 'Afficher le mot de passe'}
                        className="shrink-0 inline-flex items-center gap-1.5 px-3.5 rounded-lg border border-white/15 bg-[#0b1024] hover:border-[#45D7FF]/60 font-sans text-xs font-medium text-slate-200 transition-colors cursor-pointer"
                      >
                        {showPassword ? <EyeOff className="w-3.5 h-3.5" /> : <Eye className="w-3.5 h-3.5" />}
                        <span>{showPassword ? 'Masquer' : 'Afficher'}</span>
                      </button>
                    </div>
                  </div>

                  {authMode === 'register' && (
                    <div>
                      <label htmlFor="acc-country" className="block font-sans text-xs font-semibold text-slate-200 mb-1.5">
                        Pays
                      </label>
                      <input
                        id="acc-country"
                        type="text"
                        value={countryInput}
                        onChange={(e) => setCountryInput(e.target.value)}
                        className="w-full rounded-lg px-4 py-3 font-sans text-sm bg-[#050711] border border-white/15 focus:border-[#45D7FF] focus:outline-none text-white"
                      />
                    </div>
                  )}

                  <button
                    type="submit"
                    className="w-full mt-2 py-3.5 rounded-lg font-display text-xs font-bold tracking-[0.06em] text-white transition-all cursor-pointer hover:brightness-110"
                    style={{
                      background: 'linear-gradient(115deg, #813cff 0%, #168bff 60%, #45d7ff 100%)',
                      boxShadow: '0 10px 28px rgba(22,139,255,0.28)',
                    }}
                  >
                    {authMode === 'login' ? 'Se connecter' : 'Créer mon compte'}
                  </button>
                </form>

                {/* Honest support helper matching reference spacing */}
                <div className="rounded-lg border border-white/10 bg-[#050711]/55 p-3.5 flex items-center justify-between gap-3">
                  <span className="font-sans text-xs text-[#aaa0bd]">
                    Besoin d’assistance pour votre compte ?
                  </span>
                  <button
                    type="button"
                    onClick={() => navigate('contact')}
                    className="font-sans text-xs font-semibold text-[#45D7FF] hover:text-white whitespace-nowrap shrink-0 cursor-pointer"
                  >
                    Contacter →
                  </button>
                </div>
              </div>

              <div className="pt-4 border-t border-white/10 text-center">
                <p className="font-sans text-xs text-[#aaa0bd]">
                  {authMode === 'login' ? (
                    <>
                      Vous n’avez pas encore de compte ?{' '}
                      <button
                        type="button"
                        onClick={() => {
                          setAuthMode('register');
                          setAuthError(null);
                          setShowForgotInfo(false);
                        }}
                        className="font-semibold text-[#45D7FF] hover:text-white cursor-pointer"
                      >
                        Créer un compte
                      </button>
                    </>
                  ) : (
                    <>
                      Vous avez déjà un compte ?{' '}
                      <button
                        type="button"
                        onClick={() => {
                          setAuthMode('login');
                          setAuthError(null);
                        }}
                        className="font-semibold text-[#45D7FF] hover:text-white cursor-pointer"
                      >
                        Se connecter
                      </button>
                    </>
                  )}
                </p>
              </div>
            </section>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="xenyx-page-enter max-w-[1440px] mx-auto px-4 sm:px-6 py-12 sm:py-16 space-y-10">
      {/* Header Client Dashboard */}
      <div className="flex flex-col md:flex-row md:items-end justify-between gap-4 pb-8 border-b border-white/10">
        <div>
          <p className="text-xs font-display tracking-[0.22em] text-[#FFD700] uppercase">
            Tableau de bord client
          </p>
          <h1 className="mt-2 font-display text-3xl sm:text-4xl font-bold text-white">
            Bonjour, {user.name}
          </h1>
          <p className="mt-1 text-xs text-slate-400">
            {user.email} · Membre depuis {user.memberSince} · Stockage local navigateur
          </p>
        </div>

        <button
          type="button"
          onClick={signOutLocal}
          className="inline-flex items-center gap-2 px-4 py-2 text-xs font-medium text-slate-200 hover:text-[#FFD700] border border-white/20 cursor-pointer whitespace-nowrap"
        >
          <LogOut className="w-4 h-4" />
          Déconnexion
        </button>
      </div>

      {/* Animated Stats Row */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5">
        <div className="xenyx-panel p-6 space-y-2">
          <Package className="w-5 h-5 text-[#007BFF]" />
          <p className="text-xs text-slate-400">Commandes enregistrées</p>
          <p className="font-display text-3xl font-bold text-white">
            <AnimatedCounter value={orders.length} />
          </p>
        </div>

        <div className="xenyx-panel p-6 space-y-2">
          <Heart className="w-5 h-5 text-[#A100FF]" />
          <p className="text-xs text-slate-400">Articles en favoris</p>
          <p className="font-display text-3xl font-bold text-white">
            <AnimatedCounter value={favoriteProducts.length} />
          </p>
        </div>

        <div className="xenyx-panel-blue p-6 space-y-2">
          <Award className="w-5 h-5 text-[#FFD700]" />
          <p className="text-xs text-slate-400">Points fidélité</p>
          <p className="font-display text-3xl font-bold text-[#FFD700]">
            <AnimatedCounter value={user.rewardPoints} suffix=" pts" />
          </p>
        </div>

        <div className="xenyx-panel-gold p-6 space-y-2">
          <Crown className="w-5 h-5 text-[#FFD700]" />
          <p className="text-xs text-slate-400">Statut VIP</p>
          <p className="font-display text-3xl font-bold text-[#FFD700]">
            {user.vipTier}
          </p>
        </div>
      </div>

      {/* Dashboard Navigation Tabs */}
      <div className="flex flex-wrap gap-2 border-b border-white/10 pb-4" role="tablist">
        {(
          [
            { id: 'overview', label: 'Aperçu' },
            { id: 'orders', label: `Commandes (${orders.length})` },
            { id: 'wishlist', label: `Favoris (${favoriteProducts.length})` },
            { id: 'addresses', label: `Adresses (${addresses.length})` },
            { id: 'profile', label: 'Profil' },
          ] as const
        ).map((item) => (
          <button
            key={item.id}
            type="button"
            role="tab"
            aria-selected={tab === item.id}
            onClick={() => setTab(item.id)}
            className={`px-4 py-2 text-xs font-medium border transition-colors cursor-pointer ${
              tab === item.id
                ? 'bg-[#A100FF]/30 border-[#FFD700] text-white'
                : 'border-white/15 text-slate-300 hover:border-[#007BFF]'
            }`}
          >
            {item.label}
          </button>
        ))}
      </div>

      {/* Tab Content */}
      {tab === 'overview' && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
          <div className="lg:col-span-7 xenyx-panel p-6 space-y-4">
            <h2 className="font-display text-lg font-semibold text-white">
              Dernières commandes
            </h2>
            {orders.length === 0 ? (
              <div className="py-8 text-sm text-slate-400 space-y-3">
                <p>Aucune commande enregistrée pour le moment.</p>
                <button
                  type="button"
                  onClick={() => navigate('shop')}
                  className="px-4 py-2 text-xs text-white bg-[#007BFF]/30 border border-[#007BFF] cursor-pointer"
                >
                  Découvrir la boutique
                </button>
              </div>
            ) : (
              <div className="space-y-3">
                {orders.slice(0, 3).map((ord) => (
                  <div
                    key={ord.id}
                    className="p-4 bg-[#050510] border border-white/10 flex flex-wrap items-center justify-between gap-2 text-xs"
                  >
                    <div>
                      <p className="font-mono text-[#FFD700] font-semibold">{ord.id}</p>
                      <p className="text-slate-400 mt-0.5">{ord.orderStatus}</p>
                    </div>
                    <p className="font-mono text-sm text-white tabular-nums">
                      {formatMoney(ord.totalUsd, currency, locale)}
                    </p>
                  </div>
                ))}
              </div>
            )}
          </div>

          <div className="lg:col-span-5 xenyx-panel p-6 space-y-4">
            <div className="flex items-center justify-between">
              <h2 className="font-display text-lg font-semibold text-white flex items-center gap-2">
                <Bell className="w-4 h-4 text-[#FFD700]" />
                Notifications ({unreadCount})
              </h2>
              {unreadCount > 0 && (
                <button
                  type="button"
                  onClick={markAllNotificationsRead}
                  className="text-xs text-[#007BFF] hover:text-[#FFD700] cursor-pointer"
                >
                  Tout marquer lu
                </button>
              )}
            </div>
            <div className="space-y-3 max-h-72 overflow-y-auto pr-1">
              {notifications.map((n) => (
                <div
                  key={n.id}
                  className={`p-3.5 text-xs border ${
                    n.read
                      ? 'bg-[#050510] border-white/5 text-slate-400'
                      : 'bg-[#12122d] border-[#A100FF]/45 text-slate-200'
                  }`}
                >
                  <p className="font-semibold text-white">{n.title}</p>
                  <p className="mt-1 leading-relaxed">{n.message}</p>
                </div>
              ))}
            </div>
          </div>
        </div>
      )}

      {tab === 'orders' && (
        <div className="space-y-4">
          {orders.length === 0 ? (
            <div className="xenyx-panel p-12 text-center text-sm text-slate-400">
              Votre historique de commandes est vide.
            </div>
          ) : (
            orders.map((ord) => (
              <div key={ord.id} className="xenyx-panel p-6 space-y-4">
                <div className="flex flex-wrap items-center justify-between gap-3 pb-3 border-b border-white/10">
                  <div>
                    <p className="font-mono text-base font-semibold text-[#FFD700]">{ord.id}</p>
                    <p className="text-xs text-slate-400">
                      {new Date(ord.createdAt).toLocaleString('fr-FR')} · {ord.orderStatus}
                    </p>
                  </div>
                  <p className="font-mono text-lg font-semibold text-white tabular-nums">
                    {formatMoney(ord.totalUsd, currency, locale)}
                  </p>
                </div>
                <div className="text-xs text-slate-300 space-y-1">
                  {ord.items.map((it) => (
                    <p key={it.key}>
                      {it.quantity}× {it.name}{' '}
                      <span className="text-slate-500">
                        ({it.type === 'digital' ? 'Numérique' : [it.size, it.color].filter(Boolean).join(', ')})
                      </span>
                    </p>
                  ))}
                </div>
                <p className="text-[11px] text-amber-300">
                  Statut paiement :{' '}
                  {ord.paymentStatus === 'cod_pending_confirmation'
                    ? 'Paiement à la livraison en attente de confirmation'
                    : 'En attente de paiement — prestataire non configuré'}
                </p>
              </div>
            ))
          )}
        </div>
      )}

      {tab === 'wishlist' && (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {favoriteProducts.length === 0 ? (
            <div className="md:col-span-3 xenyx-panel p-12 text-center text-sm text-slate-400">
              Aucun article dans vos favoris.
            </div>
          ) : (
            favoriteProducts.map((product) => (
              <div key={product.id} className="xenyx-panel overflow-hidden flex flex-col">
                <img
                  src={product.image}
                  alt={product.name}
                  referrerPolicy="no-referrer"
                  className="aspect-[4/3] w-full object-cover"
                />
                <div className="p-5 flex items-center justify-between gap-2">
                  <div>
                    <h3 className="font-display text-base font-semibold text-white">
                      {product.name}
                    </h3>
                    <p className="font-mono text-xs text-[#FFD700] tabular-nums">
                      {formatMoney(product.priceUsd, currency, locale)}
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={() => toggleWishlist(product.id)}
                    aria-label={`Retirer ${product.name} des favoris`}
                    className="p-2 text-slate-400 hover:text-red-400 border border-white/15 cursor-pointer"
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>
                </div>
              </div>
            ))
          )}
        </div>
      )}

      {tab === 'addresses' && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8">
          <form onSubmit={handleAddAddress} className="lg:col-span-5 xenyx-panel p-6 space-y-3.5">
            <h2 className="font-display text-lg font-semibold text-white flex items-center gap-2">
              <MapPin className="w-4 h-4 text-[#007BFF]" />
              Ajouter une adresse
            </h2>
            {addrError && (
              <p className="p-2.5 bg-red-950/60 border border-red-500/50 text-xs text-red-200">
                {addrError}
              </p>
            )}
            <input
              type="text"
              value={addrLabel}
              onChange={(e) => setAddrLabel(e.target.value)}
              placeholder="Libellé (Domicile, Bureau...)"
              aria-label="Libellé adresse"
              className="w-full px-3 py-2 text-sm bg-[#050510] border border-white/15 text-white"
            />
            <input
              type="text"
              required
              value={addrFullName}
              onChange={(e) => setAddrFullName(e.target.value)}
              placeholder="Nom complet"
              aria-label="Nom complet"
              className="w-full px-3 py-2 text-sm bg-[#050510] border border-white/15 text-white"
            />
            <input
              type="tel"
              required
              value={addrPhone}
              onChange={(e) => setAddrPhone(e.target.value)}
              placeholder="Téléphone"
              aria-label="Téléphone"
              className="w-full px-3 py-2 text-sm bg-[#050510] border border-white/15 text-white"
            />
            <input
              type="text"
              required
              value={addrStreet}
              onChange={(e) => setAddrStreet(e.target.value)}
              placeholder="Adresse complète"
              aria-label="Adresse complète"
              className="w-full px-3 py-2 text-sm bg-[#050510] border border-white/15 text-white"
            />
            <div className="grid grid-cols-2 gap-2.5">
              <input
                type="text"
                required
                value={addrCity}
                onChange={(e) => setAddrCity(e.target.value)}
                placeholder="Ville"
                aria-label="Ville"
                className="w-full px-3 py-2 text-sm bg-[#050510] border border-white/15 text-white"
              />
              <input
                type="text"
                required
                value={addrCountry}
                onChange={(e) => setAddrCountry(e.target.value)}
                placeholder="Pays"
                aria-label="Pays"
                className="w-full px-3 py-2 text-sm bg-[#050510] border border-white/15 text-white"
              />
            </div>
            <input
              type="text"
              value={addrPostal}
              onChange={(e) => setAddrPostal(e.target.value)}
              placeholder="Code postal (optionnel)"
              aria-label="Code postal"
              className="w-full px-3 py-2 text-sm bg-[#050510] border border-white/15 text-white"
            />
            <button
              type="submit"
              className="w-full py-2.5 text-xs font-semibold text-white bg-[#007BFF] hover:bg-[#A100FF] transition-colors cursor-pointer"
            >
              Enregistrer l’adresse
            </button>
          </form>

          <div className="lg:col-span-7 space-y-4">
            {addresses.length === 0 ? (
              <div className="xenyx-panel p-10 text-center text-sm text-slate-400">
                Aucune adresse enregistrée.
              </div>
            ) : (
              addresses.map((a) => (
                <div
                  key={a.id}
                  className="xenyx-panel p-5 flex items-start justify-between gap-4 text-sm"
                >
                  <div>
                    <p className="font-display font-semibold text-[#FFD700]">{a.label}</p>
                    <p className="text-white mt-1">{a.fullName}</p>
                    <p className="text-xs text-slate-400 mt-0.5">
                      {a.street}, {a.city} {a.postalCode} — {a.country}
                    </p>
                    <p className="text-xs text-slate-500 mt-0.5">{a.phone}</p>
                  </div>
                  <button
                    type="button"
                    onClick={() => removeAddress(a.id)}
                    aria-label={`Supprimer l’adresse ${a.label}`}
                    className="p-2 text-slate-400 hover:text-red-400 border border-white/15 cursor-pointer"
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>
                </div>
              ))
            )}
          </div>
        </div>
      )}

      {tab === 'profile' && (
        <form
          onSubmit={(e) => {
            e.preventDefault();
            updateProfile({
              name: editName.trim() || user.name,
              phone: editPhone.trim(),
              country: editCountry.trim() || user.country,
            });
          }}
          className="max-w-xl xenyx-panel p-7 space-y-4"
        >
          <h2 className="font-display text-lg font-semibold text-white flex items-center gap-2">
            <User className="w-4 h-4 text-[#A100FF]" />
            Modifier mes informations
          </h2>
          <div>
            <label htmlFor="prof-name" className="block text-xs text-slate-300 mb-1">
              Nom complet
            </label>
            <input
              id="prof-name"
              type="text"
              value={editName}
              onChange={(e) => setEditName(e.target.value)}
              className="w-full px-3.5 py-2.5 text-sm bg-[#050510] border border-white/15 text-white"
            />
          </div>
          <div>
            <label htmlFor="prof-phone" className="block text-xs text-slate-300 mb-1">
              Téléphone / WhatsApp
            </label>
            <input
              id="prof-phone"
              type="tel"
              value={editPhone}
              onChange={(e) => setEditPhone(e.target.value)}
              className="w-full px-3.5 py-2.5 text-sm bg-[#050510] border border-white/15 text-white"
            />
          </div>
          <div>
            <label htmlFor="prof-country" className="block text-xs text-slate-300 mb-1">
              Pays
            </label>
            <input
              id="prof-country"
              type="text"
              value={editCountry}
              onChange={(e) => setEditCountry(e.target.value)}
              className="w-full px-3.5 py-2.5 text-sm bg-[#050510] border border-white/15 text-white"
            />
          </div>
          <button
            type="submit"
            className="px-6 py-3 text-sm font-semibold text-[#050510] bg-[#FFD700] hover:bg-[#ffe14a] cursor-pointer"
          >
            Sauvegarder
          </button>
        </form>
      )}
    </div>
  );
}
