import React, { useState, useEffect, useRef, useCallback } from 'react';
import {
  Play,
  Pause,
  RotateCcw,
  Wind,
  Sparkles,
  Volume2,
  VolumeX,
  ArrowUpCircle,
  Clock,
  Feather,
  Heart
} from 'lucide-react';
import { soundEngine } from '../utils/audio';

type BreathingPhase = 'inhale' | 'hold' | 'exhale';

interface PhaseConfig {
  id: BreathingPhase;
  shortLabel: string;
  label: string;
  duration: number; // seconds
  next: BreathingPhase;
  colorHex: string;
  softFill: string;
  textColor: string;
  barBg: string;
  badgeText: string;
}

const PHASES: Record<BreathingPhase, PhaseConfig> = {
  inhale: {
    id: 'inhale',
    shortLabel: 'Hít vào',
    label: 'Hít vào nhẹ nhàng bằng mũi',
    duration: 4,
    next: 'hold',
    colorHex: '#0284c7',
    softFill: 'rgba(56, 189, 248, 0.16)',
    textColor: 'text-sky-600',
    barBg: 'bg-sky-500',
    badgeText: 'text-sky-700'
  },
  hold: {
    id: 'hold',
    shortLabel: 'Giữ hơi',
    label: 'Giữ hơi và thả lỏng hai vai',
    duration: 4,
    next: 'exhale',
    colorHex: '#7c3aed',
    softFill: 'rgba(139, 92, 246, 0.14)',
    textColor: 'text-violet-600',
    barBg: 'bg-violet-500',
    badgeText: 'text-violet-700'
  },
  exhale: {
    id: 'exhale',
    shortLabel: 'Thở ra',
    label: 'Thở ra chậm rãi qua miệng',
    duration: 6,
    next: 'inhale',
    colorHex: '#059669',
    softFill: 'rgba(16, 185, 129, 0.15)',
    textColor: 'text-emerald-600',
    barBg: 'bg-emerald-500',
    badgeText: 'text-emerald-700'
  }
};

const PHASE_ORDER: BreathingPhase[] = ['inhale', 'hold', 'exhale'];
const TOTAL_CYCLE_SECONDS =
  PHASES.inhale.duration + PHASES.hold.duration + PHASES.exhale.duration; // 14s

// Triangle vertices in 320x250 SVG viewBox (equilateral proportions)
const TRI_VERTICES = {
  bottomLeft: { x: 48, y: 214 },
  top: { x: 160, y: 26 },
  bottomRight: { x: 272, y: 214 }
};

function lerpPoint(
  a: { x: number; y: number },
  b: { x: number; y: number },
  t: number
) {
  return {
    x: a.x + (b.x - a.x) * t,
    y: a.y + (b.y - a.y) * t
  };
}

