import React, { useCallback, useMemo, useRef, useState } from 'react';
import { formatPersianDigits } from '../../../shared/curriculum';
import {
  MemoryMatchPackConfig,
  TeacherArcadePackRow,
} from '../../../shared/arcadePacks';
import { soundEngine } from '../../../lib/sound';
import { ConfettiBurst } from '../ConfettiBurst';
import { getMemoryBoardsForGrade } from './gradeContent';
import { TeacherPackSelector } from './TeacherPackSelector';
import memoryCoverImg from '../../../assets/images/game_memory_treasure_1795864310947.jpg';
import {
  ArrowRight,
  Compass,
  Play,
  RotateCcw,
  Sparkles,
  Trophy,
  Zap,
} from 'lucide-react';

type GameState = 'TITLE_MENU' | 'PLAYING' | 'VICTORY';

interface MemoryCard {
  uid: string;
  pairId: string;
  text: string;
  side: 'left' | 'right';
  explanation: string;
}

interface MemoryTreasureMatchGameProps {
  gradeId: number;
  customPacks?: TeacherArcadePackRow[];
  initialPackId?: number | null;
  onFinishGame: (result: {
    gameId: 'memory_match';
    correctHits: number;
    totalRounds: number;
    won: boolean;
    durationSeconds: number;
    bookId: string;
    topicId: string;
  }) => Promise<{ coinsEarned: number; scoreEarned: number } | void>;
  onBackToArcade: () => void;
}

function shuffleCards<T>(arr: T[]): T[] {
  const copy = [...arr];
  for (let i = copy.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [copy[i], copy[j]] = [copy[j], copy[i]];
  }
  return copy;
}

