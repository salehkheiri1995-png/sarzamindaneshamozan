import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { formatPersianDigits } from '../../../shared/curriculum';
import {
  CastleDefensePackConfig,
  TeacherArcadePackRow,
} from '../../../shared/arcadePacks';
import { soundEngine } from '../../../lib/sound';
import { ConfettiBurst } from '../ConfettiBurst';
import { getCastleWavesForGrade } from './gradeContent';
import { TeacherPackSelector } from './TeacherPackSelector';
import castleCoverImg from '../../../assets/images/game_castle_defense_1795864309559.jpg';
import {
  ArrowRight,
  Heart,
  Pause,
  Play,
  RotateCcw,
  Shield,
  Sparkles,
  Trophy,
  Zap,
} from 'lucide-react';

type GameState = 'TITLE_MENU' | 'PLAYING' | 'PAUSED' | 'VICTORY' | 'GAME_OVER';

interface FallingOrb {
  id: number;
  label: string;
  isTarget: boolean;
  lane: number; // 0..3
  y: number; // 0..100 percentage
  speed: number; // % per second
  hitState?: 'correct' | 'wrong';
}

interface LaserBeam {
  id: number;
  targetX: number;
  targetY: number;
  color: string;
}

interface HitEffect {
  id: number;
  xPct: number;
  yPct: number;
  text: string;
  isPositive: boolean;
}

interface CastleDefenseGameProps {
  gradeId: number;
  customPacks?: TeacherArcadePackRow[];
  initialPackId?: number | null;
  onFinishGame: (result: {
    gameId: 'castle_defense';
    correctHits: number;
    totalRounds: number;
    won: boolean;
    durationSeconds: number;
    bookId: string;
    topicId: string;
  }) => Promise<{ coinsEarned: number; scoreEarned: number } | void>;
  onBackToArcade: () => void;
}

const LANE_X_PCT = [15, 38, 62, 85];

const NIGHT_STARS = [
  { left: 10, top: 12, delay: '0s' },
  { left: 26, top: 22, delay: '0.7s' },
  { left: 48, top: 9, delay: '1.3s' },
  { left: 72, top: 18, delay: '0.4s' },
  { left: 88, top: 14, delay: '1.1s' },
  { left: 18, top: 48, delay: '1.6s' },
  { left: 82, top: 44, delay: '0.9s' },
];

