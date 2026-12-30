import { useEffect, useState } from 'react';
import { LogoAnimated } from './LogoAnimated';

interface IntroSequenceProps {
  skipLabel: string;
  onFinish: () => void;
}

export function IntroSequence({ skipLabel, onFinish }: IntroSequenceProps) {
  const [phase, setPhase] = useState<number>(1);
  const [fadingOut, setFadingOut] = useState(false);

  useEffect(() => {
    const t1 = window.setTimeout(() => setPhase(2), 450);
    const t2 = window.setTimeout(() => setPhase(3), 1000);
    const t3 = window.setTimeout(() => setPhase(4), 1600);
    const t4 = window.setTimeout(() => setFadingOut(true), 2350);
    const t5 = window.setTimeout(() => onFinish(), 2950);

    return () => {
      window.clearTimeout(t1);
      window.clearTimeout(t2);
      window.clearTimeout(t3);
      window.clearTimeout(t4);
      window.clearTimeout(t5);
    };
  }, [onFinish]);

  const handleSkip = () => {
    setFadingOut(true);
    window.setTimeout(onFinish, 220);
  };

  return (
    <div
      data-testid="intro-sequence"
      className={`fixed inset-0 z-50 flex flex-col items-center justify-center bg-[#050510] transition-opacity duration-500 ${
        fadingOut ? 'opacity-0 pointer-events-none' : 'opacity-100'
      }`}
    >
      {/* Ambient tri-color cosmic illumination */}
      <div
        className={`pointer-events-none absolute inset-0 transition-opacity duration-700 ${
          phase >= 2 ? 'opacity-100' : 'opacity-0'
        }`}
        style={{
          background:
            'radial-gradient(circle at 50% 50%, rgba(161,0,255,0.28) 0%, rgba(0,123,255,0.16) 28%, rgba(255,215,0,0.08) 48%, rgba(5,5,16,1) 74%)',
        }}
      />

      {/* Luminous orbital particle rings */}
      <div className="relative flex items-center justify-center">
        <div
          className={`absolute w-64 h-64 sm:w-80 sm:h-80 rounded-full border border-[#A100FF]/45 xenyx-spin-slow transition-all duration-700 ${
            phase >= 3 ? 'scale-100 opacity-100' : 'scale-50 opacity-0'
          }`}
        >
          <span className="absolute -top-1.5 left-1/2 -translate-x-1/2 w-2.5 h-2.5 rounded-full bg-[#FFD700] shadow-[0_0_16px_#FFD700]" />
          <span className="absolute -bottom-1.5 left-1/2 -translate-x-1/2 w-2 h-2 rounded-full bg-[#007BFF] shadow-[0_0_14px_#007BFF]" />
        </div>

        <div
          className={`absolute w-48 h-48 sm:w-64 sm:h-64 rounded-full border border-[#007BFF]/45 xenyx-spin-reverse transition-all duration-700 ${
            phase >= 3 ? 'scale-100 opacity-90' : 'scale-75 opacity-0'
          }`}
        >
          <span className="absolute top-1/2 -right-1.5 -translate-y-1/2 w-2 h-2 rounded-full bg-[#A100FF] shadow-[0_0_14px_#A100FF]" />
        </div>

        <div
          className={`absolute w-36 h-36 sm:w-44 sm:h-44 rounded-full transition-all duration-700 ${
            phase >= 3 ? 'scale-100 opacity-85' : 'scale-50 opacity-0'
          }`}
          style={{
            background:
              'radial-gradient(circle at 35% 30%, rgba(255,215,0,0.35), rgba(161,0,255,0.45) 45%, rgba(0,123,255,0.35) 75%, rgba(5,5,16,0.9) 100%)',
            boxShadow:
              '0 0 60px rgba(161,0,255,0.45), inset 0 0 36px rgba(0,123,255,0.55)',
          }}
        />

        {/* Center brand reveal */}
        <div
          className={`relative z-10 flex flex-col items-center gap-4 px-6 text-center transition-all duration-700 ${
            phase >= 1 ? 'opacity-100 translate-y-0' : 'opacity-0 translate-y-4'
          }`}
        >
          <LogoAnimated />
          <p
            className={`font-display text-xs sm:text-sm tracking-[0.28em] text-[#FFD700] transition-all duration-700 ${
              phase >= 2 ? 'opacity-100 translate-y-0' : 'opacity-0 translate-y-2'
            }`}
          >
            BEYOND LUXURY. BEYOND INFINITY.
          </p>
        </div>
      </div>

      <div
        className={`mt-14 w-48 h-[2px] bg-white/10 overflow-hidden transition-opacity duration-500 ${
          phase >= 1 ? 'opacity-100' : 'opacity-0'
        }`}
      >
        <div
          className="h-full transition-all duration-700 ease-out"
          style={{
            width: phase === 1 ? '25%' : phase === 2 ? '55%' : phase === 3 ? '82%' : '100%',
            background: 'linear-gradient(90deg, #007BFF, #A100FF, #FFD700)',
          }}
        />
      </div>

      <button
        type="button"
        onClick={handleSkip}
        className="mt-8 px-5 py-2 text-xs tracking-[0.16em] text-slate-300 hover:text-white border border-white/15 hover:border-[#FFD700]/60 transition-colors cursor-pointer"
      >
        {skipLabel}
      </button>
    </div>
  );
}
