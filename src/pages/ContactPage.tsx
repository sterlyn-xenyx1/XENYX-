import { Clock, Globe, Mail, MessageCircle, ShieldCheck } from 'lucide-react';

// Remplacez ces deux valeurs vides par vos vraies coordonnées professionnelles avant mise en ligne
const BUSINESS_EMAIL = '';
const BUSINESS_WHATSAPP_NUMBER = '';

export function ContactPage() {
  const emailConfigured = BUSINESS_EMAIL.trim().length > 0;
  const whatsappConfigured = BUSINESS_WHATSAPP_NUMBER.trim().length > 0;

  const emailHref = emailConfigured ? `mailto:${BUSINESS_EMAIL}` : '#';
  const whatsappHref = whatsappConfigured
    ? `https://wa.me/${BUSINESS_WHATSAPP_NUMBER.replace(/[^0-9]/g, '')}`
    : '#';

  return (
    <div className="xenyx-page-enter max-w-[1440px] mx-auto px-4 sm:px-6 py-12 sm:py-16 space-y-12">
      <div className="max-w-3xl space-y-4">
        <p className="text-xs font-display tracking-[0.24em] text-[#FFD700] uppercase">
          Support Client International
        </p>
        <h1 className="font-display text-3xl sm:text-5xl font-bold text-white">
          Nous contacter
        </h1>
        <p className="text-sm sm:text-base text-slate-300 leading-relaxed">
          Notre équipe basée en Haïti accompagne les clients, membres VIP et vendeurs
          partenaires à l’international. Choisissez votre canal de contact privilégié ci-dessous.
        </p>
      </div>

      {/* Two primary clickable contact channels — NO invented contact details */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-7">
        <a
          href={emailHref}
          onClick={(e) => {
            if (!emailConfigured) e.preventDefault();
          }}
          aria-label="Contacter par e-mail"
          className="xenyx-panel-blue p-8 flex flex-col justify-between gap-6 group hover:border-[#FFD700] transition-colors"
        >
          <div className="w-14 h-14 flex items-center justify-center bg-[#007BFF]/20 border border-[#007BFF]/60 group-hover:border-[#FFD700] transition-colors">
            <Mail className="w-7 h-7 text-[#007BFF] group-hover:text-[#FFD700] transition-colors" />
          </div>

          <div className="space-y-2">
            <h2 className="font-display text-2xl font-semibold text-white">E-mail</h2>
            <p className="text-sm text-slate-300">
              Pour les demandes de commandes, partenariats vendeurs, presse et support VIP.
            </p>
            <p className="pt-2 font-mono text-sm text-[#FFD700]">
              {emailConfigured
                ? BUSINESS_EMAIL
                : '[Emplacement à configurer : votre e-mail professionnel]'}
            </p>
          </div>

          <span className="text-xs text-slate-400">
            {emailConfigured
              ? 'Cliquez pour ouvrir votre messagerie'
              : 'Coordonnée non renseignée volontairement (aucune adresse inventée)'}
          </span>
        </a>

        <a
          href={whatsappHref}
          target={whatsappConfigured ? '_blank' : undefined}
          rel={whatsappConfigured ? 'noopener noreferrer' : undefined}
          onClick={(e) => {
            if (!whatsappConfigured) e.preventDefault();
          }}
          aria-label="Contacter sur WhatsApp"
          className="xenyx-panel p-8 flex flex-col justify-between gap-6 group hover:border-[#FFD700] transition-colors"
        >
          <div className="w-14 h-14 flex items-center justify-center bg-[#A100FF]/20 border border-[#A100FF]/60 group-hover:border-[#FFD700] transition-colors">
            <MessageCircle className="w-7 h-7 text-[#A100FF] group-hover:text-[#FFD700] transition-colors" />
          </div>

          <div className="space-y-2">
            <h2 className="font-display text-2xl font-semibold text-white">WhatsApp</h2>
            <p className="text-sm text-slate-300">
              Échange direct pour le suivi des livraisons en Haïti, les paiements locaux et les
              demandes rapides.
            </p>
            <p className="pt-2 font-mono text-sm text-[#FFD700]">
              {whatsappConfigured
                ? BUSINESS_WHATSAPP_NUMBER
                : '[Emplacement à configurer : votre numéro WhatsApp]'}
            </p>
          </div>

          <span className="text-xs text-slate-400">
            {whatsappConfigured
              ? 'Cliquez pour ouvrir la conversation WhatsApp'
              : 'Numéro non renseigné volontairement (aucun numéro inventé)'}
          </span>
        </a>
      </div>

      {/* Customer support presentation */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
        <div className="xenyx-panel p-6 space-y-2.5">
          <Clock className="w-5 h-5 text-[#FFD700]" />
          <h3 className="font-display text-base font-semibold text-white">Disponibilité</h3>
          <p className="text-xs text-slate-400 leading-relaxed">
            Réponse prioritaire pour les membres GOLD et INFINITY. Assistance standard du lundi
            au samedi selon le fuseau horaire d’Haïti (EST).
          </p>
        </div>

        <div className="xenyx-panel p-6 space-y-2.5">
          <Globe className="w-5 h-5 text-[#007BFF]" />
          <h3 className="font-display text-base font-semibold text-white">Portée mondiale</h3>
          <p className="text-xs text-slate-400 leading-relaxed">
            Accompagnement multilingue prévu via les 12 langues internationales intégrées au
            site.
          </p>
        </div>

        <div className="xenyx-panel p-6 space-y-2.5">
          <ShieldCheck className="w-5 h-5 text-[#A100FF]" />
          <h3 className="font-display text-base font-semibold text-white">Confidentialité</h3>
          <p className="text-xs text-slate-400 leading-relaxed">
            Aucune donnée bancaire sensible ne transite par e-mail ou WhatsApp. Les paiements
            seront traités uniquement via les prestataires agréés configurés.
          </p>
        </div>
      </div>
    </div>
  );
}
