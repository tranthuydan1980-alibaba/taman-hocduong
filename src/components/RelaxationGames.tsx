import React, { useState, useEffect, useRef, useCallback } from 'react';
import {
  Sparkles,
  RotateCcw,
  Volume2,
  VolumeX,
  CheckCircle2,
  Grid2x2,
  CircleDot,
  Play,
  Heart,
  Mountain,
  ArrowUp
} from 'lucide-react';
import { soundEngine } from '../utils/audio';

type GameId = 'bubbles' | 'memory' | 'runner';

/* ============================================================================
   GAME 1: BONG BÓNG MÂY (Mode 1: Ghép Câu Bình Yên | Mode 2: Tìm Bóng Cùng Màu)
   ============================================================================ */

interface FloatingBubble {
  id: number;
  x: number;
  y: number;
  size: number;
  speed: number;
  driftPhase: number;
  colorKey: 'sky' | 'mint' | 'lavender' | 'peach' | 'gold';
  word: string;
  isStar?: boolean;
}

interface PopEffect {
  id: number;
  x: number;
  y: number;
  colorClass: string;
  label?: string;
}

const BUBBLE_PALETTE: Record<
  FloatingBubble['colorKey'],
  { label: string; bg: string; ring: string; text: string; dot: string }
> = {
  sky: {
    label: 'Xanh mây',
    bg: 'from-sky-100/90 via-sky-200/75 to-blue-200/80 border-sky-300/80',
    ring: 'border-sky-300',
    text: 'text-sky-800',
    dot: 'bg-sky-400'
  },
  mint: {
    label: 'Xanh lá dịu',
    bg: 'from-emerald-100/90 via-teal-100/75 to-emerald-200/80 border-teal-300/80',
    ring: 'border-teal-300',
    text: 'text-teal-800',
    dot: 'bg-teal-400'
  },
  lavender: {
    label: 'Tím oải hương',
    bg: 'from-indigo-100/90 via-violet-100/75 to-purple-200/80 border-indigo-300/80',
    ring: 'border-indigo-300',
    text: 'text-indigo-800',
    dot: 'bg-indigo-400'
  },
  peach: {
    label: 'Hồng phấn ấm',
    bg: 'from-rose-100/90 via-orange-50/80 to-rose-200/75 border-rose-300/80',
    ring: 'border-rose-300',
    text: 'text-rose-800',
    dot: 'bg-rose-400'
  },
  gold: {
    label: 'Sao vàng',
    bg: 'from-amber-100/95 via-yellow-100/85 to-amber-200/85 border-amber-400',
    ring: 'border-amber-400',
    text: 'text-amber-800',
    dot: 'bg-amber-400'
  }
};

const CALM_WORDS = [
  'Bình yên',
  'Nhẹ lòng',
  'Thở êm',
  'Ổn thôi',
  'Mỉm cười',
  'Thư thái',
  'Vững vàng',
  'Dịu dàng',
  'An nhiên',
  'Tự tin'
];

const POSITIVE_PHRASES: string[][] = [
  ['Hôm', 'nay', 'sẽ', 'ổn'],
  ['Bạn', 'rất', 'dũng', 'cảm'],
  ['Mọi', 'chuyện', 'rồi', 'êm'],
  ['Thở', 'chậm', 'nhẹ', 'lòng'],
  ['Bình', 'yên', 'trong', 'tim'],
  ['Nắng', 'ấm', 'đang', 'về'],
  ['Tin', 'vào', 'chính', 'mình'],
  ['Mỉm', 'cười', 'an', 'nhiên']
];

