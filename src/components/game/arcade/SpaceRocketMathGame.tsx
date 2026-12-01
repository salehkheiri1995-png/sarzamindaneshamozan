import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { formatPersianDigits } from '../../../shared/curriculum';
import {
  SpaceRocketPackConfig,
  TeacherArcadePackRow,
} from '../../../shared/arcadePacks';
import { soundEngine } from '../../../lib/sound';
import { ConfettiBurst } from '../ConfettiBurst';
import { getSpaceRocketStagesForGrade } from './gradeContent';
import { TeacherPackSelector } from './TeacherPackSelector';
import spaceCoverImg from '../../../assets/images/game_space_rocket_1795864310759.jpg';
import {
  ArrowRight,
  ChevronDown,
  ChevronUp,
  Heart,
  Pause,
  Play,
  Rocket,
  RotateCcw,
  Sparkles,
  Trophy,
  Zap,
} from 'lucide-react';

type GameState = 'TITLE_MENU' | 'PLAYING' | 'PAUSED' | 'VICTORY' | 'GAME_OVER';

interface FloatingPopup {
  id: number;
  xPct: number;
  yPct: number;
  text: string;
  isPositive: boolean;
}

interface SpaceRocketMathGameProps {
  gradeId: number;
  customPacks?: TeacherArcadePackRow[];
  initialPackId?: number | null;
  onFinishGame: (result: {
    gameId: 'space_rocket';
    correctHits: number;
    totalRounds: number;
    won: boolean;
    durationSeconds: number;
    bookId: string;
    topicId: string;
  }) => Promise<{ coinsEarned: number; scoreEarned: number } | void>;
  onBackToArcade: () => void;
}

const LANE_Y_PCT = [22, 50, 78];

const STARS = [
  { left: 8, top: 14, size: 2.5, delay: '0s' },
  { left: 19, top: 68, size: 3, delay: '0.6s' },
  { left: 31, top: 28, size: 2, delay: '1.1s' },
  { left: 44, top: 82, size: 3.2, delay: '0.3s' },
  { left: 56, top: 18, size: 2.5, delay: '1.5s' },
  { left: 68, top: 60, size: 2.2, delay: '0.9s' },
  { left: 79, top: 34, size: 3.5, delay: '0.4s' },
  { left: 91, top: 75, size: 2.5, delay: '1.3s' },
  { left: 14, top: 44, size: 2, delay: '1.8s' },
  { left: 63, top: 88, size: 3, delay: '0.7s' },
];

