import React, { useMemo, useRef, useState } from 'react';
import { formatPersianDigits } from '../../../shared/curriculum';
import {
  BalanceLabPackConfig,
  TeacherArcadePackRow,
} from '../../../shared/arcadePacks';
import { soundEngine } from '../../../lib/sound';
import { ConfettiBurst } from '../ConfettiBurst';
import { BalanceToken, getBalanceLevelsForGrade } from './gradeContent';
import { TeacherPackSelector } from './TeacherPackSelector';
import balanceCoverImg from '../../../assets/images/game_balance_lab_1795864310209.jpg';
import {
  ArrowRight,
  CheckCircle2,
  Lightbulb,
  Play,
  RotateCcw,
  Scale,
  Trophy,
} from 'lucide-react';

type GameState = 'TITLE_MENU' | 'PLAYING' | 'VICTORY';

interface BalanceScaleLabGameProps {
  gradeId: number;
  customPacks?: TeacherArcadePackRow[];
  initialPackId?: number | null;
  onFinishGame: (result: {
    gameId: 'balance_lab';
    correctHits: number;
    totalRounds: number;
    won: boolean;
    durationSeconds: number;
    bookId: string;
    topicId: string;
  }) => Promise<{ coinsEarned: number; scoreEarned: number } | void>;
  onBackToArcade: () => void;
}

const TOKEN_COLORS = [
  'bg-teal-600 text-white',
  'bg-sky-600 text-white',
  'bg-indigo-600 text-white',
  'bg-amber-500 text-stone-950',
  'bg-emerald-600 text-white',
  'bg-rose-600 text-white',
];