export function MemoryTreasureMatchGame({
  gradeId,
  customPacks = [],
  initialPackId = null,
  onFinishGame,
  onBackToArcade,
}: MemoryTreasureMatchGameProps) {
  const [selectedPackId, setSelectedPackId] = useState<number | null>(initialPackId);
  const selectedPack = useMemo(
    () => customPacks.find((p) => p.id === selectedPackId) ?? null,
    [customPacks, selectedPackId]
  );

  const boards = useMemo(() => {
    if (selectedPack) {
      const cfg = selectedPack.config as MemoryMatchPackConfig;
      return [
        {
          boardNumber: 1,
          title: selectedPack.title,
          subtitle: cfg.subtitle || 'کارت‌های هم‌ارز را به هم وصل کن!',
          bookId: (selectedPack.bookId as 'math' | 'persian' | 'science' | 'social' | 'quran_hedyeh') || 'math',
          pairs: cfg.pairs.map((p, idx) => ({
            pairId: `tp-${idx}`,
            left: p.left,
            right: p.right,
            explanation: p.explanation,
          })),
        },
      ];
    }
    return getMemoryBoardsForGrade(gradeId);
  }, [gradeId, selectedPack]);
  const totalPairsCount = useMemo(
    () => boards.reduce((sum, b) => sum + b.pairs.length, 0),
    [boards]
  );

  const [gameState, setGameState] = useState<GameState>('TITLE_MENU');
  const [boardIdx, setBoardIdx] = useState(0);
  const [cards, setCards] = useState<MemoryCard[]>([]);
  const [flippedUids, setFlippedUids] = useState<string[]>([]);
  const [matchedPairIds, setMatchedPairIds] = useState<string[]>([]);
  const [isChecking, setIsChecking] = useState(false);
  const [moves, setMoves] = useState(0);
  const [combo, setCombo] = useState(0);
  const [score, setScore] = useState(0);
  const [totalMatches, setTotalMatches] = useState(0);
  const [explanationBanner, setExplanationBanner] = useState<string | null>(null);
  const [rewardInfo, setRewardInfo] = useState<{ coins: number; xp: number } | null>(null);
  const [showConfetti, setShowConfetti] = useState(false);

  const startTimeRef = useRef(Date.now());
  const totalMatchesRef = useRef(0);
  const currentBoard = boards[boardIdx] || boards[0];

  const buildDeck = useCallback((idx: number) => {
    const board = boards[idx] || boards[0];
    const raw: MemoryCard[] = [];
    for (const p of board.pairs) {
      raw.push({
        uid: `${p.pairId}-L`,
        pairId: p.pairId,
        text: p.left,
        side: 'left',
        explanation: p.explanation,
      });
      raw.push({
        uid: `${p.pairId}-R`,
        pairId: p.pairId,
        text: p.right,
        side: 'right',
        explanation: p.explanation,
      });
    }
    return shuffleCards(raw);
  }, [boards]);

  const startGame = () => {
    soundEngine.playClick();
    startTimeRef.current = Date.now();
    totalMatchesRef.current = 0;
    setBoardIdx(0);
    setCards(buildDeck(0));
    setFlippedUids([]);
    setMatchedPairIds([]);
    setIsChecking(false);
    setMoves(0);
    setCombo(0);
    setScore(0);
    setTotalMatches(0);
    setRewardInfo(null);
    setExplanationBanner(boards[0].subtitle);
    setGameState('PLAYING');
  };

  const handleCardClick = (card: MemoryCard) => {
    if (gameState !== 'PLAYING' || isChecking) return;
    if (matchedPairIds.includes(card.pairId) || flippedUids.includes(card.uid)) return;

    soundEngine.playFlip();
    const nextFlipped = [...flippedUids, card.uid];
    setFlippedUids(nextFlipped);

    if (nextFlipped.length < 2) return;

    setMoves((m) => m + 1);
    setIsChecking(true);

    const firstCard = cards.find((c) => c.uid === nextFlipped[0]);
    const secondCard = card;

    if (firstCard && firstCard.pairId === secondCard.pairId) {
      const nextCombo = combo + 1;
      const gained = 35 * Math.min(3, nextCombo);
      const nextTotalMatches = totalMatchesRef.current + 1;
      totalMatchesRef.current = nextTotalMatches;

      setTimeout(() => {
        soundEngine.playCorrect();
        const nextMatched = [...matchedPairIds, card.pairId];
        setMatchedPairIds(nextMatched);
        setFlippedUids([]);
        setIsChecking(false);
        setCombo(nextCombo);
        setScore((s) => s + gained);
        setTotalMatches(nextTotalMatches);
        setExplanationBanner(`جفت پیدا شد! ${card.explanation} (+${formatPersianDigits(gained)} امتیاز)`);

        if (nextMatched.length >= currentBoard.pairs.length) {
          if (boardIdx + 1 < boards.length) {
            setTimeout(() => {
              const nextIdx = boardIdx + 1;
              setBoardIdx(nextIdx);
              setCards(buildDeck(nextIdx));
              setMatchedPairIds([]);
              setFlippedUids([]);
              setExplanationBanner(`لوح بعدی باز شد: ${boards[nextIdx].subtitle}`);
            }, 900);
          } else {
            soundEngine.playVictory();
            setShowConfetti(true);
            setTimeout(() => setShowConfetti(false), 1800);
            const durationSeconds = Math.max(10, Math.round((Date.now() - startTimeRef.current) / 1000));
            onFinishGame({
              gameId: 'memory_match',
              correctHits: nextTotalMatches,
              totalRounds: totalPairsCount,
              won: true,
              durationSeconds,
              bookId: selectedPack?.bookId || currentBoard.bookId,
              topicId: selectedPack?.title || currentBoard.title,
            }).then((res) => {
              if (res) {
                setRewardInfo({ coins: res.coinsEarned, xp: res.scoreEarned });
              }
            });
            setTimeout(() => setGameState('VICTORY'), 850);
          }
        }
      }, 360);
    } else {
      setTimeout(() => {
        soundEngine.playWrong();
        setCombo(0);
        setFlippedUids([]);
        setIsChecking(false);
      }, 820);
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

        <div className="rounded-2xl bg-gradient-to-br from-[#134E4A] via-[#0F172A] to-[#1E293B] text-white p-6 sm:p-8 space-y-4">
          <div className="grid grid-cols-1 sm:grid-cols-12 gap-4 items-center">
            <div className="sm:col-span-8 flex items-center gap-3">
              <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-amber-400 text-stone-950 shrink-0">
                <Compass className="h-6 w-6" />
              </div>
              <div>
                <h2 className="text-2xl font-extrabold">جفت‌سازی جادویی و کشف گنج</h2>
                <p className="text-xs sm:text-sm text-slate-300 mt-0.5">
                  کارت‌های سه‌بعدی را برگردان و هر سؤال، کسر یا مفهوم علمی را به جواب خودش وصل کن!
                </p>
              </div>
            </div>
            <div className="sm:col-span-4 h-28 overflow-hidden rounded-xl border border-white/15 bg-slate-900">
              <img
                src={memoryCoverImg}
                alt="جفت‌سازی جادویی و کشف گنج"
                referrerPolicy="no-referrer"
                className="h-full w-full object-cover"
              />
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 pt-2 text-xs text-slate-200">
            <div className="rounded-xl bg-white/5 border border-white/10 p-3 space-y-1">
              <p className="font-extrabold text-amber-300">۱. کارت‌ها شبیه هم نیستند!</p>
              <p>مثلاً «۴ × ۸» را باید با «۳۲» یا «رسانای برق» را با «سیم مسی» جفت کنی.</p>
            </div>
            <div className="rounded-xl bg-white/5 border border-white/10 p-3 space-y-1">
              <p className="font-extrabold text-emerald-300">۲. حافظه و تمرکز</p>
              <p>جای کارت‌هایی که می‌بینی را به خاطر بسپار تا با حرکت کمتر گنج را باز کنی.</p>
            </div>
            <div className="rounded-xl bg-white/5 border border-white/10 p-3 space-y-1">
              <p className="font-extrabold text-cyan-300">۳. صندوق گنج ۲ لوح</p>
              <p>دو لوح ریاضی، فارسی، علوم و ایران‌شناسی با هم کامل می‌شود.</p>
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
              className="inline-flex items-center gap-2 rounded-xl bg-amber-400 hover:bg-amber-300 px-6 py-3 text-sm font-extrabold text-stone-950 cursor-pointer"
            >
              <Play className="h-4 w-4" />
              <span>{selectedPack ? `شروع با بسته «${selectedPack.title}»` : 'باز کردن لوح گنج'}</span>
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
        <div className="mx-auto flex h-16 w-16 items-center justify-center rounded-2xl bg-amber-100 text-amber-700 animate-float-slow">
          <Trophy className="h-8 w-8" />
        </div>
        <div className="space-y-1.5">
          <h2 className="text-2xl font-extrabold text-stone-900">
            آفرین کاوشگر! هر دو صندوق گنج دانش باز شد!
          </h2>
          <p className="text-sm text-stone-600 tabular-nums">
            امتیاز کل: {formatPersianDigits(score)} · تعداد کل حرکت‌ها: {formatPersianDigits(moves)}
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

  const boardProgressPct = Math.round((matchedPairIds.length / currentBoard.pairs.length) * 100);

  return (
    <div className="mx-auto max-w-4xl space-y-4">
      {/* Top HUD */}
      <div className="rounded-2xl border border-[#E5DAC5] bg-white px-4 py-3 flex flex-wrap items-center justify-between gap-3">
        <div className="flex flex-wrap items-center gap-4 text-xs sm:text-sm font-extrabold tabular-nums">
          <span className="text-stone-900">
            {currentBoard.title}
          </span>
          <span className="text-teal-800">
            جفت‌های کشف‌شده: {formatPersianDigits(matchedPairIds.length)} / {formatPersianDigits(currentBoard.pairs.length)}
          </span>
          <span className="inline-flex items-center gap-1 text-amber-700">
            <Zap className="h-4 w-4" />
            امتیاز: {formatPersianDigits(score)}
            {combo > 1 && <span className="text-emerald-700">(×{formatPersianDigits(Math.min(3, combo))})</span>}
          </span>
          <span className="text-stone-500">حرکت‌ها: {formatPersianDigits(moves)}</span>
        </div>

        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={startGame}
            className="inline-flex items-center gap-1 rounded-xl border border-stone-300 bg-white hover:bg-stone-50 px-3 py-1.5 text-xs font-bold text-stone-800 cursor-pointer"
          >
            <RotateCcw className="h-3.5 w-3.5" />
            <span>چینش جدید</span>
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

      {/* Treasure Chest Progress Bar with Animated Chest SVG */}
      <div className="rounded-2xl border border-[#E5DAC5] bg-[#134E4A] text-white px-5 py-3 flex items-center gap-4">
        <svg className="h-12 w-12 shrink-0" viewBox="0 0 64 64" aria-hidden="true">
          {/* Chest Glow when opening */}
          {boardProgressPct >= 50 && (
            <ellipse cx="32" cy="26" rx="22" ry="12" fill="#FDE047" fillOpacity="0.28" />
          )}
          {/* Chest Body */}
          <rect x="10" y="30" width="44" height="24" rx="4" fill="#92400E" stroke="#FBBF24" strokeWidth="2" />
          <rect x="28" y="34" width="8" height="10" rx="2" fill="#FDE047" />
          {/* Chest Lid - lifts smoothly as progress increases */}
          <g
            style={{
              transform: `translateY(${boardProgressPct >= 80 ? -7 : boardProgressPct >= 40 ? -3 : 0}px)`,
              transition: 'transform 300ms ease',
            }}
          >
            <path d="M10 30 Q10 14 32 14 Q54 14 54 30 Z" fill="#B45309" stroke="#FBBF24" strokeWidth="2" />
            <line x1="20" y1="16" x2="20" y2="30" stroke="#FDE047" strokeWidth="2" />
            <line x1="44" y1="16" x2="44" y2="30" stroke="#FDE047" strokeWidth="2" />
          </g>
        </svg>
        <div className="flex-1 space-y-2">
          <div className="flex items-center justify-between gap-2 text-xs sm:text-sm font-bold">
            <span>{currentBoard.subtitle}</span>
            <span className="tabular-nums text-amber-300">{formatPersianDigits(boardProgressPct)}٪ باز شده</span>
          </div>
          <div className="h-2.5 w-full overflow-hidden rounded-full bg-white/15">
            <div
              style={{ width: `${boardProgressPct}%` }}
              className="h-full rounded-full bg-amber-400 transition-all duration-300"
            />
          </div>
        </div>
      </div>

      {/* 3D Flip Card Grid */}
      <div className="rounded-3xl border border-[#E5DAC5] bg-gradient-to-br from-[#0F5132] via-[#134E4A] to-[#0F172A] p-4 sm:p-7">
        <div className="grid grid-cols-3 sm:grid-cols-4 gap-3 sm:gap-4">
          {cards.map((card) => {
            const isMatched = matchedPairIds.includes(card.pairId);
            const isFlipped = isMatched || flippedUids.includes(card.uid);

            return (
              <button
                key={card.uid}
                type="button"
                onClick={() => handleCardClick(card)}
                disabled={isMatched}
                className="card-3d-stage h-28 sm:h-32 w-full cursor-pointer focus-visible:outline-none"
              >
                <div className={`card-3d-inner relative h-full w-full ${isFlipped ? 'card-3d-flipped' : ''}`}>
                  {/* Front (Face Down Cover with Ornate Medallion) */}
                  <div className="card-3d-face absolute inset-0 rounded-2xl border-2 border-amber-400/75 bg-gradient-to-br from-[#1E293B] via-[#0F172A] to-[#134E4A] shadow-lg flex flex-col items-center justify-center gap-1 hover:border-amber-300">
                    <svg className="h-11 w-11 text-amber-300" viewBox="0 0 48 48" aria-hidden="true">
                      <polygon
                        points="24,4 30,16 44,18 33,27 36,41 24,34 12,41 15,27 4,18 18,16"
                        fill="#F59E0B"
                        fillOpacity="0.22"
                        stroke="#FBBF24"
                        strokeWidth="1.8"
                      />
                      <circle cx="24" cy="24" r="6" fill="#FBBF24" fillOpacity="0.4" stroke="#FDE68A" strokeWidth="1.5" />
                    </svg>
                    <span className="text-[11px] font-bold text-amber-200/85">گنج دانش</span>
                  </div>

                  {/* Back (Face Up Revealed Content) */}
                  <div
                    className={`card-3d-face card-3d-back absolute inset-0 rounded-2xl border-2 p-2.5 flex flex-col items-center justify-center text-center shadow-lg ${
                      isMatched
                        ? 'border-amber-400 bg-amber-50 text-stone-900'
                        : 'border-emerald-300 bg-white text-stone-900'
                    }`}
                  >
                    <span className="text-[10px] font-bold text-teal-700 mb-1">
                      {card.side === 'left' ? 'سرنخ' : 'پاسخ'}
                    </span>
                    <span className="text-xs sm:text-sm font-extrabold leading-snug">
                      {card.text}
                    </span>
                  </div>
                </div>
              </button>
            );
          })}
        </div>
      </div>

      {/* Live Teaching Explanation */}
      {explanationBanner && (
        <div className="rounded-xl border border-[#E5DAC5] bg-white px-4 py-2.5 text-xs sm:text-sm font-semibold text-stone-800 flex items-center gap-2">
          <Sparkles className="h-4 w-4 text-amber-600 shrink-0" />
          <span>{explanationBanner}</span>
        </div>
      )}
    </div>
  );
}
