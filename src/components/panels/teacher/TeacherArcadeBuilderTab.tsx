import React, { useMemo, useState } from 'react';
import {
  ALLOWED_ARCADE_GAME_IDS,
  ARCADE_GAME_LABELS,
  ARCADE_SUBJECT_OPTIONS,
  ArcadeBookId,
  ArcadeGameId,
  ArcadePackConfig,
  BalanceLabPackConfig,
  CastleDefensePackConfig,
  GardenSorterPackConfig,
  MemoryMatchPackConfig,
  SpaceRocketPackConfig,
  TeacherArcadePackRow,
  WordSciencePackConfig,
  getArcadeSubjectTitle,
  validateAndNormalizeArcadePackConfig,
} from '../../../shared/arcadePacks';
import { GRADES, formatPersianDigits } from '../../../shared/curriculum';
import { apiFetch } from '../../../lib/api';
import { soundEngine } from '../../../lib/sound';
import { useToast } from '../../../context/ToastContext';
import { TeacherClassroomRow } from './types';
import {
  Bot,
  CheckSquare,
  Compass,
  Flower2,
  Gamepad2,
  Loader2,
  Pencil,
  Plus,
  Power,
  Rocket,
  Scale,
  Shield,
  Sparkles,
  Square,
  Trash2,
  Users,
  Wand2,
} from 'lucide-react';

interface TeacherArcadeBuilderTabProps {
  classrooms: TeacherClassroomRow[];
  arcadePacks: TeacherArcadePackRow[];
  onRefresh: () => void;
}

const GAME_ICONS: Record<ArcadeGameId, React.ComponentType<{ className?: string }>> = {
  castle_defense: Shield,
  word_science_hunt: Sparkles,
  space_rocket: Rocket,
  memory_match: Compass,
  garden_sorter: Flower2,
  balance_lab: Scale,
};

interface BalanceTokenDraft {
  label: string;
  valueInput: string;
}

function parseNumericOrFraction(raw: string): number {
  const cleaned = raw
    .trim()
    .replace(/[۰-۹]/g, (d) => String('۰۱۲۳۴۵۶۷۸۹'.indexOf(d)))
    .replace(/[٠-٩]/g, (d) => String('٠١٢٣٤٥٦٧٨٩'.indexOf(d)))
    .replace(/٫/g, '.')
    .replace(/،/g, '.');

  if (!cleaned) return NaN;
  if (cleaned.includes('/')) {
    const parts = cleaned.split('/');
    if (parts.length !== 2) return NaN;
    const num = Number(parts[0].trim());
    const den = Number(parts[1].trim());
    if (!Number.isFinite(num) || !Number.isFinite(den) || den === 0) return NaN;
    return num / den;
  }
  const n = Number(cleaned);
  return Number.isFinite(n) ? n : NaN;
}

function buildStarterTemplate(gameId: ArcadeGameId): {
  title: string;
  bookId: ArcadeBookId;
  castle: CastleDefensePackConfig;
  word: WordSciencePackConfig;
  rocket: SpaceRocketPackConfig;
  memory: MemoryMatchPackConfig;
  garden: GardenSorterPackConfig;
  balanceMeta: {
    title: string;
    targetLabel: string;
    targetValueInput: string;
    hint: string;
    explanation: string;
    tokens: BalanceTokenDraft[];
  };
} {
  return {
    title:
      gameId === 'castle_defense'
        ? 'تمرین جدول ضرب ۲۴ در قلعه'
        : gameId === 'word_science_hunt'
          ? 'املا و هم‌خانواده‌های درس فارسی'
          : gameId === 'space_rocket'
            ? 'سفر فضایی به سیاره علوم و ریاضی'
            : gameId === 'memory_match'
              ? 'جفت‌سازی کسرهای مساوی'
              : gameId === 'garden_sorter'
                ? 'دسته‌بندی جانوران مهره‌دار و بی‌مهره'
                : 'آزمایش کسر معادل سه‌چهارم',
    bookId:
      gameId === 'word_science_hunt'
        ? 'persian'
        : gameId === 'garden_sorter'
          ? 'science'
          : 'math',
    castle: {
      rulePrompt: 'گوی‌هایی را بزن که حاصل ضرب آن‌ها برابر ۲۴ است!',
      learningTip: 'عدد ۲۴ از ۳ × ۸، ۴ × ۶ و ۲ × ۱۲ به دست می‌آید.',
      targets: [
        { label: '۴ × ۶', isTarget: true },
        { label: '۳ × ۸', isTarget: true },
        { label: '۲ × ۱۲', isTarget: true },
        { label: '۵ × ۵', isTarget: false },
        { label: '۷ × ۳', isTarget: false },
      ],
    },
    word: {
      categoryLabel: 'املای واژه‌های مهم درس',
      prompt: 'فقط واژه‌هایی را شکار کن که املای کاملاً درست دارند!',
      learningNote: 'کلمه‌های «خورشید»، «پنجره» و «مهربانی» را با املای صحیح به خاطر بسپار.',
      items: [
        { label: 'خورشید', isCorrect: true },
        { label: 'مهربانی', isCorrect: true },
        { label: 'پنجره', isCorrect: true },
        { label: 'خورشد', isCorrect: false },
        { label: 'مهربونی', isCorrect: false },
      ],
    },
    rocket: {
      planetName: 'سیاره دانایی',
      gates: [
        {
          prompt: 'محیط مربعی به ضلع ۵ سانتی‌متر چند سانتی‌متر است؟',
          options: ['۱۵', '۲۰', '۲۵'],
          correctLane: 1,
          explanation: 'محیط مربع برابر ۴ × ضلع است، یعنی ۴ × ۵ = ۲۰.',
        },
        {
          prompt: 'گیاهان برای غذاسازی به چه نوری نیاز دارند؟',
          options: ['نور خورشید', 'نور ماه', 'تاریکی'],
          correctLane: 0,
          explanation: 'گیاهان سبز با کمک نور خورشید، آب و هوا غذاسازی می‌کنند.',
        },
        {
          prompt: 'حاصل ۶ × ۷ کدام است؟',
          options: ['۳۶', '۴۸', '۴۲'],
          correctLane: 2,
          explanation: '۶ × ۷ برابر ۴۲ است.',
        },
      ],
    },
    memory: {
      subtitle: 'هر کارت را به جواب یا معادل درستش وصل کن!',
      pairs: [
        { left: '۲/۴', right: '۱/۲', explanation: '۲ نصف ۴ است؛ پس ۲/۴ مساوی ۱/۲ است.' },
        { left: '۶ × ۸', right: '۴۸', explanation: '۶ ضربدر ۸ برابر ۴۸ است.' },
        { left: '۱ ساعت', right: '۶۰ دقیقه', explanation: 'هر ساعت ۶۰ دقیقه دارد.' },
        { left: 'متضاد سپید', right: 'سیاه', explanation: 'سپید و سیاه متضاد هم هستند.' },
      ],
    },
    garden: {
      prompt: 'هر جانور را در سبد گروه درست خودش قرار بده!',
      leftBasketLabel: 'مهره‌داران',
      leftBasketHint: 'ستون فقرات دارند',
      rightBasketLabel: 'بی‌مهره‌ها',
      rightBasketHint: 'ستون فقرات ندارند',
      items: [
        { label: 'کبوتر', basket: 'left', reason: 'پرندگان جزو مهره‌داران هستند.' },
        { label: 'پروانه', basket: 'right', reason: 'حشرات ستون فقرات ندارند و بی‌مهره‌اند.' },
        { label: 'ماهی قزل‌آلا', basket: 'left', reason: 'ماهی‌ها اسکلت و ستون فقرات دارند.' },
        { label: 'کرم خاکی', basket: 'right', reason: 'کرم خاکی جزو جانوران بی‌مهره است.' },
      ],
    },
    balanceMeta: {
      title: 'ساخت کسر ۳/۴ روی ترازو',
      targetLabel: '۳/۴',
      targetValueInput: '3/4',
      hint: 'چند تا یک‌چهارم با هم سه چهارم می‌شوند؟',
      explanation: '۱/۲ + ۱/۴ یا سه تا ۱/۴ برابر ۳/۴ می‌شود!',
      tokens: [
        { label: '۱/۲', valueInput: '1/2' },
        { label: '۱/۴', valueInput: '1/4' },
        { label: '۱/۴', valueInput: '1/4' },
        { label: '۱/۳', valueInput: '1/3' },
      ],
    },
  };
}