export const BreathingExercise: React.FC = () => {
  const [isActive, setIsActive] = useState(false);
  const [musicEnabled, setMusicEnabled] = useState(true);
  const [cycleElapsed, setCycleElapsed] = useState(0); // 0 -> 14s continuous
  const [cyclesCompleted, setCyclesCompleted] = useState(0);
  const [justCelebrated, setJustCelebrated] = useState(false);

  const cycleElapsedRef = useRef(0);
  const lastPhaseRef = useRef<BreathingPhase>('inhale');
  const celebrationTimerRef = useRef<number | null>(null);

  const getPhaseFromElapsed = useCallback((elapsed: number) => {
    const t = elapsed % TOTAL_CYCLE_SECONDS;
    if (t < PHASES.inhale.duration) {
      return {
        phase: 'inhale' as BreathingPhase,
        inPhaseElapsed: t,
        phaseProgress: t / PHASES.inhale.duration
      };
    }
    if (t < PHASES.inhale.duration + PHASES.hold.duration) {
      const inPhase = t - PHASES.inhale.duration;
      return {
        phase: 'hold' as BreathingPhase,
        inPhaseElapsed: inPhase,
        phaseProgress: inPhase / PHASES.hold.duration
      };
    }
    const inPhase = t - PHASES.inhale.duration - PHASES.hold.duration;
    return {
      phase: 'exhale' as BreathingPhase,
      inPhaseElapsed: inPhase,
      phaseProgress: inPhase / PHASES.exhale.duration
    };
  }, []);

  // Manage gentle cheerful breathing music
  useEffect(() => {
    if (isActive && musicEnabled) {
      soundEngine.startBreathingMusic();
    } else {
      soundEngine.stopBreathingMusic();
    }
    return () => {
      soundEngine.stopBreathingMusic();
    };
  }, [isActive, musicEnabled]);

  useEffect(() => {
    return () => {
      if (celebrationTimerRef.current) {
        window.clearTimeout(celebrationTimerRef.current);
      }
    };
  }, []);

  // Smooth 60fps animation loop for both triangle orb & horizontal cycle track
  useEffect(() => {
    if (!isActive) return;

    let animId = 0;
    let lastTimestamp = performance.now();

    const step = (now: number) => {
      const dt = Math.min(0.1, (now - lastTimestamp) / 1000);
      lastTimestamp = now;

      const prevElapsed = cycleElapsedRef.current;
      let nextElapsed = prevElapsed + dt;

      if (nextElapsed >= TOTAL_CYCLE_SECONDS) {
        nextElapsed -= TOTAL_CYCLE_SECONDS;
        setCyclesCompleted((c) => c + 1);
        setJustCelebrated(true);
        soundEngine.playCelebrationChime();
        if (celebrationTimerRef.current) {
          window.clearTimeout(celebrationTimerRef.current);
        }
        celebrationTimerRef.current = window.setTimeout(() => {
          setJustCelebrated(false);
        }, 3000);
      }

      const { phase: nextPhase } = getPhaseFromElapsed(nextElapsed);
      if (nextPhase !== lastPhaseRef.current) {
        lastPhaseRef.current = nextPhase;
        if (nextPhase !== 'inhale') {
          soundEngine.playSoftPhaseCue(nextPhase);
        }
      }

      cycleElapsedRef.current = nextElapsed;
      setCycleElapsed(nextElapsed);

      animId = window.requestAnimationFrame(step);
    };

    animId = window.requestAnimationFrame(step);
    return () => window.cancelAnimationFrame(animId);
  }, [isActive, getPhaseFromElapsed]);

  const { phase, inPhaseElapsed, phaseProgress } = getPhaseFromElapsed(cycleElapsed);
  const currentPhaseInfo = PHASES[phase];
  const secondsLeft = Math.max(1, Math.ceil(currentPhaseInfo.duration - inPhaseElapsed));
  const horizontalPercent = Math.min(100, Math.max(0, (cycleElapsed / TOTAL_CYCLE_SECONDS) * 100));

  // Active triangle edge coordinates & smooth orb position
  let orbPoint = TRI_VERTICES.bottomLeft;
  if (phase === 'inhale') {
    orbPoint = lerpPoint(TRI_VERTICES.bottomLeft, TRI_VERTICES.top, phaseProgress);
  } else if (phase === 'hold') {
    orbPoint = lerpPoint(TRI_VERTICES.top, TRI_VERTICES.bottomRight, phaseProgress);
  } else {
    orbPoint = lerpPoint(TRI_VERTICES.bottomRight, TRI_VERTICES.bottomLeft, phaseProgress);
  }

  // Gentle breath expansion scale for the inner triangle aura
  let innerTriangleScale = 0.86;
  if (isActive) {
    if (phase === 'inhale') {
      innerTriangleScale = 0.82 + 0.18 * phaseProgress;
    } else if (phase === 'hold') {
      innerTriangleScale = 1.0;
    } else {
      innerTriangleScale = 1.0 - 0.18 * phaseProgress;
    }
  }

  const handleTogglePlay = () => {
    if (!isActive) {
      soundEngine.playSoftPhaseCue(phase);
    }
    setIsActive((prev) => !prev);
  };

  const handleReset = () => {
    setIsActive(false);
    soundEngine.stopBreathingMusic();
    cycleElapsedRef.current = 0;
    lastPhaseRef.current = 'inhale';
    setCycleElapsed(0);
    setCyclesCompleted(0);
    setJustCelebrated(false);
  };

  return (
    <section id="breathing-section" className="py-12 px-4 sm:px-6 lg:px-8 max-w-4xl mx-auto">
      <div className="bg-white rounded-3xl p-6 sm:p-10 border border-sky-100 shadow-sm text-center relative overflow-hidden">
        {/* Soft ambient radial backdrop */}
        <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-80 h-80 bg-sky-100/45 rounded-full blur-3xl pointer-events-none -z-10" />

        <div className="w-12 h-12 rounded-2xl bg-gradient-to-br from-sky-100 to-emerald-100 border border-sky-200/70 text-sky-600 flex items-center justify-center mx-auto mb-3 shadow-2xs">
          <Wind className="w-6 h-6" />
        </div>

        <div className="flex items-center justify-center gap-2 text-xs font-semibold text-sky-700 mb-1.5">
          <Feather className="w-3.5 h-3.5 text-emerald-600" />
          <span>Kỹ thuật thở Tam Giác 4-4-6 kết hợp nhạc thư giãn</span>
        </div>

        <h3 className="text-2xl sm:text-3xl font-extrabold text-slate-800">
          Góc Thở Bình Yên
        </h3>
        <p className="mt-2 text-xs sm:text-sm text-slate-600 max-w-lg mx-auto leading-relaxed">
          Theo dõi ánh sáng di chuyển dọc theo ba cạnh tam giác và thanh chu kỳ ngang bên dưới để đưa nhịp thở trở về trạng thái êm dịu.
        </p>

        {/* Triangle Breathing Visualization */}
        <div className="mt-8 mb-6 flex flex-col items-center justify-center">
          <div className="relative w-full max-w-[360px] mx-auto">
            <svg
              viewBox="0 0 320 250"
              className="w-full h-auto overflow-visible select-none"
              aria-label="Tam giác hướng dẫn hít thở 4-4-6"
            >
              <defs>
                <filter id="orb-glow" x="-50%" y="-50%" width="200%" height="200%">
                  <feGaussianBlur stdDeviation="4" result="blur" />
                  <feMerge>
                    <feMergeNode in="blur" />
                    <feMergeNode in="SourceGraphic" />
                  </feMerge>
                </filter>
              </defs>

              {/* Soft inner breathing triangle fill */}
              <g
                style={{
                  transform: `scale(${innerTriangleScale})`,
                  transformOrigin: '160px 151px',
                  transition: isActive ? 'none' : 'transform 300ms ease-out'
                }}
              >
                <polygon
                  points={`${TRI_VERTICES.top.x},${TRI_VERTICES.top.y} ${TRI_VERTICES.bottomRight.x},${TRI_VERTICES.bottomRight.y} ${TRI_VERTICES.bottomLeft.x},${TRI_VERTICES.bottomLeft.y}`}
                  fill={isActive ? currentPhaseInfo.softFill : 'rgba(224, 242, 254, 0.45)'}
                  stroke="none"
                />
              </g>

              {/* Base Triangle Edges */}
              {/* Edge 1: Bottom-Left -> Top (Hít vào 4s) */}
              <line
                x1={TRI_VERTICES.bottomLeft.x}
                y1={TRI_VERTICES.bottomLeft.y}
                x2={TRI_VERTICES.top.x}
                y2={TRI_VERTICES.top.y}
                stroke={phase === 'inhale' && isActive ? '#0284c7' : '#bae6fd'}
                strokeWidth={phase === 'inhale' && isActive ? 5 : 3.5}
                strokeLinecap="round"
              />
              {/* Edge 2: Top -> Bottom-Right (Giữ hơi 4s) */}
              <line
                x1={TRI_VERTICES.top.x}
                y1={TRI_VERTICES.top.y}
                x2={TRI_VERTICES.bottomRight.x}
                y2={TRI_VERTICES.bottomRight.y}
                stroke={phase === 'hold' && isActive ? '#7c3aed' : '#ddd6fe'}
                strokeWidth={phase === 'hold' && isActive ? 5 : 3.5}
                strokeLinecap="round"
              />
              {/* Edge 3: Bottom-Right -> Bottom-Left (Thở ra 6s) */}
              <line
                x1={TRI_VERTICES.bottomRight.x}
                y1={TRI_VERTICES.bottomRight.y}
                x2={TRI_VERTICES.bottomLeft.x}
                y2={TRI_VERTICES.bottomLeft.y}
                stroke={phase === 'exhale' && isActive ? '#059669' : '#a7f3d0'}
                strokeWidth={phase === 'exhale' && isActive ? 5 : 3.5}
                strokeLinecap="round"
              />

              {/* Active progress highlight along the current triangle edge */}
              {isActive && phase === 'inhale' && (
                <line
                  x1={TRI_VERTICES.bottomLeft.x}
                  y1={TRI_VERTICES.bottomLeft.y}
                  x2={orbPoint.x}
                  y2={orbPoint.y}
                  stroke="#38bdf8"
                  strokeWidth="6"
                  strokeLinecap="round"
                />
              )}
              {isActive && phase === 'hold' && (
                <line
                  x1={TRI_VERTICES.top.x}
                  y1={TRI_VERTICES.top.y}
                  x2={orbPoint.x}
                  y2={orbPoint.y}
                  stroke="#a78bfa"
                  strokeWidth="6"
                  strokeLinecap="round"
                />
              )}
              {isActive && phase === 'exhale' && (
                <line
                  x1={TRI_VERTICES.bottomRight.x}
                  y1={TRI_VERTICES.bottomRight.y}
                  x2={orbPoint.x}
                  y2={orbPoint.y}
                  stroke="#34d399"
                  strokeWidth="6"
                  strokeLinecap="round"
                />
              )}

              {/* Edge phase labels */}
              <text
                x="76"
                y="110"
                textAnchor="end"
                transform="rotate(-59 76 110)"
                className="text-[11px] font-bold fill-sky-700"
              >
                Hít vào · 4s
              </text>
              <text
                x="244"
                y="110"
                textAnchor="start"
                transform="rotate(59 244 110)"
                className="text-[11px] font-bold fill-violet-700"
              >
                Giữ hơi · 4s
              </text>
              <text
                x="160"
                y="236"
                textAnchor="middle"
                className="text-[11px] font-bold fill-emerald-700"
              >
                Thở ra · 6s
              </text>

              {/* Corner Vertex Anchor Dots */}
              <circle cx={TRI_VERTICES.bottomLeft.x} cy={TRI_VERTICES.bottomLeft.y} r="5" fill="#0284c7" />
              <circle cx={TRI_VERTICES.top.x} cy={TRI_VERTICES.top.y} r="5" fill="#7c3aed" />
              <circle cx={TRI_VERTICES.bottomRight.x} cy={TRI_VERTICES.bottomRight.y} r="5" fill="#059669" />

              {/* Center status readout inside triangle */}
              <foreignObject x="96" y="102" width="128" height="96">
                <div className="w-full h-full flex flex-col items-center justify-center text-center pointer-events-none">
                  <div
                    className={`w-8 h-8 rounded-full flex items-center justify-center mb-1 ${
                      justCelebrated
                        ? 'bg-emerald-100 text-emerald-600'
                        : phase === 'inhale'
                        ? 'bg-sky-100 text-sky-600'
                        : phase === 'hold'
                        ? 'bg-violet-100 text-violet-600'
                        : 'bg-emerald-100 text-emerald-600'
                    }`}
                  >
                    {justCelebrated ? (
                      <Heart className="w-4 h-4 fill-emerald-500 text-emerald-600" />
                    ) : phase === 'inhale' ? (
                      <ArrowUpCircle className="w-4 h-4" />
                    ) : phase === 'hold' ? (
                      <Clock className="w-4 h-4" />
                    ) : (
                      <Feather className="w-4 h-4" />
                    )}
                  </div>
                  <span
                    className={`text-2xl sm:text-3xl font-extrabold tabular-nums leading-none ${
                      isActive ? 'text-slate-800' : 'text-sky-700'
                    }`}
                  >
                    {isActive ? `${secondsLeft}s` : '4-4-6'}
                  </span>
                  <span className="text-[11px] font-bold text-slate-700 mt-1">
                    {isActive ? currentPhaseInfo.shortLabel : 'Sẵn sàng'}
                  </span>
                </div>
              </foreignObject>

              {/* Moving Luminous Orb along Triangle Edge */}
              <circle
                cx={orbPoint.x}
                cy={orbPoint.y}
                r={isActive ? 10 : 8}
                fill={currentPhaseInfo.colorHex}
                stroke="#ffffff"
                strokeWidth="3"
                filter="url(#orb-glow)"
              />
            </svg>

            {/* Corner Icons anchored around the 3 triangle vertices */}
            <div
              className="absolute left-[7%] bottom-[12%] -translate-x-1/2 translate-y-1/2 w-7 h-7 rounded-full bg-white border border-sky-200 text-sky-600 shadow-2xs flex items-center justify-center pointer-events-none"
              title="Hít vào"
            >
              <ArrowUpCircle className="w-4 h-4" />
            </div>
            <div
              className="absolute left-1/2 -translate-x-1/2 top-[3%] -translate-y-1/2 w-7 h-7 rounded-full bg-white border border-violet-200 text-violet-600 shadow-2xs flex items-center justify-center pointer-events-none"
              title="Giữ hơi"
            >
              <Clock className="w-4 h-4" />
            </div>
            <div
              className="absolute right-[7%] bottom-[12%] translate-x-1/2 translate-y-1/2 w-7 h-7 rounded-full bg-white border border-emerald-200 text-emerald-600 shadow-2xs flex items-center justify-center pointer-events-none"
              title="Thở ra"
            >
              <Feather className="w-4 h-4" />
            </div>
          </div>

          {/* Active instruction caption with phase icon */}
          <p className={`mt-2 text-sm font-bold flex items-center justify-center gap-1.5 ${currentPhaseInfo.textColor}`}>
            {isActive ? (
              phase === 'inhale' ? (
                <ArrowUpCircle className="w-4 h-4 shrink-0" />
              ) : phase === 'hold' ? (
                <Clock className="w-4 h-4 shrink-0" />
              ) : (
                <Feather className="w-4 h-4 shrink-0" />
              )
            ) : (
              <Heart className="w-4 h-4 shrink-0 text-sky-500" />
            )}
            <span>
              {isActive
                ? currentPhaseInfo.label
                : 'Nhấn "Bắt đầu bài tập thở" để khởi động nhịp thở tam giác'}
            </span>
          </p>
        </div>

        {/* Horizontal Breathing Cycle Timeline ("Chu kỳ thở đi theo đường ngang") */}
        <div className="max-w-xl mx-auto mb-8 px-2">
          <div className="flex items-center justify-between text-xs font-semibold text-slate-600 mb-2 tabular-nums">
            <span>Chu kỳ ngang (14 giây)</span>
            <span>
              {Math.min(TOTAL_CYCLE_SECONDS, cycleElapsed).toFixed(1)}s / {TOTAL_CYCLE_SECONDS}s
            </span>
          </div>

          {/* Horizontal Segmented Track */}
          <div className="relative h-5 w-full rounded-full bg-slate-100 border border-slate-200/80 overflow-hidden flex">
            {PHASE_ORDER.map((pKey, idx) => {
              const cfg = PHASES[pKey];
              const widthPct = (cfg.duration / TOTAL_CYCLE_SECONDS) * 100;
              const isCurrent = phase === pKey;
              return (
                <div
                  key={pKey}
                  style={{ width: `${widthPct}%` }}
                  className={`h-full relative flex items-center justify-center text-[10px] font-bold transition-colors ${
                    idx < PHASE_ORDER.length - 1 ? 'border-r border-white/80' : ''
                  } ${isCurrent && isActive ? 'bg-slate-200/70 text-slate-800' : 'text-slate-500'}`}
                >
                  <span className="relative z-10 pointer-events-none">
                    {cfg.shortLabel} ({cfg.duration}s)
                  </span>
                </div>
              );
            })}

            {/* Continuous Horizontal Progress Fill */}
            <div
              style={{ width: `${horizontalPercent}%` }}
              className={`absolute inset-y-0 left-0 opacity-30 ${currentPhaseInfo.barBg} pointer-events-none`}
            />

            {/* Moving Horizontal Marker Line & Dot */}
            <div
              style={{ left: `${horizontalPercent}%` }}
              className="absolute top-0 bottom-0 -translate-x-1/2 flex items-center pointer-events-none"
            >
              <div
                className={`w-4 h-4 rounded-full border-2 border-white shadow-sm ${currentPhaseInfo.barBg}`}
              />
            </div>
          </div>

          {/* Phase Legend beneath horizontal track */}
          <div className="grid grid-cols-3 gap-2 mt-2.5 text-[11px] font-semibold">
            {PHASE_ORDER.map((pKey) => {
              const cfg = PHASES[pKey];
              const isCurrent = phase === pKey && isActive;
              const PhaseIcon =
                pKey === 'inhale' ? ArrowUpCircle : pKey === 'hold' ? Clock : Feather;
              return (
                <div
                  key={pKey}
                  className={`py-1.5 px-2 rounded-lg transition-colors flex items-center justify-center gap-1 ${
                    isCurrent ? `bg-sky-50/90 ${cfg.badgeText} font-bold` : 'text-slate-500'
                  }`}
                >
                  <PhaseIcon className="w-3.5 h-3.5 shrink-0" />
                  <span>
                    {cfg.shortLabel} · {cfg.duration}s
                  </span>
                </div>
              );
            })}
          </div>
        </div>

        {/* Control Buttons */}
        <div className="flex flex-wrap items-center justify-center gap-3">
          <button
            type="button"
            onClick={handleTogglePlay}
            className={`px-6 py-3 rounded-2xl font-bold text-xs sm:text-sm flex items-center gap-2 shadow-md transition-all cursor-pointer whitespace-nowrap ${
              isActive
                ? 'bg-amber-500 hover:bg-amber-600 text-white shadow-amber-200'
                : 'bg-gradient-to-r from-sky-500 to-blue-600 hover:from-sky-600 hover:to-blue-700 text-white shadow-sky-200'
            }`}
          >
            {isActive ? <Pause className="w-4 h-4" /> : <Play className="w-4 h-4" />}
            <span>{isActive ? 'Tạm dừng thở' : 'Bắt đầu bài tập thở'}</span>
          </button>

          <button
            type="button"
            onClick={() => setMusicEnabled((prev) => !prev)}
            className={`px-4 py-3 rounded-2xl font-semibold text-xs flex items-center gap-1.5 border transition-all cursor-pointer whitespace-nowrap ${
              musicEnabled
                ? 'bg-sky-50 text-sky-700 border-sky-200 hover:bg-sky-100'
                : 'bg-slate-100 text-slate-500 border-slate-200 hover:bg-slate-200'
            }`}
            title={musicEnabled ? 'Tắt nhạc nền vui tươi' : 'Bật nhạc nền nhẹ nhàng, vui tươi'}
          >
            {musicEnabled ? <Volume2 className="w-4 h-4" /> : <VolumeX className="w-4 h-4" />}
            <span>{musicEnabled ? 'Nhạc nhẹ nhàng: Bật' : 'Nhạc nền: Tắt'}</span>
          </button>

          <button
            type="button"
            onClick={handleReset}
            className="p-3 rounded-2xl bg-slate-100 hover:bg-slate-200 text-slate-600 transition-all cursor-pointer"
            title="Làm lại từ đầu"
            aria-label="Làm lại từ đầu"
          >
            <RotateCcw className="w-4 h-4" />
          </button>
        </div>

        {/* Counter of cycles with celebration feedback */}
        {cyclesCompleted > 0 && (
          <div
            className={`mt-5 text-xs font-semibold flex items-center justify-center gap-1.5 px-4 py-2 rounded-2xl mx-auto w-fit transition-all ${
              justCelebrated
                ? 'bg-emerald-50 text-emerald-700 border border-emerald-200 scale-105 shadow-xs'
                : 'text-emerald-700'
            }`}
          >
            <Sparkles className="w-4 h-4 text-emerald-500 shrink-0" />
            <span>
              Chúc mừng! Bạn đã hoàn thành{' '}
              <strong className="tabular-nums">{cyclesCompleted}</strong> chu kỳ thở rồi. Cơ thể và tâm trí bạn đang nhẹ nhàng, thư thái hơn đấy!
            </span>
          </div>
        )}
      </div>
    </section>
  );
};
