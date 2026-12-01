import React, { useCallback, useState } from 'react';
import { StudentProfile } from '../../context/AuthContext';
import { GRADES, formatPersianDigits } from '../../shared/curriculum';
import { BadgeDefinition } from '../../shared/gamification';
import { apiFetch } from '../../lib/api';
import { soundEngine } from '../../lib/sound';
import { useToast } from '../../context/ToastContext';
import { CastleDefenseGame } from './arcade/CastleDefenseGame';
import { WordScienceHuntGame } from './arcade/WordScienceHuntGame';
import { BalanceScaleLabGame } from './arcade/BalanceScaleLabGame';
import { SpaceRocketMathGame } from './arcade/SpaceRocketMathGame';
import { MemoryTreasureMatchGame } from './arcade/MemoryTreasureMatchGame';
import { GardenSorterGame } from './arcade/GardenSorterGame';
import arcadeHeroImg from '../../assets/images/arcade_hero_showcase_1796087422147.jpg';
import castleImg from '../../assets/images/game_castle_defense_1795864309559.jpg';
import wordScienceImg from '../../assets/images/game_word_science_1795864309950.jpg';
import balanceImg from '../../assets/images/game_balance_lab_1795864310209.jpg';
import spaceRocketImg from '../../assets/images/game_space_rocket_1795864310759.jpg';
import memoryImg from '../../assets/images/game_memory_treasure_1795864310947.jpg';
import gardenImg from '../../assets/images/game_garden_sorter_1795864311846.jpg';
import {
  ARCADE_GAME_LABELS,
  ArcadeGameId,
  TeacherArcadePackRow,
  getArcadeSubjectTitle,
} from '../../shared/arcadePacks';
import {
  Coins,
  Compass,
  Flower2,
  Gamepad2,
  GraduationCap,
  Play,
  Rocket,
  Scale,
  Shield,
  Sparkles,
  Trophy,
} from 'lucide-react';

interface LearningGamesHubProps {
  student: StudentProfile;
  arcadePacks?: TeacherArcadePackRow[];
  isDemoMode: boolean;
  onStudentUpdate?: (student: StudentProfile) => void;
  onBadgesUnlocked?: (badges: BadgeDefinition[]) => void;
  onRefresh?: () => void;
}

type ActiveArcadeId = 'menu' | ArcadeGameId;
type ArcadeFilter = 'all' | 'math' | 'persian' | 'science';

interface GameCardMeta {
  id: ArcadeGameId;
  title: string;
  kicker: string;
  description: string;
  category: Exclude<ArcadeFilter, 'all'>;
  coverSrc: string;
  coverAlt: string;
  fallbackGradient: string;
  icon: React.ComponentType<{ className?: string }>;
  iconColor: string;
  ctaLabel: string;
}