export function TeacherArcadeBuilderTab({
  classrooms,
  arcadePacks,
  onRefresh,
}: TeacherArcadeBuilderTabProps) {
  const { showToast } = useToast();

  const initialTpl = useMemo(() => buildStarterTemplate('castle_defense'), []);

  const [editingId, setEditingId] = useState<number | null>(null);
  const [gameId, setGameId] = useState<ArcadeGameId>('castle_defense');
  const [title, setTitle] = useState(initialTpl.title);
  const [selectedClassroomIds, setSelectedClassroomIds] = useState<number[]>(() =>
    classrooms[0] ? [classrooms[0].id] : []
  );
  const [editingClassroomId, setEditingClassroomId] = useState<number | ''>(
    classrooms[0]?.id ?? ''
  );
  const [gradeId, setGradeId] = useState<number>(classrooms[0]?.gradeId ?? 4);
  const [bookId, setBookId] = useState<ArcadeBookId>('math');

  // AI Lesson-Text-to-Game Studio State
  const [lessonText, setLessonText] = useState('');
  const [customSubject, setCustomSubject] = useState('');
  const [aiGameChoice, setAiGameChoice] = useState<'auto' | ArcadeGameId>('auto');
  const [aiGenerating, setAiGenerating] = useState(false);
  const [aiGeneratedNote, setAiGeneratedNote] = useState<string | null>(null);

  // Game-specific states
  const [castleConfig, setCastleConfig] = useState<CastleDefensePackConfig>(initialTpl.castle);
  const [wordConfig, setWordConfig] = useState<WordSciencePackConfig>(initialTpl.word);
  const [rocketConfig, setRocketConfig] = useState<SpaceRocketPackConfig>(initialTpl.rocket);
  const [memoryConfig, setMemoryConfig] = useState<MemoryMatchPackConfig>(initialTpl.memory);
  const [gardenConfig, setGardenConfig] = useState<GardenSorterPackConfig>(initialTpl.garden);
  const [balanceDraft, setBalanceDraft] = useState(initialTpl.balanceMeta);

  const [saving, setSaving] = useState(false);
  const [busyPackId, setBusyPackId] = useState<number | null>(null);
  const [filterGame, setFilterGame] = useState<ArcadeGameId | 'all'>('all');

  const applyConfigToBuilder = (targetGame: ArcadeGameId, cfg: ArcadePackConfig) => {
    if (targetGame === 'castle_defense') {
      setCastleConfig(cfg as CastleDefensePackConfig);
    } else if (targetGame === 'word_science_hunt') {
      setWordConfig(cfg as WordSciencePackConfig);
    } else if (targetGame === 'space_rocket') {
      setRocketConfig(cfg as SpaceRocketPackConfig);
    } else if (targetGame === 'memory_match') {
      setMemoryConfig(cfg as MemoryMatchPackConfig);
    } else if (targetGame === 'garden_sorter') {
      setGardenConfig(cfg as GardenSorterPackConfig);
    } else if (targetGame === 'balance_lab') {
      const b = cfg as BalanceLabPackConfig;
      setBalanceDraft({
        title: b.title,
        targetLabel: b.targetLabel,
        targetValueInput: String(b.targetValue),
        hint: b.hint,
        explanation: b.explanation,
        tokens: b.tokens.map((t) => ({
          label: t.label,
          valueInput: String(t.value),
        })),
      });
    }
  };

  const applyTemplateForGame = (nextGame: ArcadeGameId, overwriteTitle = true) => {
    const tpl = buildStarterTemplate(nextGame);
    if (overwriteTitle) {
      setTitle(tpl.title);
      setBookId(tpl.bookId);
    }
    setCastleConfig(tpl.castle);
    setWordConfig(tpl.word);
    setRocketConfig(tpl.rocket);
    setMemoryConfig(tpl.memory);
    setGardenConfig(tpl.garden);
    setBalanceDraft(tpl.balanceMeta);
  };

  const handleSelectGameType = (nextGame: ArcadeGameId) => {
    soundEngine.playClick();
    setGameId(nextGame);
    if (!editingId) {
      applyTemplateForGame(nextGame, true);
    }
  };

  const resetToNew = () => {
    setEditingId(null);
    setAiGeneratedNote(null);
    setEditingClassroomId(classrooms[0]?.id ?? '');
    if (classrooms[0]) {
      setSelectedClassroomIds([classrooms[0].id]);
    }
    applyTemplateForGame(gameId, true);
  };

  const toggleTargetClassroom = (cid: number) => {
    soundEngine.playClick();
    setSelectedClassroomIds((prev) => {
      const exists = prev.includes(cid);
      const next = exists ? prev.filter((id) => id !== cid) : [...prev, cid];
      if (!exists && prev.length === 0) {
        const cls = classrooms.find((c) => c.id === cid);
        if (cls) setGradeId(cls.gradeId);
      }
      return next;
    });
  };

  const handleGenerateFromLesson = async () => {
    if (lessonText.trim().length < 15) {
      showToast('متن درس را کمی کامل‌تر بنویسید یا جای‌گذاری کنید (حداقل ۱۵ کاراکتر).', 'error');
      return;
    }

    setAiGenerating(true);
    setAiGeneratedNote(null);
    try {
      const res = await apiFetch<{
        gameId: ArcadeGameId;
        title: string;
        config: ArcadePackConfig;
      }>('/api/teacher/ai-generate-arcade-pack', {
        method: 'POST',
        body: JSON.stringify({
          gradeId,
          bookId,
          customSubject: customSubject.trim(),
          gameId: aiGameChoice,
          lessonText: lessonText.trim(),
        }),
      });

      soundEngine.playVictory();
      setEditingId(null);
      setGameId(res.gameId);
      setTitle(res.title);
      applyConfigToBuilder(res.gameId, res.config);
      setAiGeneratedNote(
        `هوش مصنوعی بازی «${ARCADE_GAME_LABELS[res.gameId].title}» را بر اساس متن درس شما طراحی کرد! جزئیات را پایین بررسی کنید و کلاس‌های هدف را انتخاب نمایید.`
      );
      showToast('بازی هوشمند از روی متن درس ساخته شد! می‌توانید بررسی و ارسال کنید.', 'success');
    } catch (err) {
      soundEngine.playWrong();
      showToast(
        err instanceof Error ? err.message : 'طراحی بازی از روی متن درس با خطا مواجه شد.',
        'error'
      );
    } finally {
      setAiGenerating(false);
    }
  };

  const startEditingPack = (pack: TeacherArcadePackRow) => {
    soundEngine.playClick();
    setEditingId(pack.id);
    setAiGeneratedNote(null);
    setGameId(pack.gameId);
    setTitle(pack.title);
    setEditingClassroomId(pack.classroomId ?? classrooms[0]?.id ?? '');
    setGradeId(pack.gradeId);
    setBookId((pack.bookId as ArcadeBookId) || 'general');
    applyConfigToBuilder(pack.gameId, pack.config);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const buildCurrentRawConfig = (): ArcadePackConfig | null => {
    if (gameId === 'castle_defense') return castleConfig;
    if (gameId === 'word_science_hunt') return wordConfig;
    if (gameId === 'space_rocket') return rocketConfig;
    if (gameId === 'memory_match') return memoryConfig;
    if (gameId === 'garden_sorter') return gardenConfig;

    const targetValue = parseNumericOrFraction(balanceDraft.targetValueInput);
    const tokens = balanceDraft.tokens.map((t) => ({
      label: t.label,
      value: parseNumericOrFraction(t.valueInput),
    }));

    return {
      title: balanceDraft.title,
      targetLabel: balanceDraft.targetLabel,
      targetValue,
      hint: balanceDraft.hint,
      explanation: balanceDraft.explanation,
      tokens,
    };
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (classrooms.length === 0) {
      showToast('ابتدا در تب «کلاس‌ها» یک کلاس بسازید تا بازی را فقط برای دانش‌آموزان همان کلاس ارسال کنید.', 'error');
      return;
    }

    if (editingId) {
      if (editingClassroomId === '') {
        showToast('لطفاً کلاس دریافت‌کننده این بازی را انتخاب کنید.', 'error');
        return;
      }
    } else if (selectedClassroomIds.length === 0) {
      showToast('حداقل یک کلاس مشخص را برای ارسال بازی انتخاب کنید.', 'error');
      return;
    }

    if (!title.trim()) {
      showToast('عنوان مرحله طراحی‌شده را وارد کنید.', 'error');
      return;
    }

    const rawConfig = buildCurrentRawConfig();
    const check = validateAndNormalizeArcadePackConfig(gameId, rawConfig);
    if (!check.ok) {
      showToast(check.error, 'error');
      return;
    }

    setSaving(true);
    try {
      if (editingId) {
        await apiFetch(`/api/teacher/arcade-packs/${editingId}`, {
          method: 'PATCH',
          body: JSON.stringify({
            title: title.trim(),
            gameId,
            gradeId,
            bookId,
            classroomId: Number(editingClassroomId),
            config: check.config,
          }),
        });
        soundEngine.playVictory();
        showToast('محتوای بازی با موفقیت به‌روزرسانی شد!', 'success');
        setEditingId(null);
      } else {
        await apiFetch('/api/teacher/arcade-packs', {
          method: 'POST',
          body: JSON.stringify({
            title: title.trim(),
            gameId,
            gradeId,
            bookId,
            classroomIds: selectedClassroomIds,
            config: check.config,
          }),
        });
        soundEngine.playVictory();
        showToast(
          `بسته بازی ساخته شد و فقط برای ${formatPersianDigits(selectedClassroomIds.length)} کلاس انتخاب‌شده فعال گردید!`,
          'success'
        );
      }
      onRefresh();
    } catch (err) {
      soundEngine.playWrong();
      showToast(err instanceof Error ? err.message : 'خطا در ذخیره محتوای بازی', 'error');
    } finally {
      setSaving(false);
    }
  };

  const handleToggleActive = async (pack: TeacherArcadePackRow) => {
    setBusyPackId(pack.id);
    try {
      await apiFetch(`/api/teacher/arcade-packs/${pack.id}`, {
        method: 'PATCH',
        body: JSON.stringify({ isActive: !pack.isActive }),
      });
      soundEngine.playClick();
      showToast(pack.isActive ? 'بسته در بازی مخفی شد.' : 'بسته برای دانش‌آموزان فعال شد.', 'success');
      onRefresh();
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'خطا در تغییر وضعیت بسته', 'error');
    } finally {
      setBusyPackId(null);
    }
  };

  const handleDeletePack = async (pack: TeacherArcadePackRow) => {
    setBusyPackId(pack.id);
    try {
      await apiFetch(`/api/teacher/arcade-packs/${pack.id}`, {
        method: 'DELETE',
      });
      soundEngine.playClick();
      if (editingId === pack.id) {
        setEditingId(null);
      }
      showToast(`بسته «${pack.title}» حذف شد.`, 'success');
      onRefresh();
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'خطا در حذف بسته', 'error');
    } finally {
      setBusyPackId(null);
    }
  };

  const packCountsByGame = useMemo(() => {
    const map: Record<string, number> = {};
    for (const p of arcadePacks) {
      map[p.gameId] = (map[p.gameId] || 0) + 1;
    }
    return map;
  }, [arcadePacks]);

  const filteredPacks =
    filterGame === 'all' ? arcadePacks : arcadePacks.filter((p) => p.gameId === filterGame);

  const selectedGameMeta = ARCADE_GAME_LABELS[gameId];

  return (
    <div className="space-y-6">
      {/* 0. AI Lesson-Text-to-Game Studio */}
      <section className="rounded-2xl border border-teal-800/20 bg-gradient-to-br from-[#0F172A] via-[#134E4A] to-[#0F292E] p-5 sm:p-6 text-white space-y-4">
        <div className="flex flex-wrap items-start justify-between gap-3">
          <div className="flex items-start gap-3">
            <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-amber-400 text-stone-950 shrink-0">
              <Bot className="h-6 w-6" />
            </div>
            <div>
              <h3 className="text-base sm:text-lg font-extrabold text-white">
                طراحی خودکار بازی از روی متن درس با هوش مصنوعی
              </h3>
              <p className="text-xs sm:text-sm text-teal-100/90 mt-0.5">
                متن کتاب درسی، جزوه یا نکات کلیدی هر درس و پایه‌ای را اینجا بگذارید تا هوش مصنوعی بازی و سؤال‌های آماده برایتان بسازد.
              </p>
            </div>
          </div>
          <span className="text-[11px] font-bold text-amber-300 whitespace-nowrap">
            مناسب تمام پایه‌های اول تا ششم و همه دروس
          </span>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
          <div>
            <label className="block text-xs font-bold text-teal-100 mb-1">مقطع / پایه</label>
            <select
              value={gradeId}
              onChange={(e) => setGradeId(Number(e.target.value))}
              className="w-full rounded-xl border border-white/20 bg-slate-900/80 px-3 py-2 text-xs sm:text-sm text-white focus:border-amber-400 focus:outline-none"
            >
              {GRADES.map((g) => (
                <option key={g.id} value={g.id}>
                  {g.title}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label className="block text-xs font-bold text-teal-100 mb-1">درس یا موضوع اصلی</label>
            <select
              value={bookId}
              onChange={(e) => setBookId(e.target.value as ArcadeBookId)}
              className="w-full rounded-xl border border-white/20 bg-slate-900/80 px-3 py-2 text-xs sm:text-sm text-white focus:border-amber-400 focus:outline-none"
            >
              {ARCADE_SUBJECT_OPTIONS.map((subj) => (
                <option key={subj.id} value={subj.id}>
                  {subj.title}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label className="block text-xs font-bold text-teal-100 mb-1">
              نام مبحث یا درس دلخواه (اختیاری)
            </label>
            <input
              type="text"
              value={customSubject}
              onChange={(e) => setCustomSubject(e.target.value)}
              placeholder="مثلاً: درس ۵ چرخه آب یا فصل کسرها"
              className="w-full rounded-xl border border-white/20 bg-slate-900/80 px-3 py-2 text-xs sm:text-sm text-white placeholder:text-slate-400 focus:border-amber-400 focus:outline-none"
            />
          </div>

          <div>
            <label className="block text-xs font-bold text-teal-100 mb-1">سبک بازی پیشنهادی</label>
            <select
              value={aiGameChoice}
              onChange={(e) => setAiGameChoice(e.target.value as 'auto' | ArcadeGameId)}
              className="w-full rounded-xl border border-white/20 bg-slate-900/80 px-3 py-2 text-xs sm:text-sm text-white focus:border-amber-400 focus:outline-none"
            >
              <option value="auto">انتخاب بهترین بازی توسط هوش مصنوعی</option>
              {ALLOWED_ARCADE_GAME_IDS.map((id) => (
                <option key={id} value={id}>
                  {ARCADE_GAME_LABELS[id].title}
                </option>
              ))}
            </select>
          </div>
        </div>

        <div>
          <label className="block text-xs font-bold text-teal-100 mb-1.5">
            متن درس، نکات آموزشی یا واژه‌ها را اینجا بنویسید یا جای‌گذاری (Paste) کنید:
          </label>
          <textarea
            rows={4}
            value={lessonText}
            onChange={(e) => setLessonText(e.target.value)}
            placeholder="نمونه: جانوران بی‌مهره ستون فقرات ندارند مثل پروانه، مورچه و کرم خاکی. جانوران مهره‌دار مثل کبوتر، ماهی و قورباغه دارای اسکلت درونی و ستون فقرات هستند..."
            className="w-full rounded-xl border border-white/20 bg-slate-950/65 px-4 py-3 text-xs sm:text-sm text-white placeholder:text-slate-400 leading-relaxed focus:border-amber-400 focus:outline-none"
          />
        </div>

        <div className="flex flex-wrap items-center justify-between gap-3">
          <p className="text-[11px] text-teal-100/80">
            پس از تولید هوشمند، تمام سؤال‌ها و گزینه‌ها در فرم زیر باز می‌شوند تا در صورت نیاز ویرایش کنید و فقط برای کلاس دلخواه بفرستید.
          </p>
          <button
            type="button"
            disabled={aiGenerating}
            onClick={handleGenerateFromLesson}
            className="inline-flex items-center gap-2 rounded-xl bg-amber-400 hover:bg-amber-300 disabled:opacity-60 px-5 py-2.5 text-xs sm:text-sm font-extrabold text-stone-950 cursor-pointer whitespace-nowrap shrink-0"
          >
            {aiGenerating ? (
              <>
                <Loader2 className="h-4 w-4 animate-spin" />
                <span>در حال طراحی بازی از روی متن درس...</span>
              </>
            ) : (
              <>
                <Sparkles className="h-4 w-4" />
                <span>ساخت بازی هوشمند از متن درس</span>
              </>
            )}
          </button>
        </div>

        {aiGeneratedNote && (
          <div className="rounded-xl bg-emerald-500/20 border border-emerald-300/40 px-4 py-2.5 text-xs font-bold text-emerald-100">
            {aiGeneratedNote}
          </div>
        )}
      </section>

      {/* 1. Game Type Selector */}
      <section className="rounded-2xl border border-[#E5DAC5] bg-white p-5 space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div>
            <h3 className="text-base font-extrabold text-stone-900 flex items-center gap-2">
              <Gamepad2 className="h-5 w-5 text-teal-700" />
              <span>۱. بازی مقصد را انتخاب کنید</span>
            </h3>
            <p className="text-xs text-stone-500 mt-0.5">{selectedGameMeta.editorHint}</p>
          </div>
          {editingId ? (
            <button
              type="button"
              onClick={resetToNew}
              className="rounded-xl border border-stone-300 bg-white hover:bg-stone-50 px-3 py-1.5 text-xs font-bold text-stone-800 cursor-pointer whitespace-nowrap shrink-0"
            >
              انصراف از ویرایش و ساخت جدید
            </button>
          ) : (
            <button
              type="button"
              onClick={() => {
                soundEngine.playClick();
                applyTemplateForGame(gameId, true);
              }}
              className="inline-flex items-center gap-1.5 rounded-xl border border-amber-300 bg-amber-50 hover:bg-amber-100 px-3 py-1.5 text-xs font-extrabold text-amber-900 cursor-pointer whitespace-nowrap shrink-0"
            >
              <Wand2 className="h-3.5 w-3.5" />
              <span>پر کردن با نمونه آماده</span>
            </button>
          )}
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-2.5">
          {ALLOWED_ARCADE_GAME_IDS.map((id) => {
            const meta = ARCADE_GAME_LABELS[id];
            const Icon = GAME_ICONS[id];
            const isSelected = gameId === id;
            const count = packCountsByGame[id] || 0;
            return (
              <button
                key={id}
                type="button"
                disabled={Boolean(editingId && editingId !== null && !isSelected)}
                onClick={() => handleSelectGameType(id)}
                className={`rounded-xl border p-3 text-right transition-colors cursor-pointer disabled:opacity-45 ${
                  isSelected
                    ? 'border-teal-700 bg-teal-50/70'
                    : 'border-[#E5DAC5] bg-[#FDFBF7] hover:bg-white'
                }`}
              >
                <div className="flex items-center justify-between gap-2">
                  <span className="inline-flex items-center gap-2 text-xs font-extrabold text-stone-900">
                    <Icon className={`h-4 w-4 shrink-0 ${isSelected ? 'text-teal-700' : 'text-stone-500'}`} />
                    <span>{meta.title}</span>
                  </span>
                  {count > 0 && (
                    <span className="text-[11px] font-bold text-teal-800 tabular-nums whitespace-nowrap">
                      {formatPersianDigits(count)} بسته
                    </span>
                  )}
                </div>
                <p className="text-[11px] text-stone-500 mt-1">{meta.subtitle}</p>
              </button>
            );
          })}
        </div>
      </section>

      {/* 2. Visual Zero-JSON Editor Form */}
      <form
        onSubmit={handleSubmit}
        className="rounded-2xl border border-[#E5DAC5] bg-white p-6 space-y-5"
      >
        <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[#EFE6D5] pb-3">
          <h3 className="text-base font-extrabold text-stone-900">
            {editingId
              ? `ویرایش محتوای «${selectedGameMeta.title}»`
              : `۲. تنظیم کلاس‌های دریافت‌کننده و سؤال‌های «${selectedGameMeta.title}»`}
          </h3>
          <span className="text-xs text-stone-500">
            فقط برای کلاس‌های انتخاب‌شده نمایش داده می‌شود
          </span>
        </div>

        {/* Common Metadata & Strict Classroom Targeting */}
        <div className="grid grid-cols-1 md:grid-cols-12 gap-4 items-start">
          <div className="md:col-span-6 space-y-3">
            <div>
              <label className="block text-xs font-bold text-stone-700 mb-1">
                عنوان مرحله یا بسته (نمایش به دانش‌آموز)
              </label>
              <input
                type="text"
                required
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                placeholder="مثلاً: تمرین کسرهای مساوی هفته اول"
                className="w-full rounded-xl border border-stone-300 bg-white px-3.5 py-2 text-sm text-stone-900 focus:border-teal-700 focus:outline-none"
              />
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="block text-xs font-bold text-stone-700 mb-1">
                  مقطع / پایه بازی (۱ تا ۶)
                </label>
                <select
                  value={gradeId}
                  onChange={(e) => setGradeId(Number(e.target.value))}
                  className="w-full rounded-xl border border-stone-300 bg-white px-2.5 py-2 text-sm text-stone-900 focus:border-teal-700 focus:outline-none"
                >
                  {GRADES.map((g) => (
                    <option key={g.id} value={g.id}>
                      {g.title}
                    </option>
                  ))}
                </select>
              </div>
              <div>
                <label className="block text-xs font-bold text-stone-700 mb-1">
                  درس یا موضوع
                </label>
                <select
                  value={bookId}
                  onChange={(e) => setBookId(e.target.value as ArcadeBookId)}
                  className="w-full rounded-xl border border-stone-300 bg-white px-2.5 py-2 text-sm text-stone-900 focus:border-teal-700 focus:outline-none"
                >
                  {ARCADE_SUBJECT_OPTIONS.map((subj) => (
                    <option key={subj.id} value={subj.id}>
                      {subj.title}
                    </option>
                  ))}
                </select>
              </div>
            </div>
          </div>

          <div className="md:col-span-6 rounded-xl border border-[#E5DAC5] bg-[#FDFBF7] p-3.5 space-y-2.5">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <label className="text-xs font-extrabold text-stone-900 flex items-center gap-1.5">
                <Users className="h-4 w-4 text-teal-700" />
                <span>
                  {editingId ? 'کلاس اختصاصی این بسته' : 'کلاس‌های مجاز برای اجرای این بازی'}
                </span>
              </label>
              {!editingId && classrooms.length > 1 && (
                <div className="flex items-center gap-2 text-[11px] font-bold">
                  <button
                    type="button"
                    onClick={() => setSelectedClassroomIds(classrooms.map((c) => c.id))}
                    className="text-teal-700 hover:underline cursor-pointer"
                  >
                    انتخاب همه
                  </button>
                  <span className="text-stone-300">|</span>
                  <button
                    type="button"
                    onClick={() => setSelectedClassroomIds([])}
                    className="text-stone-500 hover:underline cursor-pointer"
                  >
                    پاک کردن
                  </button>
                </div>
              )}
            </div>

            {classrooms.length === 0 ? (
              <p className="text-xs text-rose-700 font-bold">
                هنوز کلاسی نساخته‌اید. از تب «کلاس‌ها» یک کلاس بسازید تا بازی‌ها را دقیقاً به دانش‌آموزان همان کلاس بفرستید.
              </p>
            ) : editingId ? (
              <select
                required
                value={editingClassroomId}
                onChange={(e) => setEditingClassroomId(e.target.value ? Number(e.target.value) : '')}
                className="w-full rounded-xl border border-stone-300 bg-white px-3 py-2 text-sm text-stone-900 focus:border-teal-700 focus:outline-none"
              >
                {classrooms.map((cls) => (
                  <option key={cls.id} value={cls.id}>
                    {cls.name} (پایه {formatPersianDigits(cls.gradeId)})
                  </option>
                ))}
              </select>
            ) : (
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 max-h-36 overflow-y-auto pr-0.5">
                {classrooms.map((cls) => {
                  const checked = selectedClassroomIds.includes(cls.id);
                  return (
                    <button
                      key={cls.id}
                      type="button"
                      onClick={() => toggleTargetClassroom(cls.id)}
                      className={`flex items-center justify-between gap-2 rounded-lg border px-2.5 py-2 text-right text-xs transition-colors cursor-pointer ${
                        checked
                          ? 'border-teal-700 bg-teal-50 text-teal-950 font-extrabold'
                          : 'border-stone-200 bg-white text-stone-700 hover:bg-stone-50 font-semibold'
                      }`}
                    >
                      <span className="inline-flex items-center gap-1.5 truncate">
                        {checked ? (
                          <CheckSquare className="h-4 w-4 text-teal-700 shrink-0" />
                        ) : (
                          <Square className="h-4 w-4 text-stone-400 shrink-0" />
                        )}
                        <span className="truncate">{cls.name}</span>
                      </span>
                      <span className="text-[11px] text-stone-500 shrink-0 tabular-nums">
                        پایه {formatPersianDigits(cls.gradeId)}
                      </span>
                    </button>
                  );
                })}
              </div>
            )}

            <p className="text-[11px] text-stone-500">
              این بازی برای سایر کلاس‌ها نمایش داده نمی‌شود و فقط عضوهای کلاس انتخابی می‌توانند آن را بازی کنند.
            </p>
          </div>
        </div>

        {/* GAME-SPECIFIC BUILDER PANELS */}
        {gameId === 'castle_defense' && (
          <div className="space-y-4 rounded-xl bg-[#FDFBF7] border border-[#EFE6D5] p-4">
            <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
              <div>
                <label className="block text-xs font-bold text-stone-700 mb-1">
                  قانون موج (بالای صفحه بازی نمایش داده می‌شود)
                </label>
                <input
                  type="text"
                  value={castleConfig.rulePrompt}
                  onChange={(e) =>
                    setCastleConfig((prev) => ({ ...prev, rulePrompt: e.target.value }))
                  }
                  placeholder="مثلاً: عبارت‌هایی را بزن که حاصل آن‌ها ۳۶ می‌شود"
                  className="w-full rounded-xl border border-stone-300 bg-white px-3 py-2 text-sm text-stone-900"
                />
              </div>
              <div>
                <label className="block text-xs font-bold text-stone-700 mb-1">
                  نکته آموزشی (در پایین صفحه برای یادگیری)
                </label>
                <input
                  type="text"
                  value={castleConfig.learningTip}
                  onChange={(e) =>
                    setCastleConfig((prev) => ({ ...prev, learningTip: e.target.value }))
                  }
                  placeholder="مثلاً: ۶ × ۶ و ۴ × ۹ هر دو مساوی ۳۶ هستند"
                  className="w-full rounded-xl border border-stone-300 bg-white px-3 py-2 text-sm text-stone-900"
                />
              </div>
            </div>

            <div className="space-y-2">
              <div className="flex items-center justify-between gap-2">
                <p className="text-xs font-extrabold text-stone-800">
                  گوی‌های در حال سقوط (حداقل ۲ گوی درست و ۱ گوی اشتباه)
                </p>
                <button
                  type="button"
                  onClick={() =>
                    setCastleConfig((prev) => ({
                      ...prev,
                      targets: [...prev.targets, { label: '', isTarget: true }],
                    }))
                  }
                  className="inline-flex items-center gap-1 rounded-lg border border-teal-700 bg-white px-2.5 py-1 text-xs font-bold text-teal-800 cursor-pointer"
                >
                  <Plus className="h-3.5 w-3.5" />
                  <span>افزودن گوی</span>
                </button>
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                {castleConfig.targets.map((t, idx) => (
                  <div
                    key={idx}
                    className="flex items-center gap-2 rounded-xl border border-stone-200 bg-white p-2"
                  >
                    <input
                      type="text"
                      value={t.label}
                      onChange={(e) =>
                        setCastleConfig((prev) => ({
                          ...prev,
                          targets: prev.targets.map((item, i) =>
                            i === idx ? { ...item, label: e.target.value } : item
                          ),
                        }))
                      }
                      placeholder="متن روی گوی (مثلاً ۴ × ۶)"
                      className="flex-1 min-w-0 rounded-lg border border-stone-200 px-2.5 py-1.5 text-xs font-bold text-stone-900"
                    />
                    <select
                      value={t.isTarget ? 'true' : 'false'}
                      onChange={(e) =>
                        setCastleConfig((prev) => ({
                          ...prev,
                          targets: prev.targets.map((item, i) =>
                            i === idx ? { ...item, isTarget: e.target.value === 'true' } : item
                          ),
                        }))
                      }
                      className={`rounded-lg border px-2 py-1.5 text-xs font-bold ${
                        t.isTarget
                          ? 'border-emerald-300 bg-emerald-50 text-emerald-900'
                          : 'border-rose-300 bg-rose-50 text-rose-900'
                      }`}
                    >
                      <option value="true">هدف درست</option>
                      <option value="false">گمراه‌کننده</option>
                    </select>
                    {castleConfig.targets.length > 3 && (
                      <button
                        type="button"
                        onClick={() =>
                          setCastleConfig((prev) => ({
                            ...prev,
                            targets: prev.targets.filter((_, i) => i !== idx),
                          }))
                        }
                        aria-label="حذف گوی"
                        className="p-1 text-stone-400 hover:text-rose-600 cursor-pointer"
                      >
                        <Trash2 className="h-4 w-4" />
                      </button>
                    )}
                  </div>
                ))}
              </div>
            </div>
          </div>
        )}

        {gameId === 'word_science_hunt' && (
          <div className="space-y-4 rounded-xl bg-[#FDFBF7] border border-[#EFE6D5] p-4">
            <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
              <div>
                <label className="block text-xs font-bold text-stone-700 mb-1">برچسب موضوع</label>
                <input
                  type="text"
                  value={wordConfig.categoryLabel}
                  onChange={(e) =>
                    setWordConfig((prev) => ({ ...prev, categoryLabel: e.target.value }))
                  }
                  placeholder="مثلاً: املای درس سوم"
                  className="w-full rounded-xl border border-stone-300 bg-white px-3 py-2 text-sm text-stone-900"
                />
              </div>
              <div>
                <label className="block text-xs font-bold text-stone-700 mb-1">
                  دستور مرحله (روی تسمه)
                </label>
                <input
                  type="text"
                  value={wordConfig.prompt}
                  onChange={(e) => setWordConfig((prev) => ({ ...prev, prompt: e.target.value }))}
                  placeholder="مثلاً: فقط واژه‌های هم‌خانواده «علم» را شکار کن"
                  className="w-full rounded-xl border border-stone-300 bg-white px-3 py-2 text-sm text-stone-900"
                />
              </div>
              <div>
                <label className="block text-xs font-bold text-stone-700 mb-1">نکته آموزشی</label>
                <input
                  type="text"
                  value={wordConfig.learningNote}
                  onChange={(e) =>
                    setWordConfig((prev) => ({ ...prev, learningNote: e.target.value }))
                  }
                  placeholder="نکته راهنما پس از اشتباه یا پیروزی"
                  className="w-full rounded-xl border border-stone-300 bg-white px-3 py-2 text-sm text-stone-900"
                />
              </div>
            </div>

            <div className="space-y-2">
              <div className="flex items-center justify-between gap-2">
                <p className="text-xs font-extrabold text-stone-800">
                  کارت‌های روی تسمه متحرک (حداقل ۲ کارت درست و ۱ کارت تله)
                </p>
                <button
                  type="button"
                  onClick={() =>
                    setWordConfig((prev) => ({
                      ...prev,
                      items: [...prev.items, { label: '', isCorrect: true }],
                    }))
                  }
                  className="inline-flex items-center gap-1 rounded-lg border border-teal-700 bg-white px-2.5 py-1 text-xs font-bold text-teal-800 cursor-pointer"
                >
                  <Plus className="h-3.5 w-3.5" />
                  <span>افزودن کارت</span>
                </button>
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                {wordConfig.items.map((item, idx) => (
                  <div
                    key={idx}
                    className="flex items-center gap-2 rounded-xl border border-stone-200 bg-white p-2"
                  >
                    <input
                      type="text"
                      value={item.label}
                      onChange={(e) =>
                        setWordConfig((prev) => ({
                          ...prev,
                          items: prev.items.map((it, i) =>
                            i === idx ? { ...it, label: e.target.value } : it
                          ),
                        }))
                      }
                      placeholder="متن کارت روی تسمه"
                      className="flex-1 min-w-0 rounded-lg border border-stone-200 px-2.5 py-1.5 text-xs font-bold text-stone-900"
                    />
                    <select
                      value={item.isCorrect ? 'true' : 'false'}
                      onChange={(e) =>
                        setWordConfig((prev) => ({
                          ...prev,
                          items: prev.items.map((it, i) =>
                            i === idx ? { ...it, isCorrect: e.target.value === 'true' } : it
                          ),
                        }))
                      }
                      className={`rounded-lg border px-2 py-1.5 text-xs font-bold ${
                        item.isCorrect
                          ? 'border-emerald-300 bg-emerald-50 text-emerald-900'
                          : 'border-rose-300 bg-rose-50 text-rose-900'
                      }`}
                    >
                      <option value="true">کارت درست</option>
                      <option value="false">تله (غلط)</option>
                    </select>
                    {wordConfig.items.length > 3 && (
                      <button
                        type="button"
                        onClick={() =>
                          setWordConfig((prev) => ({
                            ...prev,
                            items: prev.items.filter((_, i) => i !== idx),
                          }))
                        }
                        aria-label="حذف کارت"
                        className="p-1 text-stone-400 hover:text-rose-600 cursor-pointer"
                      >
                        <Trash2 className="h-4 w-4" />
                      </button>
                    )}
                  </div>
                ))}
              </div>
            </div>
          </div>
        )}

        {gameId === 'space_rocket' && (
          <div className="space-y-4 rounded-xl bg-[#FDFBF7] border border-[#EFE6D5] p-4">
            <div className="max-w-sm">
              <label className="block text-xs font-bold text-stone-700 mb-1">نام سیاره مقصد</label>
              <input
                type="text"
                value={rocketConfig.planetName}
                onChange={(e) =>
                  setRocketConfig((prev) => ({ ...prev, planetName: e.target.value }))
                }
                placeholder="مثلاً: سیاره زحل"
                className="w-full rounded-xl border border-stone-300 bg-white px-3 py-2 text-sm text-stone-900"
              />
            </div>

            <div className="space-y-3">
              <div className="flex items-center justify-between gap-2">
                <p className="text-xs font-extrabold text-stone-800">
                  دروازه‌های فضایی سه‌مسیره (حداقل ۲ دروازه)
                </p>
                <button
                  type="button"
                  onClick={() =>
                    setRocketConfig((prev) => ({
                      ...prev,
                      gates: [
                        ...prev.gates,
                        {
                          prompt: '',
                          options: ['', '', ''],
                          correctLane: 0,
                          explanation: '',
                        },
                      ],
                    }))
                  }
                  className="inline-flex items-center gap-1 rounded-lg border border-teal-700 bg-white px-2.5 py-1 text-xs font-bold text-teal-800 cursor-pointer"
                >
                  <Plus className="h-3.5 w-3.5" />
                  <span>افزودن دروازه</span>
                </button>
              </div>

              {rocketConfig.gates.map((gate, gIdx) => (
                <div
                  key={gIdx}
                  className="rounded-xl border border-stone-200 bg-white p-3.5 space-y-2.5"
                >
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-xs font-extrabold text-teal-800 tabular-nums">
                      دروازه {formatPersianDigits(gIdx + 1)}
                    </span>
                    {rocketConfig.gates.length > 2 && (
                      <button
                        type="button"
                        onClick={() =>
                          setRocketConfig((prev) => ({
                            ...prev,
                            gates: prev.gates.filter((_, i) => i !== gIdx),
                          }))
                        }
                        className="text-xs font-bold text-rose-600 hover:underline cursor-pointer"
                      >
                        حذف دروازه
                      </button>
                    )}
                  </div>
                  <input
                    type="text"
                    value={gate.prompt}
                    onChange={(e) =>
                      setRocketConfig((prev) => ({
                        ...prev,
                        gates: prev.gates.map((g, i) =>
                          i === gIdx ? { ...g, prompt: e.target.value } : g
                        ),
                      }))
                    }
                    placeholder="متن پرسش در بالای صفحه"
                    className="w-full rounded-lg border border-stone-200 px-3 py-1.5 text-xs font-bold text-stone-900"
                  />
                  <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
                    {[0, 1, 2].map((laneIdx) => (
                      <div key={laneIdx} className="space-y-1">
                        <label className="flex items-center gap-1.5 text-[11px] font-bold text-stone-700 cursor-pointer">
                          <input
                            type="radio"
                            name={`rocket-correct-${gIdx}`}
                            checked={gate.correctLane === laneIdx}
                            onChange={() =>
                              setRocketConfig((prev) => ({
                                ...prev,
                                gates: prev.gates.map((g, i) =>
                                  i === gIdx
                                    ? { ...g, correctLane: laneIdx as 0 | 1 | 2 }
                                    : g
                                ),
                              }))
                            }
                          />
                          <span>
                            مدار {formatPersianDigits(laneIdx + 1)}{' '}
                            {gate.correctLane === laneIdx ? '(دروازه درست)' : ''}
                          </span>
                        </label>
                        <input
                          type="text"
                          value={gate.options[laneIdx]}
                          onChange={(e) =>
                            setRocketConfig((prev) => ({
                              ...prev,
                              gates: prev.gates.map((g, i) => {
                                if (i !== gIdx) return g;
                                const nextOpts: [string, string, string] = [...g.options] as [
                                  string,
                                  string,
                                  string,
                                ];
                                nextOpts[laneIdx] = e.target.value;
                                return { ...g, options: nextOpts };
                              }),
                            }))
                          }
                          placeholder={`گزینه مدار ${formatPersianDigits(laneIdx + 1)}`}
                          className="w-full rounded-lg border border-stone-200 px-2.5 py-1.5 text-xs text-stone-900"
                        />
                      </div>
                    ))}
                  </div>
                  <input
                    type="text"
                    value={gate.explanation}
                    onChange={(e) =>
                      setRocketConfig((prev) => ({
                        ...prev,
                        gates: prev.gates.map((g, i) =>
                          i === gIdx ? { ...g, explanation: e.target.value } : g
                        ),
                      }))
                    }
                    placeholder="توضیح کوتاه آموزشی بعد از عبور از دروازه"
                    className="w-full rounded-lg border border-stone-200 px-3 py-1.5 text-xs text-stone-700"
                  />
                </div>
              ))}
            </div>
          </div>
        )}

        {gameId === 'memory_match' && (
          <div className="space-y-4 rounded-xl bg-[#FDFBF7] border border-[#EFE6D5] p-4">
            <div>
              <label className="block text-xs font-bold text-stone-700 mb-1">
                توضیح کوتاه بالای لوح کارت‌ها
              </label>
              <input
                type="text"
                value={memoryConfig.subtitle}
                onChange={(e) =>
                  setMemoryConfig((prev) => ({ ...prev, subtitle: e.target.value }))
                }
                placeholder="مثلاً: هر کلمه را به متضاد یا هم‌معنی آن وصل کن!"
                className="w-full rounded-xl border border-stone-300 bg-white px-3 py-2 text-sm text-stone-900"
              />
            </div>

            <div className="space-y-2">
              <div className="flex items-center justify-between gap-2">
                <p className="text-xs font-extrabold text-stone-800">
                  جفت‌کارت‌ها (حداقل ۳ جفت، حداکثر ۸ جفت)
                </p>
                <button
                  type="button"
                  onClick={() =>
                    setMemoryConfig((prev) => ({
                      ...prev,
                      pairs: [...prev.pairs, { left: '', right: '', explanation: '' }],
                    }))
                  }
                  className="inline-flex items-center gap-1 rounded-lg border border-teal-700 bg-white px-2.5 py-1 text-xs font-bold text-teal-800 cursor-pointer"
                >
                  <Plus className="h-3.5 w-3.5" />
                  <span>افزودن جفت کارت</span>
                </button>
              </div>
              <div className="space-y-2">
                {memoryConfig.pairs.map((pair, idx) => (
                  <div
                    key={idx}
                    className="grid grid-cols-1 md:grid-cols-12 gap-2 rounded-xl border border-stone-200 bg-white p-2.5 items-center"
                  >
                    <input
                      type="text"
                      value={pair.left}
                      onChange={(e) =>
                        setMemoryConfig((prev) => ({
                          ...prev,
                          pairs: prev.pairs.map((p, i) =>
                            i === idx ? { ...p, left: e.target.value } : p
                          ),
                        }))
                      }
                      placeholder="کارت سرنخ (مثلاً ۴ × ۸)"
                      className="md:col-span-3 rounded-lg border border-stone-200 px-2.5 py-1.5 text-xs font-bold text-stone-900"
                    />
                    <input
                      type="text"
                      value={pair.right}
                      onChange={(e) =>
                        setMemoryConfig((prev) => ({
                          ...prev,
                          pairs: prev.pairs.map((p, i) =>
                            i === idx ? { ...p, right: e.target.value } : p
                          ),
                        }))
                      }
                      placeholder="کارت جفت (مثلاً ۳۲)"
                      className="md:col-span-3 rounded-lg border border-stone-200 px-2.5 py-1.5 text-xs font-bold text-stone-900"
                    />
                    <input
                      type="text"
                      value={pair.explanation}
                      onChange={(e) =>
                        setMemoryConfig((prev) => ({
                          ...prev,
                          pairs: prev.pairs.map((p, i) =>
                            i === idx ? { ...p, explanation: e.target.value } : p
                          ),
                        }))
                      }
                      placeholder="نکته هنگام جفت شدن"
                      className="md:col-span-5 rounded-lg border border-stone-200 px-2.5 py-1.5 text-xs text-stone-700"
                    />
                    <div className="md:col-span-1 flex justify-end">
                      {memoryConfig.pairs.length > 3 && (
                        <button
                          type="button"
                          onClick={() =>
                            setMemoryConfig((prev) => ({
                              ...prev,
                              pairs: prev.pairs.filter((_, i) => i !== idx),
                            }))
                          }
                          aria-label="حذف جفت"
                          className="p-1 text-stone-400 hover:text-rose-600 cursor-pointer"
                        >
                          <Trash2 className="h-4 w-4" />
                        </button>
                      )}
                    </div>
                  </div>
                ))}
              </div>
            </div>
          </div>
        )}

        {gameId === 'garden_sorter' && (
          <div className="space-y-4 rounded-xl bg-[#FDFBF7] border border-[#EFE6D5] p-4">
            <div>
              <label className="block text-xs font-bold text-stone-700 mb-1">
                راهنمای بالای گلخانه
              </label>
              <input
                type="text"
                value={gardenConfig.prompt}
                onChange={(e) =>
                  setGardenConfig((prev) => ({ ...prev, prompt: e.target.value }))
                }
                placeholder="مثلاً: هر کارت را در سبد درست بگذار تا گل‌ها رشد کنند!"
                className="w-full rounded-xl border border-stone-300 bg-white px-3 py-2 text-sm text-stone-900"
              />
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
              <div className="rounded-xl border border-emerald-200 bg-white p-3 space-y-2">
                <p className="text-xs font-extrabold text-emerald-800">سبد اول (سبز)</p>
                <input
                  type="text"
                  value={gardenConfig.leftBasketLabel}
                  onChange={(e) =>
                    setGardenConfig((prev) => ({ ...prev, leftBasketLabel: e.target.value }))
                  }
                  placeholder="عنوان سبد اول"
                  className="w-full rounded-lg border border-stone-200 px-2.5 py-1.5 text-xs font-bold"
                />
                <input
                  type="text"
                  value={gardenConfig.leftBasketHint}
                  onChange={(e) =>
                    setGardenConfig((prev) => ({ ...prev, leftBasketHint: e.target.value }))
                  }
                  placeholder="توضیح کوتاه زیر سبد اول"
                  className="w-full rounded-lg border border-stone-200 px-2.5 py-1.5 text-xs"
                />
              </div>
              <div className="rounded-xl border border-sky-200 bg-white p-3 space-y-2">
                <p className="text-xs font-extrabold text-sky-800">سبد دوم (آبی)</p>
                <input
                  type="text"
                  value={gardenConfig.rightBasketLabel}
                  onChange={(e) =>
                    setGardenConfig((prev) => ({ ...prev, rightBasketLabel: e.target.value }))
                  }
                  placeholder="عنوان سبد دوم"
                  className="w-full rounded-lg border border-stone-200 px-2.5 py-1.5 text-xs font-bold"
                />
                <input
                  type="text"
                  value={gardenConfig.rightBasketHint}
                  onChange={(e) =>
                    setGardenConfig((prev) => ({ ...prev, rightBasketHint: e.target.value }))
                  }
                  placeholder="توضیح کوتاه زیر سبد دوم"
                  className="w-full rounded-lg border border-stone-200 px-2.5 py-1.5 text-xs"
                />
              </div>
            </div>

            <div className="space-y-2">
              <div className="flex items-center justify-between gap-2">
                <p className="text-xs font-extrabold text-stone-800">
                  کارت‌های دسته‌بندی (حداقل ۳ کارت)
                </p>
                <button
                  type="button"
                  onClick={() =>
                    setGardenConfig((prev) => ({
                      ...prev,
                      items: [...prev.items, { label: '', basket: 'left', reason: '' }],
                    }))
                  }
                  className="inline-flex items-center gap-1 rounded-lg border border-teal-700 bg-white px-2.5 py-1 text-xs font-bold text-teal-800 cursor-pointer"
                >
                  <Plus className="h-3.5 w-3.5" />
                  <span>افزودن کارت</span>
                </button>
              </div>
              <div className="space-y-2">
                {gardenConfig.items.map((item, idx) => (
                  <div
                    key={idx}
                    className="grid grid-cols-1 md:grid-cols-12 gap-2 rounded-xl border border-stone-200 bg-white p-2.5 items-center"
                  >
                    <input
                      type="text"
                      value={item.label}
                      onChange={(e) =>
                        setGardenConfig((prev) => ({
                          ...prev,
                          items: prev.items.map((it, i) =>
                            i === idx ? { ...it, label: e.target.value } : it
                          ),
                        }))
                      }
                      placeholder="متن کارت"
                      className="md:col-span-4 rounded-lg border border-stone-200 px-2.5 py-1.5 text-xs font-bold"
                    />
                    <select
                      value={item.basket}
                      onChange={(e) =>
                        setGardenConfig((prev) => ({
                          ...prev,
                          items: prev.items.map((it, i) =>
                            i === idx
                              ? { ...it, basket: e.target.value as 'left' | 'right' }
                              : it
                          ),
                        }))
                      }
                      className="md:col-span-3 rounded-lg border border-stone-200 px-2 py-1.5 text-xs font-bold"
                    >
                      <option value="left">
                        سبد ۱: {gardenConfig.leftBasketLabel || 'سبز'}
                      </option>
                      <option value="right">
                        سبد ۲: {gardenConfig.rightBasketLabel || 'آبی'}
                      </option>
                    </select>
                    <input
                      type="text"
                      value={item.reason}
                      onChange={(e) =>
                        setGardenConfig((prev) => ({
                          ...prev,
                          items: prev.items.map((it, i) =>
                            i === idx ? { ...it, reason: e.target.value } : it
                          ),
                        }))
                      }
                      placeholder="علت آموزشی (پس از انتخاب نمایش داده می‌شود)"
                      className="md:col-span-4 rounded-lg border border-stone-200 px-2.5 py-1.5 text-xs text-stone-700"
                    />
                    <div className="md:col-span-1 flex justify-end">
                      {gardenConfig.items.length > 3 && (
                        <button
                          type="button"
                          onClick={() =>
                            setGardenConfig((prev) => ({
                              ...prev,
                              items: prev.items.filter((_, i) => i !== idx),
                            }))
                          }
                          aria-label="حذف کارت"
                          className="p-1 text-stone-400 hover:text-rose-600 cursor-pointer"
                        >
                          <Trash2 className="h-4 w-4" />
                        </button>
                      )}
                    </div>
                  </div>
                ))}
              </div>
            </div>
          </div>
        )}

        {gameId === 'balance_lab' && (
          <div className="space-y-4 rounded-xl bg-[#FDFBF7] border border-[#EFE6D5] p-4">
            <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
              <div>
                <label className="block text-xs font-bold text-stone-700 mb-1">عنوان چالش ترازو</label>
                <input
                  type="text"
                  value={balanceDraft.title}
                  onChange={(e) =>
                    setBalanceDraft((prev) => ({ ...prev, title: e.target.value }))
                  }
                  placeholder="مثلاً: ساخت کسر ۳/۴"
                  className="w-full rounded-xl border border-stone-300 bg-white px-3 py-2 text-sm text-stone-900"
                />
              </div>
              <div>
                <label className="block text-xs font-bold text-stone-700 mb-1">
                  متن روی گنج هدف (مثلاً ۳/۴ یا ۱۸)
                </label>
                <input
                  type="text"
                  value={balanceDraft.targetLabel}
                  onChange={(e) =>
                    setBalanceDraft((prev) => ({ ...prev, targetLabel: e.target.value }))
                  }
                  placeholder="۳/۴"
                  className="w-full rounded-xl border border-stone-300 bg-white px-3 py-2 text-sm text-stone-900"
                />
              </div>
              <div>
                <label className="block text-xs font-bold text-stone-700 mb-1">
                  مقدار عددی هدف (مثلاً 3/4 یا 0.75 یا 18)
                </label>
                <input
                  type="text"
                  dir="ltr"
                  value={balanceDraft.targetValueInput}
                  onChange={(e) =>
                    setBalanceDraft((prev) => ({ ...prev, targetValueInput: e.target.value }))
                  }
                  placeholder="3/4"
                  className="w-full rounded-xl border border-stone-300 bg-white px-3 py-2 text-sm font-mono text-stone-900"
                />
              </div>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
              <div>
                <label className="block text-xs font-bold text-stone-700 mb-1">راهنما</label>
                <input
                  type="text"
                  value={balanceDraft.hint}
                  onChange={(e) =>
                    setBalanceDraft((prev) => ({ ...prev, hint: e.target.value }))
                  }
                  className="w-full rounded-xl border border-stone-300 bg-white px-3 py-2 text-sm text-stone-900"
                />
              </div>
              <div>
                <label className="block text-xs font-bold text-stone-700 mb-1">
                  توضیح هنگام تعادل
                </label>
                <input
                  type="text"
                  value={balanceDraft.explanation}
                  onChange={(e) =>
                    setBalanceDraft((prev) => ({ ...prev, explanation: e.target.value }))
                  }
                  className="w-full rounded-xl border border-stone-300 bg-white px-3 py-2 text-sm text-stone-900"
                />
              </div>
            </div>

            <div className="space-y-2">
              <div className="flex items-center justify-between gap-2">
                <p className="text-xs font-extrabold text-stone-800">
                  وزنه‌های آزمایشگاه (برچسب نمایشی و مقدار عددی یا کسری مثل 1/4)
                </p>
                <button
                  type="button"
                  onClick={() =>
                    setBalanceDraft((prev) => ({
                      ...prev,
                      tokens: [...prev.tokens, { label: '', valueInput: '' }],
                    }))
                  }
                  className="inline-flex items-center gap-1 rounded-lg border border-teal-700 bg-white px-2.5 py-1 text-xs font-bold text-teal-800 cursor-pointer"
                >
                  <Plus className="h-3.5 w-3.5" />
                  <span>افزودن وزنه</span>
                </button>
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                {balanceDraft.tokens.map((tk, idx) => (
                  <div
                    key={idx}
                    className="flex items-center gap-2 rounded-xl border border-stone-200 bg-white p-2"
                  >
                    <input
                      type="text"
                      value={tk.label}
                      onChange={(e) =>
                        setBalanceDraft((prev) => ({
                          ...prev,
                          tokens: prev.tokens.map((t, i) =>
                            i === idx ? { ...t, label: e.target.value } : t
                          ),
                        }))
                      }
                      placeholder="برچسب (مثلاً ۱/۲)"
                      className="flex-1 min-w-0 rounded-lg border border-stone-200 px-2.5 py-1.5 text-xs font-bold"
                    />
                    <input
                      type="text"
                      dir="ltr"
                      value={tk.valueInput}
                      onChange={(e) =>
                        setBalanceDraft((prev) => ({
                          ...prev,
                          tokens: prev.tokens.map((t, i) =>
                            i === idx ? { ...t, valueInput: e.target.value } : t
                          ),
                        }))
                      }
                      placeholder="1/2 یا 0.5"
                      className="w-24 rounded-lg border border-stone-200 px-2.5 py-1.5 text-xs font-mono"
                    />
                    {balanceDraft.tokens.length > 2 && (
                      <button
                        type="button"
                        onClick={() =>
                          setBalanceDraft((prev) => ({
                            ...prev,
                            tokens: prev.tokens.filter((_, i) => i !== idx),
                          }))
                        }
                        aria-label="حذف وزنه"
                        className="p-1 text-stone-400 hover:text-rose-600 cursor-pointer"
                      >
                        <Trash2 className="h-4 w-4" />
                      </button>
                    )}
                  </div>
                ))}
              </div>
            </div>
          </div>
        )}

        <div className="flex flex-wrap items-center justify-between gap-3 pt-1">
          <p className="text-xs text-stone-500">
            محتوای طراحی‌شده فقط برای دانش‌آموزان کلاس‌های انتخاب‌شده ذخیره و نمایش داده می‌شود.
          </p>
          <button
            type="submit"
            disabled={saving || classrooms.length === 0}
            className="inline-flex items-center gap-2 rounded-xl bg-teal-700 hover:bg-teal-800 disabled:opacity-60 px-6 py-2.5 text-sm font-extrabold text-white cursor-pointer whitespace-nowrap shrink-0"
          >
            <Plus className="h-4 w-4" />
            <span>
              {saving
                ? 'در حال ذخیره...'
                : editingId
                  ? 'ذخیره تغییرات بسته بازی'
                  : 'ثبت و ارسال به کلاس‌های انتخاب‌شده'}
            </span>
          </button>
        </div>
      </form>

      {/* 3. Saved Teacher Arcade Packs List */}
      <section className="rounded-2xl border border-[#E5DAC5] bg-white p-6 space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <h3 className="text-base font-extrabold text-stone-900 tabular-nums">
            بسته‌های بازی ساخته‌شده توسط شما ({formatPersianDigits(arcadePacks.length)})
          </h3>
          <select
            value={filterGame}
            onChange={(e) => setFilterGame(e.target.value as ArcadeGameId | 'all')}
            className="rounded-xl border border-stone-300 bg-white px-3 py-1.5 text-xs font-bold text-stone-800"
          >
            <option value="all">همه بازی‌ها</option>
            {ALLOWED_ARCADE_GAME_IDS.map((id) => (
              <option key={id} value={id}>
                {ARCADE_GAME_LABELS[id].title}
              </option>
            ))}
          </select>
        </div>

        {filteredPacks.length === 0 ? (
          <div className="py-8 text-center space-y-1.5">
            <p className="text-sm font-bold text-stone-800">
              هنوز مرحله اختصاصی برای این بازی نساخته‌اید
            </p>
            <p className="text-xs text-stone-500">
              متن درس را به هوش مصنوعی بدهید یا از فرم بالا سؤال‌ها را بسازید و کلاس هدف را مشخص کنید.
            </p>
          </div>
        ) : (
          <div className="divide-y divide-[#F1E8D8]">
            {filteredPacks.map((pack) => {
              const Icon = GAME_ICONS[pack.gameId] || Gamepad2;
              const gameMeta = ARCADE_GAME_LABELS[pack.gameId];
              const subjectTitle = getArcadeSubjectTitle(pack.bookId);
              const isBusy = busyPackId === pack.id;

              return (
                <div
                  key={pack.id}
                  className="py-4 first:pt-0 last:pb-0 flex flex-wrap items-center justify-between gap-3"
                >
                  <div className="space-y-1 min-w-0">
                    <div className="flex flex-wrap items-center gap-2">
                      <Icon className="h-4 w-4 text-teal-700 shrink-0" />
                      <h4 className="text-sm sm:text-base font-extrabold text-stone-900">
                        {pack.title}
                      </h4>
                      <span
                        className={`text-xs font-extrabold ${
                          pack.isActive ? 'text-emerald-700' : 'text-stone-400'
                        }`}
                      >
                        {pack.isActive ? 'فعال در بازی' : 'غیرفعال'}
                      </span>
                    </div>
                    <p className="text-xs text-stone-500 tabular-nums">
                      {gameMeta?.title} · {subjectTitle} · پایه{' '}
                      {formatPersianDigits(pack.gradeId)} ·{' '}
                      {pack.classroomName ? `کلاس ${pack.classroomName}` : 'کلاس اختصاصی'}
                    </p>
                  </div>

                  <div className="flex flex-wrap items-center gap-1.5">
                    <button
                      type="button"
                      disabled={isBusy}
                      onClick={() => startEditingPack(pack)}
                      className="inline-flex items-center gap-1 rounded-lg border border-stone-300 bg-white hover:bg-stone-50 px-2.5 py-1.5 text-xs font-bold text-stone-800 cursor-pointer whitespace-nowrap shrink-0"
                    >
                      <Pencil className="h-3.5 w-3.5" />
                      <span>ویرایش</span>
                    </button>
                    <button
                      type="button"
                      disabled={isBusy}
                      onClick={() => handleToggleActive(pack)}
                      className={`inline-flex items-center gap-1 rounded-lg px-2.5 py-1.5 text-xs font-bold cursor-pointer whitespace-nowrap shrink-0 ${
                        pack.isActive
                          ? 'border border-amber-300 bg-amber-50 hover:bg-amber-100 text-amber-900'
                          : 'border border-emerald-300 bg-emerald-50 hover:bg-emerald-100 text-emerald-900'
                      }`}
                    >
                      <Power className="h-3.5 w-3.5" />
                      <span>{pack.isActive ? 'مخفی کردن' : 'فعال‌سازی'}</span>
                    </button>
                    <button
                      type="button"
                      disabled={isBusy}
                      onClick={() => handleDeletePack(pack)}
                      className="inline-flex items-center gap-1 rounded-lg border border-rose-200 bg-rose-50 hover:bg-rose-100 px-2.5 py-1.5 text-xs font-bold text-rose-800 cursor-pointer whitespace-nowrap shrink-0"
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                      <span>حذف</span>
                    </button>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </section>
    </div>
  );
}
