import type { DigitalProduct } from '../types';

interface DigitalArtPreviewProps {
  item: DigitalProduct;
  className?: string;
}

export function DigitalArtPreview({ item, className = '' }: DigitalArtPreviewProps) {
  if (item.coverImage) {
    return (
      <div className={`relative overflow-hidden bg-[#070718] ${className}`}>
        <img
          src={item.coverImage}
          alt={item.title}
          referrerPolicy="no-referrer"
          className="w-full h-full object-cover transition-transform duration-500 group-hover:scale-105"
        />
        <div className="pointer-events-none absolute inset-0 bg-gradient-to-t from-[#050510]/85 via-transparent to-transparent" />
      </div>
    );
  }

  const palette =
    item.accent === 'gold'
      ? {
          bg: 'from-[#1f1606] via-[#0c0a1d] to-[#050510]',
          stroke1: '#FFD700',
          stroke2: '#A100FF',
          glow: 'rgba(255, 215, 0, 0.22)',
        }
      : item.accent === 'blue'
      ? {
          bg: 'from-[#061833] via-[#0a0b21] to-[#050510]',
          stroke1: '#007BFF',
          stroke2: '#A100FF',
          glow: 'rgba(0, 123, 255, 0.25)',
        }
      : {
          bg: 'from-[#1e0633] via-[#0b0a21] to-[#050510]',
          stroke1: '#A100FF',
          stroke2: '#FFD700',
          glow: 'rgba(161, 0, 255, 0.25)',
        };

  return (
    <div
      className={`relative overflow-hidden bg-gradient-to-br ${palette.bg} flex items-center justify-center ${className}`}
    >
      <div
        className="absolute w-40 h-40 rounded-full blur-3xl"
        style={{ background: palette.glow }}
      />
      <svg
        viewBox="0 0 240 160"
        className="relative w-full h-full max-w-[260px] opacity-95"
        fill="none"
        xmlns="http://www.w3.org/2000/svg"
        aria-hidden="true"
      >
        <polygon
          points="120,16 178,48 178,112 120,144 62,112 62,48"
          stroke={palette.stroke1}
          strokeWidth="1.5"
          fill="rgba(5,5,16,0.55)"
        />
        <polygon
          points="120,34 162,58 162,102 120,126 78,102 78,58"
          stroke={palette.stroke2}
          strokeWidth="1.2"
          fill="none"
          opacity="0.8"
        />
        <circle cx="120" cy="80" r="24" stroke="#ffffff" strokeWidth="1" opacity="0.45" />
        <ellipse cx="120" cy="80" rx="74" ry="20" transform="rotate(-18 120 80)" stroke={palette.stroke1} strokeWidth="1.2" opacity="0.7" />
        <line x1="28" y1="80" x2="212" y2="80" stroke={palette.stroke2} strokeWidth="0.8" opacity="0.35" />
        <circle cx="120" cy="80" r="5" fill={palette.stroke1} />
      </svg>
    </div>
  );
}
