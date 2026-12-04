import React from 'react';

export const PageDecorations: React.FC = () => {
  return (
    <div
      aria-hidden="true"
      className="fixed inset-0 pointer-events-none overflow-hidden -z-10 select-none"
    >
      {/* Multi-color warm & soothing atmospheric radial glows */}
      <div className="absolute -top-24 -left-24 w-[440px] h-[440px] rounded-full bg-rose-200/35 blur-3xl" />
      <div className="absolute top-12 right-1/4 w-[380px] h-[380px] rounded-full bg-amber-100/45 blur-3xl" />
      <div className="absolute top-1/3 -right-28 w-[460px] h-[460px] rounded-full bg-violet-200/30 blur-3xl" />
      <div className="absolute bottom-1/4 -left-20 w-[420px] h-[420px] rounded-full bg-emerald-100/40 blur-3xl" />
      <div className="absolute -bottom-24 right-1/4 w-[440px] h-[440px] rounded-full bg-orange-100/35 blur-3xl" />

      {/* Subtle multi-hue dot-grid texture along edges */}
      <div
        className="absolute inset-0 opacity-[0.26]"
        style={{
          backgroundImage:
            'radial-gradient(#f59e0b 1px, transparent 1px), radial-gradient(#34d399 1px, transparent 1px)',
          backgroundSize: '44px 44px',
          backgroundPosition: '0 0, 22px 22px',
          maskImage: 'radial-gradient(ellipse at center, transparent 42%, black 100%)',
          WebkitMaskImage: 'radial-gradient(ellipse at center, transparent 42%, black 100%)',
        }}
      />

      {/* TOP-LEFT: Vibrant Emerald & Mint Botanical Branch + Coral Blossom */}
      <svg
        className="hidden md:block absolute top-24 left-3 lg:left-8 w-36 h-40 animate-drift"
        viewBox="0 0 150 165"
        fill="none"
      >
        <path
          d="M24 148C34 106 54 68 92 32"
          stroke="#10b981"
          strokeOpacity="0.65"
          strokeWidth="2"
          strokeLinecap="round"
        />
        {/* Mint & emerald leaves */}
        <path
          d="M42 112C20 102 14 82 28 68C44 76 48 94 42 112Z"
          fill="#6ee7b7"
          fillOpacity="0.48"
          stroke="#059669"
          strokeOpacity="0.6"
          strokeWidth="1.4"
        />
        <path
          d="M55 90C76 94 94 82 96 64C78 60 62 72 55 90Z"
          fill="#34d399"
          fillOpacity="0.38"
          stroke="#059669"
          strokeOpacity="0.55"
          strokeWidth="1.4"
        />
        <path
          d="M72 60C56 46 58 26 76 18C86 32 84 48 72 60Z"
          fill="#a7f3d0"
          fillOpacity="0.55"
          stroke="#10b981"
          strokeOpacity="0.6"
          strokeWidth="1.4"
        />
        {/* Coral-pink blossom accent */}
        <g transform="translate(96, 28)">
          <circle cx="0" cy="-9" r="6" fill="#fda4af" fillOpacity="0.72" />
          <circle cx="9" cy="-2" r="6" fill="#fb7185" fillOpacity="0.62" />
          <circle cx="5" cy="8" r="6" fill="#fda4af" fillOpacity="0.72" />
          <circle cx="-6" cy="8" r="6" fill="#fb7185" fillOpacity="0.62" />
          <circle cx="-9" cy="-2" r="6" fill="#fda4af" fillOpacity="0.72" />
          <circle cx="0" cy="1" r="4.2" fill="#fbbf24" fillOpacity="0.95" />
        </g>
      </svg>

      {/* TOP-RIGHT: Warm Golden Sunburst, Lavender Butterfly & Peach Cloud */}
      <svg
        className="hidden md:block absolute top-28 right-4 lg:right-10 w-40 h-36 animate-float"
        viewBox="0 0 170 150"
        fill="none"
      >
        {/* Golden sun halo */}
        <circle cx="118" cy="42" r="20" fill="#fde68a" fillOpacity="0.65" />
        <circle cx="118" cy="42" r="28" stroke="#f59e0b" strokeOpacity="0.45" strokeWidth="1.5" strokeDasharray="4 5" />
        {/* Soft peach cloud */}
        <path
          d="M34 94H116C128 94 138 84 138 72C138 61 130 52 119 50C115 35 101 25 85 25C67 25 52 38 50 56C36 57 26 69 26 83C26 89 29 94 34 94Z"
          fill="#ffedd5"
          fillOpacity="0.72"
          stroke="#fb923c"
          strokeOpacity="0.45"
          strokeWidth="1.5"
        />
        {/* Lavender butterfly */}
        <g transform="translate(36, 36) rotate(-14)">
          <path d="M0 0C-12 -14 -24 -4 -14 8C-8 14 -2 6 0 0Z" fill="#c4b5fd" fillOpacity="0.75" stroke="#8b5cf6" strokeOpacity="0.65" strokeWidth="1.2" />
          <path d="M0 0C12 -14 24 -4 14 8C8 14 2 6 0 0Z" fill="#ddd6fe" fillOpacity="0.85" stroke="#8b5cf6" strokeOpacity="0.65" strokeWidth="1.2" />
          <path d="M0 2C-8 6 -12 16 -4 18C2 18 2 8 0 2Z" fill="#a78bfa" fillOpacity="0.6" />
          <path d="M0 2C8 6 12 16 4 18C-2 18 -2 8 0 2Z" fill="#c4b5fd" fillOpacity="0.7" />
          <line x1="0" y1="-4" x2="0" y2="14" stroke="#7c3aed" strokeOpacity="0.7" strokeWidth="1.5" strokeLinecap="round" />
        </g>
      </svg>

      {/* MID-LEFT: Coral & Amber Concentric Mandala / Origami Paper Boat */}
      <svg
        className="hidden lg:block absolute top-[48%] left-5 w-36 h-36 animate-soft-pulse"
        viewBox="0 0 150 150"
        fill="none"
      >
        <circle cx="75" cy="75" r="56" stroke="#fb7185" strokeOpacity="0.38" strokeWidth="1.5" strokeDasharray="6 6" />
        <circle cx="75" cy="75" r="42" stroke="#f59e0b" strokeOpacity="0.42" strokeWidth="1.5" />
        <circle cx="75" cy="75" r="28" fill="#fef3c7" fillOpacity="0.5" />
        {/* Warm geometric origami flower inside */}
        <path
          d="M75 50L82 68L100 75L82 82L75 100L68 82L50 75L68 68L75 50Z"
          fill="#fda4af"
          fillOpacity="0.55"
          stroke="#f43f5e"
          strokeOpacity="0.55"
          strokeWidth="1.3"
        />
        <circle cx="75" cy="75" r="5" fill="#f59e0b" fillOpacity="0.8" />
      </svg>

      {/* MID-RIGHT: Lavender & Rose Dandelion + Floating Petals */}
      <svg
        className="hidden lg:block absolute top-[58%] right-6 w-36 h-40 animate-drift"
        viewBox="0 0 140 160"
        fill="none"
      >
        <path
          d="M72 146C70 118 72 94 78 66"
          stroke="#8b5cf6"
          strokeOpacity="0.55"
          strokeWidth="1.8"
          strokeLinecap="round"
        />
        <circle cx="78" cy="58" r="8" fill="#f472b6" fillOpacity="0.45" />
        <path
          d="M78 58L52 36M78 58L78 24M78 58L104 36M78 58L46 62M78 58L110 62M78 58L58 84M78 58L98 84"
          stroke="#a78bfa"
          strokeOpacity="0.65"
          strokeWidth="1.3"
          strokeLinecap="round"
        />
        <circle cx="52" cy="36" r="3" fill="#fb7185" fillOpacity="0.75" />
        <circle cx="78" cy="24" r="3" fill="#fbbf24" fillOpacity="0.85" />
        <circle cx="104" cy="36" r="3" fill="#34d399" fillOpacity="0.75" />
        <circle cx="46" cy="62" r="3" fill="#a78bfa" fillOpacity="0.75" />
        <circle cx="110" cy="62" r="3" fill="#fb7185" fillOpacity="0.75" />
        <circle cx="58" cy="84" r="2.6" fill="#fbbf24" fillOpacity="0.8" />
        <circle cx="98" cy="84" r="2.6" fill="#34d399" fillOpacity="0.8" />
        {/* Floating rose & mint seeds */}
        <path d="M22 30L32 22M32 22L28 15M32 22L39 20" stroke="#fb7185" strokeOpacity="0.75" strokeWidth="1.4" strokeLinecap="round" />
        <path d="M116 18L124 11M124 11L121 5M124 11L130 10" stroke="#34d399" strokeOpacity="0.75" strokeWidth="1.4" strokeLinecap="round" />
      </svg>

      {/* LOWER-LEFT: Golden Marigold & Sage Leaf Cluster */}
      <svg
        className="hidden sm:block absolute bottom-24 left-10 w-24 h-24 animate-float"
        style={{ animationDelay: '1.1s' }}
        viewBox="0 0 100 100"
        fill="none"
      >
        <path d="M24 82C26 60 38 46 54 38" stroke="#10b981" strokeOpacity="0.6" strokeWidth="1.8" strokeLinecap="round" />
        <path d="M34 68C20 64 16 50 26 42C36 48 38 58 34 68Z" fill="#6ee7b7" fillOpacity="0.5" />
        <circle cx="58" cy="34" r="10" fill="#fde68a" fillOpacity="0.8" stroke="#f59e0b" strokeOpacity="0.65" strokeWidth="1.4" />
        <circle cx="58" cy="34" r="4" fill="#f97316" fillOpacity="0.7" />
      </svg>

      {/* LOWER-RIGHT: Colorful Twinkling Stars & Origami Paper Plane */}
      <svg
        className="hidden sm:block absolute bottom-32 right-14 w-28 h-24 animate-drift"
        style={{ animationDelay: '0.8s' }}
        viewBox="0 0 120 100"
        fill="none"
      >
        {/* Origami paper plane in coral-peach */}
        <path
          d="M22 52L88 26L62 74L48 56L22 52Z"
          fill="#fecdd3"
          fillOpacity="0.75"
          stroke="#fb7185"
          strokeOpacity="0.7"
          strokeWidth="1.4"
          strokeLinejoin="round"
        />
        <path d="M88 26L48 56L52 70" stroke="#f43f5e" strokeOpacity="0.6" strokeWidth="1.3" strokeLinejoin="round" />
        <path d="M12 64C22 68 30 66 36 60" stroke="#fb923c" strokeOpacity="0.55" strokeWidth="1.4" strokeDasharray="3 4" strokeLinecap="round" />
      </svg>

      {/* Scattered colorful twinkling stars */}
      <svg
        className="hidden sm:block absolute top-1/4 left-12 w-7 h-7 text-amber-400/75 animate-twinkle"
        viewBox="0 0 32 32"
        fill="currentColor"
      >
        <path d="M16 2L18.8 13.2L30 16L18.8 18.8L16 30L13.2 18.8L2 16L13.2 13.2L16 2Z" />
      </svg>

      <svg
        className="hidden sm:block absolute top-[38%] right-14 w-6 h-6 text-rose-400/70 animate-twinkle"
        style={{ animationDelay: '1.2s' }}
        viewBox="0 0 32 32"
        fill="currentColor"
      >
        <path d="M16 2L18.8 13.2L30 16L18.8 18.8L16 30L13.2 18.8L2 16L13.2 13.2L16 2Z" />
      </svg>

      <svg
        className="hidden sm:block absolute bottom-44 left-1/3 w-5 h-5 text-emerald-400/65 animate-twinkle"
        style={{ animationDelay: '2.1s' }}
        viewBox="0 0 32 32"
        fill="currentColor"
      >
        <path d="M16 2L18.8 13.2L30 16L18.8 18.8L16 30L13.2 18.8L2 16L13.2 13.2L16 2Z" />
      </svg>

      <svg
        className="hidden sm:block absolute bottom-20 right-1/3 w-6 h-6 text-violet-400/65 animate-twinkle"
        style={{ animationDelay: '0.6s' }}
        viewBox="0 0 32 32"
        fill="currentColor"
      >
        <path d="M16 2L18.8 13.2L30 16L18.8 18.8L16 30L13.2 18.8L2 16L13.2 13.2L16 2Z" />
      </svg>

      {/* Multi-layered colorful bottom horizon waves (Peach -> Mint -> Sky) */}
      <svg
        className="absolute bottom-0 left-0 w-full h-28"
        preserveAspectRatio="none"
        viewBox="0 0 1440 120"
      >
        <path
          d="M0,74 C260,34 520,104 820,56 C1080,14 1280,82 1440,52 L1440,120 L0,120 Z"
          fill="#ffe4e6"
          fillOpacity="0.55"
        />
        <path
          d="M0,84 C320,114 640,42 960,82 C1180,108 1320,58 1440,78 L1440,120 L0,120 Z"
          fill="#d1fae5"
          fillOpacity="0.52"
        />
        <path
          d="M0,92 C280,68 580,112 900,86 C1160,64 1320,98 1440,88 L1440,120 L0,120 Z"
          fill="#e0f2fe"
          fillOpacity="0.72"
        />
      </svg>
    </div>
  );
};