export function BalanceScaleLabGame({
  gradeId,
  customPacks = [],
  initialPackId = null,
  onFinishGame,
  onBackToArcade,
}: BalanceScaleLabGameProps) {
  const [selectedPackId, setSelectedPackId] = useState<number | null>(initialPackId);
  const selectedPack = useMemo(
    () => customPacks.find((p) => p.id === selectedPackId) ?? null,
    [customPacks, selectedPackId]
  );

  const levels = useMemo(() => {
    if (selectedPack) {
      const cfg = selectedPack.config as BalanceLabPackConfig;
      return [
        {
          levelNumber: 1,
          title: cfg.title || selectedPack.title,
          targetLabel: cfg.targetLabel,
          targetValue: cfg.targetValue,
          visualType: cfg.targetValue < 1 ? ('fraction' as const) : ('number' as const),
          hint: cfg.hint,
          explanation: cfg.explanation,
          tokens: cfg.tokens.map((t, idx) => ({
            id: `tb-${idx}`,
            label: t.label,
            value: t.value,
            colorClass: TOKEN_COLORS[idx % TOKEN_COLORS.length],
          })),
        },
      ];
    }
    return getBalanceLevelsForGrade(gradeId);
  }, [gradeId, selectedPack]);

  const [gameState, setGameState] = useState<GameState>('TITLE_MENU');
  const [levelIdx, setLevelIdx] = useState(0);
  const [placedTokenIds, setPlacedTokenIds] = useState<string[]>([]);
  const [showHint, setShowHint] = useState(false);
  const [levelSolved, setLevelSolved] = useState(false);
  const [statusNote, setStatusNote] = useState<string | null>(null);
  const [rewardInfo, setRewardInfo] = useState<{ coins: number; xp: number } | null>(null);
  const [showConfetti, setShowConfetti] = useState(false);

  const startTimeRef = useRef(Date.now());
  const level = levels[levelIdx] || levels[0];

  const placedTokens = placedTokenIds
    .map((id) => level.tokens.find((t) => t.id === id))
    .filter((t): t is BalanceToken => Boolean(t));

  const rightValue = placedTokens.reduce((sum, t) => sum + t.value, 0);
  const diff = rightValue - level.targetValue;
  const isBalanced = Math.abs(diff) < 0.002;
  const ratioPct = Math.min(130, Math.round((rightValue / Math.max(0.01, level.targetValue)) * 100));

  // Tilt angle in degrees (-14 to +14)
  const rawTilt = (diff / Math.max(1, level.targetValue)) * 18;
  const tiltDeg = Math.max(-14, Math.min(14, rawTilt));

  const startGame = () => {
    soundEngine.playClick();
    startTimeRef.current = Date.now();
    setLevelIdx(0);
    setPlacedTokenIds([]);
    setShowHint(false);
    setLevelSolved(false);
    setStatusNote(null);
    setRewardInfo(null);
    setGameState('PLAYING');
  };

  const toggleToken = (tokenId: string) => {
    if (levelSolved) return;
    soundEngine.playClick();
    setStatusNote(null);
    setPlacedTokenIds((prev) =>
      prev.includes(tokenId) ? prev.filter((id) => id !== tokenId) : [...prev, tokenId]
    );
  };

  const handleCheckBalance = async () => {
    if (levelSolved) return;
    if (isBalanced) {
      soundEngine.playVictory();
      setLevelSolved(true);
      setStatusNote(level.explanation);
      if (levelIdx + 1 >= levels.length) {
        setShowConfetti(true);
        setTimeout(() => setShowConfetti(false), 1800);
        const durationSeconds = Math.max(10, Math.round((Date.now() - startTimeRef.current) / 1000));
        const res = await onFinishGame({
          gameId: 'balance_lab',
          correctHits: levels.length,
          totalRounds: levels.length,
          won: true,
          durationSeconds,
          bookId: selectedPack?.bookId || 'math',
          topicId: selectedPack?.title || 'آزمایشگاه ترازوی تعادل و کسرها',
        });
        if (res) {
          setRewardInfo({ coins: res.coinsEarned, xp: res.scoreEarned });
        }
        setTimeout(() => setGameState('VICTORY'), 900);
      }
    } else if (diff < 0) {
      soundEngine.playWrong();
      setStatusNote('کفه تو هنوز سبک‌تر از گنج هدف است! یک وزنه یا کسر دیگر اضافه کن.');
    } else {
      soundEngine.playWrong();
      setStatusNote('کفه تو سنگین‌تر شد! روی یکی از وزنه‌های داخل کفه بزن تا برداشته شود.');
    }
  };

  const handleNextLevel = () => {
    soundEngine.playClick();
    setLevelIdx((i) => i + 1);
    setPlacedTokenIds([]);
    setShowHint(false);
    setLevelSolved(false);
    setStatusNote(null);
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

        <div className="rounded-2xl bg-[#1E293B] text-white p-6 sm:p-8 space-y-4">
          <div className="grid grid-cols-1 sm:grid-cols-12 gap-4 items-center">
            <div className="sm:col-span-8 flex items-center gap-3">
              <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-sky-400 text-stone-950 shrink-0">
                <Scale className="h-6 w-6" />
              </div>
              <div>
                <h2 className="text-2xl font-extrabold">آزمایشگاه ترازوی تعادل و کسرها</h2>
                <p className="text-xs sm:text-sm text-slate-300 mt-0.5">
                  وزنه‌ها و برش‌های رنگی را روی کفه ترازو بگذار و ببین چطور ترازو به تعادل می‌رسد!
                </p>
              </div>
            </div>
            <div className="sm:col-span-4 h-28 overflow-hidden rounded-xl border border-white/15 bg-slate-900">
              <img
                src={balanceCoverImg}
                alt="آزمایشگاه ترازوی تعادل و کسرها"
                referrerPolicy="no-referrer"
                className="h-full w-full object-cover"
              />
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 pt-2 text-xs text-slate-200">
            <div className="rounded-xl bg-slate-800/80 border border-slate-700 p-3 space-y-1">
              <p className="font-extrabold text-sky-300">۱. گنج هدف را ببین</p>
              <p>در کفه چپ مقدار هدف (عدد، کسر یا درصد) قرار دارد.</p>
            </div>
            <div className="rounded-xl bg-slate-800/80 border border-slate-700 p-3 space-y-1">
              <p className="font-extrabold text-amber-300">۲. وزنه‌ها را بچین</p>
              <p>با لمس هر وزنه، آن را روی کفه راست بگذار تا میله ترازو صاف شود.</p>
            </div>
            <div className="rounded-xl bg-slate-800/80 border border-slate-700 p-3 space-y-1">
              <p className="font-extrabold text-emerald-300">۳. بدون عجله و استرس</p>
              <p>ترازو در لحظه سبک و سنگین بودن را نشان می‌دهد تا خودت کشف کنی!</p>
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
              className="inline-flex items-center gap-2 rounded-xl bg-sky-400 hover:bg-sky-300 px-6 py-3 text-sm font-extrabold text-stone-950 cursor-pointer"
            >
              <Play className="h-4 w-4" />
              <span>{selectedPack ? `شروع با بسته «${selectedPack.title}»` : 'شروع آزمایش تعادل'}</span>
            </button>
          </div>
        </div>
      </div>
    );
  }

  if (gameState === 'VICTORY') {
    return (
      <div className="mx-auto max-w-2xl rounded-3xl border border-[#E5DAC5] bg-white p-8 text-center space-y-5">
        <ConfettiBurst active={showConfetti} />
        <div className="mx-auto flex h-16 w-16 items-center justify-center rounded-2xl bg-amber-100 text-amber-700">
          <Trophy className="h-8 w-8" />
        </div>
        <div className="space-y-1.5">
          <h2 className="text-2xl font-extrabold text-stone-900">
            آفرین استاد تعادل! همه {formatPersianDigits(levels.length)} مرحله را کامل کردی!
          </h2>
          <p className="text-sm text-stone-600">
            حالا جمع کسرها، درصدها و معادل‌سازی عددها را با چشم خودت آزمایش کردی.
          </p>
          {rewardInfo && (
            <p className="text-sm font-extrabold text-teal-800 tabular-nums pt-1">
              +{formatPersianDigits(rewardInfo.coins)} سکه و +{formatPersianDigits(rewardInfo.xp)} XP به حسابت اضافه شد!
            </p>
          )}
        </div>
        <div className="flex flex-wrap items-center justify-center gap-3 pt-2">
          <button
            type="button"
            onClick={startGame}
            className="inline-flex items-center gap-1.5 rounded-xl bg-teal-700 hover:bg-teal-800 px-5 py-2.5 text-sm font-bold text-white cursor-pointer"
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
    );
  }

  return (
    <div className="mx-auto max-w-4xl space-y-4">
      {/* Top Bar */}
      <div className="rounded-2xl border border-[#E5DAC5] bg-white px-4 py-3 flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-3 text-xs sm:text-sm font-extrabold tabular-nums">
          <span className="text-teal-800">
            مرحله {formatPersianDigits(levelIdx + 1)} از {formatPersianDigits(levels.length)}
          </span>
          <span className="text-stone-400">·</span>
          <span className="text-stone-900">{level.title}</span>
        </div>

        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={() => setShowHint((v) => !v)}
            className="inline-flex items-center gap-1 rounded-xl border border-amber-300 bg-amber-50 hover:bg-amber-100 px-3 py-1.5 text-xs font-bold text-amber-900 cursor-pointer"
          >
            <Lightbulb className="h-3.5 w-3.5" />
            <span>{showHint ? 'بستن راهنما' : 'راهنما'}</span>
          </button>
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

      {showHint && (
        <div className="rounded-xl border border-amber-200 bg-amber-50 px-4 py-2.5 text-xs sm:text-sm font-semibold text-amber-950">
          راهنما: {level.hint}
        </div>
      )}

      {/* Interactive Physics Scale Stage */}
      <div className="rounded-3xl border border-[#E5DAC5] bg-white p-6 sm:p-8 space-y-6">
        {/* Status Indicator */}
        <div className="text-center space-y-1">
          <p
            className={`text-sm sm:text-base font-extrabold ${
              isBalanced
                ? 'text-emerald-700'
                : diff < 0
                  ? 'text-amber-700'
                  : 'text-rose-700'
            }`}
          >
            {isBalanced
              ? 'میله ترازو کاملاً صاف و متعادل است! روی «تأیید تعادل» بزن'
              : diff < 0
                ? 'سمت تو سبک‌تر است — وزنه اضافه کن'
                : 'سمت تو سنگین‌تر است — یک وزنه بردار'}
          </p>
        </div>

        {/* Visual Animated Brass Scale & Twin Pans */}
        <div
          className={`relative mx-auto max-w-2xl rounded-2xl p-4 pt-8 pb-6 transition-colors ${
            isBalanced ? 'bg-emerald-50/70 border border-emerald-200' : 'bg-[#FDFBF7] border border-[#EFE6D5]'
          }`}
        >
          {/* Precision Center Dial Gauge */}
          <div className="mx-auto mb-1 flex items-center justify-center">
            <div className="relative h-7 w-14 overflow-hidden rounded-t-full border-2 border-b-0 border-amber-400/70 bg-white">
              <div className="absolute left-1/2 bottom-0 h-5 w-0.5 -translate-x-1/2 bg-emerald-400/60" />
              <div
                style={{ transform: `translateX(-50%) rotate(${tiltDeg * 1.6}deg)`, transformOrigin: 'bottom center' }}
                className={`absolute left-1/2 bottom-0 h-5 w-1 rounded-full transition-transform duration-300 ${
                  isBalanced ? 'bg-emerald-600' : 'bg-rose-500'
                }`}
              />
            </div>
          </div>

          {/* Fulcrum Stand */}
          <div className="mx-auto w-3.5 h-36 bg-gradient-to-b from-amber-500 to-amber-700 rounded-t-full relative shadow-sm">
            <div className="absolute -bottom-2 left-1/2 -translate-x-1/2 w-36 h-5 rounded-xl bg-gradient-to-r from-amber-800 via-amber-500 to-amber-800 shadow-sm border border-amber-300/40" />
          </div>

          {/* Tilting Brass Beam */}
          <div
            style={{ transform: `rotate(${tiltDeg}deg)` }}
            className="absolute top-14 inset-x-4 sm:inset-x-8 h-3.5 rounded-full bg-gradient-to-r from-amber-700 via-amber-400 to-amber-700 transition-transform duration-300 ease-out shadow-sm border border-amber-200/50"
          >
            {/* Center Pivot Pin */}
            <div
              className={`absolute left-1/2 top-1/2 -translate-x-1/2 -translate-y-1/2 h-6 w-6 rounded-full border-2 border-white transition-colors ${
                isBalanced ? 'bg-emerald-500 shadow-[0_0_12px_rgba(16,185,129,0.65)]' : 'bg-amber-600'
              }`}
            />

            {/* Left Pan: Target Treasure */}
            <div
              style={{ transform: `rotate(${-tiltDeg}deg)` }}
              className="absolute left-2 sm:left-4 top-3 w-36 sm:w-44 transition-transform duration-300"
            >
              <svg className="mx-auto h-9 w-24" viewBox="0 0 100 36" aria-hidden="true">
                <line x1="50" y1="0" x2="18" y2="36" stroke="#B45309" strokeWidth="2.5" />
                <line x1="50" y1="0" x2="82" y2="36" stroke="#B45309" strokeWidth="2.5" />
              </svg>
              <div className="rounded-2xl border-2 border-amber-400 bg-gradient-to-b from-amber-50 to-amber-100/80 p-3 text-center shadow-md">
                <p className="text-[11px] font-bold text-amber-800">گنج هدف</p>
                <p className="text-lg sm:text-xl font-extrabold text-stone-900 tabular-nums mt-0.5">
                  {level.targetLabel}
                </p>
              </div>
            </div>

            {/* Right Pan: Player's Weights */}
            <div
              style={{ transform: `rotate(${-tiltDeg}deg)` }}
              className="absolute right-2 sm:right-4 top-3 w-40 sm:w-48 transition-transform duration-300"
            >
              <svg className="mx-auto h-9 w-24" viewBox="0 0 100 36" aria-hidden="true">
                <line x1="50" y1="0" x2="18" y2="36" stroke="#0F766E" strokeWidth="2.5" />
                <line x1="50" y1="0" x2="82" y2="36" stroke="#0F766E" strokeWidth="2.5" />
              </svg>
              <div
                className={`min-h-[82px] rounded-2xl border-2 p-2.5 text-center shadow-md transition-colors ${
                  isBalanced ? 'border-emerald-500 bg-emerald-50' : 'border-teal-500 bg-teal-50/80'
                }`}
              >
                <p className="text-[11px] font-bold text-teal-900 mb-1.5">کفه تو (برای حذف بزن)</p>
                {placedTokens.length === 0 ? (
                  <p className="text-xs text-stone-400 py-1">خالی</p>
                ) : (
                  <div className="flex flex-wrap justify-center gap-1.5">
                    {placedTokens.map((tk) => (
                      <button
                        key={tk.id}
                        type="button"
                        onClick={() => toggleToken(tk.id)}
                        className={`rounded-lg px-2.5 py-1 text-xs font-extrabold cursor-pointer tabular-nums shadow-xs ${tk.colorClass}`}
                      >
                        {tk.label}
                      </button>
                    ))}
                  </div>
                )}
              </div>
            </div>
          </div>
        </div>

        {/* Live Visual Progress Bar Intuition */}
        <div className="pt-20 space-y-1.5">
          <div className="flex items-center justify-between text-xs font-bold text-stone-600 tabular-nums">
            <span>میزان پر شدن تعادل</span>
            <span>{formatPersianDigits(Math.min(100, ratioPct))}٪</span>
          </div>
          <div className="h-3 w-full overflow-hidden rounded-full bg-[#EFE6D5]">
            <div
              style={{ width: `${Math.min(100, ratioPct)}%` }}
              className={`h-full transition-all duration-300 ${
                isBalanced
                  ? 'bg-emerald-600'
                  : ratioPct > 100
                    ? 'bg-rose-500'
                    : 'bg-teal-600'
              }`}
            />
          </div>
        </div>

        {/* Available Weights Tray */}
        <div className="border-t border-[#EFE6D5] pt-5 space-y-3">
          <p className="text-xs font-bold text-stone-700">
            وزنه‌ها و برش‌های آزمایشگاه (برای قرار دادن روی ترازو بزن):
          </p>
          <div className="flex flex-wrap items-center gap-2.5">
            {level.tokens.map((tk) => {
              const isUsed = placedTokenIds.includes(tk.id);
              return (
                <button
                  key={tk.id}
                  type="button"
                  disabled={levelSolved}
                  onClick={() => toggleToken(tk.id)}
                  className={`min-w-[68px] min-h-[44px] rounded-xl px-4 py-2 text-sm font-extrabold transition-all cursor-pointer tabular-nums ${
                    isUsed
                      ? 'border-2 border-dashed border-stone-300 bg-stone-100 text-stone-400'
                      : `${tk.colorClass} shadow-sm hover:opacity-90 active:scale-95`
                  }`}
                >
                  {tk.label}
                </button>
              );
            })}
          </div>
        </div>

        {statusNote && (
          <div
            className={`rounded-xl border px-4 py-3 text-xs sm:text-sm font-bold flex items-center gap-2 ${
              levelSolved
                ? 'border-emerald-300 bg-emerald-50 text-emerald-950'
                : 'border-amber-300 bg-amber-50 text-amber-950'
            }`}
          >
            {levelSolved && <CheckCircle2 className="h-4 w-4 text-emerald-700 shrink-0" />}
            <span>{statusNote}</span>
          </div>
        )}

        <div className="flex items-center justify-end gap-3">
          {!levelSolved ? (
            <button
              type="button"
              onClick={handleCheckBalance}
              className="rounded-xl bg-teal-700 hover:bg-teal-800 px-6 py-2.5 text-sm font-extrabold text-white cursor-pointer"
            >
              تأیید و ثبت تعادل
            </button>
          ) : levelIdx + 1 < levels.length ? (
            <button
              type="button"
              onClick={handleNextLevel}
              className="rounded-xl bg-emerald-600 hover:bg-emerald-700 px-6 py-2.5 text-sm font-extrabold text-white cursor-pointer"
            >
              مرحله بعدی
            </button>
          ) : null}
        </div>
      </div>
    </div>
  );
}
