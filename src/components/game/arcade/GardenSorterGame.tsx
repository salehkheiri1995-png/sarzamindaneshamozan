import React, { useMemo, useRef, useState } from 'react';
import { formatPersianDigits } from '../../../shared/curriculum';
import {
  GardenSorterPackConfig,
  TeacherArcadePackRow,
} from '../../../shared/arcadePacks';
import { soundEngine } from '../../../lib/sound';
import { ConfettiBurst } from '../ConfettiBurst';
import { getGardenSorterRoundsForGrade } from './gradeContent';
import { TeacherPackSelector } from './TeacherPackSelector';
import gardenCoverImg from '../../../assets/images/game_garden_sorter_1795864311846.jpg';
import {
  ArrowRight,
  Flower2,
  Heart,
  Play,
  RotateCcw,
  Sparkles,
  Trophy,
  Zap,
} from 'lucide-react';

type GameState = 'TITLE_MENU' | 'PLAYING' | 'VICTORY' | 'GAME_OVER';

interface GardenSorterGameProps {
  gradeId: number;
  customPacks?: TeacherArcadePackRow[];
  initialPackId?: number | null;
  onFinishGame: (result: {
    gameId: 'garden_sorter';
    correctHits: number;
    totalRounds: number;
    won: boolean;
    durationSeconds: number;
    bookId: string;
    topicId: string;
  }) => Promise<{ coinsEarned: number; scoreEarned: number } | void>;
  onBackToArcade: () => void;
}

