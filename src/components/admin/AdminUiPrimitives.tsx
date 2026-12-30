import { useEffect, useState } from 'react';
import { AlertTriangle, CheckCircle2, Info, X } from 'lucide-react';

export function XenyxCrownLogo({
  compact = false,
  subtitle = 'CENTRE DE CONTRÔLE',
}: {
  compact?: boolean;
  subtitle?: string;
}) {
  return (
    <div className="flex items-center gap-3 select-none">
      <div className="relative flex h-10 w-10 shrink-0 items-center justify-center rounded-xl border border-[#FFD700]/45 bg-[#0b0d22] shadow-[0_0_22px_rgba(161,0,255,0.38),0_0_12px_rgba(255,215,0,0.2)]">
        <span className="pointer-events-none absolute inset-0 rounded-xl bg-gradient-to-br from-[#A100FF]/25 via-transparent to-[#007BFF]/25 animate-pulse" />
        <svg
          viewBox="0 0 36 32"
          className="relative h-6 w-6 drop-shadow-[0_0_8px_rgba(255,215,0,0.75)]"
          fill="none"
          aria-hidden="true"
        >
          <path
            d="M4 24L2 9L11 16L18 5L25 16L34 9L32 24H4Z"
            fill="url(#xenyxCrownGrad)"
            stroke="#FFD700"
            strokeWidth="1.5"
            strokeLinejoin="round"
          />
          <rect x="4" y="26" width="28" height="3.2" rx="1.6" fill="#FFD700" />
          <circle cx="18" cy="4.2" r="2" fill="#FFF2A6" />
          <circle cx="2.5" cy="8.5" r="1.6" fill="#A100FF" />
          <circle cx="33.5" cy="8.5" r="1.6" fill="#007BFF" />
          <defs>
            <linearGradient id="xenyxCrownGrad" x1="2" y1="5" x2="34" y2="25" gradientUnits="userSpaceOnUse">
              <stop offset="0%" stopColor="#FFD700" />
              <stop offset="50%" stopColor="#FFF0A8" />
              <stop offset="100%" stopColor="#A100FF" />
            </linearGradient>
          </defs>
        </svg>
      </div>
      {!compact && (
        <div className="min-w-0 leading-tight">
          <p className="truncate font-['Orbitron'] text-[13px] font-bold tracking-[0.14em] text-white">
            XENYX{' '}
            <span className="bg-gradient-to-r from-[#A100FF] via-[#007BFF] to-[#FFD700] bg-clip-text text-transparent">
              INFINYX
            </span>
          </p>
          <p className="truncate font-['Orbitron'] text-[9px] tracking-[0.22em] text-[#FFD700]/85">
            PRIME · {subtitle}
          </p>
        </div>
      )}
    </div>
  );
}

export function AnimatedStatValue({
  value,
  format,
}: {
  value: number;
  format: (n: number) => string;
}) {
  const [display, setDisplay] = useState(0);

  useEffect(() => {
    const start = performance.now();
    const duration = 520;
    let rafId = 0;
    const target = Number.isFinite(value) ? value : 0;

    const tick = (now: number) => {
      const progress = Math.min(1, (now - start) / duration);
      const eased = 1 - Math.pow(1 - progress, 3);
      setDisplay(target * eased);
      if (progress < 1) {
        rafId = requestAnimationFrame(tick);
      } else {
        setDisplay(target);
      }
    };

    rafId = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(rafId);
  }, [value]);

  return <>{format(display)}</>;
}

export function ConfirmDialog({
  open,
  title,
  description,
  confirmLabel = 'Confirmer',
  danger = true,
  busy = false,
  onCancel,
  onConfirm,
}: {
  open: boolean;
  title: string;
  description: string;
  confirmLabel?: string;
  danger?: boolean;
  busy?: boolean;
  onCancel: () => void;
  onConfirm: () => void;
}) {
  if (!open) return null;
  return (
    <div
      className="fixed inset-0 z-[120] flex items-center justify-center bg-[#050510]/85 p-4 backdrop-blur-md"
      role="dialog"
      aria-modal="true"
      aria-labelledby="admin-confirm-title"
    >
      <div className="w-full max-w-md rounded-2xl border border-[#A100FF]/45 bg-[#0a0c20] p-6 shadow-[0_0_50px_rgba(161,0,255,0.28)]">
        <div className="flex items-start gap-3">
          <div
            className={`mt-0.5 flex h-10 w-10 shrink-0 items-center justify-center rounded-xl border ${
              danger
                ? 'border-red-500/40 bg-red-500/15 text-red-300'
                : 'border-[#FFD700]/40 bg-[#FFD700]/10 text-[#FFD700]'
            }`}
          >
            <AlertTriangle className="h-5 w-5" />
          </div>
          <div className="min-w-0 flex-1">
            <h3 id="admin-confirm-title" className="font-['Orbitron'] text-sm font-semibold text-white">
              {title}
            </h3>
            <p className="mt-2 text-sm leading-relaxed text-slate-300">{description}</p>
          </div>
        </div>
        <div className="mt-6 flex flex-wrap justify-end gap-2.5">
          <button
            type="button"
            onClick={onCancel}
            disabled={busy}
            className="rounded-xl border border-white/15 px-4 py-2 text-xs font-medium text-slate-200 transition hover:border-white/30 hover:bg-white/5 disabled:opacity-50"
          >
            Annuler
          </button>
          <button
            type="button"
            onClick={onConfirm}
            disabled={busy}
            className={`rounded-xl px-4 py-2 text-xs font-semibold transition disabled:opacity-50 ${
              danger
                ? 'bg-red-500 text-white shadow-[0_0_20px_rgba(239,68,68,0.4)] hover:bg-red-400'
                : 'bg-gradient-to-r from-[#A100FF] to-[#007BFF] text-white shadow-[0_0_20px_rgba(161,0,255,0.35)] hover:opacity-95'
            }`}
          >
            {busy ? 'Traitement…' : confirmLabel}
          </button>
        </div>
      </div>
    </div>
  );
}

export interface AdminToast {
  id: number;
  kind: 'success' | 'error' | 'info';
  text: string;
}

export function AdminToastBanner({
  toast,
  onClose,
}: {
  toast: AdminToast | null;
  onClose: () => void;
}) {
  if (!toast) return null;
  const styles =
    toast.kind === 'success'
      ? 'border-emerald-400/45 bg-emerald-950/90 text-emerald-100 shadow-[0_0_30px_rgba(16,185,129,0.28)]'
      : toast.kind === 'error'
      ? 'border-red-400/45 bg-red-950/90 text-red-100 shadow-[0_0_30px_rgba(239,68,68,0.28)]'
      : 'border-[#007BFF]/45 bg-[#091533]/95 text-sky-100 shadow-[0_0_30px_rgba(0,123,255,0.28)]';
  const Icon = toast.kind === 'success' ? CheckCircle2 : toast.kind === 'error' ? AlertTriangle : Info;

  return (
    <div
      className={`fixed bottom-5 right-5 z-[130] flex max-w-sm items-center gap-3 rounded-xl border px-4 py-3 text-xs backdrop-blur-md transition-all ${styles}`}
      role="status"
    >
      <Icon className="h-4 w-4 shrink-0" />
      <span className="flex-1 leading-snug">{toast.text}</span>
      <button
        type="button"
        onClick={onClose}
        className="rounded-lg p-1 opacity-75 transition hover:bg-white/10 hover:opacity-100"
        aria-label="Fermer la notification"
      >
        <X className="h-3.5 w-3.5" />
      </button>
    </div>
  );
}