export function CastleDefenseGame({
  gradeId,
  customPacks = [],
  initialPackId = null,
  onFinishGame,
  onBackToArcade,
}: CastleDefenseGameProps) {
  const [selectedPackId, setSelectedPackId] = useState<number | null>(initialPackId);
  const selectedPack = useMemo(
    () => customPacks.find((p) => p.id === selectedPackId) ?? null,
    [customPacks, selectedPackId]
  );

  const waves = useMemo(() => {
    if (selectedPack) {
      const cfg = selectedPack.config as CastleDefensePackConfig;
      return [
        {
          waveNumber: 1,
          title: selectedPack.title,
          rulePrompt: cfg.rulePrompt,
          learningTip: cfg.learningTip,
          targets: cfg.targets,
        },
      ];
    }
    return getCastleWavesForGrade(gradeId);
  }, [gradeId, selectedPack]);

  const [gameState, setGameState] = useState<GameState>('TITLE_MENU');
  const [waveIndex, setWaveIndex] = useState(0);
  const [score, setScore] = useState(0);
  const [combo, setCombo] = useState(0);
  const [hearts, setHearts] = useState(3);
  const [waveHits, setWaveHits] = useState(0);
  const [totalCorrectHits, setTotalCorrectHits] = useState(0);
  const [orbs, setOrbs] = useState<FallingOrb[]>([]);
  const [beam, setBeam] = useState<LaserBeam | null>(null);
  const [hitEffects, setHitEffects] = useState<HitEffect[]>([]);
  const [shakeArena, setShakeArena] = useState(false);
  const [feedbackTip, setFeedbackTip] = useState<string | null>(null);
  const [rewardInfo, setRewardInfo] = useState<{ coins: number; xp: number } | null>(null);
  const [showConfetti, setShowConfetti] = useState(false);

  const startTimeRef = useRef<number>(Date.now());
  const nextOrbIdRef = useRef(1);
  const spawnIndexRef = useRef(0);
  const spawnTimerRef = useRef(0);
  const totalCorrectHitsRef = useRef(0);
  const reportedRef = useRef(false);
  const waveTargetGoal = 4;

  const currentWave = waves[waveIndex] || waves[0];

  const spawnHitEffect = useCallback(
    (xPct: number, yPct: number, text: string, isPositive: boolean) => {
      const id = Date.now() + Math.random();
      setHitEffects((prev) => [...prev, { id, xPct, yPct, text, isPositive }]);
      setTimeout(() => {
        setHitEffects((prev) => prev.filter((item) => item.id !== id));
      }, 850);
    },
    []
  );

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
        gameId: 'castle_defense',
        correctHits: finalHits,
        totalRounds: waves.length * waveTargetGoal,
        won,
        durationSeconds,
        bookId: selectedPack?.bookId || 'math',
        topicId: selectedPack?.title || currentWave.title,
      });
      if (res) {
        setRewardInfo({ coins: res.coinsEarned, xp: res.scoreEarned });
      }
    },
    [currentWave.title, onFinishGame, selectedPack, waves.length]
  );

  const startGame = () => {
    soundEngine.playClick();
    reportedRef.current = false;
    startTimeRef.current = Date.now();
    spawnIndexRef.current = 0;
    spawnTimerRef.current = 0.8;
    totalCorrectHitsRef.current = 0;
    setWaveIndex(0);
    setScore(0);
    setCombo(0);
    setHearts(3);
    setWaveHits(0);
    setTotalCorrectHits(0);
    setOrbs([]);
    setBeam(null);
    setHitEffects([]);
    setRewardInfo(null);
    setFeedbackTip(waves[0].learningTip);
    setGameState('PLAYING');
  };

  // Smooth 60fps animation & spawning loop
  useEffect(() => {
    if (gameState !== 'PLAYING') return;

    let rafId = 0;
    let lastTime = performance.now();

    const tick = (now: number) => {
      const dt = Math.min(0.08, (now - lastTime) / 1000);
      lastTime = now;

      spawnTimerRef.current += dt;
      const spawnInterval = Math.max(1.25, 1.9 - waveIndex * 0.22);
      const shouldSpawn = spawnTimerRef.current >= spawnInterval;
      if (shouldSpawn) {
        spawnTimerRef.current = 0;
      }

      let missedTargets = 0;

      setOrbs((prev) => {
        const moved: FallingOrb[] = [];
        for (const orb of prev) {
          if (orb.hitState) continue;
          const nextY = orb.y + orb.speed * dt;
          if (nextY >= 84) {
            if (orb.isTarget) {
              missedTargets += 1;
            }
          } else {
            moved.push({ ...orb, y: nextY });
          }
        }

        if (shouldSpawn && moved.length < 5) {
          const pool = currentWave.targets;
          const item = pool[spawnIndexRef.current % pool.length];
          spawnIndexRef.current += 1;

          // Pick a lane not recently occupied near top
          const busyTopLanes = new Set(moved.filter((o) => o.y < 26).map((o) => o.lane));
          const freeLanes = [0, 1, 2, 3].filter((l) => !busyTopLanes.has(l));
          const lane =
            freeLanes.length > 0
              ? freeLanes[Math.floor(Math.random() * freeLanes.length)]
              : Math.floor(Math.random() * 4);

          moved.push({
            id: nextOrbIdRef.current++,
            label: item.label,
            isTarget: item.isTarget,
            lane,
            y: 6,
            speed: 11 + waveIndex * 2.5 + Math.random() * 2.5,
          });
        }

        return moved;
      });

      if (missedTargets > 0) {
        soundEngine.playWrong();
        setCombo(0);
        setShakeArena(true);
        setTimeout(() => setShakeArena(false), 360);
        setFeedbackTip(`یک هدف از دروازه رد شد! نکته: ${currentWave.learningTip}`);
        setHearts((h) => {
          const nextH = Math.max(0, h - missedTargets);
          if (nextH === 0) {
            setTimeout(() => finishRun(false, totalCorrectHitsRef.current), 0);
          }
          return nextH;
        });
      }

      rafId = requestAnimationFrame(tick);
    };

    rafId = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(rafId);
  }, [gameState, waveIndex, currentWave, finishRun]);

  const handleZapOrb = useCallback(
    (orb: FallingOrb) => {
      if (gameState !== 'PLAYING' || orb.hitState) return;

      const xPct = LANE_X_PCT[orb.lane];
      soundEngine.playLaser();
      setBeam({
        id: Date.now(),
        targetX: xPct,
        targetY: orb.y,
        color: orb.isTarget ? '#34D399' : '#FB7185',
      });
      setTimeout(() => setBeam(null), 220);

      setOrbs((prev) => prev.filter((o) => o.id !== orb.id));

      if (orb.isTarget) {
        soundEngine.playCorrect();
        const nextCombo = combo + 1;
        const points = 20 * Math.min(4, nextCombo);
        const nextTotalHits = totalCorrectHitsRef.current + 1;
        totalCorrectHitsRef.current = nextTotalHits;
        const nextWaveHits = waveHits + 1;
        setCombo(nextCombo);
        setScore((s) => s + points);
        setTotalCorrectHits(nextTotalHits);
        spawnHitEffect(
          xPct,
          orb.y,
          nextCombo >= 2 ? `+${formatPersianDigits(points)} (×${formatPersianDigits(Math.min(4, nextCombo))})` : `+${formatPersianDigits(points)}`,
          true
        );
        setFeedbackTip(`آفرین! «${orb.label}» درست بود (+${formatPersianDigits(points)} امتیاز)`);

        if (nextWaveHits >= waveTargetGoal) {
          if (waveIndex + 1 >= waves.length) {
            finishRun(true, nextTotalHits);
          } else {
            const nextWave = waves[waveIndex + 1];
            setWaveIndex((w) => w + 1);
            setWaveHits(0);
            setOrbs([]);
            spawnIndexRef.current = 0;
            spawnTimerRef.current = 0.6;
            setFeedbackTip(`موج بعدی شروع شد! ${nextWave.learningTip}`);
          }
        } else {
          setWaveHits(nextWaveHits);
        }
      } else {
        soundEngine.playWrong();
        setCombo(0);
        setShakeArena(true);
        setTimeout(() => setShakeArena(false), 360);
        spawnHitEffect(xPct, orb.y, 'اشتباه!', false);
        setFeedbackTip(`«${orb.label}» هدف این موج نیست! ${currentWave.learningTip}`);
        setHearts((h) => {
          const nextH = Math.max(0, h - 1);
          if (nextH === 0) {
            finishRun(false, totalCorrectHitsRef.current);
          }
          return nextH;
        });
      }
    },
    [combo, currentWave.learningTip, finishRun, gameState, spawnHitEffect, waveHits, waveIndex, waves]
  );

  // Keyboard support: 1-4 strikes lowest orb in that lane
  useEffect(() => {
    if (gameState !== 'PLAYING') return;
    const onKeyDown = (e: KeyboardEvent) => {
      const keyMap: Record<string, number> = {
        '1': 0,
        '۱': 0,
        '2': 1,
        '۲': 1,
        '3': 2,
        '۳': 2,
        '4': 3,
        '۴': 3,
      };
      if (e.key in keyMap) {
        const lane = keyMap[e.key];
        const laneOrbs = orbs
          .filter((o) => o.lane === lane && !o.hitState)
          .sort((a, b) => b.y - a.y);
        if (laneOrbs[0]) {
          handleZapOrb(laneOrbs[0]);
        }
      } else if (e.key === 'Escape') {
        setGameState('PAUSED');
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [gameState, orbs, handleZapOrb]);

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

        <div className="rounded-2xl bg-[#0F172A] text-white p-6 sm:p-8 space-y-4">
          <div className="grid grid-cols-1 sm:grid-cols-12 gap-4 items-center">
            <div className="sm:col-span-8 flex items-center gap-3">
              <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-amber-500 text-stone-950 shrink-0">
                <Shield className="h-6 w-6" />
              </div>
              <div>
                <h2 className="text-2xl font-extrabold">دفاع از قلعه دانش</h2>
                <p className="text-xs sm:text-sm text-slate-300 mt-0.5">
                  گوی‌های ریاضی و کسرها از آسمان فرود می‌آیند؛ گوی‌های درست را پیش از رسیدن به دروازه شکار کن!
                </p>
              </div>
            </div>
            <div className="sm:col-span-4 h-28 overflow-hidden rounded-xl border border-white/15 bg-slate-900">
              <img
                src={castleCoverImg}
                alt="دفاع از قلعه دانش"
                referrerPolicy="no-referrer"
                className="h-full w-full object-cover"
              />
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 pt-2 text-xs text-slate-200">
            <div className="rounded-xl bg-slate-800/80 border border-slate-700 p-3 space-y-1">
              <p className="font-extrabold text-amber-300">۱. قانون موج را بخوان</p>
              <p>در بالای صفحه همیشه هدف هر موج نوشته شده است.</p>
            </div>
            <div className="rounded-xl bg-slate-800/80 border border-slate-700 p-3 space-y-1">
              <p className="font-extrabold text-emerald-300">۲. با ضربه یا کلید ۱ تا ۴ بزن</p>
              <p>گوی‌های درست را لمس کن تا برج قلعه با پرتو نور آن‌ها را جمع کند.</p>
            </div>
            <div className="rounded-xl bg-slate-800/80 border border-slate-700 p-3 space-y-1">
              <p className="font-extrabold text-sky-300">۳. ضریب امتیاز بساز</p>
              <p>ضربه‌های درست پشت‌سرهم امتیاز و جایزه سکه تو را چند برابر می‌کند!</p>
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
              className="inline-flex items-center gap-2 rounded-xl bg-amber-500 hover:bg-amber-400 px-6 py-3 text-sm font-extrabold text-stone-950 cursor-pointer"
            >
              <Play className="h-4 w-4" />
              <span>{selectedPack ? `شروع با بسته «${selectedPack.title}»` : 'شروع دفاع از قلعه'}</span>
            </button>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="mx-auto max-w-4xl space-y-4">
      <ConfettiBurst active={showConfetti} />

      {/* Top Tidy HUD */}
      <div className="rounded-2xl border border-[#E5DAC5] bg-white px-4 py-3 flex flex-wrap items-center justify-between gap-3">
        <div className="flex flex-wrap items-center gap-4 text-xs sm:text-sm font-extrabold tabular-nums">
          <span className="text-stone-900">
            موج {formatPersianDigits(waveIndex + 1)} از {formatPersianDigits(waves.length)}
          </span>
          <span className="text-teal-800">
            هدف موج: {formatPersianDigits(waveHits)} / {formatPersianDigits(waveTargetGoal)}
          </span>
          <span className="inline-flex items-center gap-1 text-amber-700">
            <Zap className="h-4 w-4" />
            امتیاز: {formatPersianDigits(score)}
            {combo > 1 && <span className="text-emerald-700">(×{formatPersianDigits(Math.min(4, combo))})</span>}
          </span>
          <span className="inline-flex items-center gap-1 text-rose-600" aria-label={`جان باقی‌مانده: ${hearts}`}>
            {[0, 1, 2].map((i) => (
              <Heart
                key={i}
                className={`h-4 w-4 ${i < hearts ? 'fill-rose-600 text-rose-600' : 'text-stone-300'}`}
              />
            ))}
          </span>
        </div>

        <div className="flex items-center gap-2">
          {gameState === 'PLAYING' || gameState === 'PAUSED' ? (
            <button
              type="button"
              onClick={() => setGameState((s) => (s === 'PLAYING' ? 'PAUSED' : 'PLAYING'))}
              className="inline-flex items-center gap-1 rounded-xl border border-stone-300 bg-white hover:bg-stone-50 px-3 py-1.5 text-xs font-bold text-stone-800 cursor-pointer"
            >
              {gameState === 'PAUSED' ? <Play className="h-3.5 w-3.5" /> : <Pause className="h-3.5 w-3.5" />}
              <span>{gameState === 'PAUSED' ? 'ادامه' : 'توقف'}</span>
            </button>
          ) : null}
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

      {/* Active Wave Target Banner */}
      <div className="rounded-2xl bg-teal-800 text-white px-5 py-3 flex flex-wrap items-center justify-between gap-2">
        <div>
          <p className="text-[11px] font-bold text-teal-200">{currentWave.title}</p>
          <p className="text-sm sm:text-base font-extrabold">{currentWave.rulePrompt}</p>
        </div>
        <span className="text-xs text-teal-100">ضربه با ماوس/لمس یا کلیدهای ۱ تا ۴</span>
      </div>

      {/* 2D Arena Stage */}
      <div
        className={`relative h-[430px] sm:h-[470px] w-full overflow-hidden rounded-3xl border border-slate-700 bg-gradient-to-b from-[#071124] via-[#0F2444] to-[#1E293B] select-none ${
          shakeArena ? 'animate-shake-wrong' : ''
        }`}
      >
        {/* Twinkling Stars & Crescent Moon */}
        {NIGHT_STARS.map((st, idx) => (
          <span
            key={idx}
            style={{ left: `${st.left}%`, top: `${st.top}%`, animationDelay: st.delay }}
            className="pointer-events-none absolute h-1.5 w-1.5 rounded-full bg-amber-100 animate-twinkle"
          />
        ))}
        <svg className="pointer-events-none absolute left-7 top-5 h-12 w-12 opacity-80 animate-float-slow" viewBox="0 0 48 48" aria-hidden="true">
          <path d="M29 8 A15 15 0 1 0 40 31 A12 12 0 1 1 29 8 Z" fill="#FDE68A" />
        </svg>

        {/* Subtle Lane Guides & Laser Beam */}
        <svg className="pointer-events-none absolute inset-0 h-full w-full" viewBox="0 0 100 100" preserveAspectRatio="none">
          {LANE_X_PCT.map((x, idx) => (
            <line
              key={idx}
              x1={x}
              y1={0}
              x2={x}
              y2={86}
              stroke="#64748B"
              strokeOpacity="0.32"
              strokeWidth="0.3"
              strokeDasharray="1.5 2"
            />
          ))}
          {beam && (
            <>
              <line
                x1={50}
                y1={88}
                x2={beam.targetX}
                y2={beam.targetY}
                stroke={beam.color}
                strokeOpacity="0.35"
                strokeWidth="3.2"
                strokeLinecap="round"
              />
              <line
                x1={50}
                y1={88}
                x2={beam.targetX}
                y2={beam.targetY}
                stroke={beam.color}
                strokeWidth="1.2"
                strokeLinecap="round"
              />
            </>
          )}
        </svg>

        {/* Distant Mountain Silhouette & Glowing Horizon */}
        <svg
          className="pointer-events-none absolute bottom-12 inset-x-0 h-32 w-full opacity-55"
          viewBox="0 0 800 120"
          preserveAspectRatio="none"
          aria-hidden="true"
        >
          <path d="M0 120 L0 85 L120 42 L240 88 L380 34 L520 80 L650 48 L800 84 L800 120 Z" fill="#0A1628" />
          <path d="M0 120 L90 70 L210 100 L330 62 L460 95 L610 58 L740 94 L800 76 L800 120 Z" fill="#0F172A" />
        </svg>

        {/* Falling Crystal Orbs */}
        {orbs.map((orb) => (
          <button
            key={orb.id}
            type="button"
            onClick={() => handleZapOrb(orb)}
            style={{
              left: `${LANE_X_PCT[orb.lane]}%`,
              top: `${orb.y}%`,
              transform: 'translate(-50%, -50%)',
            }}
            className="group absolute flex min-w-[92px] min-h-[60px] items-center justify-center rounded-2xl border-2 border-amber-300/90 bg-gradient-to-b from-slate-700/95 via-slate-900 to-slate-950 hover:from-slate-600 hover:border-amber-200 px-3.5 py-2 text-sm sm:text-base font-extrabold text-amber-50 shadow-[0_0_24px_rgba(251,191,36,0.34)] cursor-pointer transition-transform active:scale-95 tabular-nums overflow-hidden"
          >
            <span className="pointer-events-none absolute inset-x-2 top-1 h-2 rounded-full bg-white/20" />
            <span className="relative z-10">{orb.label}</span>
          </button>
        ))}

        {/* Hit Burst Rings & Floating Score Popups */}
        {hitEffects.map((fx) => (
          <React.Fragment key={fx.id}>
            <div
              style={{ left: `${fx.xPct}%`, top: `${fx.yPct}%` }}
              className={`pointer-events-none absolute h-16 w-16 rounded-full border-4 animate-burst-ring ${
                fx.isPositive ? 'border-emerald-400' : 'border-rose-500'
              }`}
            />
            <div
              style={{ left: `${fx.xPct}%`, top: `${fx.yPct}%` }}
              className={`pointer-events-none absolute z-20 text-sm sm:text-base font-black animate-pop-score tabular-nums whitespace-nowrap ${
                fx.isPositive ? 'text-emerald-300' : 'text-rose-400'
              }`}
            >
              {fx.text}
            </div>
          </React.Fragment>
        ))}

        {/* Stone Castle Battlements Gate & Hero Energy Turret at Bottom */}
        <div className="pointer-events-none absolute bottom-0 inset-x-0 h-20">
          <svg
            className="h-full w-full"
            viewBox="0 0 800 80"
            preserveAspectRatio="none"
            aria-hidden="true"
          >
            {/* Left & Right Stone Towers */}
            <rect x="0" y="14" width="66" height="66" fill="#1E293B" stroke="#475569" strokeWidth="2" />
            <rect x="734" y="14" width="66" height="66" fill="#1E293B" stroke="#475569" strokeWidth="2" />
            {/* Crenellations along main wall */}
            <rect x="66" y="34" width="668" height="46" fill="#0F172A" />
            {Array.from({ length: 14 }).map((_, i) => (
              <rect
                key={i}
                x={76 + i * 48}
                y="22"
                width="26"
                height="14"
                rx="2"
                fill="#334155"
                stroke="#F59E0B"
                strokeOpacity="0.4"
                strokeWidth="1"
              />
            ))}
            {/* Energy Barrier Rim */}
            <line x1="66" y1="34" x2="734" y2="34" stroke="#F59E0B" strokeOpacity="0.55" strokeWidth="2.5" />
          </svg>
          <div className="absolute bottom-2 inset-x-0 flex items-center justify-around px-10">
            {[0, 1, 2, 3].map((lane) => (
              <div key={lane} className="text-[11px] font-extrabold text-amber-200/85 tabular-nums">
                مسیر {formatPersianDigits(lane + 1)}
              </div>
            ))}
          </div>
          <div className="absolute left-1/2 -translate-x-1/2 bottom-3 flex h-14 w-14 items-center justify-center rounded-2xl border-2 border-amber-300 bg-gradient-to-b from-teal-500 to-teal-900 text-amber-200 shadow-[0_0_24px_rgba(20,184,166,0.65)]">
            <Shield className="h-6 w-6" />
          </div>
        </div>

        {/* PAUSED OVERLAY */}
        {gameState === 'PAUSED' && (
          <div className="absolute inset-0 z-20 flex flex-col items-center justify-center bg-slate-950/80 backdrop-blur-xs p-6 text-center space-y-4">
            <h3 className="text-2xl font-extrabold text-white">بازی متوقف شد</h3>
            <p className="text-xs text-slate-300 max-w-md">{currentWave.learningTip}</p>
            <div className="flex items-center gap-3">
              <button
                type="button"
                onClick={() => setGameState('PLAYING')}
                className="inline-flex items-center gap-1.5 rounded-xl bg-amber-500 hover:bg-amber-400 px-5 py-2.5 text-sm font-extrabold text-stone-950 cursor-pointer"
              >
                <Play className="h-4 w-4" />
                <span>ادامه بازی</span>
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
          <div className="absolute inset-0 z-20 flex flex-col items-center justify-center bg-slate-950/85 backdrop-blur-xs p-6 text-center space-y-4">
            <div
              className={`flex h-14 w-14 items-center justify-center rounded-2xl ${
                gameState === 'VICTORY' ? 'bg-amber-500 text-stone-950' : 'bg-rose-600 text-white'
              }`}
            >
              {gameState === 'VICTORY' ? <Trophy className="h-7 w-7" /> : <Shield className="h-7 w-7" />}
            </div>
            <div className="space-y-1">
              <h3 className="text-2xl font-extrabold text-white">
                {gameState === 'VICTORY'
                  ? 'آفرین! از قلعه دانش دفاع کردی!'
                  : 'سپر قلعه تمام شد، دوباره تلاش کن!'}
              </h3>
              <p className="text-xs sm:text-sm text-slate-300 tabular-nums">
                امتیاز نهایی: {formatPersianDigits(score)} · هدف‌های درست: {formatPersianDigits(totalCorrectHits)}
              </p>
              {rewardInfo && (
                <p className="text-xs font-extrabold text-amber-300 tabular-nums pt-1">
                  +{formatPersianDigits(rewardInfo.coins)} سکه و +{formatPersianDigits(rewardInfo.xp)} امتیاز تجربه ثبت شد!
                </p>
              )}
            </div>
            <div className="rounded-xl bg-slate-900 border border-slate-700 px-4 py-2.5 text-xs text-slate-200 max-w-md">
              <Sparkles className="inline h-3.5 w-3.5 text-amber-400 ml-1" />
              {currentWave.learningTip}
            </div>
            <div className="flex flex-wrap items-center justify-center gap-3 pt-1">
              <button
                type="button"
                onClick={startGame}
                className="inline-flex items-center gap-1.5 rounded-xl bg-amber-500 hover:bg-amber-400 px-5 py-2.5 text-sm font-extrabold text-stone-950 cursor-pointer"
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

      {/* Live Micro-Learning Tip Footer */}
      {feedbackTip && (
        <div className="rounded-xl border border-[#E5DAC5] bg-white px-4 py-2.5 text-xs sm:text-sm font-semibold text-stone-800">
          {feedbackTip}
        </div>
      )}
    </div>
  );
}