const CalmBubbleGame: React.FC<{ sfxEnabled: boolean }> = ({ sfxEnabled }) => {
  const [gameState, setGameState] = useState<'PLAYING' | 'SUMMARY'>('PLAYING');
  const [mode, setMode] = useState<'phrase' | 'color'>('phrase');
  const [bubbles, setBubbles] = useState<FloatingBubble[]>([]);
  const [pops, setPops] = useState<PopEffect[]>([]);
  const [score, setScore] = useState(0);
  const [targetColor, setTargetColor] = useState<'sky' | 'mint' | 'lavender' | 'peach'>('sky');
  const [roundProgress, setRoundProgress] = useState(0);

  // Phrase mode state
  const [phraseIdx, setPhraseIdx] = useState(0);
  const [wordStep, setWordStep] = useState(0);
  const [sentencesCompleted, setSentencesCompleted] = useState(0);
  const [caption, setCaption] = useState('Chạm đúng từ đang được tô sáng để ghép thành lời nhắn bình yên nhé!');

  const nextIdRef = useRef(1);
  const COLOR_GOAL = 10;
  const PHRASE_ROUND_GOAL = 3;

  const activePhrase = POSITIVE_PHRASES[phraseIdx % POSITIVE_PHRASES.length];
  const neededWord = activePhrase[wordStep] ?? activePhrase[0];

  const createBubble = useCallback(
    (startAtBottom: boolean, forcedWord?: string, isStar = false): FloatingBubble => {
      const colorKeys: Array<'sky' | 'mint' | 'lavender' | 'peach'> = ['sky', 'mint', 'lavender', 'peach'];
      const colorKey: FloatingBubble['colorKey'] = isStar
        ? 'gold'
        : colorKeys[Math.floor(Math.random() * colorKeys.length)];
      const id = nextIdRef.current++;

      let word = forcedWord;
      if (!word) {
        if (isStar) {
          word = '★ +20';
        } else if (mode === 'phrase') {
          // Pick words from the current phrase or positive filler
          const pool = [...activePhrase, ...activePhrase, 'Bình an', 'Thư giãn', 'Tự tin'];
          word = pool[Math.floor(Math.random() * pool.length)];
        } else {
          word = CALM_WORDS[Math.floor(Math.random() * CALM_WORDS.length)];
        }
      }

      return {
        id,
        x: 10 + Math.random() * 80,
        y: startAtBottom ? 104 + Math.random() * 14 : 16 + Math.random() * 72,
        size: isStar ? 60 : 66 + Math.floor(Math.random() * 20),
        speed: isStar ? 0.21 : 0.14 + Math.random() * 0.12,
        driftPhase: Math.random() * Math.PI * 2,
        colorKey,
        word,
        isStar
      };
    },
    [mode, activePhrase]
  );

  const initField = useCallback(
    (overrideWord?: string) => {
      const initial: FloatingBubble[] = [];
      for (let i = 0; i < 9; i++) {
        if (mode === 'phrase' && i === 0) {
          initial.push(createBubble(false, overrideWord ?? neededWord, false));
        } else if (mode === 'phrase' && i === 4) {
          initial.push(createBubble(false, '★ +20', true));
        } else {
          initial.push(createBubble(false));
        }
      }
      setBubbles(initial);
      setPops([]);
    },
    [createBubble, mode, neededWord]
  );

  useEffect(() => {
    initField();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [mode]);

  useEffect(() => {
    if (gameState !== 'PLAYING') return;

    let animId = 0;
    let lastTime = performance.now();

    const step = (now: number) => {
      const dt = Math.min(48, now - lastTime);
      lastTime = now;

      setBubbles((prev) => {
        const moved = prev
          .map((b) => {
            const newY = b.y - b.speed * (dt / 16.6);
            const sway = Math.sin(now * 0.0012 + b.driftPhase) * 0.09;
            const newX = Math.max(8, Math.min(92, b.x + sway));
            return { ...b, x: newX, y: newY };
          })
          .filter((b) => b.y > -16);

        // Guarantee the needed word in phrase mode is always present on screen
        if (mode === 'phrase') {
          const hasNeeded = moved.some((b) => !b.isStar && b.word === neededWord);
          if (!hasNeeded) {
            moved.push(createBubble(true, neededWord, false));
          }
        }

        while (moved.length < 9) {
          const spawnStar = mode === 'phrase' && Math.random() < 0.14;
          moved.push(createBubble(true, undefined, spawnStar));
        }
        return moved;
      });

      animId = window.requestAnimationFrame(step);
    };

    animId = window.requestAnimationFrame(step);
    return () => window.cancelAnimationFrame(animId);
  }, [gameState, mode, neededWord, createBubble]);

  const spawnPop = (bubble: FloatingBubble, customLabel?: string) => {
    const palette = BUBBLE_PALETTE[bubble.colorKey];
    const popId = Date.now() + Math.random();
    setPops((prev) => [
      ...prev,
      { id: popId, x: bubble.x, y: bubble.y, colorClass: palette.ring, label: customLabel }
    ]);
    window.setTimeout(() => {
      setPops((prev) => prev.filter((p) => p.id !== popId));
    }, 650);
  };

  const handlePopBubble = (bubble: FloatingBubble) => {
    if (gameState !== 'PLAYING') return;

    setBubbles((prev) => prev.filter((b) => b.id !== bubble.id));

    if (mode === 'phrase') {
      if (bubble.isStar) {
        if (sfxEnabled) soundEngine.playCollectStarSound(score);
        setScore((s) => s + 20);
        setCaption('✨ Chạm trúng Sao Vàng may mắn! +20 điểm năng lượng tích cực.');
        spawnPop(bubble, '+20 ★');
        return;
      }

      if (bubble.word === neededWord) {
        const nextWordStep = wordStep + 1;
        setScore((s) => s + 15);
        spawnPop(bubble, `✓ ${bubble.word}`);

        if (nextWordStep >= activePhrase.length) {
          const completedCount = sentencesCompleted + 1;
          setSentencesCompleted(completedCount);
          const fullSentence = activePhrase.join(' ');

          if (completedCount >= PHRASE_ROUND_GOAL) {
            if (sfxEnabled) soundEngine.playCelebrationChime();
            setCaption(`🎉 Tuyệt vời! Bạn vừa ghép trọn câu "${fullSentence}".`);
            setGameState('SUMMARY');
          } else {
            if (sfxEnabled) soundEngine.playCardMatchSound();
            const nextPhraseIndex = (phraseIdx + 1) % POSITIVE_PHRASES.length;
            setPhraseIdx(nextPhraseIndex);
            setWordStep(0);
            setCaption(`✨ Hoàn thành câu "${fullSentence}"! Tiếp tục câu mới nhé.`);
          }
        } else {
          if (sfxEnabled) soundEngine.playBubblePopSound(nextWordStep + 1);
          setWordStep(nextWordStep);
          setCaption(`Đã ghép "${bubble.word}" — Hãy tìm từ tiếp theo: "${activePhrase[nextWordStep]}"`);
        }
      } else {
        if (sfxEnabled) soundEngine.playBubblePopSound(0);
        spawnPop(bubble);
        setCaption(`Bong bóng "${bubble.word}" vừa tan nhẹ — Từ tiếp theo cần tìm là "${neededWord}" nhé!`);
      }
      return;
    }

    // Color matching mode
    if (sfxEnabled) soundEngine.playBubblePopSound(roundProgress);
    spawnPop(bubble);
    if (bubble.colorKey === targetColor) {
      const nextProg = roundProgress + 1;
      setRoundProgress(nextProg);
      setScore((s) => s + 10);
      setCaption(`✨ Tuyệt! Đã tìm thấy ${nextProg}/${COLOR_GOAL} bong bóng ${BUBBLE_PALETTE[targetColor].label.toLowerCase()}.`);
      if (nextProg >= COLOR_GOAL) {
        if (sfxEnabled) soundEngine.playCelebrationChime();
        setGameState('SUMMARY');
      }
    } else {
      setCaption(`Nhẹ nhàng thả lỏng — Hãy chạm bong bóng màu ${BUBBLE_PALETTE[targetColor].label.toLowerCase()} nhé!`);
    }
  };

  const handleRestart = (nextMode?: 'phrase' | 'color') => {
    const activeMode = nextMode ?? mode;
    if (nextMode) setMode(nextMode);
    if (activeMode === 'color') {
      const keys: Array<'sky' | 'mint' | 'lavender' | 'peach'> = ['sky', 'mint', 'lavender', 'peach'];
      setTargetColor(keys[Math.floor(Math.random() * keys.length)]);
      setCaption('Chạm đúng những bong bóng có cùng màu mục tiêu nhé!');
    } else {
      const nextIdx = (phraseIdx + 1) % POSITIVE_PHRASES.length;
      setPhraseIdx(nextIdx);
      setWordStep(0);
      setSentencesCompleted(0);
      setCaption('Chạm đúng từ đang được tô sáng để ghép thành lời nhắn bình yên nhé!');
    }
    setRoundProgress(0);
    setScore(0);
    setGameState('PLAYING');
    initField(activeMode === 'phrase' ? POSITIVE_PHRASES[(phraseIdx + 1) % POSITIVE_PHRASES.length][0] : undefined);
  };

  const targetMeta = BUBBLE_PALETTE[targetColor];

  return (
    <div className="space-y-4">
      {/* Compact Game HUD */}
      <div className="flex flex-wrap items-center justify-between gap-3 bg-sky-50/70 border border-sky-100 rounded-2xl px-4 py-3">
        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={() => handleRestart('phrase')}
            className={`px-3 py-1.5 rounded-xl text-xs font-bold transition-colors whitespace-nowrap cursor-pointer ${
              mode === 'phrase'
                ? 'bg-sky-600 text-white shadow-xs'
                : 'bg-white text-slate-600 border border-sky-200 hover:bg-sky-100/60'
            }`}
          >
            Ghép câu bình yên
          </button>
          <button
            type="button"
            onClick={() => handleRestart('color')}
            className={`px-3 py-1.5 rounded-xl text-xs font-bold transition-colors whitespace-nowrap cursor-pointer ${
              mode === 'color'
                ? 'bg-sky-600 text-white shadow-xs'
                : 'bg-white text-slate-600 border border-sky-200 hover:bg-sky-100/60'
            }`}
          >
            Tìm bóng cùng màu
          </button>
        </div>

        <div className="flex items-center gap-4 text-xs font-semibold text-slate-700 tabular-nums">
          {mode === 'phrase' ? (
            <span>
              Câu: {sentencesCompleted}/{PHRASE_ROUND_GOAL}
            </span>
          ) : (
            <span className="flex items-center gap-1.5">
              <span className={`w-3 h-3 rounded-full ${targetMeta.dot} inline-block`} />
              <span>
                {targetMeta.label}: {roundProgress}/{COLOR_GOAL}
              </span>
            </span>
          )}
          <span>Điểm: {score}</span>
          <button
            type="button"
            onClick={() => handleRestart()}
            className="px-3 py-1.5 rounded-xl bg-white border border-sky-200 hover:bg-sky-100 text-sky-700 font-bold flex items-center gap-1 transition-colors whitespace-nowrap cursor-pointer"
          >
            <RotateCcw className="w-3.5 h-3.5" />
            <span>Làm mới</span>
          </button>
        </div>
      </div>

      {/* Phrase Target Banner (when in phrase mode) */}
      {mode === 'phrase' && (
        <div className="flex flex-wrap items-center justify-center gap-2 bg-amber-50/70 border border-amber-200/70 rounded-2xl px-4 py-2.5">
          <span className="text-xs font-semibold text-amber-800 mr-1">Ghép câu:</span>
          {activePhrase.map((word, idx) => {
            const isDone = idx < wordStep;
            const isNext = idx === wordStep;
            return (
              <span
                key={`${phraseIdx}-${idx}-${word}`}
                className={`px-2.5 py-1 rounded-lg text-xs font-bold transition-all ${
                  isDone
                    ? 'bg-emerald-100 text-emerald-800 border border-emerald-300'
                    : isNext
                    ? 'bg-amber-400 text-slate-900 shadow-xs scale-105'
                    : 'bg-white text-slate-400 border border-slate-200'
                }`}
              >
                {word}
              </span>
            );
          })}
        </div>
      )}

      {/* Play Area */}
      <div className="relative h-[350px] sm:h-[390px] w-full rounded-3xl overflow-hidden border border-sky-100 bg-gradient-to-b from-sky-50 via-cyan-50/40 to-emerald-50/40 select-none">
        <div className="absolute bottom-0 inset-x-0 h-20 bg-gradient-to-t from-white/70 to-transparent pointer-events-none" />

        {gameState === 'PLAYING' &&
          bubbles.map((bubble) => {
            const palette = BUBBLE_PALETTE[bubble.colorKey];
            const isNeededWord = mode === 'phrase' && !bubble.isStar && bubble.word === neededWord;
            const isDimmed = mode === 'color' && bubble.colorKey !== targetColor;

            return (
              <button
                key={bubble.id}
                type="button"
                onClick={() => handlePopBubble(bubble)}
                style={{
                  left: `${bubble.x}%`,
                  top: `${bubble.y}%`,
                  width: `${bubble.size}px`,
                  height: `${bubble.size}px`,
                  transform: 'translate(-50%, -50%)'
                }}
                className={`absolute rounded-full bg-gradient-to-br ${palette.bg} border backdrop-blur-xs shadow-sm flex items-center justify-center transition-transform duration-150 hover:scale-110 active:scale-90 cursor-pointer ${
                  isNeededWord ? 'ring-3 ring-amber-400/90 shadow-amber-200/70 shadow-md' : ''
                } ${isDimmed ? 'opacity-65' : 'opacity-95'}`}
                aria-label={`Bong bóng ${bubble.word}`}
              >
                <span className="absolute top-2 left-3 w-3 h-1.5 rounded-full bg-white/80 rotate-[-28deg] pointer-events-none" />
                <span className={`text-[11px] font-bold ${palette.text} px-1 text-center leading-tight`}>
                  {bubble.word}
                </span>
              </button>
            );
          })}

        {/* Expanding pop ripples */}
        {pops.map((p) => (
          <div
            key={p.id}
            style={{ left: `${p.x}%`, top: `${p.y}%`, transform: 'translate(-50%, -50%)' }}
            className="absolute pointer-events-none flex flex-col items-center justify-center"
          >
            <span className={`w-16 h-16 rounded-full border-2 ${p.colorClass} animate-ping opacity-60`} />
            {p.label && (
              <span className="absolute -top-5 text-xs font-extrabold text-emerald-700 whitespace-nowrap">
                {p.label}
              </span>
            )}
          </div>
        ))}

        {/* Round Complete Summary */}
        {gameState === 'SUMMARY' && (
          <div className="absolute inset-0 bg-white/88 backdrop-blur-sm flex flex-col items-center justify-center p-6 text-center animate-fadeIn">
            <div className="w-14 h-14 rounded-2xl bg-emerald-100 text-emerald-600 flex items-center justify-center mb-3">
              <Sparkles className="w-7 h-7" />
            </div>
            <h4 className="text-xl font-extrabold text-slate-800">
              {mode === 'phrase'
                ? 'Hoàn thành 3 thông điệp bình yên!'
                : 'Hoàn thành vòng tìm màu thư giãn!'}
            </h4>
            <p className="mt-1.5 text-sm text-slate-600 max-w-md">
              {mode === 'phrase'
                ? `Bạn đạt ${score} điểm năng lượng tích cực. Hãy giữ vững tinh thần nhẹ nhàng này nhé!`
                : `Bạn đã chạm nhẹ ${COLOR_GOAL} bong bóng ${targetMeta.label.toLowerCase()} với ${score} điểm.`}
            </p>
            <button
              type="button"
              onClick={() => handleRestart(mode)}
              className="mt-5 px-5 py-2.5 rounded-2xl bg-sky-600 hover:bg-sky-700 text-white text-xs sm:text-sm font-bold flex items-center gap-2 shadow-sm transition-colors cursor-pointer"
            >
              <Play className="w-4 h-4" />
              <span>Chơi vòng mới</span>
            </button>
          </div>
        )}
      </div>

      {/* Gentle bottom caption */}
      <p className="text-center text-xs text-slate-600 font-medium">{caption}</p>
    </div>
  );
};

/* ============================================================================
   GAME 2: LẬT THẺ CHỮA LÀNH
   ============================================================================ */
interface MemoryCard {
  uid: number;
  pairId: string;
  label: string;
  tint: string;
  isFlipped: boolean;
  isMatched: boolean;
}

const NATURE_PAIRS = [
  { id: 'leaf', label: 'Lá non', tint: 'bg-emerald-50 text-emerald-700 border-emerald-200' },
  { id: 'cloud', label: 'Mây trắng', tint: 'bg-sky-50 text-sky-700 border-sky-200' },
  { id: 'moon', label: 'Trăng êm', tint: 'bg-indigo-50 text-indigo-700 border-indigo-200' },
  { id: 'sun', label: 'Nắng mai', tint: 'bg-amber-50 text-amber-700 border-amber-200' },
  { id: 'tea', label: 'Trà ấm', tint: 'bg-rose-50 text-rose-700 border-rose-200' },
  { id: 'drop', label: 'Giọt sương', tint: 'bg-teal-50 text-teal-700 border-teal-200' }
];

function renderCardIllustration(pairId: string) {
  switch (pairId) {
    case 'leaf':
      return (
        <svg className="w-9 h-9" viewBox="0 0 48 48" fill="none">
          <path d="M12 36C14 21 24 12 37 10C34 24 25 34 12 36Z" fill="currentColor" fillOpacity="0.22" stroke="currentColor" strokeWidth="2.2" />
          <path d="M12 36C20 27 28 19 37 10" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" />
        </svg>
      );
    case 'cloud':
      return (
        <svg className="w-9 h-9" viewBox="0 0 48 48" fill="none">
          <path d="M13 33H36C40 33 43 30 43 26C43 22 40 19 36.5 18.5C35.2 13.5 30.8 10 25.5 10C19.5 10 14.8 14.5 14.2 20.4C10.7 21 8 24 8 27.6C8 30.6 10.2 33 13 33Z" fill="currentColor" fillOpacity="0.22" stroke="currentColor" strokeWidth="2.2" />
        </svg>
      );
    case 'moon':
      return (
        <svg className="w-9 h-9" viewBox="0 0 48 48" fill="none">
          <path d="M31 35C22.7 35 16 28.3 16 20C16 15.8 17.7 12 20.5 9.3C13.6 10.9 8.5 17 8.5 24.4C8.5 32.9 15.4 39.8 23.9 39.8C30.4 39.8 35.9 35.7 38.2 30C36 33.1 33.6 35 31 35Z" fill="currentColor" fillOpacity="0.24" stroke="currentColor" strokeWidth="2.2" strokeLinejoin="round" />
        </svg>
      );
    case 'sun':
      return (
        <svg className="w-9 h-9" viewBox="0 0 48 48" fill="none">
          <circle cx="24" cy="24" r="8" fill="currentColor" fillOpacity="0.25" stroke="currentColor" strokeWidth="2.2" />
          <path d="M24 7V12M24 36V41M7 24H12M36 24H41M12 12L15.5 15.5M32.5 32.5L36 36M36 12L32.5 15.5M15.5 32.5L12 36" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" />
        </svg>
      );
    case 'tea':
      return (
        <svg className="w-9 h-9" viewBox="0 0 48 48" fill="none">
          <path d="M11 21H32V30C32 34.4 28.4 38 24 38H19C14.6 38 11 34.4 11 30V21Z" fill="currentColor" fillOpacity="0.22" stroke="currentColor" strokeWidth="2.2" />
          <path d="M32 23H35.5C37.4 23 39 24.6 39 26.5C39 28.4 37.4 30 35.5 30H32" stroke="currentColor" strokeWidth="2.2" />
          <path d="M18 13C18 15 19.5 16 19.5 17.5M24 12C24 14 25.5 15 25.5 16.5" stroke="currentColor" strokeWidth="2" strokeLinecap="round" />
        </svg>
      );
    default:
      return (
        <svg className="w-9 h-9" viewBox="0 0 48 48" fill="none">
          <path d="M24 8C24 8 13 21.5 13 28.5C13 34.6 17.9 39.5 24 39.5C30.1 39.5 35 34.6 35 28.5C35 21.5 24 8 24 8Z" fill="currentColor" fillOpacity="0.22" stroke="currentColor" strokeWidth="2.2" />
        </svg>
      );
  }
}

const MindfulMemoryGame: React.FC<{ sfxEnabled: boolean }> = ({ sfxEnabled }) => {
  const [cards, setCards] = useState<MemoryCard[]>([]);
  const [flippedIndices, setFlippedIndices] = useState<number[]>([]);
  const [moves, setMoves] = useState(0);
  const [isLocked, setIsLocked] = useState(false);

  const setupDeck = useCallback(() => {
    const doubled = [...NATURE_PAIRS, ...NATURE_PAIRS].map((item, idx) => ({
      uid: idx,
      pairId: item.id,
      label: item.label,
      tint: item.tint,
      isFlipped: false,
      isMatched: false
    }));
    for (let i = doubled.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1));
      [doubled[i], doubled[j]] = [doubled[j], doubled[i]];
    }
    setCards(doubled);
    setFlippedIndices([]);
    setMoves(0);
    setIsLocked(false);
  }, []);

  useEffect(() => {
    setupDeck();
  }, [setupDeck]);

  const matchedPairs = cards.filter((c) => c.isMatched).length / 2;
  const allMatched = cards.length > 0 && matchedPairs === NATURE_PAIRS.length;

  const handleCardClick = (index: number) => {
    if (isLocked) return;
    const card = cards[index];
    if (!card || card.isFlipped || card.isMatched) return;

    if (sfxEnabled) {
      soundEngine.playBubblePopSound(index);
    }

    const updated = cards.map((c, idx) => (idx === index ? { ...c, isFlipped: true } : c));
    setCards(updated);

    const nextFlipped = [...flippedIndices, index];
    setFlippedIndices(nextFlipped);

    if (nextFlipped.length === 2) {
      setMoves((m) => m + 1);
      setIsLocked(true);

      const [firstIdx, secondIdx] = nextFlipped;
      const firstCard = updated[firstIdx];
      const secondCard = updated[secondIdx];

      if (firstCard.pairId === secondCard.pairId) {
        window.setTimeout(() => {
          setCards((prev) => {
            const matchedState = prev.map((c, i) =>
              i === firstIdx || i === secondIdx ? { ...c, isMatched: true } : c
            );
            const totalNow = matchedState.filter((c) => c.isMatched).length / 2;
            if (sfxEnabled) {
              if (totalNow === NATURE_PAIRS.length) {
                soundEngine.playCelebrationChime();
              } else {
                soundEngine.playCardMatchSound();
              }
            }
            return matchedState;
          });
          setFlippedIndices([]);
          setIsLocked(false);
        }, 280);
      } else {
        window.setTimeout(() => {
          setCards((prev) =>
            prev.map((c, i) =>
              i === firstIdx || i === secondIdx ? { ...c, isFlipped: false } : c
            )
          );
          setFlippedIndices([]);
          setIsLocked(false);
        }, 720);
      }
    }
  };

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-3 bg-sky-50/70 border border-sky-100 rounded-2xl px-4 py-3">
        <span className="text-xs text-slate-600 font-medium">
          Lật từng cặp thẻ thiên nhiên giống nhau — không đếm ngược, cứ thong thả nhé.
        </span>
        <div className="flex items-center gap-4 text-xs font-semibold text-slate-700 tabular-nums">
          <span>
            Cặp: {matchedPairs}/{NATURE_PAIRS.length}
          </span>
          <span>Lượt lật: {moves}</span>
          <button
            type="button"
            onClick={setupDeck}
            className="px-3 py-1.5 rounded-xl bg-white border border-sky-200 hover:bg-sky-100 text-sky-700 font-bold flex items-center gap-1 transition-colors whitespace-nowrap cursor-pointer"
          >
            <RotateCcw className="w-3.5 h-3.5" />
            <span>Xếp lại thẻ</span>
          </button>
        </div>
      </div>

      {allMatched ? (
        <div className="rounded-3xl border border-emerald-200 bg-emerald-50/50 p-8 text-center space-y-4 animate-fadeIn">
          <div className="w-14 h-14 rounded-2xl bg-emerald-100 text-emerald-600 flex items-center justify-center mx-auto">
            <CheckCircle2 className="w-8 h-8" />
          </div>
          <h4 className="text-xl font-extrabold text-slate-800">
            Tuyệt vời! Bạn đã ghép đủ {NATURE_PAIRS.length} cặp thẻ bình yên
          </h4>
          <p className="text-sm text-slate-600 max-w-md mx-auto">
            Bạn hoàn thành nhẹ nhàng chỉ trong <strong className="tabular-nums">{moves}</strong> lượt lật. Tâm trí bạn đã tập trung và dịu lại hơn nhiều rồi đấy.
          </p>
          <button
            type="button"
            onClick={setupDeck}
            className="px-5 py-2.5 rounded-2xl bg-sky-600 hover:bg-sky-700 text-white text-xs sm:text-sm font-bold inline-flex items-center gap-2 shadow-sm transition-colors cursor-pointer"
          >
            <RotateCcw className="w-4 h-4" />
            <span>Chơi ván mới</span>
          </button>
        </div>
      ) : (
        <div className="grid grid-cols-3 sm:grid-cols-4 gap-3 sm:gap-4 max-w-2xl mx-auto py-2">
          {cards.map((card, index) => {
            const revealed = card.isFlipped || card.isMatched;
            return (
              <button
                key={card.uid}
                type="button"
                onClick={() => handleCardClick(index)}
                disabled={revealed}
                className={`h-24 sm:h-28 rounded-2xl border transition-all duration-200 flex flex-col items-center justify-center gap-1.5 select-none ${
                  revealed
                    ? `${card.tint} shadow-xs scale-[1.01]`
                    : 'bg-gradient-to-br from-sky-100/80 via-white to-blue-50 border-sky-200 hover:border-sky-400 hover:-translate-y-0.5 cursor-pointer shadow-2xs'
                } ${card.isMatched ? 'ring-2 ring-emerald-300/80' : ''}`}
              >
                {revealed ? (
                  <>
                    {renderCardIllustration(card.pairId)}
                    <span className="text-[11px] font-bold">{card.label}</span>
                  </>
                ) : (
                  <div className="w-8 h-8 rounded-full bg-sky-100/80 border border-sky-200/80 flex items-center justify-center text-sky-400">
                    <Sparkles className="w-4 h-4" />
                  </div>
                )}
              </button>
            );
          })}
        </div>
      )}
    </div>
  );
};

