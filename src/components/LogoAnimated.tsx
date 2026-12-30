interface LogoAnimatedProps {
  compact?: boolean;
  onClick?: () => void;
}

export function LogoAnimated({ compact = false, onClick }: LogoAnimatedProps) {
  const inner = (
    <span className="group inline-flex items-center gap-2.5 whitespace-nowrap shrink-0">
      <svg
        width={compact ? 28 : 38}
        height={compact ? 28 : 38}
        viewBox="0 0 48 48"
        fill="none"
        xmlns="http://www.w3.org/2000/svg"
        className="xenyx-emblem-glow shrink-0 transition-transform duration-300 group-hover:scale-105 group-hover:rotate-6"
        aria-hidden="true"
      >
        <defs>
          <linearGradient id="xenyxLogoGrad" x1="0" y1="0" x2="48" y2="48" gradientUnits="userSpaceOnUse">
            <stop offset="0%" stopColor="#007BFF" />
            <stop offset="50%" stopColor="#A100FF" />
            <stop offset="100%" stopColor="#FFD700" />
          </linearGradient>
          <linearGradient id="xenyxGoldGrad" x1="8" y1="4" x2="40" y2="44" gradientUnits="userSpaceOnUse">
            <stop offset="0%" stopColor="#FFD700" />
            <stop offset="100%" stopColor="#A100FF" />
          </linearGradient>
        </defs>
        <polygon
          points="24,3 43,14 43,34 24,45 5,34 5,14"
          stroke="url(#xenyxLogoGrad)"
          strokeWidth="2"
          fill="#07071A"
        />
        <polygon
          points="24,10 36,17 36,31 24,38 12,31 12,17"
          stroke="url(#xenyxGoldGrad)"
          strokeWidth="1.2"
          fill="none"
          opacity="0.85"
        />
        <path
          d="M16 17L32 31M32 17L16 31"
          stroke="#FFFFFF"
          strokeWidth="2.4"
          strokeLinecap="square"
        />
        <circle cx="24" cy="24" r="3.2" fill="#FFD700" />
      </svg>
      <span
        className={`font-display font-bold tracking-[0.2em] xenyx-logo-text ${
          compact ? 'text-xs sm:text-sm' : 'text-lg sm:text-2xl'
        }`}
      >
        {compact ? (
          <>
            <span className="sm:hidden">XENYX</span>
            <span className="hidden sm:inline">XENYX INFINYX PRIME</span>
          </>
        ) : (
          'XENYX INFINYX PRIME'
        )}
      </span>
    </span>
  );

  if (onClick) {
    return (
      <button
        type="button"
        onClick={onClick}
        aria-label="XENYX INFINYX PRIME — Retour à l’accueil"
        className="focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#FFD700] rounded-sm cursor-pointer"
      >
        {inner}
      </button>
    );
  }

  return inner;
}