export function GardenSorterGame({
  gradeId,
  customPacks = [],
  initialPackId = null,
  onFinishGame,
  onBackToArcade,
}: GardenSorterGameProps) {
  const [selectedPackId, setSelectedPackId] = useState<number | null>(initialPackId);
  const selectedPack = useMemo(
    () => customPacks.find((p) => p.id === selectedPackId) ?? null,
    [customPacks, selectedPackId]
  );

  const rounds = useMemo(() => {
    if (selectedPack) {
      const cfg = selectedPack.config as GardenSorterPackConfig;
      return [
        {
          roundNumber: 1,
          title: selectedPack.title,
          bookId: (selectedPack.bookId as 'science' | 'persian' | 'social' | 'quran_hedyeh') || 'science',
          prompt: cfg.prompt,
          leftBasketLabel: cfg.leftBasketLabel,
          leftBasketHint: cfg.leftBasketHint,
          rightBasketLabel: cfg.rightBasketLabel,
          rightBasketHint: cfg.rightBasketHint,
          items: cfg.items.map((it, idx) => ({
            id: `tg-${idx}`,
            label: it.label,
            basket: it.basket,
            reason: it.reason,
          })),
        },
      ];
    }
    return getGardenSorterRoundsForGrade(gradeId);
  }, [gradeId, selectedPack]);
  const totalItemsCount = useMemo(
    () => rounds.reduce((sum, r) => sum + r.items.length, 0),
    [rounds]
  );

  const [gameState, setGameState] = useState<GameState>('TITLE_MENU');
  const [roundIdx, setRoundIdx] = useState(0);
  const [itemIdx, setItemIdx] = useState(0);
  const [hearts, setHearts] = useState(3);
  const [score, setScore] = useState(0);
  const [bloomCount, setBloomCount] = useState(0);
  const [basketShake, setBasketShake] = useState<'left' | 'right' | null>(null);
  const [splashPopup, setSplashPopup] = useState<string | null>(null);
  const [feedbackBanner, setFeedbackBanner] = useState<string | null>(null);
  const [rewardInfo, setRewardInfo] = useState<{ coins: number; xp: number } | null>(null);
  const [showConfetti, setShowConfetti] = useState(false);

  const startTimeRef = useRef(Date.now());
  const currentRound = rounds[roundIdx] || rounds[0];
  const currentItem = currentRound.items[itemIdx] || currentRound.items[0];

  const startGame = () => {
    soundEngine.playClick();
    startTimeRef.current = Date.now();
    setRoundIdx(0);
    setItemIdx(0);
    setHearts(3);
    setScore(0);
    setBloomCount(0);
    setBasketShake(null);
    setSplashPopup(null);
    setRewardInfo(null);
    setFeedbackBanner(rounds[0].prompt);
    setGameState('PLAYING');
  };

  const finishRun = async (won: boolean, finalBlooms: number) => {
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
      gameId: 'garden_sorter',
      correctHits: finalBlooms,
      totalRounds: totalItemsCount,
      won,
      durationSeconds,
      bookId: selectedPack?.bookId || currentRound.bookId,
      topicId: selectedPack?.title || currentRound.title,
    });
    if (res) {
      setRewardInfo({ coins: res.coinsEarned, xp: res.scoreEarned });
    }
  };

  const handleSortInto = (chosenBasket: 'left' | 'right') => {
    if (gameState !== 'PLAYING' || !currentItem) return;

    const isRight = chosenBasket === currentItem.basket;
    let nextBlooms = bloomCount;

    if (isRight) {
      soundEngine.playCorrect();
      nextBlooms += 1;
      setBloomCount(nextBlooms);
      setScore((s) => s + 30);
      setSplashPopup('+۳۰ 🌱');
      setTimeout(() => setSplashPopup(null), 700);
      setFeedbackBanner(`آفرین! ${currentItem.reason}`);
    } else {
      soundEngine.playWrong();
      setBasketShake(chosenBasket);
      setTimeout(() => setBasketShake(null), 360);
      setFeedbackBanner(`اشتباه بود! ${currentItem.reason}`);
      const nextH = Math.max(0, hearts - 1);
      setHearts(nextH);
      if (nextH === 0) {
        finishRun(false, nextBlooms);
        return;
      }
    }

    // Move to next item or round
    if (itemIdx + 1 < currentRound.items.length) {
      setItemIdx(itemIdx + 1);
    } else if (roundIdx + 1 < rounds.length) {
      const nextR = roundIdx + 1;
      setRoundIdx(nextR);
      setItemIdx(0);
      setFeedbackBanner(`گلخانه بعدی باز شد: ${rounds[nextR].prompt}`);
    } else {
      finishRun(true, nextBlooms);
    }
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

        <div className="rounded-2xl bg-gradient-to-br from-[#064E3B] via-[#0F766E] to-[#115E59] text-white p-6 sm:p-8 space-y-4">
          <div className="grid grid-cols-1 sm:grid-cols-12 gap-4 items-center">
            <div className="sm:col-span-8 flex items-center gap-3">
              <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-amber-300 text-stone-950 shrink-0">
                <Flower2 className="h-6 w-6" />
              </div>
              <div>
                <h2 className="text-2xl font-extrabold">باغبان هوشمند و گلخانه دانش</h2>
                <p className="text-xs sm:text-sm text-emerald-100 mt-0.5">
                  با هر دسته‌بندی درست، باغچه جادویی آبیاری می‌شود و گل‌ها و پروانه‌ها یکی‌یکی زنده می‌شوند!
                </p>
              </div>
            </div>
            <div className="sm:col-span-4 h-28 overflow-hidden rounded-xl border border-white/15 bg-emerald-950">
              <img
                src={gardenCoverImg}
                alt="باغبان هوشمند و گلخانه دانش"
                referrerPolicy="no-referrer"
                className="h-full w-full object-cover"
              />
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 pt-2 text-xs text-emerald-50">
            <div className="rounded-xl bg-white/10 border border-white/15 p-3 space-y-1">
              <p className="font-extrabold text-amber-300">۱. کارت را بخوان</p>
              <p>یک کارت علوم، فارسی یا طبیعت‌دوستی در مرکز گلخانه ظاهر می‌شود.</p>
            </div>
            <div className="rounded-xl bg-white/10 border border-white/15 p-3 space-y-1">
              <p className="font-extrabold text-lime-200">۲. سبد درست را بزن</p>
              <p>با انتخاب سبد سمت راست یا چپ، هر مفهوم را در جای درستش بگذار.</p>
            </div>
            <div className="rounded-xl bg-white/10 border border-white/15 p-3 space-y-1">
              <p className="font-extrabold text-cyan-200">۳. باغچه را شکوفا کن</p>
              <p>با هر پاسخ درست، جوانه‌ها رشد می‌کنند و گل‌های رنگارنگ باز می‌شوند!</p>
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
              className="inline-flex items-center gap-2 rounded-xl bg-amber-300 hover:bg-amber-200 px-6 py-3 text-sm font-extrabold text-stone-950 cursor-pointer"
            >
              <Play className="h-4 w-4" />
              <span>{selectedPack ? `ورود با بسته «${selectedPack.title}»` : 'ورود به گلخانه'}</span>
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
          <span className="text-stone-900">{currentRound.title}</span>
          <span className="text-emerald-700">
            شکوفه‌ها: {formatPersianDigits(bloomCount)} / {formatPersianDigits(totalItemsCount)}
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

        <button
          type="button"
          onClick={onBackToArcade}
          className="inline-flex items-center gap-1 rounded-xl border border-stone-300 bg-white hover:bg-stone-50 px-3 py-1.5 text-xs font-bold text-stone-700 cursor-pointer"
        >
          <ArrowRight className="h-3.5 w-3.5" />
          <span>خروج</span>
        </button>
      </div>

      {/* Live Growing SVG Garden Stage */}
      <div className="relative overflow-hidden rounded-3xl border border-[#D4E6C3] bg-gradient-to-b from-[#E0F2FE] via-[#ECFDF5] to-[#DCFCE7] p-5 sm:p-7 space-y-6">
        {/* Animated Growing Garden SVG */}
        <div className="relative mx-auto h-36 sm:h-44 w-full max-w-2xl overflow-hidden rounded-2xl border border-emerald-200 bg-gradient-to-b from-[#BAE6FD] via-[#E0F2FE] to-[#BBF7D0]">
          {/* Sun & Drifting Greenhouse Clouds */}
          <svg className="absolute right-6 top-3 h-14 w-14 animate-float-slow" viewBox="0 0 60 60" aria-hidden="true">
            <circle cx="30" cy="30" r="14" fill="#FBBF24" />
            <circle cx="30" cy="30" r="21" fill="#FDE68A" fillOpacity="0.45" />
          </svg>
          <svg className="absolute left-8 top-4 h-10 w-24 opacity-85 animate-float-slow" viewBox="0 0 96 40" aria-hidden="true">
            <ellipse cx="34" cy="24" rx="22" ry="11" fill="#FFFFFF" />
            <ellipse cx="56" cy="22" rx="20" ry="12" fill="#FFFFFF" />
            <ellipse cx="44" cy="17" rx="16" ry="11" fill="#F8FAFC" />
          </svg>
          <svg className="absolute left-1/3 top-7 h-8 w-20 opacity-70 animate-float-slow" viewBox="0 0 96 40" aria-hidden="true">
            <ellipse cx="36" cy="24" rx="20" ry="10" fill="#FFFFFF" />
            <ellipse cx="56" cy="22" rx="18" ry="10" fill="#FFFFFF" />
          </svg>

          {/* Animated Flowers that bloom as bloomCount rises */}
          <svg className="absolute inset-0 h-full w-full" viewBox="0 0 600 160" preserveAspectRatio="xMidYMax meet" aria-hidden="true">
            {/* Soil hill */}
            <path d="M0 135 Q150 115 300 130 Q450 142 600 128 L600 160 L0 160 Z" fill="#15803D" />
            <path d="M0 142 Q200 128 400 140 Q520 148 600 138 L600 160 L0 160 Z" fill="#166534" />

            {[75, 165, 255, 345, 435, 525].map((cx, idx) => {
              const unlocked = bloomCount >= (idx + 1) * 2 - 1;
              const fullBloom = bloomCount >= (idx + 1) * 2;
              const petalColors = ['#F43F5E', '#F59E0B', '#EC4899', '#8B5CF6', '#0EA5E9', '#F97316'];
              const color = petalColors[idx % petalColors.length];
              return (
                <g key={cx} className={unlocked ? 'animate-gentle-sway' : ''}>
                  {/* Stem */}
                  <line
                    x1={cx}
                    y1={134}
                    x2={cx}
                    y2={unlocked ? 74 : 118}
                    stroke="#16A34A"
                    strokeWidth="5"
                    strokeLinecap="round"
                  />
                  {/* Leaves */}
                  <ellipse cx={cx - 10} cy={108} rx="10" ry="5" fill="#22C55E" transform={`rotate(-25 ${cx - 10} 108)`} />
                  {unlocked && (
                    <ellipse cx={cx + 10} cy={98} rx="10" ry="5" fill="#4ADE80" transform={`rotate(25 ${cx + 10} 98)`} />
                  )}
                  {/* Flower Head */}
                  {fullBloom ? (
                    <g>
                      <circle cx={cx} cy={62} r="9" fill={color} />
                      <circle cx={cx - 9} cy={70} r="9" fill={color} />
                      <circle cx={cx + 9} cy={70} r="9" fill={color} />
                      <circle cx={cx - 5} cy={80} r="9" fill={color} />
                      <circle cx={cx + 5} cy={80} r="9" fill={color} />
                      <circle cx={cx} cy={71} r="7" fill="#FDE047" />
                    </g>
                  ) : unlocked ? (
                    <circle cx={cx} cy={72} r="8" fill={color} />
                  ) : (
                    <circle cx={cx} cy={116} r="4" fill="#86EFAC" />
                  )}
                </g>
              );
            })}
          </svg>

          {/* Fluttering Butterfly unlocked after 4 blooms */}
          {bloomCount >= 4 && (
            <div className="pointer-events-none absolute left-16 top-8 animate-flutter">
              <svg width="34" height="28" viewBox="0 0 36 28" aria-hidden="true">
                <ellipse cx="12" cy="11" rx="9" ry="7" fill="#F59E0B" />
                <ellipse cx="24" cy="11" rx="9" ry="7" fill="#FBBF24" />
                <ellipse cx="13" cy="19" rx="6" ry="5" fill="#D97706" />
                <ellipse cx="23" cy="19" rx="6" ry="5" fill="#F59E0B" />
                <rect x="16.5" y="7" width="3" height="15" rx="1.5" fill="#451A03" />
              </svg>
            </div>
          )}

          {splashPopup && (
            <div className="pointer-events-none absolute left-1/2 top-1/2 text-lg font-black text-emerald-700 animate-pop-score tabular-nums">
              {splashPopup}
            </div>
          )}
        </div>

        {/* Active Card to Sort */}
        {gameState === 'PLAYING' && currentItem && (
          <div className="space-y-5">
            <div className="text-center space-y-1">
              <p className="text-xs font-bold text-teal-800">{currentRound.prompt}</p>
              <div className="mx-auto max-w-md rounded-2xl border-2 border-amber-400 bg-white px-6 py-5 shadow-md animate-float-slow">
                <p className="text-[11px] font-bold text-stone-400 mb-1 tabular-nums">
                  کارت {formatPersianDigits(itemIdx + 1)} از {formatPersianDigits(currentRound.items.length)}
                </p>
                <p className="text-xl sm:text-2xl font-extrabold text-stone-900">
                  {currentItem.label}
                </p>
              </div>
            </div>

            {/* Two Glowing Harvest Baskets with SVG Illustrations */}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <button
                type="button"
                onClick={() => handleSortInto('left')}
                className={`rounded-2xl border-2 border-emerald-500 bg-white hover:bg-emerald-50 p-5 text-center shadow-sm cursor-pointer transition-transform active:scale-95 flex flex-col items-center gap-1.5 ${
                  basketShake === 'left' ? 'animate-shake-wrong border-rose-500' : ''
                }`}
              >
                <svg className="h-9 w-12" viewBox="0 0 48 36" aria-hidden="true">
                  <path d="M12 14 Q24 2 36 14" fill="none" stroke="#059669" strokeWidth="3" strokeLinecap="round" />
                  <path d="M6 14 L42 14 L37 32 L11 32 Z" fill="#A7F3D0" stroke="#059669" strokeWidth="2.5" strokeLinejoin="round" />
                  <line x1="14" y1="20" x2="34" y2="20" stroke="#047857" strokeWidth="1.5" />
                  <line x1="15" y1="26" x2="33" y2="26" stroke="#047857" strokeWidth="1.5" />
                </svg>
                <p className="text-base sm:text-lg font-extrabold text-emerald-950">
                  {currentRound.leftBasketLabel}
                </p>
                <p className="text-xs text-emerald-700">{currentRound.leftBasketHint}</p>
              </button>

              <button
                type="button"
                onClick={() => handleSortInto('right')}
                className={`rounded-2xl border-2 border-sky-500 bg-white hover:bg-sky-50 p-5 text-center shadow-sm cursor-pointer transition-transform active:scale-95 flex flex-col items-center gap-1.5 ${
                  basketShake === 'right' ? 'animate-shake-wrong border-rose-500' : ''
                }`}
              >
                <svg className="h-9 w-12" viewBox="0 0 48 36" aria-hidden="true">
                  <path d="M12 14 Q24 2 36 14" fill="none" stroke="#0284C7" strokeWidth="3" strokeLinecap="round" />
                  <path d="M6 14 L42 14 L37 32 L11 32 Z" fill="#BAE6FD" stroke="#0284C7" strokeWidth="2.5" strokeLinejoin="round" />
                  <line x1="14" y1="20" x2="34" y2="20" stroke="#0369A1" strokeWidth="1.5" />
                  <line x1="15" y1="26" x2="33" y2="26" stroke="#0369A1" strokeWidth="1.5" />
                </svg>
                <p className="text-base sm:text-lg font-extrabold text-sky-950">
                  {currentRound.rightBasketLabel}
                </p>
                <p className="text-xs text-sky-700">{currentRound.rightBasketHint}</p>
              </button>
            </div>
          </div>
        )}

        {/* VICTORY / GAME OVER MODAL */}
        {(gameState === 'VICTORY' || gameState === 'GAME_OVER') && (
          <div className="rounded-2xl bg-white/95 border border-emerald-200 p-6 sm:p-8 text-center space-y-4">
            <div
              className={`mx-auto flex h-14 w-14 items-center justify-center rounded-2xl ${
                gameState === 'VICTORY' ? 'bg-emerald-600 text-white' : 'bg-rose-600 text-white'
              }`}
            >
              {gameState === 'VICTORY' ? <Trophy className="h-7 w-7" /> : <Flower2 className="h-7 w-7" />}
            </div>
            <div className="space-y-1">
              <h3 className="text-2xl font-extrabold text-stone-900">
                {gameState === 'VICTORY'
                  ? 'چه باغچه‌ی سرسبزی! تمام گل‌ها شکوفا شدند!'
                  : 'تلاش خوبی بود! دوباره گلخانه را بساز!'}
              </h3>
              <p className="text-xs sm:text-sm text-stone-600 tabular-nums">
                امتیاز: {formatPersianDigits(score)} · شکوفه‌های درست: {formatPersianDigits(bloomCount)} از{' '}
                {formatPersianDigits(totalItemsCount)}
              </p>
              {rewardInfo && (
                <p className="text-sm font-extrabold text-teal-800 tabular-nums pt-1">
                  +{formatPersianDigits(rewardInfo.coins)} سکه و +{formatPersianDigits(rewardInfo.xp)} XP ثبت شد!
                </p>
              )}
            </div>
            <div className="flex flex-wrap items-center justify-center gap-3 pt-1">
              <button
                type="button"
                onClick={startGame}
                className="inline-flex items-center gap-1.5 rounded-xl bg-emerald-600 hover:bg-emerald-700 px-5 py-2.5 text-sm font-extrabold text-white cursor-pointer"
              >
                <RotateCcw className="h-4 w-4" />
                <span>بازی دوباره</span>
              </button>
              <button
                type="button"
                onClick={onBackToArcade}
                className="rounded-xl border border-stone-300 bg-white hover:bg-stone-50 px-5 py-2.5 text-sm font-bold text-stone-800 cursor-pointer"
              >
                بازگشت به تالار بازی
              </button>
            </div>
          </div>
        )}
      </div>

      {feedbackBanner && (
        <div className="rounded-xl border border-[#E5DAC5] bg-white px-4 py-2.5 text-xs sm:text-sm font-semibold text-stone-800 flex items-center gap-2">
          <Sparkles className="h-4 w-4 text-emerald-600 shrink-0" />
          <span>{feedbackBanner}</span>
        </div>
      )}
    </div>
  );
}