export function SpaceRocketMathGame({
  gradeId,
  customPacks = [],
  initialPackId = null,
  onFinishGame,
  onBackToArcade,
}: SpaceRocketMathGameProps) {
  const [selectedPackId, setSelectedPackId] = useState<number | null>(initialPackId);
  const selectedPack = useMemo(
    () => customPacks.find((p) => p.id === selectedPackId) ?? null,
    [customPacks, selectedPackId]
  );

  const stages = useMemo(() => {
    if (selectedPack) {
      const cfg = selectedPack.config as SpaceRocketPackConfig;
      return [
        {
          stageNumber: 1,
          title: selectedPack.title,
          planetName: cfg.planetName || 'سیاره کلاس',
          planetAccent: '#38BDF8',
          gates: cfg.gates.map((g) => ({
            ...g,
            bookId: (selectedPack.bookId as 'math' | 'science' | 'social') || 'math',
          })),
        },
      ];
    }
    return getSpaceRocketStagesForGrade(gradeId);
  }, [gradeId, selectedPack]);
  const totalGatesCount = useMemo(
    () => stages.reduce((sum, st) => sum + st.gates.length, 0),
    [stages]
  );

  const [gameState, setGameState] = useState<GameState>('TITLE_MENU');
  const [stageIdx, setStageIdx] = useState(0);
  const [gateIdx, setGateIdx] = useState(0);
  const [rocketLane, setRocketLane] = useState<0 | 1 | 2>(1);
  const [gateX, setGateX] = useState(92); // approaches from right (95) toward rocket at x=18
  const [hearts, setHearts] = useState(3);
  const [score, setScore] = useState(0);
  const [combo, setCombo] = useState(0);
  const [correctHits, setCorrectHits] = useState(0);
  const [popups, setPopups] = useState<FloatingPopup[]>([]);
  const [shakeArena, setShakeArena] = useState(false);
  const [warpFlash, setWarpFlash] = useState(false);
  const [learningNote, setLearningNote] = useState<string | null>(null);
  const [rewardInfo, setRewardInfo] = useState<{ coins: number; xp: number } | null>(null);
  const [showConfetti, setShowConfetti] = useState(false);

  const startTimeRef = useRef(Date.now());
  const rocketLaneRef = useRef<0 | 1 | 2>(1);
  const gateXRef = useRef(92);
  const stageIdxRef = useRef(0);
  const gateIdxRef = useRef(0);
  const heartsRef = useRef(3);
  const comboRef = useRef(0);
  const correctHitsRef = useRef(0);
  const reportedRef = useRef(false);
  const gateResolvedRef = useRef(false);

  const currentStage = stages[stageIdx] || stages[0];
  const currentGate = currentStage.gates[gateIdx] || currentStage.gates[0];

  const moveRocket = useCallback((lane: 0 | 1 | 2) => {
    rocketLaneRef.current = lane;
    setRocketLane(lane);
    soundEngine.playClick();
  }, []);

  const addPopup = useCallback((xPct: number, yPct: number, text: string, isPositive: boolean) => {
    const id = Date.now() + Math.random();
    setPopups((prev) => [...prev, { id, xPct, yPct, text, isPositive }]);
    setTimeout(() => {
      setPopups((prev) => prev.filter((p) => p.id !== id));
    }, 850);
  }, []);

  const finishRun = useCallback(
    async (won: boolean, finalHits: number) => {
      if (reportedRef.current) return;
      reportedRef.current = true;
      setGameState(won ? 'VICTORY' : 'GAME_OVER');
      if (won) {
        soundEngine.playVictory();
        setShowConfetti(true);
        setTimeout(() => setShowConfetti(false), 1800);
      } else {
        soundEngine.playWrong();
      }
      const durationSeconds = Math.max(10, Math.round((Date.now() - startTimeRef.current) / 1000));
      const res = await onFinishGame({
        gameId: 'space_rocket',
        correctHits: finalHits,
        totalRounds: totalGatesCount,
        won,
        durationSeconds,
        bookId: selectedPack?.bookId || currentGate.bookId,
        topicId: selectedPack?.title || currentStage.title,
      });
      if (res) {
        setRewardInfo({ coins: res.coinsEarned, xp: res.scoreEarned });
      }
    },
    [currentGate.bookId, currentStage.title, onFinishGame, selectedPack, totalGatesCount]
  );

  const startGame = () => {
    soundEngine.playRocketBoost();
    reportedRef.current = false;
    gateResolvedRef.current = false;
    startTimeRef.current = Date.now();
    stageIdxRef.current = 0;
    gateIdxRef.current = 0;
    rocketLaneRef.current = 1;
    gateXRef.current = 94;
    heartsRef.current = 3;
    comboRef.current = 0;
    correctHitsRef.current = 0;

    setStageIdx(0);
    setGateIdx(0);
    setRocketLane(1);
    setGateX(94);
    setHearts(3);
    setScore(0);
    setCombo(0);
    setCorrectHits(0);
    setPopups([]);
    setRewardInfo(null);
    setLearningNote('مسیر حرکت موشک را با کلیدهای بالا/پایین یا لمس مسیرها تغییر بده تا از دروازه درست عبور کنی!');
    setGameState('PLAYING');
  };

  // Smooth 60fps space flight loop
  useEffect(() => {
    if (gameState !== 'PLAYING') return;

    let rafId = 0;
    let lastTime = performance.now();

    const tick = (now: number) => {
      const dt = Math.min(0.06, (now - lastTime) / 1000);
      lastTime = now;

      const stage = stages[stageIdxRef.current] || stages[0];
      const gate = stage.gates[gateIdxRef.current] || stage.gates[0];
      const speed = 13.5 + stageIdxRef.current * 2.5; // % per sec from right to left

      if (!gateResolvedRef.current) {
        gateXRef.current -= speed * dt;
        setGateX(gateXRef.current);

        // Collision check when gate reaches rocket nose (x <= 24)
        if (gateXRef.current <= 24) {
          gateResolvedRef.current = true;
          const hitCorrect = rocketLaneRef.current === gate.correctLane;
          const rocketY = LANE_Y_PCT[rocketLaneRef.current];

          if (hitCorrect) {
            soundEngine.playRocketBoost();
            const nextCombo = comboRef.current + 1;
            comboRef.current = nextCombo;
            const gained = 30 * Math.min(3, nextCombo);
            const nextHits = correctHitsRef.current + 1;
            correctHitsRef.current = nextHits;

            setCombo(nextCombo);
            setScore((s) => s + gained);
            setCorrectHits(nextHits);
            setWarpFlash(true);
            setTimeout(() => setWarpFlash(false), 320);
            addPopup(24, rocketY, `+${formatPersianDigits(gained)}`, true);
            setLearningNote(gate.explanation);
          } else {
            soundEngine.playWrong();
            comboRef.current = 0;
            setCombo(0);
            setShakeArena(true);
            setTimeout(() => setShakeArena(false), 360);
            addPopup(24, rocketY, 'برخورد!', false);
            setLearningNote(`دروازه درست «${gate.options[gate.correctLane]}» بود! ${gate.explanation}`);

            const nextHearts = Math.max(0, heartsRef.current - 1);
            heartsRef.current = nextHearts;
            setHearts(nextHearts);
            if (nextHearts === 0) {
              setTimeout(() => finishRun(false, correctHitsRef.current), 280);
              return;
            }
          }

          // Advance to next gate after short fly-past pause
          setTimeout(() => {
            if (reportedRef.current) return;
            const curSt = stages[stageIdxRef.current];
            if (gateIdxRef.current + 1 < curSt.gates.length) {
              gateIdxRef.current += 1;
              setGateIdx(gateIdxRef.current);
            } else if (stageIdxRef.current + 1 < stages.length) {
              stageIdxRef.current += 1;
              gateIdxRef.current = 0;
              setStageIdx(stageIdxRef.current);
              setGateIdx(0);
            } else {
              finishRun(true, correctHitsRef.current);
              return;
            }
            gateXRef.current = 96;
            setGateX(96);
            gateResolvedRef.current = false;
          }, 420);
        }
      }

      rafId = requestAnimationFrame(tick);
    };

    rafId = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(rafId);
  }, [gameState, stages, addPopup, finishRun]);

  // Keyboard navigation (ArrowUp/ArrowDown, W/S, 1/2/3)
  useEffect(() => {
    if (gameState !== 'PLAYING') return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'ArrowUp' || e.key === 'w' || e.key === 'W') {
        e.preventDefault();
        moveRocket(Math.max(0, rocketLaneRef.current - 1) as 0 | 1 | 2);
      } else if (e.key === 'ArrowDown' || e.key === 's' || e.key === 'S') {
        e.preventDefault();
        moveRocket(Math.min(2, rocketLaneRef.current + 1) as 0 | 1 | 2);
      } else if (e.key === '1' || e.key === '۱') {
        moveRocket(0);
      } else if (e.key === '2' || e.key === '۲') {
        moveRocket(1);
      } else if (e.key === '3' || e.key === '۳') {
        moveRocket(2);
      } else if (e.key === 'Escape') {
        setGameState('PAUSED');
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [gameState, moveRocket]);

  if (gameState === 'TITLE_MENU') {
    return (
      <div className="mx-auto max-w-3xl rounded-3xl border border-[#E5DAC5] bg-white p-7 sm:p-9 space-y-6">
        <div className="flex items-center justify-between gap-3">
          <button
            type="button"
            onClick={onBackToArcade}
            className="inline-flex items-center gap-1.5 rounded-xl border border-stone-300 bg-white hover:bg-stone-50 px-3.5 py-2 text-xs font-bold text-stone-800 cursor-pointer"
          >
            <ArrowRight className="h-4 w-4" />
            <span>بازگشت به تالار بازی</span>
          </button>
          <span className="text-xs font-bold text-teal-800">مناسب پایه {formatPersianDigits(gradeId)}</span>
        </div>

        <div className="rounded-2xl bg-gradient-to-br from-[#081226] via-[#0F172A] to-[#1E1B4B] text-white p-6 sm:p-8 space-y-4">
          <div className="grid grid-cols-1 sm:grid-cols-12 gap-4 items-center">
            <div className="sm:col-span-8 flex items-center gap-3">
              <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-cyan-400 text-stone-950 shrink-0">
                <Rocket className="h-6 w-6" />
              </div>
              <div>
                <h2 className="text-2xl font-extrabold">موشک‌سواری سیاره‌های دانش</h2>
                <p className="text-xs sm:text-sm text-slate-300 mt-0.5">
                  هدایت سفینه را به دست بگیر و در میان ستاره‌ها از دروازه پاسخ درست عبور کن!
                </p>
              </div>
            </div>
            <div className="sm:col-span-4 h-28 overflow-hidden rounded-xl border border-white/15 bg-slate-900">
              <img
                src={spaceCoverImg}
                alt="موشک‌سواری سیاره‌های دانش"
                referrerPolicy="no-referrer"
                className="h-full w-full object-cover"
              />
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 pt-2 text-xs text-slate-200">
            <div className="rounded-xl bg-white/5 border border-white/10 p-3 space-y-1">
              <p className="font-extrabold text-cyan-300">۱. دروازه نوری درست را پیدا کن</p>
              <p>در بالای فضاپیما یک مأموریت ریاضی، علوم یا ایران‌شناسی نمایش داده می‌شود.</p>
            </div>
            <div className="rounded-xl bg-white/5 border border-white/10 p-3 space-y-1">
              <p className="font-extrabold text-amber-300">۲. بین ۳ مدار حرکت کن</p>
              <p>با لمس هر مسیر، دکمه‌های بالا/پایین یا کلیدهای کیبورد موشک را هدایت کن.</p>
            </div>
            <div className="rounded-xl bg-white/5 border border-white/10 p-3 space-y-1">
              <p className="font-extrabold text-emerald-300">۳. شتاب پرش فضایی</p>
              <p>عبور پیاپی از دروازه‌های درست امتیازت را تا ۳ برابر افزایش می‌دهد!</p>
            </div>
          </div>

          <TeacherPackSelector
            customPacks={customPacks}
            selectedPackId={selectedPackId}
            onSelectPack={setSelectedPackId}
          />

          <div className="pt-2">
            <button
              type="button"
              onClick={startGame}
              className="inline-flex items-center gap-2 rounded-xl bg-cyan-400 hover:bg-cyan-300 px-6 py-3 text-sm font-extrabold text-stone-950 cursor-pointer"
            >
              <Play className="h-4 w-4" />
              <span>{selectedPack ? `پرتاب با بسته «${selectedPack.title}»` : 'پرتاب موشک دانش'}</span>
            </button>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="mx-auto max-w-4xl space-y-4">
      <ConfettiBurst active={showConfetti} />

      {/* Top HUD */}
      <div className="rounded-2xl border border-[#E5DAC5] bg-white px-4 py-3 flex flex-wrap items-center justify-between gap-3">
        <div className="flex flex-wrap items-center gap-4 text-xs sm:text-sm font-extrabold tabular-nums">
          <span className="text-stone-900">
            {currentStage.title} · دروازه {formatPersianDigits(gateIdx + 1)}/{formatPersianDigits(currentStage.gates.length)}
          </span>
          <span className="inline-flex items-center gap-1 text-amber-700">
            <Zap className="h-4 w-4" />
            امتیاز: {formatPersianDigits(score)}
            {combo > 1 && <span className="text-cyan-700">(×{formatPersianDigits(Math.min(3, combo))})</span>}
          </span>
          <span className="inline-flex items-center gap-1 text-rose-600">
            {[0, 1, 2].map((i) => (
              <Heart
                key={i}
                className={`h-4 w-4 ${i < hearts ? 'fill-rose-600 text-rose-600' : 'text-stone-300'}`}
              />
            ))}
          </span>
        </div>

        <div className="flex items-center gap-2">
          {(gameState === 'PLAYING' || gameState === 'PAUSED') && (
            <button
              type="button"
              onClick={() => setGameState((s) => (s === 'PLAYING' ? 'PAUSED' : 'PLAYING'))}
              className="inline-flex items-center gap-1 rounded-xl border border-stone-300 bg-white hover:bg-stone-50 px-3 py-1.5 text-xs font-bold text-stone-800 cursor-pointer"
            >
              {gameState === 'PAUSED' ? <Play className="h-3.5 w-3.5" /> : <Pause className="h-3.5 w-3.5" />}
              <span>{gameState === 'PAUSED' ? 'ادامه' : 'توقف'}</span>
            </button>
          )}
          <button
            type="button"
            onClick={onBackToArcade}
            className="inline-flex items-center gap-1 rounded-xl border border-stone-300 bg-white hover:bg-stone-50 px-3 py-1.5 text-xs font-bold text-stone-700 cursor-pointer"
          >
            <ArrowRight className="h-3.5 w-3.5" />
            <span>خروج</span>
          </button>
        </div>
      </div>

      {/* Mission Question Banner */}
      <div className="rounded-2xl bg-gradient-to-r from-[#0F172A] to-[#1E3A5F] text-white px-5 py-3.5 flex flex-wrap items-center justify-between gap-2">
        <div>
          <p className="text-[11px] font-bold text-cyan-300">سیاره مقصد: {currentStage.planetName}</p>
          <p className="text-sm sm:text-base font-extrabold">{currentGate.prompt}</p>
        </div>
        <div className="flex items-center gap-1.5">
          <button
            type="button"
            onClick={() => moveRocket(Math.max(0, rocketLane - 1) as 0 | 1 | 2)}
            disabled={gameState !== 'PLAYING' || rocketLane === 0}
            aria-label="حرکت به مدار بالا"
            className="inline-flex h-10 w-10 items-center justify-center rounded-xl bg-white/10 hover:bg-white/20 disabled:opacity-40 text-white cursor-pointer"
          >
            <ChevronUp className="h-5 w-5" />
          </button>
          <button
            type="button"
            onClick={() => moveRocket(Math.min(2, rocketLane + 1) as 0 | 1 | 2)}
            disabled={gameState !== 'PLAYING' || rocketLane === 2}
            aria-label="حرکت به مدار پایین"
            className="inline-flex h-10 w-10 items-center justify-center rounded-xl bg-white/10 hover:bg-white/20 disabled:opacity-40 text-white cursor-pointer"
          >
            <ChevronDown className="h-5 w-5" />
          </button>
        </div>
      </div>

      {/* Space Arena */}
      <div
        dir="ltr"
        className={`relative h-[390px] sm:h-[430px] w-full overflow-hidden rounded-3xl border border-cyan-500/30 bg-gradient-to-br from-[#040B19] via-[#0B1736] to-[#17153B] select-none ${
          shakeArena ? 'animate-shake-wrong' : ''
        }`}
      >
        {/* Warp Flash Overlay */}
        {warpFlash && (
          <div className="pointer-events-none absolute inset-0 bg-cyan-400/20 transition-opacity duration-200" />
        )}

        {/* Deep Space Nebula Glow & Distant Ringed Planet */}
        <div className="pointer-events-none absolute -left-16 -top-16 h-64 w-64 rounded-full bg-cyan-500/15 blur-3xl" />
        <div className="pointer-events-none absolute right-10 bottom-0 h-56 w-56 rounded-full bg-indigo-500/20 blur-3xl" />
        {STARS.map((st, idx) => (
          <span
            key={idx}
            style={{
              left: `${st.left}%`,
              top: `${st.top}%`,
              width: `${st.size}px`,
              height: `${st.size}px`,
              animationDelay: st.delay,
            }}
            className="pointer-events-none absolute rounded-full bg-white animate-twinkle"
          />
        ))}
        <svg
          className="pointer-events-none absolute right-6 top-5 h-20 w-24 opacity-70 animate-float-slow"
          viewBox="0 0 120 100"
          aria-hidden="true"
        >
          <circle cx="60" cy="50" r="24" fill={currentStage.planetAccent} fillOpacity="0.88" />
          <ellipse cx="60" cy="52" rx="46" ry="11" fill="none" stroke="#FDE68A" strokeWidth="3.5" transform="rotate(-14 60 52)" />
        </svg>

        {/* 3 Clickable Flight Lanes */}
        {LANE_Y_PCT.map((y, laneIdx) => (
          <button
            key={laneIdx}
            type="button"
            onClick={() => gameState === 'PLAYING' && moveRocket(laneIdx as 0 | 1 | 2)}
            style={{ top: `${y}%`, transform: 'translateY(-50%)' }}
            aria-label={`مدار ${laneIdx + 1}`}
            className={`absolute inset-x-0 h-[96px] border-y transition-colors cursor-pointer ${
              rocketLane === laneIdx
                ? 'border-cyan-400/35 bg-cyan-400/[0.06]'
                : 'border-white/5 hover:bg-white/[0.03]'
            }`}
          />
        ))}

        {/* Player Animated SVG Rocket */}
        <div
          style={{
            left: '16%',
            top: `${LANE_Y_PCT[rocketLane]}%`,
            transform: 'translate(-50%, -50%)',
          }}
          className="pointer-events-none absolute z-10 transition-all duration-200 ease-out"
        >
          <div className="relative flex items-center">
            {/* Thruster Exhaust */}
            <div className="h-5 w-8 -mr-2 rounded-l-full bg-gradient-to-l from-amber-300 via-orange-400 to-transparent animate-thruster" />
            {/* Rocket SVG */}
            <svg width="78" height="48" viewBox="0 0 90 56" aria-hidden="true">
              <path d="M18 16 L6 6 L28 16 Z" fill="#F59E0B" />
              <path d="M18 40 L6 50 L28 40 Z" fill="#F59E0B" />
              <path d="M18 16 Q56 10 82 28 Q56 46 18 40 Z" fill="#14B8A6" stroke="#99F6E4" strokeWidth="2" />
              <path d="M62 18 Q74 22 82 28 Q74 34 62 38 Z" fill="#FBBF24" />
              <circle cx="48" cy="28" r="8" fill="#E0F2FE" stroke="#0F172A" strokeWidth="2" />
              <circle cx="48" cy="28" r="4" fill="#38BDF8" />
            </svg>
          </div>
        </div>

        {/* Approaching 3-Gate Barrier */}
        {currentGate.options.map((opt, laneIdx) => {
          const isActiveLane = rocketLane === laneIdx;
          return (
            <button
              key={`${stageIdx}-${gateIdx}-${laneIdx}`}
              type="button"
              onClick={() => gameState === 'PLAYING' && moveRocket(laneIdx as 0 | 1 | 2)}
              style={{
                left: `${gateX}%`,
                top: `${LANE_Y_PCT[laneIdx]}%`,
                transform: 'translate(-50%, -50%)',
              }}
              dir="rtl"
              className={`absolute z-10 min-w-[126px] min-h-[60px] rounded-2xl border-2 px-4 py-2 text-xs sm:text-sm font-extrabold cursor-pointer transition-colors ${
                isActiveLane
                  ? 'border-cyan-300 bg-gradient-to-b from-cyan-950 to-slate-950 text-cyan-50 shadow-[0_0_24px_rgba(34,211,238,0.4)]'
                  : 'border-amber-300/75 bg-gradient-to-b from-slate-800/95 to-slate-950 text-white shadow-[0_0_16px_rgba(251,191,36,0.18)] hover:border-cyan-300'
              }`}
            >
              <span className="pointer-events-none absolute -top-1 left-3 right-3 h-1 rounded-full bg-current opacity-50" />
              <span className="pointer-events-none absolute -bottom-1 left-3 right-3 h-1 rounded-full bg-current opacity-50" />
              <span>{opt}</span>
            </button>
          );
        })}

        {/* Floating Popups */}
        {popups.map((p) => (
          <div
            key={p.id}
            style={{ left: `${p.xPct}%`, top: `${p.yPct}%` }}
            className={`pointer-events-none absolute z-20 text-sm sm:text-base font-black animate-pop-score tabular-nums ${
              p.isPositive ? 'text-cyan-300' : 'text-rose-400'
            }`}
          >
            {p.text}
          </div>
        ))}

        {/* PAUSED OVERLAY */}
        {gameState === 'PAUSED' && (
          <div dir="rtl" className="absolute inset-0 z-20 flex flex-col items-center justify-center bg-slate-950/80 backdrop-blur-xs p-6 text-center space-y-4">
            <h3 className="text-2xl font-extrabold text-white">سفینه متوقف شد</h3>
            <p className="text-xs text-slate-300 max-w-md">{currentGate.prompt}</p>
            <div className="flex items-center gap-3">
              <button
                type="button"
                onClick={() => setGameState('PLAYING')}
                className="inline-flex items-center gap-1.5 rounded-xl bg-cyan-400 hover:bg-cyan-300 px-5 py-2.5 text-sm font-extrabold text-stone-950 cursor-pointer"
              >
                <Play className="h-4 w-4" />
                <span>ادامه پرواز</span>
              </button>
              <button
                type="button"
                onClick={startGame}
                className="inline-flex items-center gap-1.5 rounded-xl border border-slate-500 bg-slate-800 hover:bg-slate-700 px-4 py-2.5 text-sm font-bold text-white cursor-pointer"
              >
                <RotateCcw className="h-4 w-4" />
                <span>شروع مجدد</span>
              </button>
            </div>
          </div>
        )}

        {/* VICTORY / GAME OVER MODAL */}
        {(gameState === 'VICTORY' || gameState === 'GAME_OVER') && (
          <div dir="rtl" className="absolute inset-0 z-20 flex flex-col items-center justify-center bg-slate-950/85 backdrop-blur-xs p-6 text-center space-y-4">
            <div
              className={`flex h-14 w-14 items-center justify-center rounded-2xl ${
                gameState === 'VICTORY' ? 'bg-cyan-400 text-stone-950' : 'bg-rose-600 text-white'
              }`}
            >
              {gameState === 'VICTORY' ? <Trophy className="h-7 w-7" /> : <Rocket className="h-7 w-7" />}
            </div>
            <div className="space-y-1">
              <h3 className="text-2xl font-extrabold text-white">
                {gameState === 'VICTORY'
                  ? 'فوق‌العاده کاپیتان! به سیاره مقصد رسیدی!'
                  : 'سپر سفینه تمام شد، دوباره پرتاب شو!'}
              </h3>
              <p className="text-xs sm:text-sm text-slate-300 tabular-nums">
                امتیاز فضایی: {formatPersianDigits(score)} · دروازه‌های درست: {formatPersianDigits(correctHits)} از{' '}
                {formatPersianDigits(totalGatesCount)}
              </p>
              {rewardInfo && (
                <p className="text-xs font-extrabold text-amber-300 tabular-nums pt-1">
                  +{formatPersianDigits(rewardInfo.coins)} سکه و +{formatPersianDigits(rewardInfo.xp)} XP ثبت شد!
                </p>
              )}
            </div>
            <div className="flex flex-wrap items-center justify-center gap-3 pt-1">
              <button
                type="button"
                onClick={startGame}
                className="inline-flex items-center gap-1.5 rounded-xl bg-cyan-400 hover:bg-cyan-300 px-5 py-2.5 text-sm font-extrabold text-stone-950 cursor-pointer"
              >
                <RotateCcw className="h-4 w-4" />
                <span>بازی دوباره</span>
              </button>
              <button
                type="button"
                onClick={onBackToArcade}
                className="rounded-xl border border-slate-500 bg-slate-800 hover:bg-slate-700 px-5 py-2.5 text-sm font-bold text-white cursor-pointer"
              >
                بازگشت به تالار بازی
              </button>
            </div>
          </div>
        )}
      </div>

      {/* Live Learning Tip Footer */}
      {learningNote && (
        <div className="rounded-xl border border-[#E5DAC5] bg-white px-4 py-2.5 text-xs sm:text-sm font-semibold text-stone-800 flex items-center gap-2">
          <Sparkles className="h-4 w-4 text-cyan-600 shrink-0" />
          <span>{learningNote}</span>
        </div>
      )}
    </div>
  );
}
