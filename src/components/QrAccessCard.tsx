import { useEffect, useState } from 'react';
import { Check, Copy } from 'lucide-react';
import QRCode from 'qrcode';

interface QrAccessCardProps {
  label?: string;
}

export function QrAccessCard({ label = 'SCANNER POUR ENTRER' }: QrAccessCardProps) {
  const [siteUrl] = useState<string>(() => {
    if (typeof window !== 'undefined') {
      return window.location.origin;
    }
    return '';
  });
  const [qrDataUrl, setQrDataUrl] = useState<string>('');
  const [copied, setCopied] = useState(false);

  useEffect(() => {
    let active = true;
    if (!siteUrl) return;
    QRCode.toDataURL(siteUrl, {
      width: 280,
      margin: 1,
      errorCorrectionLevel: 'H',
      color: {
        dark: '#050711',
        light: '#FFFFFF',
      },
    })
      .then((url) => {
        if (active) setQrDataUrl(url);
      })
      .catch(() => {
        if (active) setQrDataUrl('');
      });
    return () => {
      active = false;
    };
  }, [siteUrl]);

  const handleCopy = async () => {
    if (!siteUrl) return;
    try {
      await navigator.clipboard.writeText(siteUrl);
      setCopied(true);
      window.setTimeout(() => setCopied(false), 2200);
    } catch {
      setCopied(false);
    }
  };

  if (!siteUrl) return null;

  return (
    <section
      aria-label="QR Code d’accès rapide XENYX INFINYX PRIME"
      className="max-w-lg mx-auto rounded-2xl border border-[#45D7FF]/25 bg-[#080b1d]/90 p-5 sm:p-6 flex flex-col sm:flex-row items-center gap-5 sm:gap-6"
      style={{
        boxShadow: '0 18px 50px rgba(0,0,0,0.48), inset 0 1px 0 rgba(69,215,255,0.12)',
      }}
    >
      {/* White QR frame with glowing cyan rim + centered XP badge */}
      <div
        className="relative shrink-0 w-32 h-32 rounded-xl bg-white p-2 flex items-center justify-center"
        style={{
          boxShadow: '0 0 0 2px rgba(69,215,255,0.6), 0 0 26px rgba(69,215,255,0.28)',
        }}
      >
        {qrDataUrl ? (
          <img
            src={qrDataUrl}
            alt={`QR Code vers ${siteUrl}`}
            className="w-full h-full object-contain rounded-sm"
          />
        ) : (
          <div className="w-full h-full bg-slate-100 rounded-sm" />
        )}
        <span
          aria-hidden="true"
          className="absolute w-7 h-7 rounded-md bg-[#050711] border border-[#45D7FF]/80 flex items-center justify-center font-display text-[9px] font-bold text-[#F5D887]"
        >
          XP
        </span>
      </div>

      {/* Text + copy action */}
      <div className="text-center sm:text-left min-w-0 space-y-2.5 flex-1">
        <p className="font-display text-[11px] font-bold tracking-[0.16em] text-[#45D7FF] uppercase">
          {label}
        </p>
        <p
          title={siteUrl}
          className="font-mono text-xs text-white/90 break-all leading-relaxed"
        >
          {siteUrl}
        </p>
        <div className="pt-0.5">
          <button
            type="button"
            onClick={handleCopy}
            className="inline-flex items-center gap-2 px-4 py-2 rounded-md border border-white/20 bg-[#0d1228] hover:border-[#45D7FF]/70 font-sans text-xs font-medium text-slate-100 transition-colors cursor-pointer"
          >
            {copied ? (
              <>
                <Check className="w-3.5 h-3.5 text-[#45D7FF]" />
                <span>Lien copié</span>
              </>
            ) : (
              <>
                <Copy className="w-3.5 h-3.5 text-[#45D7FF]" />
                <span>Copier le lien</span>
              </>
            )}
          </button>
        </div>
      </div>
    </section>
  );
}