const ARCADE_GAMES: GameCardMeta[] = [
  {
    id: 'castle_defense',
    title: 'دفاع از قلعه دانش',
    kicker: 'ریاضی و محاسبه سریع · ۳ موج اکشن',
    description:
      'گوی‌های ضرب، کسر و اعداد از آسمان فرود می‌آیند. قبل از رسیدن به دروازه قلعه با پرتو نور هدف‌های درست را بزن!',
    category: 'math',
    coverSrc: castleImg,
    coverAlt: 'تصویر قلعه دانش زیر آسمان پرستاره',
    fallbackGradient: 'from-[#0A192F] to-[#1E293B]',
    icon: Shield,
    iconColor: 'text-amber-500',
    ctaLabel: 'شروع دفاع از قلعه',
  },
  {
    id: 'space_rocket',
    title: 'موشک‌سواری سیاره‌های دانش',
    kicker: 'ریاضی، علوم و فضا · پرواز بین ستاره‌ها',
    description:
      'سفینه کاوشگر را بین ۳ مدار فضایی هدایت کن و از میان دروازه‌های نوری پاسخ درست با شتاب فضایی عبور کن!',
    category: 'science',
    coverSrc: spaceRocketImg,
    coverAlt: 'موشک فضایی در حال عبور از دروازه نوری میان سیاره‌ها',
    fallbackGradient: 'from-[#040B19] to-[#17153B]',
    icon: Rocket,
    iconColor: 'text-cyan-600',
    ctaLabel: 'پرتاب موشک دانش',
  },
  {
    id: 'memory_match',
    title: 'جفت‌سازی جادویی و کشف گنج',
    kicker: 'حافظه، منطق و درس‌ها · کارت سه‌بعدی',
    description:
      'کارت‌های سه‌بعدی را برگردان و هر سرنخ ریاضی، فارسی یا علوم را به جواب جفت خودش وصل کن تا صندوق گنج باز شود!',
    category: 'math',
    coverSrc: memoryImg,
    coverAlt: 'کارت‌های جادویی و صندوق گنج درخشان',
    fallbackGradient: 'from-[#134E4A] to-[#0F172A]',
    icon: Compass,
    iconColor: 'text-amber-600',
    ctaLabel: 'باز کردن لوح گنج',
  },
  {
    id: 'word_science_hunt',
    title: 'شکارچی واژه‌ها و علوم',
    kicker: 'فارسی و علوم تجربی · سرعت و یخ‌بندان',
    description:
      'کارت‌های املا، هم‌خانواده و پدیده‌های علمی روی تسمه حرکت می‌کنند. درست‌ها را بگیر و قدرت یخ‌بندان زمان را فعال کن!',
    category: 'persian',
    coverSrc: wordScienceImg,
    coverAlt: 'کارگاه علمی و کتابخانه با تسمه حرکت کارت‌ها',
    fallbackGradient: 'from-[#0F172A] to-[#172554]',
    icon: Sparkles,
    iconColor: 'text-emerald-700',
    ctaLabel: 'شروع شکار واژه',
  },
  {
    id: 'garden_sorter',
    title: 'باغبان هوشمند و گلخانه دانش',
    kicker: 'علوم، فارسی و طبیعت‌دوستی · باغچه زنده',
    description:
      'کارت‌ها را در سبد درست بگذار؛ با هر پاسخ درست، جوانه‌ها آبیاری می‌شوند، گل‌ها شکوفا می‌شوند و پروانه‌ها به پرواز درمی‌آیند!',
    category: 'science',
    coverSrc: gardenImg,
    coverAlt: 'گلخانه سرسبز با گل‌های رنگارنگ و پروانه‌ها',
    fallbackGradient: 'from-[#064E3B] to-[#115E59]',
    icon: Flower2,
    iconColor: 'text-emerald-600',
    ctaLabel: 'ورود به گلخانه',
  },
  {
    id: 'balance_lab',
    title: 'ترازوی تعادل و کسرها',
    kicker: 'آزمایشگاه کسر، عدد و درصد · معمایی',
    description:
      'وزنه‌ها و برش‌های رنگی را روی کفه ترازو بگذار، چرخش واقعی ترازو را ببین و با کشف معادل‌ها صندوق گنج را باز کن!',
    category: 'math',
    coverSrc: balanceImg,
    coverAlt: 'ترازوی طلایی آزمایشگاه با کریستال و وزنه‌های کسری',
    fallbackGradient: 'from-[#1E293B] to-[#0F172A]',
    icon: Scale,
    iconColor: 'text-sky-600',
    ctaLabel: 'شروع آزمایش تعادل',
  },
];

const GAME_COVERS: Record<ArcadeGameId, string> = {
  castle_defense: castleImg,
  space_rocket: spaceRocketImg,
  memory_match: memoryImg,
  word_science_hunt: wordScienceImg,
  garden_sorter: gardenImg,
  balance_lab: balanceImg,
};