/* ============================================================================
   GAME 3: VƯỢT CHƯỚNG NGẠI VẬT (Obstacle Runner - Vượt qua áp lực & lo âu)
   ============================================================================ */
type RunnerState = 'TITLE_MENU' | 'PLAYING' | 'GAME_OVER';

interface ObstacleEntity {
  id: number;
  x: number;
  y: number;
  width: number;
  height: number;
  label: string;
  isAerial: boolean;
  passed: boolean;
  color: string;
}

interface CollectibleEntity {
  id: number;
  x: number;
  y: number;
  kind: 'star' | 'heart';
  collected: boolean;
  bobPhase: number;
}

interface RunnerParticle {
  x: number;
  y: number;
  vx: number;
  vy: number;
  life: number;
  color: string;
  size: number;
}

const OBSTACLE_LABELS = ['Áp lực', 'Lo âu', 'Mất ngủ', 'Quá tải', 'Tự ti'];
const MILESTONE_STEP = 15;
const MILESTONE_MESSAGES = [
  'Bạn đã bước qua những lo âu đầu tiên thật vững vàng — cứ giữ nhịp thở đều nhé!',
  'Mỗi bước nhảy nhẹ nhàng là một lần tâm trí bạn được thả lỏng thêm một chút.',
  'Không cần phải vội vã, chỉ cần bạn không bỏ cuộc, mọi khó khăn đều sẽ qua.',
  'Chú vịt vàng nhỏ và chính bạn đều đang làm rất tốt! Hãy tự hào về bản thân nhé.',
  'Dù bài vở hay cuộc sống có bộn bề, bạn vẫn luôn xứng đáng có những phút bình yên.',
  'Tuyệt vời! Bạn mạnh mẽ và kiên trì hơn những gì bạn vẫn nghĩ rất nhiều đấy.'
];

