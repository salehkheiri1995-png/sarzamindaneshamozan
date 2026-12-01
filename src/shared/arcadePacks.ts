export type ArcadeGameId =
  | 'castle_defense'
  | 'word_science_hunt'
  | 'balance_lab'
  | 'space_rocket'
  | 'memory_match'
  | 'garden_sorter';

export const ALLOWED_ARCADE_GAME_IDS: ArcadeGameId[] = [
  'castle_defense',
  'word_science_hunt',
  'balance_lab',
  'space_rocket',
  'memory_match',
  'garden_sorter',
];

export const ARCADE_SUBJECT_OPTIONS = [
  { id: 'math', title: 'ریاضی' },
  { id: 'persian', title: 'فارسی و نگارش' },
  { id: 'science', title: 'علوم تجربی' },
  { id: 'social', title: 'مطالعات اجتماعی' },
  { id: 'quran_hedyeh', title: 'قرآن و هدیه‌های آسمان' },
  { id: 'english', title: 'زبان انگلیسی و واژگان' },
  { id: 'art', title: 'هنر، کاروفناوری و خلاقیت' },
  { id: 'general', title: 'مهارت‌های زندگی و سایر دروس' },
] as const;

export type ArcadeBookId = (typeof ARCADE_SUBJECT_OPTIONS)[number]['id'];

export const ALLOWED_ARCADE_BOOK_IDS: string[] = ARCADE_SUBJECT_OPTIONS.map((s) => s.id);

export function getArcadeSubjectTitle(bookId: string): string {
  return ARCADE_SUBJECT_OPTIONS.find((s) => s.id === bookId)?.title || bookId;
}

export interface CastleDefensePackConfig {
  rulePrompt: string;
  learningTip: string;
  targets: Array<{ label: string; isTarget: boolean }>;
}

export interface WordSciencePackConfig {
  categoryLabel: string;
  prompt: string;
  learningNote: string;
  items: Array<{ label: string; isCorrect: boolean }>;
}

export interface BalanceLabPackConfig {
  title: string;
  targetLabel: string;
  targetValue: number;
  hint: string;
  explanation: string;
  tokens: Array<{ label: string; value: number }>;
}

export interface SpaceRocketPackConfig {
  planetName: string;
  gates: Array<{
    prompt: string;
    options: [string, string, string];
    correctLane: 0 | 1 | 2;
    explanation: string;
  }>;
}

export interface MemoryMatchPackConfig {
  subtitle: string;
  pairs: Array<{
    left: string;
    right: string;
    explanation: string;
  }>;
}

export interface GardenSorterPackConfig {
  prompt: string;
  leftBasketLabel: string;
  leftBasketHint: string;
  rightBasketLabel: string;
  rightBasketHint: string;
  items: Array<{
    label: string;
    basket: 'left' | 'right';
    reason: string;
  }>;
}

export type ArcadePackConfig =
  | CastleDefensePackConfig
  | WordSciencePackConfig
  | BalanceLabPackConfig
  | SpaceRocketPackConfig
  | MemoryMatchPackConfig
  | GardenSorterPackConfig;

export interface TeacherArcadePackRow {
  id: number;
  teacherUid: string;
  classroomId: number | null;
  classroomName?: string | null;
  teacherName?: string | null;
  gradeId: number;
  gameId: ArcadeGameId;
  bookId: string;
  title: string;
  config: ArcadePackConfig;
  isActive: boolean;
  createdAt?: string | null;
  updatedAt?: string | null;
}

export const ARCADE_GAME_LABELS: Record<
  ArcadeGameId,
  { title: string; subtitle: string; editorHint: string }
> = {
  castle_defense: {
    title: 'دفاع از قلعه دانش',
    subtitle: 'گوی‌های در حال سقوط',
    editorHint: 'قانون موج و متن گوی‌های درست و گمراه‌کننده را مشخص کنید.',
  },
  word_science_hunt: {
    title: 'شکارچی واژه‌ها و علوم',
    subtitle: 'کارت‌های روی تسمه متحرک',
    editorHint: 'واژه‌ها، املا یا مفاهیم علمی درست و تله را روی نوار متحرک بچینید.',
  },
  space_rocket: {
    title: 'موشک‌سواری سیاره‌های دانش',
    subtitle: 'دروازه‌های سه‌مسیره فضایی',
    editorHint: 'پرسش هر دروازه فضایی و ۳ گزینه مسیر پرواز را طراحی کنید.',
  },
  memory_match: {
    title: 'جفت‌سازی جادویی و کشف گنج',
    subtitle: 'کارت‌های حافظه سه‌بعدی',
    editorHint: 'جفت کارت‌های هم‌معنی، سؤال و جواب یا کسر و معادل بسازید.',
  },
  garden_sorter: {
    title: 'باغبان هوشمند و گلخانه دانش',
    subtitle: 'دسته‌بندی کارت‌ها در دو سبد',
    editorHint: 'نام دو سبد گلخانه و کارت‌هایی که باید در هر سبد قرار بگیرند را بنویسید.',
  },
  balance_lab: {
    title: 'ترازوی تعادل و کسرها',
    subtitle: 'آزمایشگاه وزنه‌ها و کسر',
    editorHint: 'مقدار هدف سمت چپ ترازو و وزنه‌های عددی یا کسری قابل انتخاب را تعریف کنید.',
  },
};