export function LearningGamesHub({
  student,
  arcadePacks = [],
  isDemoMode,
  onStudentUpdate,
  onBadgesUnlocked,
  onRefresh,
}: LearningGamesHubProps) {
  const { showToast } = useToast();
  const [activeGame, setActiveGame] = useState<ActiveArcadeId>('menu');
  const [selectedPackId, setSelectedPackId] = useState<number | null>(null);
  const [practiceGradeId, setPracticeGradeId] = useState<number>(student.gradeId);
  const [filter, setFilter] = useState<ArcadeFilter>('all');
  const [brokenImages, setBrokenImages] = useState<Record<string, boolean>>({});

  const gradeInfo = GRADES.find((g) => g.id === practiceGradeId) || GRADES[0];
  const packsFor = (gid: ArcadeGameId) => arcadePacks.filter((p) => p.gameId === gid);

  const handleFinishGame = useCallback(
    async (payload: {
      gameId: ArcadeGameId;
      correctHits: number;
      totalRounds: number;
      won: boolean;
      durationSeconds: number;
      bookId: string;
      topicId: string;
    }) => {
      if (isDemoMode) {
        const coinsEarned = Math.min(60, Math.max(5, payload.correctHits * 4 + (payload.won ? 15 : 0)));
        const scoreEarned = Math.min(120, Math.max(10, payload.correctHits * 8 + (payload.won ? 25 : 0)));
        onStudentUpdate?.({
          ...student,
          coins: student.coins + coinsEarned,
          xp: student.xp + scoreEarned,
        });
        showToast(
          `عالی بازی کردی! +${formatPersianDigits(coinsEarned)} سکه و +${formatPersianDigits(scoreEarned)} XP گرفتی!`,
          'success'
        );
        return { coinsEarned, scoreEarned };
      }

      try {
        const res = await apiFetch<{
          coinsEarned: number;
          scoreEarned: number;
          student: StudentProfile;
          newlyUnlockedBadges?: BadgeDefinition[];
        }>(`/api/students/${student.id}/arcade-reward`, {
          method: 'POST',
          body: JSON.stringify(payload),
        });
        onStudentUpdate?.(res.student);
        if (res.newlyUnlockedBadges?.length) {
          onBadgesUnlocked?.(res.newlyUnlockedBadges);
        }
        onRefresh?.();
        showToast(
          `آفرین قهرمان! +${formatPersianDigits(res.coinsEarned)} سکه و +${formatPersianDigits(res.scoreEarned)} XP در کارنامه ثبت شد!`,
          'success'
        );
        return { coinsEarned: res.coinsEarned, scoreEarned: res.scoreEarned };
      } catch (err) {
        showToast(err instanceof Error ? err.message : 'ثبت امتیاز بازی انجام نشد.', 'error');
      }
    },
    [isDemoMode, onBadgesUnlocked, onRefresh, onStudentUpdate, showToast, student]
  );

  if (activeGame === 'castle_defense') {
    return (
      <CastleDefenseGame
        gradeId={practiceGradeId}
        customPacks={packsFor('castle_defense')}
        initialPackId={selectedPackId}
        onFinishGame={handleFinishGame}
        onBackToArcade={() => {
          setSelectedPackId(null);
          setActiveGame('menu');
        }}
      />
    );
  }

  if (activeGame === 'word_science_hunt') {
    return (
      <WordScienceHuntGame
        gradeId={practiceGradeId}
        customPacks={packsFor('word_science_hunt')}
        initialPackId={selectedPackId}
        onFinishGame={handleFinishGame}
        onBackToArcade={() => {
          setSelectedPackId(null);
          setActiveGame('menu');
        }}
      />
    );
  }

  if (activeGame === 'balance_lab') {
    return (
      <BalanceScaleLabGame
        gradeId={practiceGradeId}
        customPacks={packsFor('balance_lab')}
        initialPackId={selectedPackId}
        onFinishGame={handleFinishGame}
        onBackToArcade={() => {
          setSelectedPackId(null);
          setActiveGame('menu');
        }}
      />
    );
  }

  if (activeGame === 'space_rocket') {
    return (
      <SpaceRocketMathGame
        gradeId={practiceGradeId}
        customPacks={packsFor('space_rocket')}
        initialPackId={selectedPackId}
        onFinishGame={handleFinishGame}
        onBackToArcade={() => {
          setSelectedPackId(null);
          setActiveGame('menu');
        }}
      />
    );
  }

  if (activeGame === 'memory_match') {
    return (
      <MemoryTreasureMatchGame
        gradeId={practiceGradeId}
        customPacks={packsFor('memory_match')}
        initialPackId={selectedPackId}
        onFinishGame={handleFinishGame}
        onBackToArcade={() => {
          setSelectedPackId(null);
          setActiveGame('menu');
        }}
      />
    );
  }

  if (activeGame === 'garden_sorter') {
    return (
      <GardenSorterGame
        gradeId={practiceGradeId}
        customPacks={packsFor('garden_sorter')}
        initialPackId={selectedPackId}
        onFinishGame={handleFinishGame}
        onBackToArcade={() => {
          setSelectedPackId(null);
          setActiveGame('menu');
        }}
      />
    );
  }

  const visibleGames =
    filter === 'all' ? ARCADE_GAMES : ARCADE_GAMES.filter((g) => g.category === filter);

  return (
    <div className="space-y-7">
      {/* Immersive Atmospheric Hero Showcase */}
      <section className="relative overflow-hidden rounded-3xl border border-[#1E3A3A] bg-gradient-to-br from-[#071318] via-[#0E292B] to-[#134E4A] text-white">
        <div className="relative grid grid-cols-1 lg:grid-cols-12 items-center">
          <div className="relative z-10 lg:col-span-7 p-6 sm:p-9 space-y-5">
            <div className="flex items-center gap-2 text-xs font-extrabold text-amber-300">
              <Gamepad2 className="h-4 w-4 shrink-0" />
              <span>تالار بازی‌های هوشمند · ۶ بازی تعاملی برای {gradeInfo.title}</span>
            </div>

            <div className="space-y-2.5">
              <h2 className="text-2xl sm:text-4xl font-extrabold leading-tight text-white">
                بازی کن، کشف کن و پاداش بگیر!
              </h2>
              <p className="text-xs sm:text-sm text-teal-100/90 max-w-xl leading-relaxed">
                اینجا هر درس تبدیل به ماجراجویی می‌شود: موشک‌سواری بین سیاره‌ها، دفاع از قلعه، باغبان گلخانه، شکار واژه، جفت‌سازی گنج و آزمایشگاه ترازو.
              </p>
            </div>

            <div className="flex flex-wrap items-center gap-3 pt-1">
              <button
                type="button"
                onClick={() => {
                  soundEngine.playClick();
                  if (arcadePacks.length > 0) {
                    setSelectedPackId(arcadePacks[0].id);
                    setActiveGame(arcadePacks[0].gameId);
                  } else {
                    setSelectedPackId(null);
                    setActiveGame('space_rocket');
                  }
                }}
                className="inline-flex items-center gap-2 rounded-xl bg-amber-400 hover:bg-amber-300 px-5 py-2.5 text-sm font-extrabold text-stone-950 cursor-pointer whitespace-nowrap shrink-0"
              >
                <Play className="h-4 w-4" />
                <span>
                  {arcadePacks.length > 0 ? `اجرای بازی کلاس: ${arcadePacks[0].title}` : 'شروع فوری موشک دانش'}
                </span>
              </button>

              <div className="flex items-center gap-4 rounded-xl border border-white/15 bg-white/10 px-4 py-2 text-xs font-extrabold tabular-nums">
                <span className="inline-flex items-center gap-1.5 text-amber-300">
                  <Coins className="h-4 w-4" />
                  <span>{formatPersianDigits(student.coins)} سکه</span>
                </span>
                <span className="text-white/25">|</span>
                <span className="inline-flex items-center gap-1.5 text-emerald-300">
                  <Trophy className="h-4 w-4" />
                  <span>{formatPersianDigits(student.xp)} XP</span>
                </span>
              </div>
            </div>
          </div>

          <div className="relative lg:col-span-5 h-56 sm:h-72 lg:h-full min-h-[260px] overflow-hidden bg-gradient-to-br from-[#0B2239] to-[#134E4A]">
            {!brokenImages.hero ? (
              <img
                src={arcadeHeroImg}
                alt="جزیره ماجراجویی بازی‌های آموزشی"
                referrerPolicy="no-referrer"
                onError={() => setBrokenImages((prev) => ({ ...prev, hero: true }))}
                className="h-full w-full object-cover"
              />
            ) : (
              <div className="flex h-full w-full items-center justify-center text-teal-200/80">
                <Gamepad2 className="h-14 w-14" />
              </div>
            )}
            <div className="pointer-events-none absolute inset-0 bg-gradient-to-t lg:bg-gradient-to-l from-[#071318] via-[#071318]/45 to-transparent" />
          </div>
        </div>
      </section>

      {/* Interactive Filter Tabs + Grade Level Switcher */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="inline-flex flex-wrap items-center gap-1 rounded-xl bg-[#EFE6D5]/75 p-1">
          {[
            { id: 'all' as ArcadeFilter, label: 'همه بازی‌ها (۶)' },
            { id: 'math' as ArcadeFilter, label: 'ریاضی و منطق' },
            { id: 'science' as ArcadeFilter, label: 'علوم، فضا و زندگی' },
            { id: 'persian' as ArcadeFilter, label: 'فارسی و واژه' },
          ].map((tab) => (
            <button
              key={tab.id}
              type="button"
              onClick={() => {
                soundEngine.playClick();
                setFilter(tab.id);
              }}
              className={`rounded-lg px-3.5 py-2 text-xs font-extrabold transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                filter === tab.id
                  ? 'bg-white text-stone-900 shadow-xs'
                  : 'text-stone-600 hover:text-stone-900'
              }`}
            >
              {tab.label}
            </button>
          ))}
        </div>

        <div className="flex flex-wrap items-center gap-1.5 rounded-xl border border-[#E5DAC5] bg-white px-2.5 py-1.5">
          <span className="text-[11px] font-bold text-stone-500 px-1">سطح بازی‌ها:</span>
          {GRADES.map((g) => (
            <button
              key={g.id}
              type="button"
              onClick={() => {
                soundEngine.playClick();
                setPracticeGradeId(g.id);
              }}
              className={`rounded-lg px-2.5 py-1 text-xs font-extrabold transition-colors cursor-pointer whitespace-nowrap ${
                practiceGradeId === g.id
                  ? 'bg-teal-700 text-white'
                  : 'text-stone-600 hover:bg-[#F7F1E5]'
              }`}
            >
              {g.shortTitle}
            </button>
          ))}
        </div>
      </div>

      {/* Teacher-Designed Classroom-Exclusive Game Packs */}
      {arcadePacks.length > 0 && (
        <section className="rounded-3xl border border-amber-300 bg-[#FFFDF7] p-5 sm:p-6 space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="flex items-center gap-2">
              <GraduationCap className="h-5 w-5 text-amber-700 shrink-0" />
              <h3 className="text-base sm:text-lg font-extrabold text-stone-900">
                بازی‌های اختصاصی کلاس شما ({formatPersianDigits(arcadePacks.length)})
              </h3>
            </div>
            <span className="text-xs text-stone-500">
              طراحی‌شده توسط معلم شما منحصراً برای دانش‌آموزان این کلاس
            </span>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
            {arcadePacks.map((pack) => {
              const gameMeta = ARCADE_GAME_LABELS[pack.gameId];
              const coverThumb = GAME_COVERS[pack.gameId];
              return (
                <div
                  key={pack.id}
                  className="rounded-2xl border border-[#E5DAC5] bg-white overflow-hidden flex flex-col justify-between transition-transform duration-200 hover:-translate-y-0.5"
                >
                  <div className="flex items-stretch gap-3 p-4">
                    <div className="relative h-20 w-20 rounded-xl overflow-hidden bg-slate-900 shrink-0">
                      {!brokenImages[`pack_${pack.id}`] ? (
                        <img
                          src={coverThumb}
                          alt={gameMeta?.title || 'تصویر بازی'}
                          referrerPolicy="no-referrer"
                          onError={() =>
                            setBrokenImages((prev) => ({ ...prev, [`pack_${pack.id}`]: true }))
                          }
                          className="h-full w-full object-cover"
                        />
                      ) : (
                        <div className="flex h-full w-full items-center justify-center text-amber-300">
                          <Gamepad2 className="h-6 w-6" />
                        </div>
                      )}
                    </div>
                    <div className="space-y-1 min-w-0 flex-1">
                      <p className="text-[11px] font-extrabold text-teal-800 truncate tabular-nums">
                        {gameMeta?.title} · {getArcadeSubjectTitle(pack.bookId)} · پایه{' '}
                        {formatPersianDigits(pack.gradeId)}
                      </p>
                      <h4 className="text-sm font-extrabold text-stone-900 line-clamp-2">
                        {pack.title}
                      </h4>
                      <p className="text-[11px] text-stone-500 truncate">
                        معلم: {pack.teacherName || 'معلم کلاس'}
                        {pack.classroomName ? ` · کلاس ${pack.classroomName}` : ''}
                      </p>
                    </div>
                  </div>
                  <div className="px-4 pb-4">
                    <button
                      type="button"
                      onClick={() => {
                        soundEngine.playClick();
                        setSelectedPackId(pack.id);
                        setActiveGame(pack.gameId);
                      }}
                      className="w-full inline-flex items-center justify-center gap-1.5 rounded-xl bg-amber-500 hover:bg-amber-400 py-2.5 px-3 text-xs font-extrabold text-stone-950 cursor-pointer"
                    >
                      <Play className="h-3.5 w-3.5" />
                      <span>شروع مرحله اختصاصی معلم</span>
                    </button>
                  </div>
                </div>
              );
            })}
          </div>
        </section>
      )}

      {/* 6 Interactive Playable Games */}
      <section className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-6">
        {visibleGames.map((game) => {
          const Icon = game.icon;
          const isImgBroken = Boolean(brokenImages[game.id]);
          const customCount = packsFor(game.id).length;

          return (
            <article
              key={game.id}
              className="group rounded-3xl border border-[#E5DAC5] bg-white overflow-hidden flex flex-col justify-between transition-all duration-200 hover:-translate-y-1 hover:border-teal-700/40"
            >
              <div>
                <div
                  className={`relative aspect-[4/3] w-full overflow-hidden bg-gradient-to-br ${game.fallbackGradient}`}
                >
                  {!isImgBroken ? (
                    <img
                      src={game.coverSrc}
                      alt={game.coverAlt}
                      referrerPolicy="no-referrer"
                      onError={() =>
                        setBrokenImages((prev) => ({ ...prev, [game.id]: true }))
                      }
                      className="h-full w-full object-cover transition-transform duration-500 group-hover:scale-105"
                    />
                  ) : (
                    <div className="flex h-full w-full flex-col items-center justify-center gap-2 text-white p-6">
                      <Icon className="h-10 w-10 opacity-90" />
                      <span className="text-sm font-extrabold">{game.title}</span>
                    </div>
                  )}
                  <div className="pointer-events-none absolute inset-x-0 bottom-0 h-24 bg-gradient-to-t from-slate-950/85 via-slate-950/35 to-transparent" />
                  <div className="absolute bottom-3 inset-x-4 flex items-end justify-between gap-2 text-white">
                    <span className="text-xs font-bold text-amber-200 truncate">
                      {gradeInfo.title}
                      {customCount > 0 ? ` · ${formatPersianDigits(customCount)} بسته معلم` : ''}
                    </span>
                    <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-white/15 backdrop-blur-xs border border-white/20 shrink-0">
                      <Icon className="h-4.5 w-4.5 text-amber-300" />
                    </span>
                  </div>
                </div>

                <div className="p-6 space-y-2">
                  <p className="text-xs font-bold text-teal-800">{game.kicker}</p>
                  <h3 className="text-xl font-extrabold text-stone-900">{game.title}</h3>
                  <p className="text-xs sm:text-sm text-stone-600 leading-relaxed">
                    {game.description}
                  </p>
                </div>
              </div>

              <div className="px-6 pb-6 pt-2">
                <button
                  type="button"
                  onClick={() => {
                    soundEngine.playClick();
                    setSelectedPackId(null);
                    setActiveGame(game.id);
                  }}
                  className="w-full inline-flex items-center justify-center gap-2 rounded-xl bg-teal-700 hover:bg-teal-800 py-3 px-4 text-sm font-extrabold text-white cursor-pointer"
                >
                  <Play className="h-4 w-4" />
                  <span>{game.ctaLabel}</span>
                </button>
              </div>
            </article>
          );
        })}
      </section>
    </div>
  );
}