const GROUND_Y = 280; // Canvas ground baseline inside 800x340
const PLAYER_X = 115;

const ObstacleRunnerGame: React.FC<{ sfxEnabled: boolean }> = ({ sfxEnabled }) => {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const [gameState, setGameState] = useState<RunnerState>('TITLE_MENU');
  const [score, setScore] = useState(0);
  const [clearedCount, setClearedCount] = useState(0);
  const [hearts, setHearts] = useState(3);
  const [milestoneNotice, setMilestoneNotice] = useState<{
    count: number;
    message: string;
  } | null>(null);
  const [bestScore, setBestScore] = useState<number>(() => {
    try {
      const saved = localStorage.getItem('taman_runner_best');
      return saved ? parseInt(saved, 10) || 0 : 0;
    } catch {
      return 0;
    }
  });

  // Mutable simulation refs for smooth 60fps Canvas loop (relaxed pace)
  const simRef = useRef({
    playerY: GROUND_Y,
    playerVy: 0,
    jumpsUsed: 0,
    invulnTimer: 0,
    runCycle: 0,
    speed: 175,
    scoreAcc: 0,
    cleared: 0,
    hearts: 3,
    spawnTimer: 1.2,
    collectTimer: 0.7,
    obstacles: [] as ObstacleEntity[],
    collectibles: [] as CollectibleEntity[],
    particles: [] as RunnerParticle[],
    cloudOffset: 0,
    hillOffset: 0,
    nextEntityId: 1
  });

  const sfxRef = useRef(sfxEnabled);
  sfxRef.current = sfxEnabled;

  const gameStateRef = useRef<RunnerState>(gameState);
  gameStateRef.current = gameState;

  const bestScoreRef = useRef(bestScore);
  bestScoreRef.current = bestScore;

  const milestoneTimerRef = useRef<number | null>(null);

  useEffect(() => {
    return () => {
      if (milestoneTimerRef.current) {
        window.clearTimeout(milestoneTimerRef.current);
      }
    };
  }, []);

  const spawnParticles = (x: number, y: number, color: string, count = 8) => {
    for (let i = 0; i < count; i++) {
      const angle = (Math.PI * 2 * i) / count + Math.random() * 0.4;
      const spd = 45 + Math.random() * 95;
      simRef.current.particles.push({
        x,
        y,
        vx: Math.cos(angle) * spd,
        vy: Math.sin(angle) * spd - 30,
        life: 0.55,
        color,
        size: 3 + Math.random() * 3
      });
    }
  };

  const resetSimulation = useCallback(() => {
    simRef.current = {
      playerY: GROUND_Y,
      playerVy: 0,
      jumpsUsed: 0,
      invulnTimer: 0,
      runCycle: 0,
      speed: 175,
      scoreAcc: 0,
      cleared: 0,
      hearts: 3,
      spawnTimer: 1.2,
      collectTimer: 0.7,
      obstacles: [],
      collectibles: [],
      particles: [],
      cloudOffset: 0,
      hillOffset: 0,
      nextEntityId: 1
    };
    if (milestoneTimerRef.current) {
      window.clearTimeout(milestoneTimerRef.current);
    }
    setMilestoneNotice(null);
    setScore(0);
    setClearedCount(0);
    setHearts(3);
  }, []);

  const startGame = useCallback(() => {
    resetSimulation();
    setGameState('PLAYING');
    if (sfxRef.current) {
      soundEngine.playJumpSound();
    }
  }, [resetSimulation]);

  const triggerJump = useCallback(() => {
    if (gameStateRef.current === 'TITLE_MENU' || gameStateRef.current === 'GAME_OVER') {
      startGame();
      return;
    }

    const sim = simRef.current;
    if (sim.jumpsUsed < 2) {
      sim.playerVy = sim.jumpsUsed === 0 ? -495 : -430;
      sim.jumpsUsed += 1;
      spawnParticles(PLAYER_X, sim.playerY - 4, '#fef08a', 6);
      if (sfxRef.current) {
        soundEngine.playJumpSound();
      }
    }
  }, [startGame]);

  // Keyboard shortcuts (Space, ArrowUp, W)
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.code === 'Space' || e.code === 'ArrowUp' || e.code === 'KeyW') {
        const tag = (e.target as HTMLElement | null)?.tagName;
        if (tag === 'INPUT' || tag === 'TEXTAREA') return;
        e.preventDefault();
        triggerJump();
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [triggerJump]);

  // Draw rounded rectangle helper
  const drawRoundRect = (
    ctx: CanvasRenderingContext2D,
    x: number,
    y: number,
    w: number,
    h: number,
    r: number
  ) => {
    ctx.beginPath();
    ctx.moveTo(x + r, y);
    ctx.lineTo(x + w - r, y);
    ctx.quadraticCurveTo(x + w, y, x + w, y + r);
    ctx.lineTo(x + w, y + h - r);
    ctx.quadraticCurveTo(x + w, y + h, x + w - r, y + h);
    ctx.lineTo(x + r, y + h);
    ctx.quadraticCurveTo(x, y + h, x, y + h - r);
    ctx.lineTo(x, y + r);
    ctx.quadraticCurveTo(x, y, x + r, y);
    ctx.closePath();
  };

  // Main Canvas Render & Physics Loop
  useEffect(() => {
    let animId = 0;
    let lastTime = performance.now();

    const renderScene = (ctx: CanvasRenderingContext2D, width: number, height: number) => {
      const sim = simRef.current;

      // 1. Soft pastel sky gradient
      const skyGrad = ctx.createLinearGradient(0, 0, 0, height);
      skyGrad.addColorStop(0, '#e0f2fe');
      skyGrad.addColorStop(0.68, '#f0fdf4');
      skyGrad.addColorStop(1, '#dcfce7');
      ctx.fillStyle = skyGrad;
      ctx.fillRect(0, 0, width, height);

      // Warm sunrise halo
      ctx.beginPath();
      ctx.arc(680, 74, 38, 0, Math.PI * 2);
      ctx.fillStyle = 'rgba(254, 240, 138, 0.78)';
      ctx.fill();

      // 2. Drifting fluffy clouds
      ctx.fillStyle = 'rgba(255, 255, 255, 0.85)';
      for (let i = 0; i < 4; i++) {
        const cx = ((i * 230 - sim.cloudOffset) % (width + 180) + (width + 180)) % (width + 180) - 90;
        const cy = 54 + (i % 2) * 32;
        ctx.beginPath();
        ctx.arc(cx, cy, 20, 0, Math.PI * 2);
        ctx.arc(cx + 18, cy - 6, 24, 0, Math.PI * 2);
        ctx.arc(cx + 38, cy, 18, 0, Math.PI * 2);
        ctx.fill();
      }

      // 3. Distant gentle hills
      ctx.fillStyle = '#bbf7d0';
      ctx.beginPath();
      ctx.moveTo(0, GROUND_Y);
      for (let x = 0; x <= width; x += 20) {
        const hillY = GROUND_Y - 26 - Math.sin((x + sim.hillOffset) * 0.012) * 16;
        ctx.lineTo(x, hillY);
      }
      ctx.lineTo(width, GROUND_Y);
      ctx.closePath();
      ctx.fill();

      // 4. Meadow Ground Path
      ctx.fillStyle = '#86efac';
      ctx.fillRect(0, GROUND_Y, width, height - GROUND_Y);
      ctx.fillStyle = '#34d399';
      ctx.fillRect(0, GROUND_Y, width, 5);

      // Ground stride dashes
      ctx.strokeStyle = 'rgba(16, 185, 129, 0.35)';
      ctx.lineWidth = 2;
      for (let i = 0; i < 14; i++) {
        const dx = ((i * 72 - sim.hillOffset * 2.2) % (width + 72) + (width + 72)) % (width + 72) - 36;
        ctx.beginPath();
        ctx.moveTo(dx, GROUND_Y + 22);
        ctx.lineTo(dx + 22, GROUND_Y + 22);
        ctx.stroke();
      }

      // 5. Collectibles (Stars & Hearts)
      for (const item of sim.collectibles) {
        if (item.collected) continue;
        const bobY = item.y + Math.sin(item.bobPhase) * 5;
        ctx.save();
        ctx.translate(item.x, bobY);

        if (item.kind === 'star') {
          ctx.beginPath();
          ctx.arc(0, 0, 18, 0, Math.PI * 2);
          ctx.fillStyle = 'rgba(251, 191, 36, 0.22)';
          ctx.fill();

          ctx.fillStyle = '#f59e0b';
          ctx.strokeStyle = '#ffffff';
          ctx.lineWidth = 1.5;
          ctx.beginPath();
          for (let p = 0; p < 5; p++) {
            const outerA = (p * 2 * Math.PI) / 5 - Math.PI / 2;
            const innerA = outerA + Math.PI / 5;
            const ox = Math.cos(outerA) * 12;
            const oy = Math.sin(outerA) * 12;
            const ix = Math.cos(innerA) * 5.5;
            const iy = Math.sin(innerA) * 5.5;
            if (p === 0) ctx.moveTo(ox, oy);
            else ctx.lineTo(ox, oy);
            ctx.lineTo(ix, iy);
          }
          ctx.closePath();
          ctx.fill();
          ctx.stroke();
        } else {
          ctx.beginPath();
          ctx.arc(0, 0, 17, 0, Math.PI * 2);
          ctx.fillStyle = 'rgba(244, 63, 94, 0.16)';
          ctx.fill();

          ctx.fillStyle = '#fb7185';
          ctx.beginPath();
          ctx.moveTo(0, 8);
          ctx.bezierCurveTo(-12, -2, -10, -11, 0, -4);
          ctx.bezierCurveTo(10, -11, 12, -2, 0, 8);
          ctx.fill();
        }
        ctx.restore();
      }

      // 6. Obstacles
      for (const ob of sim.obstacles) {
        ctx.save();
        drawRoundRect(ctx, ob.x, ob.y, ob.width, ob.height, 12);
        ctx.fillStyle = ob.color;
        ctx.fill();
        ctx.lineWidth = 2;
        ctx.strokeStyle = ob.isAerial ? '#a78bfa' : '#fda4af';
        ctx.stroke();

        // Eyes on obstacle
        ctx.fillStyle = '#475569';
        ctx.beginPath();
        ctx.arc(ob.x + ob.width * 0.34, ob.y + ob.height * 0.38, 2.6, 0, Math.PI * 2);
        ctx.arc(ob.x + ob.width * 0.66, ob.y + ob.height * 0.38, 2.6, 0, Math.PI * 2);
        ctx.fill();

        // Label badge above obstacle
        ctx.font = 'bold 11px "Plus Jakarta Sans", sans-serif';
        ctx.textAlign = 'center';
        ctx.fillStyle = '#334155';
        ctx.fillText(ob.label, ob.x + ob.width / 2, ob.y - 7);
        ctx.restore();
      }

      // 7. Player Character: Adorable Little Yellow Duck ("Chú vịt vàng đáng yêu")
      const blinkSkip = sim.invulnTimer > 0 && Math.floor(sim.invulnTimer * 12) % 2 === 0;
      if (!blinkSkip) {
        const px = PLAYER_X;
        const py = sim.playerY;
        const isAir = py < GROUND_Y - 2;
        const bounce = isAir ? 0 : Math.abs(Math.sin(sim.runCycle)) * 3.5;

        ctx.save();
        ctx.translate(px, py - bounce);

        // Soft ground shadow
        if (py <= GROUND_Y) {
          const shadowScale = Math.max(0.45, 1 - (GROUND_Y - py) / 180);
          ctx.save();
          ctx.translate(0, bounce + (GROUND_Y - py));
          ctx.fillStyle = 'rgba(15, 23, 42, 0.12)';
          ctx.beginPath();
          ctx.ellipse(0, 2, 20 * shadowScale, 5 * shadowScale, 0, 0, Math.PI * 2);
          ctx.fill();
          ctx.restore();
        }

        // Cute orange webbed duck feet
        const footOffset = isAir ? 3 : Math.sin(sim.runCycle) * 7;
        ctx.fillStyle = '#f97316';
        ctx.beginPath();
        ctx.ellipse(-6 + footOffset, -3, 7, 3.5, 0, 0, Math.PI * 2);
        ctx.ellipse(6 - footOffset, -3, 7, 3.5, 0, 0, Math.PI * 2);
        ctx.fill();

        // Duck tail feathers sticking out at the back
        ctx.fillStyle = '#facc15';
        ctx.strokeStyle = '#ffffff';
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.moveTo(-14, -14);
        ctx.quadraticCurveTo(-25, -20, -21, -27);
        ctx.quadraticCurveTo(-15, -22, -12, -22);
        ctx.closePath();
        ctx.fill();
        ctx.stroke();

        // Plump golden-yellow duck body
        ctx.fillStyle = '#fde047';
        ctx.strokeStyle = '#ffffff';
        ctx.lineWidth = 2.4;
        ctx.beginPath();
        ctx.ellipse(-1, -16, 17, 13, -0.1, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();

        // Cute round yellow duck head
        ctx.beginPath();
        ctx.arc(5, -31, 13.5, 0, Math.PI * 2);
        ctx.fillStyle = '#fde047';
        ctx.fill();
        ctx.stroke();

        // Little cute feather tuft on top of head
        ctx.fillStyle = '#facc15';
        ctx.beginPath();
        ctx.ellipse(3, -45, 4, 2.6, -0.4, 0, Math.PI * 2);
        ctx.ellipse(7, -44, 3.5, 2.2, 0.3, 0, Math.PI * 2);
        ctx.fill();

        // Cute orange duck bill
        ctx.fillStyle = '#fb923c';
        ctx.strokeStyle = '#ea580c';
        ctx.lineWidth = 1.2;
        ctx.beginPath();
        ctx.ellipse(19, -29, 7.5, 4.2, 0.05, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();

        // Soft cream belly glow
        ctx.fillStyle = '#fef9c3';
        ctx.beginPath();
        ctx.ellipse(4, -14, 9, 7, 0, 0, Math.PI * 2);
        ctx.fill();

        // Flapping cute yellow wing
        const wingAngle = isAir ? -0.55 + Math.sin(sim.runCycle * 2) * 0.25 : Math.sin(sim.runCycle) * 0.14;
        ctx.save();
        ctx.translate(-3, -18);
        ctx.rotate(wingAngle);
        ctx.fillStyle = '#facc15';
        ctx.strokeStyle = '#eab308';
        ctx.lineWidth = 1.4;
        ctx.beginPath();
        ctx.ellipse(0, 2, 8.5, 5.5, -0.2, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();
        ctx.restore();

        // Shiny round eye + white sparkle
        ctx.fillStyle = '#1e293b';
        ctx.beginPath();
        ctx.arc(9.5, -33.5, 2.7, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = '#ffffff';
        ctx.beginPath();
        ctx.arc(10.3, -34.3, 1, 0, Math.PI * 2);
        ctx.fill();

        // Rosy pink cheek
        ctx.fillStyle = 'rgba(251, 113, 133, 0.55)';
        ctx.beginPath();
        ctx.arc(6.5, -27.5, 3.2, 0, Math.PI * 2);
        ctx.fill();

        ctx.restore();
      }

      // 8. Sparkle particles
      for (const pt of sim.particles) {
        ctx.globalAlpha = Math.max(0, pt.life / 0.55);
        ctx.fillStyle = pt.color;
        ctx.beginPath();
        ctx.arc(pt.x, pt.y, pt.size, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.globalAlpha = 1;
    };

    const tick = (now: number) => {
      const dt = Math.min(0.04, (now - lastTime) / 1000);
      lastTime = now;

      const canvas = canvasRef.current;
      if (canvas) {
        const ctx = canvas.getContext('2d');
        if (ctx) {
          const sim = simRef.current;

          if (gameStateRef.current === 'PLAYING') {
            // Slower, gentle & comfortable acceleration
            sim.speed = Math.min(275, sim.speed + dt * 2.8);
            sim.cloudOffset += dt * 20;
            sim.hillOffset += dt * (sim.speed * 0.35);
            sim.runCycle += dt * 10.5;

            if (sim.invulnTimer > 0) {
              sim.invulnTimer = Math.max(0, sim.invulnTimer - dt);
            }

            // Smooth, floaty vertical jump physics matched to slower pace
            sim.playerVy += 1180 * dt;
            sim.playerY += sim.playerVy * dt;
            if (sim.playerY >= GROUND_Y) {
              sim.playerY = GROUND_Y;
              sim.playerVy = 0;
              sim.jumpsUsed = 0;
            }

            // Passive distance score
            sim.scoreAcc += dt * 8;
            const currentScore = Math.floor(sim.scoreAcc);
            setScore(currentScore);

            // Spawn Obstacles with generous breathing room
            sim.spawnTimer -= dt;
            if (sim.spawnTimer <= 0) {
              const canAerial = sim.cleared >= 5 && Math.random() < 0.22;
              const width = canAerial ? 54 : 36 + Math.random() * 14;
              const height = canAerial ? 34 : 36 + Math.random() * 18;
              const y = canAerial ? GROUND_Y - 96 : GROUND_Y - height;
              const label = canAerial
                ? 'Suy nghĩ rối'
                : OBSTACLE_LABELS[Math.floor(Math.random() * OBSTACLE_LABELS.length)];

              sim.obstacles.push({
                id: sim.nextEntityId++,
                x: canvas.width + 30,
                y,
                width,
                height,
                label,
                isAerial: canAerial,
                passed: false,
                color: canAerial ? '#ede9fe' : '#ffe4e6'
              });

              const minGap = Math.max(1.4, 2.15 - (sim.speed - 175) / 340);
              sim.spawnTimer = minGap + Math.random() * 0.9;
            }

            // Spawn Stars / Hearts
            sim.collectTimer -= dt;
            if (sim.collectTimer <= 0) {
              const spawnHeart = sim.hearts < 3 && Math.random() < 0.16;
              sim.collectibles.push({
                id: sim.nextEntityId++,
                x: canvas.width + 24,
                y: GROUND_Y - 56 - Math.random() * 72,
                kind: spawnHeart ? 'heart' : 'star',
                collected: false,
                bobPhase: Math.random() * Math.PI * 2
              });
              sim.collectTimer = 1.45 + Math.random() * 1.1;
            }

            // Move & Collide Obstacles
            const playerBox = {
              x: PLAYER_X - 12,
              y: sim.playerY - 38,
              w: 24,
              h: 34
            };

            for (const ob of sim.obstacles) {
              ob.x -= sim.speed * dt;
              if (!ob.passed && ob.x + ob.width < PLAYER_X - 18) {
                ob.passed = true;
                sim.cleared += 1;
                sim.scoreAcc += 10;
                setClearedCount(sim.cleared);

                // Every 15 obstacles cleared -> milestone celebration with a unique message!
                if (sim.cleared > 0 && sim.cleared % MILESTONE_STEP === 0) {
                  const milestoneIndex = sim.cleared / MILESTONE_STEP - 1;
                  const message = MILESTONE_MESSAGES[milestoneIndex % MILESTONE_MESSAGES.length];
                  setMilestoneNotice({ count: sim.cleared, message });
                  spawnParticles(PLAYER_X, sim.playerY - 30, '#fbbf24', 14);
                  spawnParticles(PLAYER_X + 18, sim.playerY - 38, '#34d399', 10);
                  if (sfxRef.current) {
                    soundEngine.playCelebrationChime();
                  }
                  if (milestoneTimerRef.current) {
                    window.clearTimeout(milestoneTimerRef.current);
                  }
                  milestoneTimerRef.current = window.setTimeout(() => {
                    setMilestoneNotice(null);
                  }, 4800);
                }
              }

              if (sim.invulnTimer <= 0) {
                const inset = 6;
                const hit =
                  playerBox.x < ob.x + ob.width - inset &&
                  playerBox.x + playerBox.w > ob.x + inset &&
                  playerBox.y < ob.y + ob.height - inset &&
                  playerBox.y + playerBox.h > ob.y + inset;

                if (hit) {
                  sim.hearts -= 1;
                  sim.invulnTimer = 1.4;
                  setHearts(sim.hearts);
                  spawnParticles(PLAYER_X, sim.playerY - 20, '#fda4af', 10);

                  if (sim.hearts <= 0) {
                    if (sfxRef.current) soundEngine.playObstacleBumpSound();
                    const finalScore = Math.floor(sim.scoreAcc);
                    setScore(finalScore);
                    if (finalScore > bestScoreRef.current) {
                      setBestScore(finalScore);
                      try {
                        localStorage.setItem('taman_runner_best', String(finalScore));
                      } catch {
                        // ignore storage errors
                      }
                    }
                    setGameState('GAME_OVER');
                  } else if (sfxRef.current) {
                    soundEngine.playObstacleBumpSound();
                  }
                }
              }
            }
            sim.obstacles = sim.obstacles.filter((ob) => ob.x + ob.width > -40);

            // Move & Collect Stars/Hearts
            for (const item of sim.collectibles) {
              item.x -= sim.speed * dt;
              item.bobPhase += dt * 4.0;
              if (!item.collected) {
                const dist = Math.hypot(item.x - PLAYER_X, item.y - (sim.playerY - 22));
                if (dist < 30) {
                  item.collected = true;
                  if (item.kind === 'star') {
                    sim.scoreAcc += 15;
                    setScore(Math.floor(sim.scoreAcc));
                    spawnParticles(item.x, item.y, '#fbbf24', 10);
                    if (sfxRef.current) soundEngine.playCollectStarSound(sim.cleared);
                  } else {
                    sim.hearts = Math.min(3, sim.hearts + 1);
                    setHearts(sim.hearts);
                    spawnParticles(item.x, item.y, '#fb7185', 10);
                    if (sfxRef.current) soundEngine.playCardMatchSound();
                  }
                }
              }
            }
            sim.collectibles = sim.collectibles.filter((c) => !c.collected && c.x > -30);

            // Particles update
            for (const pt of sim.particles) {
              pt.x += pt.vx * dt;
              pt.y += pt.vy * dt;
              pt.vy += 240 * dt;
              pt.life -= dt;
            }
            sim.particles = sim.particles.filter((pt) => pt.life > 0);
          }

          renderScene(ctx, canvas.width, canvas.height);
        }
      }

      animId = window.requestAnimationFrame(tick);
    };

    animId = window.requestAnimationFrame(tick);
    return () => window.cancelAnimationFrame(animId);
  }, []);

  const nextMilestone = (Math.floor(clearedCount / MILESTONE_STEP) + 1) * MILESTONE_STEP;

  return (
    <div className="space-y-4">
      {/* Unobtrusive Top HUD */}
      <div className="flex flex-wrap items-center justify-between gap-3 bg-sky-50/70 border border-sky-100 rounded-2xl px-4 py-3">
        <div className="flex items-center gap-2 text-xs font-bold text-slate-700">
          <span>Tim bình tĩnh:</span>
          <div className="flex items-center gap-1" aria-label={`Còn ${hearts} tim`}>
            {[0, 1, 2].map((i) => (
              <Heart
                key={i}
                className={`w-4 h-4 transition-transform ${
                  i < hearts ? 'text-rose-500 fill-rose-500 scale-100' : 'text-slate-300 scale-90'
                }`}
              />
            ))}
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-4 text-xs font-semibold text-slate-700 tabular-nums">
          <span>
            Mục tiêu: {clearedCount}/{nextMilestone}
          </span>
          <span>Điểm: {score}</span>
          <span>Kỷ lục: {bestScore}</span>
          <button
            type="button"
            onClick={startGame}
            className="px-3 py-1.5 rounded-xl bg-white border border-sky-200 hover:bg-sky-100 text-sky-700 font-bold flex items-center gap-1 transition-colors whitespace-nowrap cursor-pointer"
          >
            <RotateCcw className="w-3.5 h-3.5" />
            <span>Chơi lại</span>
          </button>
        </div>
      </div>

      {/* Canvas Playfield with State Overlays */}
      <div className="relative rounded-3xl overflow-hidden border border-sky-200/80 shadow-xs bg-white select-none">
        <canvas
          ref={canvasRef}
          width={800}
          height={340}
          onPointerDown={triggerJump}
          className="w-full h-[270px] sm:h-[340px] touch-manipulation cursor-pointer block"
        />

        {/* Non-blocking 15-obstacle milestone celebration banner */}
        {milestoneNotice && gameState === 'PLAYING' && (
          <div className="absolute top-3 inset-x-3 sm:inset-x-8 pointer-events-none flex justify-center animate-fadeIn">
            <div className="bg-white/95 backdrop-blur-sm border border-amber-300 shadow-md rounded-2xl px-4 py-2.5 text-center max-w-lg">
              <div className="flex items-center justify-center gap-1.5 text-xs sm:text-sm font-extrabold text-amber-700">
                <Sparkles className="w-4 h-4 text-amber-500 shrink-0" />
                <span>Chúc mừng! Bạn đã vượt qua {milestoneNotice.count} chướng ngại vật!</span>
              </div>
              <p className="mt-0.5 text-[11px] sm:text-xs font-medium text-slate-700 leading-snug">
                “{milestoneNotice.message}”
              </p>
            </div>
          </div>
        )}

        {gameState === 'TITLE_MENU' && (
          <div className="absolute inset-0 bg-white/82 backdrop-blur-xs flex flex-col items-center justify-center p-6 text-center">
            <div className="w-12 h-12 rounded-2xl bg-amber-100 text-amber-600 flex items-center justify-center mb-3">
              <Mountain className="w-6 h-6" />
            </div>
            <h4 className="text-xl font-extrabold text-slate-800">
              Chú Vịt Vàng Vượt Chướng Ngại Vật
            </h4>
            <p className="mt-1.5 text-xs sm:text-sm text-slate-600 max-w-md">
              Cùng chú vịt vàng nhảy qua các đám mây <strong>Áp lực, Lo âu, Mất ngủ</strong> với tốc độ nhẹ nhàng. Cứ vượt <strong>15 chướng ngại vật</strong> sẽ nhận được lời chúc mừng và thông điệp động viên mới!
            </p>
            <button
              type="button"
              onClick={startGame}
              className="mt-4 px-5 py-2.5 rounded-2xl bg-sky-600 hover:bg-sky-700 text-white text-xs sm:text-sm font-bold flex items-center gap-2 shadow-sm transition-colors cursor-pointer"
            >
              <Play className="w-4 h-4" />
              <span>Bắt đầu chạy</span>
            </button>
          </div>
        )}

        {gameState === 'GAME_OVER' && (
          <div className="absolute inset-0 bg-white/88 backdrop-blur-sm flex flex-col items-center justify-center p-6 text-center animate-fadeIn">
            <div className="w-12 h-12 rounded-2xl bg-emerald-100 text-emerald-600 flex items-center justify-center mb-2.5">
              <Sparkles className="w-6 h-6" />
            </div>
            <h4 className="text-xl font-extrabold text-slate-800">
              Chú vịt vàng và bạn đã cố gắng rất nhiều!
            </h4>
            <p className="mt-1 text-xs sm:text-sm text-slate-600 max-w-md tabular-nums">
              Bạn vừa vượt qua <strong>{clearedCount}</strong> chướng ngại vật và đạt{' '}
              <strong>{score}</strong> điểm bình tĩnh (Kỷ lục: {bestScore}).
            </p>
            <button
              type="button"
              onClick={startGame}
              className="mt-4 px-5 py-2.5 rounded-2xl bg-sky-600 hover:bg-sky-700 text-white text-xs sm:text-sm font-bold flex items-center gap-2 shadow-sm transition-colors cursor-pointer"
            >
              <RotateCcw className="w-4 h-4" />
              <span>Chơi lại ngay</span>
            </button>
          </div>
        )}
      </div>

      {/* Dedicated Jump Action Control for Mobile & Mouse */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <p className="text-xs text-slate-500">
          Nhấn <strong>Space / Mũi tên lên</strong> hoặc <strong>chạm vào màn hình</strong> để chú vịt nhảy qua (hỗ trợ nhảy kép 2 lần).
        </p>
        <button
          type="button"
          onClick={triggerJump}
          className="px-5 py-2.5 rounded-2xl bg-sky-600 hover:bg-sky-700 active:scale-95 text-white text-xs font-bold flex items-center gap-1.5 shadow-xs transition-all whitespace-nowrap cursor-pointer"
        >
          <ArrowUp className="w-4 h-4" />
          <span>{gameState === 'PLAYING' ? 'Nhảy lên (Space)' : 'Bắt đầu chạy'}</span>
        </button>
      </div>
    </div>
  );
};

/* ============================================================================
   MAIN WRAPPER COMPONENT
   ============================================================================ */
export const RelaxationGames: React.FC = () => {
  const [selectedGame, setSelectedGame] = useState<GameId>('bubbles');
  const [sfxEnabled, setSfxEnabled] = useState(true);

  const gameTabs: { id: GameId; title: string; subtitle: string; icon: React.ComponentType<any> }[] = [
    {
      id: 'bubbles',
      title: 'Bong Bóng Mây',
      subtitle: 'Ghép câu & tìm màu',
      icon: CircleDot
    },
    {
      id: 'memory',
      title: 'Lật Thẻ Chữa Lành',
      subtitle: 'Tập trung dịu mắt',
      icon: Grid2x2
    },
    {
      id: 'runner',
      title: 'Vượt Chướng Ngại Vật',
      subtitle: 'Vượt qua lo âu tích cực',
      icon: Mountain
    }
  ];

  return (
    <section id="games-section" className="py-12 px-4 sm:px-6 lg:px-8 max-w-5xl mx-auto">
      <div className="bg-white rounded-3xl p-6 sm:p-8 border border-sky-100 shadow-sm space-y-6">
        {/* Header */}
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-5 border-b border-sky-100">
          <div>
            <div className="flex items-center gap-2 text-xs font-semibold text-sky-700 mb-1">
              <Heart className="w-3.5 h-3.5 text-teal-600" />
              <span>Không gian giải tỏa căng thẳng lành mạnh</span>
            </div>
            <h2 className="text-2xl sm:text-3xl font-extrabold text-slate-800">
              Trò Chơi Thư Giãn Dịu Mắt
            </h2>
            <p className="mt-1 text-xs sm:text-sm text-slate-600 max-w-xl leading-relaxed">
              Những trò chơi nhẹ nhàng, tích cực giúp bạn giải tỏa áp lực, rèn sự bình tĩnh và nghỉ ngơi đôi mắt sau giờ học.
            </p>
          </div>

          <button
            type="button"
            onClick={() => setSfxEnabled((prev) => !prev)}
            className={`px-3.5 py-2 rounded-2xl text-xs font-bold border flex items-center gap-1.5 self-start sm:self-center transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
              sfxEnabled
                ? 'bg-sky-50 text-sky-700 border-sky-200 hover:bg-sky-100'
                : 'bg-slate-100 text-slate-500 border-slate-200 hover:bg-slate-200'
            }`}
          >
            {sfxEnabled ? <Volume2 className="w-4 h-4" /> : <VolumeX className="w-4 h-4" />}
            <span>{sfxEnabled ? 'Âm thanh chạm: Bật' : 'Âm thanh chạm: Tắt'}</span>
          </button>
        </div>

        {/* Game Selector Tabs */}
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
          {gameTabs.map((tab) => {
            const Icon = tab.icon;
            const active = selectedGame === tab.id;
            return (
              <button
                key={tab.id}
                type="button"
                onClick={() => setSelectedGame(tab.id)}
                className={`p-3.5 rounded-2xl border text-left transition-all flex items-center gap-3 cursor-pointer ${
                  active
                    ? 'bg-sky-50/90 border-sky-400 text-sky-900 shadow-xs'
                    : 'bg-white border-sky-100 text-slate-700 hover:bg-sky-50/40 hover:border-sky-200'
                }`}
              >
                <div
                  className={`w-10 h-10 rounded-xl flex items-center justify-center shrink-0 ${
                    active ? 'bg-sky-600 text-white' : 'bg-sky-100/70 text-sky-600'
                  }`}
                >
                  <Icon className="w-5 h-5" />
                </div>
                <div>
                  <div className="text-sm font-bold leading-tight">{tab.title}</div>
                  <div className="text-[11px] text-slate-500 mt-0.5">{tab.subtitle}</div>
                </div>
              </button>
            );
          })}
        </div>

        {/* Active Game Canvas */}
        <div>
          {selectedGame === 'bubbles' && <CalmBubbleGame sfxEnabled={sfxEnabled} />}
          {selectedGame === 'memory' && <MindfulMemoryGame sfxEnabled={sfxEnabled} />}
          {selectedGame === 'runner' && <ObstacleRunnerGame sfxEnabled={sfxEnabled} />}
        </div>
      </div>
    </section>
  );
};