function cleanStr(val: unknown, maxLen: number): string {
  return String(val ?? '').trim().slice(0, maxLen);
}

export function validateAndNormalizeArcadePackConfig(
  gameId: ArcadeGameId,
  raw: unknown
): { ok: true; config: ArcadePackConfig } | { ok: false; error: string } {
  if (!raw || typeof raw !== 'object') {
    return { ok: false, error: 'اطلاعات تنظیمات بازی نامعتبر است.' };
  }
  const obj = raw as Record<string, unknown>;

  if (gameId === 'castle_defense') {
    const rulePrompt = cleanStr(obj.rulePrompt, 180);
    const learningTip = cleanStr(obj.learningTip, 260) || rulePrompt;
    const rawTargets = Array.isArray(obj.targets) ? obj.targets : [];
    const targets = rawTargets
      .map((t) => {
        const rec = (t && typeof t === 'object' ? t : {}) as Record<string, unknown>;
        return {
          label: cleanStr(rec.label, 48),
          isTarget: Boolean(rec.isTarget),
        };
      })
      .filter((t) => t.label.length > 0)
      .slice(0, 16);

    const correctCount = targets.filter((t) => t.isTarget).length;
    const decoyCount = targets.filter((t) => !t.isTarget).length;
    if (!rulePrompt) {
      return { ok: false, error: 'قانون یا پرسش موج قلعه را وارد کنید.' };
    }
    if (correctCount < 2 || decoyCount < 1) {
      return {
        ok: false,
        error: 'حداقل ۲ گوی هدف درست و ۱ گوی اشتباه برای بازی قلعه لازم است.',
      };
    }
    return { ok: true, config: { rulePrompt, learningTip, targets } };
  }

  if (gameId === 'word_science_hunt') {
    const categoryLabel = cleanStr(obj.categoryLabel, 80) || 'مأموریت طراحی معلم';
    const prompt = cleanStr(obj.prompt, 180);
    const learningNote = cleanStr(obj.learningNote, 260) || prompt;
    const rawItems = Array.isArray(obj.items) ? obj.items : [];
    const items = rawItems
      .map((t) => {
        const rec = (t && typeof t === 'object' ? t : {}) as Record<string, unknown>;
        return {
          label: cleanStr(rec.label, 52),
          isCorrect: Boolean(rec.isCorrect),
        };
      })
      .filter((t) => t.label.length > 0)
      .slice(0, 16);

    const correctCount = items.filter((i) => i.isCorrect).length;
    const trapCount = items.filter((i) => !i.isCorrect).length;
    if (!prompt) {
      return { ok: false, error: 'متن راهنمای شکار کارت‌ها را وارد کنید.' };
    }
    if (correctCount < 2 || trapCount < 1) {
      return {
        ok: false,
        error: 'حداقل ۲ کارت درست و ۱ کارت تله روی تسمه لازم است.',
      };
    }
    return { ok: true, config: { categoryLabel, prompt, learningNote, items } };
  }

  if (gameId === 'space_rocket') {
    const planetName = cleanStr(obj.planetName, 60) || 'سیاره دانش کلاس';
    const rawGates = Array.isArray(obj.gates) ? obj.gates : [];
    const gates = rawGates
      .map((g) => {
        const rec = (g && typeof g === 'object' ? g : {}) as Record<string, unknown>;
        const optsRaw = Array.isArray(rec.options) ? rec.options : [];
        const options: [string, string, string] = [
          cleanStr(optsRaw[0], 60),
          cleanStr(optsRaw[1], 60),
          cleanStr(optsRaw[2], 60),
        ];
        const laneNum = Number(rec.correctLane);
        const correctLane: 0 | 1 | 2 = laneNum === 1 ? 1 : laneNum === 2 ? 2 : 0;
        return {
          prompt: cleanStr(rec.prompt, 180),
          options,
          correctLane,
          explanation: cleanStr(rec.explanation, 220) || 'پاسخ درست انتخاب شد!',
        };
      })
      .filter((g) => g.prompt && g.options[0] && g.options[1] && g.options[2])
      .slice(0, 10);

    if (gates.length < 2) {
      return {
        ok: false,
        error: 'حداقل ۲ دروازه فضایی با ۳ گزینه کامل برای بازی موشک لازم است.',
      };
    }
    return { ok: true, config: { planetName, gates } };
  }

  if (gameId === 'memory_match') {
    const subtitle = cleanStr(obj.subtitle, 180) || 'کارت‌های هم‌ارز را به هم وصل کن!';
    const rawPairs = Array.isArray(obj.pairs) ? obj.pairs : [];
    const pairs = rawPairs
      .map((p) => {
        const rec = (p && typeof p === 'object' ? p : {}) as Record<string, unknown>;
        const left = cleanStr(rec.left, 64);
        const right = cleanStr(rec.right, 64);
        return {
          left,
          right,
          explanation: cleanStr(rec.explanation, 220) || `«${left}» با «${right}» جفت است.`,
        };
      })
      .filter((p) => p.left && p.right)
      .slice(0, 8);

    if (pairs.length < 3) {
      return {
        ok: false,
        error: 'حداقل ۳ جفت کارت (۶ کارت) برای بازی حافظه لازم است.',
      };
    }
    return { ok: true, config: { subtitle, pairs } };
  }

  if (gameId === 'garden_sorter') {
    const prompt = cleanStr(obj.prompt, 180) || 'هر کارت را در سبد درست بینداز!';
    const leftBasketLabel = cleanStr(obj.leftBasketLabel, 60);
    const leftBasketHint = cleanStr(obj.leftBasketHint, 80);
    const rightBasketLabel = cleanStr(obj.rightBasketLabel, 60);
    const rightBasketHint = cleanStr(obj.rightBasketHint, 80);
    const rawItems = Array.isArray(obj.items) ? obj.items : [];
    const items = rawItems
      .map((it) => {
        const rec = (it && typeof it === 'object' ? it : {}) as Record<string, unknown>;
        const basket: 'left' | 'right' = rec.basket === 'right' ? 'right' : 'left';
        return {
          label: cleanStr(rec.label, 64),
          basket,
          reason: cleanStr(rec.reason, 220) || 'دسته‌بندی درست انجام شد!',
        };
      })
      .filter((it) => it.label.length > 0)
      .slice(0, 12);

    if (!leftBasketLabel || !rightBasketLabel) {
      return { ok: false, error: 'عنوان هر دو سبد گلخانه را وارد کنید.' };
    }
    if (items.length < 3) {
      return { ok: false, error: 'حداقل ۳ کارت برای دسته‌بندی در گلخانه لازم است.' };
    }
    return {
      ok: true,
      config: {
        prompt,
        leftBasketLabel,
        leftBasketHint,
        rightBasketLabel,
        rightBasketHint,
        items,
      },
    };
  }

  // balance_lab
  const title = cleanStr(obj.title, 100) || 'آزمایش تعادل طراحی معلم';
  const targetLabel = cleanStr(obj.targetLabel, 48);
  const targetValue = Number(obj.targetValue);
  const hint = cleanStr(obj.hint, 220) || 'وزنه‌هایی را انتخاب کن که مجموعشان برابر هدف شود.';
  const explanation = cleanStr(obj.explanation, 240) || 'آفرین! ترازو به تعادل رسید.';
  const rawTokens = Array.isArray(obj.tokens) ? obj.tokens : [];
  const tokens = rawTokens
    .map((t) => {
      const rec = (t && typeof t === 'object' ? t : {}) as Record<string, unknown>;
      return {
        label: cleanStr(rec.label, 24),
        value: Number(rec.value),
      };
    })
    .filter((t) => t.label && Number.isFinite(t.value) && t.value > 0)
    .slice(0, 8);

  if (!targetLabel || !Number.isFinite(targetValue) || targetValue <= 0) {
    return { ok: false, error: 'برچسب و مقدار عددی معتبر (بزرگ‌تر از صفر) برای هدف ترازو لازم است.' };
  }
  if (tokens.length < 2) {
    return { ok: false, error: 'حداقل ۲ وزنه عددی یا کسری معتبر برای ترازو تعریف کنید.' };
  }
  return {
    ok: true,
    config: { title, targetLabel, targetValue, hint, explanation, tokens },
  };
}
