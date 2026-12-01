import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { formatPersianDigits } from '../../../shared/curriculum';
import {
  TeacherArcadePackRow,
  WordSciencePackConfig,
} from '../../../shared/arcadePacks';
import { soundEngine } from '../../../lib/sound';
import { ConfettiBurst } from '../ConfettiBurst';
import { getWordScienceRoundsForGrade } from './gradeContent';
import { TeacherPackSelector } from './TeacherPackSelector';
import wordScienceCoverImg from '../../../assets/images/game_word_science_1795864309950.jpg';
import {
  ArrowRight,
  Clock,
  Heart,
  Pause,
  Play,
  RotateCcw,
  Snowflake,
  Sparkles,
  Trophy,
  Zap,
} from 'lucide-react';

type GameState = 'TITLE_MENU' | 'PLAYING' | 'PAUSED' | 'VICTORY' | 'GAME_OVER';

interface FloatingToken {
  id: number;
  label: string;
  isCorrect: boolean;
  lane: number; // 0..2
  x: number; // 0..100 %
  speed: number;
}

interface CatchPopup {
  id: number;
  xPct: number;
  yPct: number;
  text: string;
  isPositive: boolean;
}

interface WordScienceHuntGameProps {
  gradeId: number;
  customPacks?: TeacherArcadePackRow[];
  initialPackId?: number | null;
  onFinishGame: (result: {
    gameId: 'word_science_hunt';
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

export function WordScienceHuntGame({
  gradeId,
  customPacks = [],
  initialPackId = null,
  onFinishGame,
  onBackToArcade,
}: WordScienceHuntGameProps) {
  const [selectedPackId, setSelectedPackId] = useState<number | null>(initialPackId);
  const selectedPack = useMemo(
    () => customPacks.find((p) => p.id === selectedPackId) ?? null,
    [customPacks, selectedPackId]
  );

  const rounds = useMemo(() => {
    if (selectedPack) {
      const cfg = selectedPack.config as WordSciencePackConfig;
      return [
        {
          id: `pack-${selectedPack.id}`,
          categoryLabel: cfg.categoryLabel || selectedPack.title,
          bookId: (selectedPack.bookId as 'persian' | 'science') || 'persian',
          prompt: cfg.prompt,
          learningNote: cfg.learningNote,
          items: cfg.items,
        },
      ];
    }
    return getWordScienceRoundsForGrade(gradeId);
  }, [gradeId, selectedPack]);

  const [gameState, setGameState] = useState<GameState>('TITLE_MENU');
  const [roundIdx, setRoundIdx] = useState(0);
  const [score, setScore] = useState(0);
  const [streak, setStreak] = useState(0);
  const [hearts, setHearts] = useState(3);
  const [roundHits, setRoundHits] = useState(0);
  const [totalHits, setTotalHits] = useState(0);
  const [tokens, setTokens] = useState<FloatingToken[]>([]);
  const [popups, setPopups] = useState<CatchPopup[]>([]);
  const [shakeArena, setShakeArena] = useState(false);
  const [freezeLeftSec, setFreezeLeftSec] = useState(0);
  const [freezeCharges, setFreezeCharges] = useState(1);
  const [learningBanner, setLearningBanner] = useState<string | null>(null);
  const [rewardInfo, setRewardInfo] = useState<{ coins: number; xp: number } | null>(null);
  const [showConfetti, setShowConfetti] = useState(false);

  const startTimeRef = useRef(Date.now());
  const nextIdRef = useRef(1);
  const spawnIdxRef = useRef(0);
  const spawnTimerRef = useRef(0);
  const totalHitsRef = useRef(0);
  const reportedRef = useRef(false);
  const roundGoal = 4;

  const currentRound = rounds[roundIdx] || rounds[0];

  const spawnCatchPopup = useCallback((xPct: number, yPct: number, text: string, isPositive: boolean) => {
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
        gameId: 'word_science_hunt',
        correctHits: finalHits,
        totalRounds: rounds.length * roundGoal,
        won,
        durationSeconds,
        bookId: selectedPack?.bookId || currentRound.bookId,
        topicId: selectedPack?.title || currentRound.categoryLabel,
      });
      if (res) {
        setRewardInfo({ coins: res.coinsEarned, xp: res.scoreEarned });
      }
    },
    [currentRound.bookId, currentRound.categoryLabel, onFinishGame, rounds.length, selectedPack]
  );

  const startGame = () => {
    soundEngine.playClick();
    reportedRef.current = false;
    startTimeRef.current = Date.now();
    spawnIdxRef.current = 0;
    spawnTimerRef.current = 0.8;
    totalHitsRef.current = 0;
    setRoundIdx(0);
    setScore(0);
    setStreak(0);
    setHearts(3);
    setRoundHits(0);
    setTotalHits(0);
    setTokens([]);
    setPopups([]);
    setFreezeLeftSec(0);
    setFreezeCharges(1);
    setRewardInfo(null);
    setLearningBanner(rounds[0].learningNote);
    setGameState('PLAYING');
  };

  // Freeze countdown timer
  useEffect(() => {
    if (gameState !== 'PLAYING' || freezeLeftSec <= 0) return;
    const t = setInterval(() => {
      setFreezeLeftSec((s) => Math.max(0, s - 1));
    }, 1000);
    return () => clearInterval(t);
  }, [gameState, freezeLeftSec]);

  // Smooth horizontal conveyor movement loop
  useEffect(() => {
    if (gameState !== 'PLAYING') return;

    let rafId = 0;
    let lastTime = performance.now();

    const step = (now: number) => {
      const dt = Math.min(0.08, (now - lastTime) / 1000);
      lastTime = now;

      const speedFactor = freezeLeftSec > 0 ? 0.35 : 1;
      spawnTimerRef.current += dt * speedFactor;
      const shouldSpawn = spawnTimerRef.current >= 1.35;
      if (shouldSpawn) spawnTimerRef.current = 0;

      setTokens((prev) => {
        const next: FloatingToken[] = [];
        for (const tk of prev) {
          const nx = tk.x + tk.speed * dt * speedFactor;
          if (nx <= 108) {
            next.push({ ...tk, x: nx });
          }
        }
        if (shouldSpawn && next.length < 6) {
          const item = currentRound.items[spawnIdxRef.current % currentRound.items.length];
          spawnIdxRef.current += 1;
          const busyLeftLanes = new Set(next.filter((t) => t.x < 24).map((t) => t.lane));
          const freeLanes = [0, 1, 2].filter((l) => !busyLeftLanes.has(l));
          const lane =
            freeLanes.length > 0
              ? freeLanes[Math.floor(Math.random() * freeLanes.length)]
              : Math.floor(Math.random() * 3);
          next.push({
            id: nextIdRef.current++,
            label: item.label,
            isCorrect: item.isCorrect,
            lane,
            x: -6,
            speed: 14 + roundIdx * 2.5 + Math.random() * 3,
          });
        }
        return next;
      });

      rafId = requestAnimationFrame(step);
    };

    rafId = requestAnimationFrame(step);
    return () => cancelAnimationFrame(rafId);
  }, [gameState, roundIdx, currentRound, freezeLeftSec]);

  const handleCatchToken = (tk: FloatingToken) => {
    if (gameState !== 'PLAYING') return;
    setTokens((prev) => prev.filter((item) => item.id !== tk.id));
    const yPct = LANE_Y_PCT[tk.lane];

    if (tk.isCorrect) {
      soundEngine.playCorrect();
      const nextStreak = streak + 1;
      const gained = 25 * Math.min(3, nextStreak);
      const nextTotal = totalHitsRef.current + 1;
      totalHitsRef.current = nextTotal;
      setTotalHits(nextTotal);
      setScore((s) => s + gained);
      setStreak(nextStreak);

      spawnCatchPopup(tk.x, yPct, `+${formatPersianDigits(gained)}`, true);

      if (nextStreak > 0 && nextStreak % 3 === 0) {
        setFreezeCharges((c) => Math.min(3, c + 1));
        setLearningBanner(`آفرین! ۳ شکار متوالی و یک یخ‌بندان زمان جدید گرفتی (+${formatPersianDigits(gained)} امتیاز)`);
      } else {
        setLearningBanner(`درست بود! «${tk.label}» شکار شد (+${formatPersianDigits(gained)} امتیاز)`);
      }

      const nextRoundHits = roundHits + 1;
      if (nextRoundHits >= roundGoal) {
        if (roundIdx + 1 >= rounds.length) {
          finishRun(true, nextTotal);
        } else {
          const nextRound = rounds[roundIdx + 1];
          setRoundIdx((r) => r + 1);
          setRoundHits(0);
          setTokens([]);
          spawnIdxRef.current = 0;
          spawnTimerRef.current = 0.7;
          setLearningBanner(`مرحله جدید: ${nextRound.learningNote}`);
        }
      } else {
        setRoundHits(nextRoundHits);
      }
    } else {
      soundEngine.playWrong();
      setStreak(0);
      setShakeArena(true);
      setTimeout(() => setShakeArena(false), 360);
      spawnCatchPopup(tk.x, yPct, 'تله!', false);
      setLearningBanner(`«${tk.label}» تله بود! نکته: ${currentRound.learningNote}`);
      setHearts((h) => {
        const nextH = Math.max(0, h - 1);
        if (nextH === 0) {
          finishRun(false, totalHitsRef.current);
        }
        return nextH;
      });
    }
  };

  const activateFreeze = () => {
    if (gameState !== 'PLAYING' || freezeCharges <= 0 || freezeLeftSec > 0) return;
    soundEngine.playClick();
    setFreezeCharges((c) => c - 1);
    setFreezeLeftSec(4);
    setLearningBanner('تسمه زمان به مدت ۴ ثانیه آهسته شد!');
  };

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

        <div className="rounded-2xl bg-[#0A192F] text-white p-6 sm:p-8 space-y-4">
          <div className="grid grid-cols-1 sm:grid-cols-12 gap-4 items-center">
            <div className="sm:col-span-8 flex items-center gap-3">
              <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-emerald-500 text-stone-950 shrink-0">
                <Sparkles className="h-6 w-6" />
              </div>
              <div>
                <h2 className="text-2xl font-extrabold">شکارچی واژه‌ها و آزمایشگاه علوم</h2>
                <p className="text-xs sm:text-sm text-slate-300 mt-0.5">
                  کارت‌های املا، واژگان فارسی و پدیده‌های علمی روی تسمه حرکت می‌کنند؛ موارد درست را شکار کن و از تله‌ها دوری کن!
                </p>
              </div>
            </div>
            <div className="sm:col-span-4 h-28 overflow-hidden rounded-xl border border-white/15 bg-slate-900">
              <img
                src={wordScienceCoverImg}
                alt="شکارچی واژه‌ها و آزمایشگاه علوم"
                referrerPolicy="no-referrer"
                className="h-full w-full object-cover"
              />
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 pt-2 text-xs text-slate-200">
            <div className="rounded-xl bg-slate-800/80 border border-slate-700 p-3 space-y-1">
              <p className="font-extrabold text-emerald-300">۱. مأموریت هر مرحله</p>
              <p>در یک مرحله املای درست و در مرحله بعد مفاهیم علوم را شکار می‌کنی.</p>
            </div>
            <div className="rounded-xl bg-slate-800/80 border border-slate-700 p-3 space-y-1">
              <p className="font-extrabold text-sky-300">۲. قدرت یخ‌بندان</p>
              <p>با ۳ شکار پیاپی قدرت آهسته‌کردن زمان می‌گیری تا با دقت بیشتری بزنی!</p>
            </div>
            <div className="rounded-xl bg-slate-800/80 border border-slate-700 p-3 space-y-1">
              <p className="font-extrabold text-amber-300">۳. یادگیری هنگام بازی</p>
              <p>اگر اشتباه بزنی، نکته درست همان لحظه پایین صفحه نمایش داده می‌شود.</p>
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
              className="inline-flex items-center gap-2 rounded-xl bg-emerald-500 hover:bg-emerald-400 px-6 py-3 text-sm font-extrabold text-stone-950 cursor-pointer"
            >
              <Play className="h-4 w-4" />
              <span>{selectedPack ? `شروع با بسته «${selectedPack.title}»` : 'شروع شکار واژه و علم'}</span>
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
            مرحله {formatPersianDigits(roundIdx + 1)} از {formatPersianDigits(rounds.length)}
          </span>
          <span className="text-teal-800">
            شکارشده: {formatPersianDigits(roundHits)} / {formatPersianDigits(roundGoal)}
          </span>
          <span className="inline-flex items-center gap-1 text-amber-700">
            <Zap className="h-4 w-4" />
            امتیاز: {formatPersianDigits(score)}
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
          <button
            type="button"
            disabled={freezeCharges <= 0 || freezeLeftSec > 0 || gameState !== 'PLAYING'}
            onClick={activateFreeze}
            className="inline-flex items-center gap-1.5 rounded-xl border border-sky-300 bg-sky-50 hover:bg-sky-100 disabled:opacity-50 px-3 py-1.5 text-xs font-extrabold text-sky-900 cursor-pointer tabular-nums"
          >
            <Snowflake className="h-3.5 w-3.5 text-sky-600" />
            <span>
              {freezeLeftSec > 0
                ? `آهسته (${formatPersianDigits(freezeLeftSec)}ث)`
                : `یخ‌بندان (${formatPersianDigits(freezeCharges)})`}
            </span>
          </button>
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

      {/* Round Goal Banner */}
      <div className="rounded-2xl bg-[#134E4A] text-white px-5 py-3 flex flex-wrap items-center justify-between gap-2">
        <div>
          <p className="text-[11px] font-bold text-emerald-200">{currentRound.categoryLabel}</p>
          <p className="text-sm sm:text-base font-extrabold">{currentRound.prompt}</p>
        </div>
        {streak >= 2 && (
          <span className="inline-flex items-center gap-1 text-xs font-extrabold text-amber-300 tabular-nums">
            <Clock className="h-3.5 w-3.5" />
            زنجیره درست: {formatPersianDigits(streak)}
          </span>
        )}
      </div>

      {/* Moving Conveyor Arena */}
      <div
        className={`relative h-[380px] sm:h-[420px] w-full overflow-hidden rounded-3xl border select-none transition-colors ${
          freezeLeftSec > 0
            ? 'border-sky-300 shadow-[inset_0_0_40px_rgba(56,189,248,0.35)] bg-gradient-to-r from-[#0B2239] via-[#13385C] to-[#0B2239]'
            : 'border-slate-700 bg-gradient-to-r from-[#0F172A] via-[#172554] to-[#0F172A]'
        } ${shakeArena ? 'animate-shake-wrong' : ''}`}
      >
        {/* Cryo Frost Shimmer Overlay during Freeze Power-up */}
        {freezeLeftSec > 0 && (
          <div className="pointer-events-none absolute inset-0 z-10 border-4 border-sky-300/60 rounded-3xl bg-sky-300/[0.06]" />
        )}

        {/* 3 Animated Conveyor Belt Tracks with Belt Gears */}
        {LANE_Y_PCT.map((y, idx) => (
          <div
            key={idx}
            style={{ top: `${y}%`, transform: 'translateY(-50%)' }}
            className="pointer-events-none absolute inset-x-0 h-16 overflow-hidden border-y border-white/15 bg-white/[0.04]"
          >
            {/* Left & Right Mechanical Rollers */}
            <svg
              className="absolute left-2 top-1/2 -translate-y-1/2 h-10 w-10 text-cyan-300/35"
              viewBox="0 0 40 40"
              aria-hidden="true"
            >
              <circle cx="20" cy="20" r="14" fill="none" stroke="currentColor" strokeWidth="3" strokeDasharray="5 4" />
              <circle cx="20" cy="20" r="5" fill="currentColor" />
            </svg>
            <svg
              className="absolute right-2 top-1/2 -translate-y-1/2 h-10 w-10 text-cyan-300/35"
              viewBox="0 0 40 40"
              aria-hidden="true"
            >
              <circle cx="20" cy="20" r="14" fill="none" stroke="currentColor" strokeWidth="3" strokeDasharray="5 4" />
              <circle cx="20" cy="20" r="5" fill="currentColor" />
            </svg>
            <div
              className={`h-full w-[130%] flex items-center gap-12 opacity-25 ${
                freezeLeftSec === 0 ? 'animate-conveyor-scroll' : ''
              }`}
            >
              {Array.from({ length: 18 }).map((_, cIdx) => (
                <span key={cIdx} className="text-lg font-black text-cyan-300 select-none">
                  ››
                </span>
              ))}
            </div>
          </div>
        ))}

        {/* Moving Word/Science Cards */}
        {tokens.map((tk) => (
          <button
            key={tk.id}
            type="button"
            onClick={() => handleCatchToken(tk)}
            style={{
              left: `${tk.x}%`,
              top: `${LANE_Y_PCT[tk.lane]}%`,
              transform: 'translate(-50%, -50%)',
            }}
            className="absolute min-w-[126px] min-h-[50px] rounded-2xl border-2 border-emerald-300 bg-white hover:bg-amber-50 px-4 py-2 text-sm sm:text-base font-extrabold text-stone-900 shadow-[0_8px_24px_rgba(16,185,129,0.28)] cursor-pointer transition-transform active:scale-95 whitespace-nowrap"
          >
            {tk.label}
          </button>
        ))}

        {/* Burst Rings & Floating Score Popups */}
        {popups.map((p) => (
          <React.Fragment key={p.id}>
            <div
              style={{ left: `${p.xPct}%`, top: `${p.yPct}%` }}
              className={`pointer-events-none absolute h-14 w-14 rounded-full border-4 animate-burst-ring ${
                p.isPositive ? 'border-emerald-400' : 'border-rose-500'
              }`}
            />
            <div
              style={{ left: `${p.xPct}%`, top: `${p.yPct}%` }}
              className={`pointer-events-none absolute z-20 text-sm sm:text-base font-black animate-pop-score tabular-nums ${
                p.isPositive ? 'text-emerald-300' : 'text-rose-400'
              }`}
            >
              {p.text}
            </div>
          </React.Fragment>
        ))}

        {gameState === 'PAUSED' && (
          <div className="absolute inset-0 z-20 flex flex-col items-center justify-center bg-slate-950/80 backdrop-blur-xs p-6 text-center space-y-4">
            <h3 className="text-2xl font-extrabold text-white">توقف بازی</h3>
            <p className="text-xs text-slate-300 max-w-md">{currentRound.learningNote}</p>
            <div className="flex items-center gap-3">
              <button
                type="button"
                onClick={() => setGameState('PLAYING')}
                className="inline-flex items-center gap-1.5 rounded-xl bg-emerald-500 hover:bg-emerald-400 px-5 py-2.5 text-sm font-extrabold text-stone-950 cursor-pointer"
              >
                <Play className="h-4 w-4" />
                <span>ادامه</span>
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

        {(gameState === 'VICTORY' || gameState === 'GAME_OVER') && (
          <div className="absolute inset-0 z-20 flex flex-col items-center justify-center bg-slate-950/85 backdrop-blur-xs p-6 text-center space-y-4">
            <div
              className={`flex h-14 w-14 items-center justify-center rounded-2xl ${
                gameState === 'VICTORY' ? 'bg-emerald-500 text-stone-950' : 'bg-rose-600 text-white'
              }`}
            >
              <Trophy className="h-7 w-7" />
            </div>
            <div className="space-y-1">
              <h3 className="text-2xl font-extrabold text-white">
                {gameState === 'VICTORY'
                  ? 'فوق‌العاده! تمام مراحل واژه و علوم را شکار کردی!'
                  : 'تلاش خوبی بود! دوباره با دقت بیشتر امتحان کن!'}
              </h3>
              <p className="text-xs sm:text-sm text-slate-300 tabular-nums">
                امتیاز نهایی: {formatPersianDigits(score)} · شکارهای درست: {formatPersianDigits(totalHits)}
              </p>
              {rewardInfo && (
                <p className="text-xs font-extrabold text-amber-300 tabular-nums pt-1">
                  +{formatPersianDigits(rewardInfo.coins)} سکه و +{formatPersianDigits(rewardInfo.xp)} امتیاز تجربه ثبت شد!
                </p>
              )}
            </div>
            <div className="rounded-xl bg-slate-900 border border-slate-700 px-4 py-2.5 text-xs text-slate-200 max-w-md">
              {currentRound.learningNote}
            </div>
            <div className="flex flex-wrap items-center justify-center gap-3 pt-1">
              <button
                type="button"
                onClick={startGame}
                className="inline-flex items-center gap-1.5 rounded-xl bg-emerald-500 hover:bg-emerald-400 px-5 py-2.5 text-sm font-extrabold text-stone-950 cursor-pointer"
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

      {learningBanner && (
        <div className="rounded-xl border border-[#E5DAC5] bg-white px-4 py-2.5 text-xs sm:text-sm font-semibold text-stone-800">
          {learningBanner}
        </div>
      )}
    </div>
  );
}
