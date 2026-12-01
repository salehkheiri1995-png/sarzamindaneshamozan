import { formatPersianDigits } from '../../../shared/curriculum';

export interface CastleWaveConfig {
  waveNumber: number;
  title: string;
  rulePrompt: string;
  learningTip: string;
  targets: Array<{ label: string; isTarget: boolean }>;
}

export interface WordScienceRound {
  id: string;
  categoryLabel: string;
  bookId: 'persian' | 'science';
  prompt: string;
  learningNote: string;
  items: Array<{ label: string; isCorrect: boolean }>;
}

export interface BalanceToken {
  id: string;
  label: string;
  value: number;
  colorClass: string;
}

export interface BalanceLevel {
  levelNumber: number;
  title: string;
  targetLabel: string;
  targetValue: number;
  visualType: 'fraction' | 'number';
  denominator?: number;
  numerator?: number;
  hint: string;
  explanation: string;
  tokens: BalanceToken[];
}

export function getCastleWavesForGrade(gradeId: number): CastleWaveConfig[] {
  if (gradeId <= 2) {
    return [
      {
        waveNumber: 1,
        title: 'موج اول · جادوی عدد ۱۰',
        rulePrompt: 'گوی‌هایی را بزن که حاصل جمع آن‌ها برابر با ۱۰ می‌شود!',
        learningTip: '۵ + ۵ = ۱۰، ۶ + ۴ = ۱۰، ۷ + ۳ = ۱۰ و ۸ + ۲ = ۱۰ جفت‌های طلایی ۱۰ هستند!',
        targets: [
          { label: '۶ + ۴', isTarget: true },
          { label: '۷ + ۳', isTarget: true },
          { label: '۵ + ۳', isTarget: false },
          { label: '۸ + ۲', isTarget: true },
          { label: '۴ + ۴', isTarget: false },
          { label: '۹ + ۱', isTarget: true },
          { label: '۷ + ۲', isTarget: false },
        ],
      },
      {
        waveNumber: 2,
        title: 'موج دوم · تفریق سریع تا ۱۵',
        rulePrompt: 'گوی‌هایی را بزن که جواب آن‌ها برابر با ۷ است!',
        learningTip: 'برای پیدا کردن جواب تفریق، از عدد کوچک‌تر تا عدد بزرگ‌تر بشمار!',
        targets: [
          { label: '۱۰ - ۳', isTarget: true },
          { label: '۱۲ - ۵', isTarget: true },
          { label: '۹ - ۳', isTarget: false },
          { label: '۱۴ - ۷', isTarget: true },
          { label: '۱۱ - ۴', isTarget: true },
          { label: '۱۵ - ۶', isTarget: false },
          { label: '۸ - ۲', isTarget: false },
        ],
      },
      {
        waveNumber: 3,
        title: 'موج نهایی · الگو و دو برابرها',
        rulePrompt: 'فقط عددهای زوج را شکار کن!',
        learningTip: 'عددهای زوج با ۰، ۲، ۴، ۶ و ۸ تمام می‌شوند و می‌توان آن‌ها را به دو دسته مساوی تقسیم کرد.',
        targets: [
          { label: '۱۲', isTarget: true },
          { label: '۱۷', isTarget: false },
          { label: '۲۴', isTarget: true },
          { label: '۱۹', isTarget: false },
          { label: '۳۶', isTarget: true },
          { label: '۲۸', isTarget: true },
          { label: '۳۱', isTarget: false },
        ],
      },
    ];
  }

  if (gradeId <= 4) {
    return [
      {
        waveNumber: 1,
        title: 'موج اول · نبرد جدول ضرب',
        rulePrompt: 'عبارت‌هایی را بزن که حاصل آن‌ها برابر با ۲۴ می‌شود!',
        learningTip: 'عدد ۲۴ هم از ۳ × ۸، هم از ۴ × ۶ و هم از ۲ × ۱۲ به دست می‌آید!',
        targets: [
          { label: '۴ × ۶', isTarget: true },
          { label: '۳ × ۸', isTarget: true },
          { label: '۵ × ۵', isTarget: false },
          { label: '۶ × ۴', isTarget: true },
          { label: '۷ × ۳', isTarget: false },
          { label: '۲ × ۱۲', isTarget: true },
          { label: '۴ × ۷', isTarget: false },
        ],
      },
      {
        waveNumber: 2,
        title: 'موج دوم · کسرهای مساوی ½',
        rulePrompt: 'کسرهایی را بزن که دقیقاً برابر با نصف (۱/۲) هستند!',
        learningTip: 'هر وقت صورت کسر دقیقاً نصف مخرج باشد، آن کسر مساوی ۱/۲ است؛ مثل ۲/۴، ۳/۶ و ۵/۱۰.',
        targets: [
          { label: '۲/۴', isTarget: true },
          { label: '۳/۶', isTarget: true },
          { label: '۲/۵', isTarget: false },
          { label: '۴/۸', isTarget: true },
          { label: '۵/۱۰', isTarget: true },
          { label: '۳/۸', isTarget: false },
          { label: '۲/۳', isTarget: false },
        ],
      },
      {
        waveNumber: 3,
        title: 'موج نهایی · تقسیم و محیط',
        rulePrompt: 'عبارت‌هایی را بزن که جواب آن‌ها برابر با ۸ می‌شود!',
        learningTip: 'تقسیم برعکس ضرب است؛ مثلاً چون ۷ × ۸ = ۵۶ است، پس ۵۶ ÷ ۷ = ۸ می‌شود.',
        targets: [
          { label: '۳۲ ÷ ۴', isTarget: true },
          { label: '۵۶ ÷ ۷', isTarget: true },
          { label: '۴۵ ÷ ۵', isTarget: false },
          { label: '۴۸ ÷ ۶', isTarget: true },
          { label: '۶۴ ÷ ۸', isTarget: true },
          { label: '۵۴ ÷ ۹', isTarget: false },
          { label: '۷۲ ÷ ۸', isTarget: false },
        ],
      },
    ];
  }

  // Grades 5-6
  return [
    {
      waveNumber: 1,
      title: 'موج اول · شکار اعداد اول',
      rulePrompt: 'فقط اعداد اول (دارای دقیقاً دو شمارنده) را بزن!',
      learningTip: 'عدد اول فقط بر ۱ و خودش بخش‌پذیر است؛ عدد ۱ اول نیست و تنها عدد اول زوج ۲ است.',
      targets: [
        { label: '۱۳', isTarget: true },
        { label: '۱۷', isTarget: true },
        { label: '۱۵', isTarget: false },
        { label: '۱۹', isTarget: true },
        { label: '۲۱', isTarget: false },
        { label: '۲۳', isTarget: true },
        { label: '۲۷', isTarget: false },
      ],
    },
    {
      waveNumber: 2,
      title: 'موج دوم · درصد و اعشار هم‌ارز',
      rulePrompt: 'مقدارهای برابر با ۷۵٪ (سه‌چهارم) را بزن!',
      learningTip: '۷۵٪ یعنی ۷۵ از ۱۰۰ که با ساده کردن برابر ۳/۴ یا ۰٫۷۵ می‌شود.',
      targets: [
        { label: '۳/۴', isTarget: true },
        { label: '۰٫۷۵', isTarget: true },
        { label: '۰٫۵', isTarget: false },
        { label: '۷۵/۱۰۰', isTarget: true },
        { label: '۶/۸', isTarget: true },
        { label: '۲/۵', isTarget: false },
        { label: '۰٫۲۵', isTarget: false },
      ],
    },
    {
      waveNumber: 3,
      title: 'موج نهایی · محاسبه ذهنی سریع',
      rulePrompt: 'عبارت‌هایی را بزن که حاصل آن‌ها برابر با ۳۶ می‌شود!',
      learningTip: 'در عبارت‌های ترکیبی، اول ضرب و تقسیم را انجام بده و بعد جمع و تفریق!',
      targets: [
        { label: '۴ × ۹', isTarget: true },
        { label: '۶ × ۶', isTarget: true },
        { label: '۵ × ۷', isTarget: false },
        { label: '۴۰ - ۴', isTarget: true },
        { label: '۷۲ ÷ ۲', isTarget: true },
        { label: '۴ × ۸', isTarget: false },
        { label: '۵۰ - ۱۲', isTarget: false },
      ],
    },
  ];
}

export function getWordScienceRoundsForGrade(gradeId: number): WordScienceRound[] {
  if (gradeId <= 2) {
    return [
      {
        id: 'ws_g1_1',
        categoryLabel: 'فارسی · املای درست',
        bookId: 'persian',
        prompt: 'فقط واژه‌هایی را بگیر که املای درست دارند!',
        learningNote: '«باران»، «خورشید» و «کتابخانه» املای درست دارند؛ مراقب حرف‌های هم‌صدا باش!',
        items: [
          { label: 'خورشید', isCorrect: true },
          { label: 'خورشد', isCorrect: false },
          { label: 'باران', isCorrect: true },
          { label: 'سپید', isCorrect: true },
          { label: 'ثپید', isCorrect: false },
          { label: 'درخت', isCorrect: true },
          { label: 'دِرَخط', isCorrect: false },
        ],
      },
      {
        id: 'ws_g1_2',
        categoryLabel: 'علوم · موجودات زنده',
        bookId: 'science',
        prompt: 'فقط موجودات زنده را جمع‌آوری کن!',
        learningNote: 'موجودات زنده رشد می‌کنند، نفس می‌کشند و غذا می‌خورند؛ مثل گیاهان و جانوران.',
        items: [
          { label: 'گنجشک', isCorrect: true },
          { label: 'سنگ', isCorrect: false },
          { label: 'درخت سیب', isCorrect: true },
          { label: 'مداد', isCorrect: false },
          { label: 'پروانه', isCorrect: true },
          { label: 'ماهی', isCorrect: true },
          { label: 'لیوان', isCorrect: false },
        ],
      },
      {
        id: 'ws_g1_3',
        categoryLabel: 'فارسی · متضادها',
        bookId: 'persian',
        prompt: 'کلمه‌هایی را بگیر که متضاد «بزرگ» یا «شب» باشند!',
        learningNote: 'متضاد «بزرگ» کلمه «کوچک» و متضاد «شب» کلمه «روز» است.',
        items: [
          { label: 'کوچک', isCorrect: true },
          { label: 'روز', isCorrect: true },
          { label: 'تاریک', isCorrect: false },
          { label: 'ریز', isCorrect: true },
          { label: 'خواب', isCorrect: false },
          { label: 'سپیده', isCorrect: true },
          { label: 'سنگین', isCorrect: false },
        ],
      },
    ];
  }

  if (gradeId <= 4) {
    return [
      {
        id: 'ws_g4_1',
        categoryLabel: 'فارسی · شکار املای صحیح',
        bookId: 'persian',
        prompt: 'واژه‌هایی را بگیر که املای کاملاً درست دارند!',
        learningNote: '«سپاسگزار»، «حیاط خانه» و «خواربار» با این حروف نوشته می‌شوند.',
        items: [
          { label: 'سپاسگزار', isCorrect: true },
          { label: 'سپاسگذار', isCorrect: false },
          { label: 'حیاط مدرسه', isCorrect: true },
          { label: 'حیات مدرسه', isCorrect: false },
          { label: 'پژوهشگر', isCorrect: true },
          { label: 'صداقت', isCorrect: true },
          { label: 'ثداقت', isCorrect: false },
        ],
      },
      {
        id: 'ws_g4_2',
        categoryLabel: 'علوم · مدار و رسانای برق',
        bookId: 'science',
        prompt: 'فقط مواد «رسانای الکتریکی» (عبوردهنده برق) را بگیر!',
        learningNote: 'فلزاتی مثل مس، آهن، آلومینیوم و نقره رسانای برق هستند؛ پلاستیک و چوب خشک نارسانا هستند.',
        items: [
          { label: 'سیم مسی', isCorrect: true },
          { label: 'خط‌کش پلاستیکی', isCorrect: false },
          { label: 'میخ آهنی', isCorrect: true },
          { label: 'قاشق فلزی', isCorrect: true },
          { label: 'پاک‌کن', isCorrect: false },
          { label: 'فویل آلومینیومی', isCorrect: true },
          { label: 'چوب خشک', isCorrect: false },
        ],
      },
      {
        id: 'ws_g4_3',
        categoryLabel: 'فارسی · هم‌خانواده و معنی',
        bookId: 'persian',
        prompt: 'هم‌خانواده‌های واژه «علم» یا «شکر» را شکار کن!',
        learningNote: 'هم‌خانواده‌ها حروف اصلی مشترک و معنای نزدیک به هم دارند؛ مثل علم، عالم، معلم، علوم.',
        items: [
          { label: 'معلم', isCorrect: true },
          { label: 'علوم', isCorrect: true },
          { label: 'عالم', isCorrect: true },
          { label: 'قلم', isCorrect: false },
          { label: 'شاکر', isCorrect: true },
          { label: 'شیرین', isCorrect: false },
          { label: 'پرچم', isCorrect: false },
        ],
      },
    ];
  }

  // Grades 5-6
  return [
    {
      id: 'ws_g6_1',
      categoryLabel: 'فارسی · واژگان و املا',
      bookId: 'persian',
      prompt: 'واژه‌هایی با املای درست را شکار کن!',
      learningNote: 'دقت کن: «تحصیل»، «تضمین» و «مواظبت» با حروف صحیح عربی در فارسی به کار می‌روند.',
      items: [
        { label: 'انضباط', isCorrect: true },
        { label: 'انزباط', isCorrect: false },
        { label: 'مسئولیت', isCorrect: true },
        { label: 'شکیبایی', isCorrect: true },
        { label: 'مواظبت', isCorrect: true },
        { label: 'موازبت', isCorrect: false },
        { label: 'تحصل', isCorrect: false },
      ],
    },
    {
      id: 'ws_g6_2',
      categoryLabel: 'علوم · انرژی‌های تجدیدپذیر',
      bookId: 'science',
      prompt: 'فقط منابع «انرژی تجدیدپذیر و پاک» را بگیر!',
      learningNote: 'خورشید، باد، آب و زمین‌گرمایی انرژی‌های تجدیدپذیرند؛ نفت، زغال‌سنگ و بنزین سوخت فسیلی هستند.',
      items: [
        { label: 'انرژی خورشیدی', isCorrect: true },
        { label: 'توربین بادی', isCorrect: true },
        { label: 'نفت خام', isCorrect: false },
        { label: 'برق‌آبی سد', isCorrect: true },
        { label: 'زغال‌سنگ', isCorrect: false },
        { label: 'گرمای زمین', isCorrect: true },
        { label: 'گازوئیل', isCorrect: false },
      ],
    },
    {
      id: 'ws_g6_3',
      categoryLabel: 'فارسی · آرایه و نقش واژه',
      bookId: 'persian',
      prompt: 'ترکیب‌هایی که دارای «تشبیه» هستند را بگیر!',
      learningNote: 'در تشبیه یک چیز به چیز دیگر مانند می‌شود؛ مثل «مثل خورشید»، «چون آینه» و «به سپیدی برف».',
      items: [
        { label: 'چون آینه پاک', isCorrect: true },
        { label: 'مانند سرو استوار', isCorrect: true },
        { label: 'دیروز به مدرسه رفتم', isCorrect: false },
        { label: 'همچو باران مهربان', isCorrect: true },
        { label: 'مثل الماس درخشان', isCorrect: true },
        { label: 'کتاب روی میز است', isCorrect: false },
        { label: 'امروز هوا خنک شد', isCorrect: false },
      ],
    },
  ];
}

export function getBalanceLevelsForGrade(gradeId: number): BalanceLevel[] {
  if (gradeId <= 2) {
    return [
      {
        levelNumber: 1,
        title: 'مرحله ۱ · تعادل سبد اعداد',
        targetLabel: formatPersianDigits(12),
        targetValue: 12,
        visualType: 'number',
        hint: 'وزنه‌هایی را انتخاب کن که مجموعشان دقیقاً ۱۲ شود.',
        explanation: 'آفرین! ۵ + ۵ + ۲ = ۱۲ و ترازو کاملاً متعادل شد.',
        tokens: [
          { id: 't1', label: '۵', value: 5, colorClass: 'bg-amber-500 text-stone-950' },
          { id: 't2', label: '۵', value: 5, colorClass: 'bg-teal-600 text-white' },
          { id: 't3', label: '۳', value: 3, colorClass: 'bg-indigo-600 text-white' },
          { id: 't4', label: '۲', value: 2, colorClass: 'bg-emerald-600 text-white' },
        ],
      },
      {
        levelNumber: 2,
        title: 'مرحله ۲ · بسته‌های ده‌تایی',
        targetLabel: formatPersianDigits(25),
        targetValue: 25,
        visualType: 'number',
        hint: 'دو بسته ۱۰ تایی و یک وزنه ۵ تایی چه عددی می‌سازند؟',
        explanation: '۱۰ + ۱۰ + ۵ = ۲۵! هر دو دسته ده‌تایی برابر با ۲۰ و با ۵ برابر ۲۵ می‌شود.',
        tokens: [
          { id: 't1', label: '۱۰', value: 10, colorClass: 'bg-teal-600 text-white' },
          { id: 't2', label: '۱۰', value: 10, colorClass: 'bg-teal-600 text-white' },
          { id: 't3', label: '۵', value: 5, colorClass: 'bg-amber-500 text-stone-950' },
          { id: 't4', label: '۴', value: 4, colorClass: 'bg-rose-600 text-white' },
          { id: 't5', label: '۱', value: 1, colorClass: 'bg-indigo-600 text-white' },
        ],
      },
      {
        levelNumber: 3,
        title: 'مرحله ۳ · نیمه و تمام',
        targetLabel: '۱ واحد کامل',
        targetValue: 1,
        visualType: 'fraction',
        numerator: 2,
        denominator: 2,
        hint: 'دو نیمه (۱/۲) کنار هم یک واحد کامل می‌سازند.',
        explanation: '۱/۲ + ۱/۲ = ۲/۲ = ۱ واحد کامل!',
        tokens: [
          { id: 'f1', label: '۱/۲', value: 0.5, colorClass: 'bg-teal-600 text-white' },
          { id: 'f2', label: '۱/۲', value: 0.5, colorClass: 'bg-teal-600 text-white' },
          { id: 'f3', label: '۱/۴', value: 0.25, colorClass: 'bg-amber-500 text-stone-950' },
        ],
      },
      {
        levelNumber: 4,
        title: 'مرحله ۴ · جمع سه عدد',
        targetLabel: formatPersianDigits(18),
        targetValue: 18,
        visualType: 'number',
        hint: 'ابتدا عددی را بردار که به ۱۰ نزدیک شود!',
        explanation: '۸ + ۶ + ۴ = ۱۸ (چون ۶ + ۴ = ۱۰ و ۱۰ + ۸ = ۱۸).',
        tokens: [
          { id: 't1', label: '۸', value: 8, colorClass: 'bg-indigo-600 text-white' },
          { id: 't2', label: '۶', value: 6, colorClass: 'bg-teal-600 text-white' },
          { id: 't3', label: '۴', value: 4, colorClass: 'bg-emerald-600 text-white' },
          { id: 't4', label: '۵', value: 5, colorClass: 'bg-amber-500 text-stone-950' },
        ],
      },
    ];
  }

  if (gradeId <= 4) {
    return [
      {
        levelNumber: 1,
        title: 'مرحله ۱ · ساخت کسر سه‌چهارم',
        targetLabel: '۳/۴',
        targetValue: 0.75,
        visualType: 'fraction',
        numerator: 3,
        denominator: 4,
        hint: 'چطور می‌توانی با یک نیمه (۱/۲) و برش‌های کوچک‌تر به ۳/۴ برسی؟',
        explanation: 'عالی! ۱/۲ مساوی ۲/۴ است؛ پس ۲/۴ + ۱/۴ = ۳/۴ می‌شود.',
        tokens: [
          { id: 'f1', label: '۱/۲', value: 0.5, colorClass: 'bg-teal-600 text-white' },
          { id: 'f2', label: '۱/۴', value: 0.25, colorClass: 'bg-amber-500 text-stone-950' },
          { id: 'f3', label: '۱/۴', value: 0.25, colorClass: 'bg-amber-500 text-stone-950' },
          { id: 'f4', label: '۱/۸', value: 0.125, colorClass: 'bg-indigo-600 text-white' },
        ],
      },
      {
        levelNumber: 2,
        title: 'مرحله ۲ · ترازوی کسرهای مساوی',
        targetLabel: '۵/۸',
        targetValue: 0.625,
        visualType: 'fraction',
        numerator: 5,
        denominator: 8,
        hint: 'یادت باشد ۱/۲ برابر ۴/۸ است! فقط یک ۱/۸ دیگر اضافه کن.',
        explanation: 'فوق‌العاده! ۱/۲ (= ۴/۸) + ۱/۸ = ۵/۸.',
        tokens: [
          { id: 'f1', label: '۱/۲', value: 0.5, colorClass: 'bg-teal-600 text-white' },
          { id: 'f2', label: '۱/۴', value: 0.25, colorClass: 'bg-amber-500 text-stone-950' },
          { id: 'f3', label: '۱/۸', value: 0.125, colorClass: 'bg-indigo-600 text-white' },
          { id: 'f4', label: '۱/۸', value: 0.125, colorClass: 'bg-indigo-600 text-white' },
        ],
      },
      {
        levelNumber: 3,
        title: 'مرحله ۳ · تعادل ضرب و جمع',
        targetLabel: '۴ × ۷ (۲۸)',
        targetValue: 28,
        visualType: 'number',
        hint: '۴ تا ۷ تا می‌شود ۲۸. از وزنه‌های ۱۰ و ۸ و ۵ کمک بگیر!',
        explanation: '۱۰ + ۱۰ + ۸ = ۲۸؛ یعنی دقیقاً برابر با ۴ × ۷!',
        tokens: [
          { id: 'n1', label: '۱۰', value: 10, colorClass: 'bg-teal-600 text-white' },
          { id: 'n2', label: '۱۰', value: 10, colorClass: 'bg-teal-600 text-white' },
          { id: 'n3', label: '۸', value: 8, colorClass: 'bg-indigo-600 text-white' },
          { id: 'n4', label: '۵', value: 5, colorClass: 'bg-amber-500 text-stone-950' },
          { id: 'n5', label: '۳', value: 3, colorClass: 'bg-emerald-600 text-white' },
        ],
      },
      {
        levelNumber: 4,
        title: 'مرحله ۴ · پر کردن یک واحد با کسرهای متفاوت',
        targetLabel: '۱ واحد کامل',
        targetValue: 1,
        visualType: 'fraction',
        numerator: 6,
        denominator: 6,
        hint: '۱/۲ + ۱/۳ + ۱/۶ را امتحان کن یا با ۲ تا ۱/۴ تکمیلش کن!',
        explanation: '۱/۲ (= ۳/۶) + ۱/۳ (= ۲/۶) + ۱/۶ = ۶/۶ = ۱ واحد کامل!',
        tokens: [
          { id: 'f1', label: '۱/۲', value: 0.5, colorClass: 'bg-teal-600 text-white' },
          { id: 'f2', label: '۱/۳', value: 1 / 3, colorClass: 'bg-emerald-600 text-white' },
          { id: 'f3', label: '۱/۶', value: 1 / 6, colorClass: 'bg-amber-500 text-stone-950' },
          { id: 'f4', label: '۱/۴', value: 0.25, colorClass: 'bg-indigo-600 text-white' },
        ],
      },
    ];
  }

  // Grades 5-6
  return [
    {
      levelNumber: 1,
      title: 'مرحله ۱ · تعادل اعشار و کسر',
      targetLabel: '۰٫۸۷۵ (۷/۸)',
      targetValue: 0.875,
      visualType: 'fraction',
      numerator: 7,
      denominator: 8,
      hint: '۰٫۵ + ۰٫۲۵ + ۰٫۱۲۵ را روی ترازو بگذار!',
      explanation: '۰٫۵ (۱/۲) + ۰٫۲۵ (۱/۴) + ۰٫۱۲۵ (۱/۸) = ۰٫۸۷۵ = ۷/۸!',
      tokens: [
        { id: 'd1', label: '۰٫۵', value: 0.5, colorClass: 'bg-teal-600 text-white' },
        { id: 'd2', label: '۰٫۲۵', value: 0.25, colorClass: 'bg-amber-500 text-stone-950' },
        { id: 'd3', label: '۰٫۱۲۵', value: 0.125, colorClass: 'bg-indigo-600 text-white' },
        { id: 'd4', label: '۰٫۲', value: 0.2, colorClass: 'bg-rose-600 text-white' },
      ],
    },
    {
      levelNumber: 2,
      title: 'مرحله ۲ · شکار درصد',
      targetLabel: '۳۰٪ از ۶۰',
      targetValue: 18,
      visualType: 'number',
      hint: '۱۰٪ از ۶۰ می‌شود ۶؛ پس ۳۰٪ سه برابر آن است!',
      explanation: '۱۰٪ از ۶۰ = ۶ و ۳ × ۶ = ۱۸!',
      tokens: [
        { id: 'p1', label: '۱۲', value: 12, colorClass: 'bg-teal-600 text-white' },
        { id: 'p2', label: '۶', value: 6, colorClass: 'bg-emerald-600 text-white' },
        { id: 'p3', label: '۵', value: 5, colorClass: 'bg-amber-500 text-stone-950' },
        { id: 'p4', label: '۳', value: 3, colorClass: 'bg-indigo-600 text-white' },
      ],
    },
    {
      levelNumber: 3,
      title: 'مرحله ۳ · جمع کسر با مخرج نامساوی',
      targetLabel: '۵/۶',
      targetValue: 5 / 6,
      visualType: 'fraction',
      numerator: 5,
      denominator: 6,
      hint: 'مخرج مشترک ۲ و ۳ برابر با ۶ است.',
      explanation: '۱/۲ (= ۳/۶) + ۱/۳ (= ۲/۶) = ۵/۶!',
      tokens: [
        { id: 'f1', label: '۱/۲', value: 0.5, colorClass: 'bg-teal-600 text-white' },
        { id: 'f2', label: '۱/۳', value: 1 / 3, colorClass: 'bg-emerald-600 text-white' },
        { id: 'f3', label: '۱/۴', value: 0.25, colorClass: 'bg-amber-500 text-stone-950' },
        { id: 'f4', label: '۱/۶', value: 1 / 6, colorClass: 'bg-indigo-600 text-white' },
      ],
    },
    {
      levelNumber: 4,
      title: 'مرحله ۴ · معادله ترازو',
      targetLabel: '۳ × (۴ + ۵)',
      targetValue: 27,
      visualType: 'number',
      hint: 'اول داخل پرانتز را جمع کن، سپس در ۳ ضرب کن!',
      explanation: '۴ + ۵ = ۹ و ۳ × ۹ = ۲۷!',
      tokens: [
        { id: 'e1', label: '۱۵', value: 15, colorClass: 'bg-teal-600 text-white' },
        { id: 'e2', label: '۹', value: 9, colorClass: 'bg-indigo-600 text-white' },
        { id: 'e3', label: '۳', value: 3, colorClass: 'bg-emerald-600 text-white' },
        { id: 'e4', label: '۱۰', value: 10, colorClass: 'bg-amber-500 text-stone-950' },
      ],
    },
  ];
}

export interface SpaceRocketGate {
  prompt: string;
  options: [string, string, string]; // 3 lanes
  correctLane: 0 | 1 | 2;
  explanation: string;
  bookId: 'math' | 'science' | 'social';
}

export interface SpaceRocketStage {
  stageNumber: number;
  title: string;
  planetName: string;
  planetAccent: string;
  gates: SpaceRocketGate[];
}

export function getSpaceRocketStagesForGrade(gradeId: number): SpaceRocketStage[] {
  if (gradeId <= 2) {
    return [
      {
        stageNumber: 1,
        title: 'مرحله ۱ · مدار ماه',
        planetName: 'سیاره اعداد',
        planetAccent: '#38BDF8',
        gates: [
          {
            prompt: 'موشک را از دروازه‌ای عبور بده که جمع آن ۱۲ شود:',
            options: ['۷ + ۵', '۶ + ۴', '۸ + ۲'],
            correctLane: 0,
            explanation: '۷ + ۵ = ۱۲! موشک به سلامت از دروازه ۱۲ گذشت.',
            bookId: 'math',
          },
          {
            prompt: 'کدام حیوان در آب زندگی می‌کند؟',
            options: ['گنجشک', 'ماهی', 'خرگوش'],
            correctLane: 1,
            explanation: 'ماهی با آبشش در آب تنفس و زندگی می‌کند.',
            bookId: 'science',
          },
          {
            prompt: 'کدام عدد از ۱۹ بزرگ‌تر است؟',
            options: ['۱۵', '۱۸', '۲۳'],
            correctLane: 2,
            explanation: '۲۳ دو بسته ده‌تایی و ۳ یکی دارد و از ۱۹ بزرگ‌تر است.',
            bookId: 'math',
          },
          {
            prompt: 'کدام فصل هوا سرد است و برف می‌بارد؟',
            options: ['زمستان', 'تابستان', 'بهار'],
            correctLane: 0,
            explanation: 'در فصل زمستان زمین سرد می‌شود و برف و باران می‌بارد.',
            bookId: 'science',
          },
        ],
      },
      {
        stageNumber: 2,
        title: 'مرحله ۲ · کمربند ستاره‌ها',
        planetName: 'مریخ سرخ',
        planetAccent: '#F97316',
        gates: [
          {
            prompt: 'نتیجه ۱۵ − ۶ کدام دروازه است؟',
            options: ['۸', '۹', '۱۰'],
            correctLane: 1,
            explanation: '۱۵ منهای ۶ برابر ۹ است!',
            bookId: 'math',
          },
          {
            prompt: 'نور و گرمای اصلی زمین از کجا می‌آید؟',
            options: ['ماه', 'ابر', 'خورشید'],
            correctLane: 2,
            explanation: 'خورشید یک ستاره درخشان است که به زمین نور و گرما می‌دهد.',
            bookId: 'science',
          },
          {
            prompt: 'عدد بعد از ۳۹ چیست؟',
            options: ['۴۰', '۳۸', '۴۱'],
            correctLane: 0,
            explanation: 'بعد از ۳۹ به دسته چهارتایی ده‌تایی یعنی ۴۰ می‌رسیم.',
            bookId: 'math',
          },
          {
            prompt: 'برای صرفه‌جویی در مصرف آب چه کار کنیم؟',
            options: ['شیر آب را باز بگذاریم', 'هنگام مسواک شیر آب را ببندیم', 'آب را هدر دهیم'],
            correctLane: 1,
            explanation: 'بستن شیر آب هنگام مسواک زدن کلی آب پاکیزه ذخیره می‌کند.',
            bookId: 'social',
          },
        ],
      },
    ];
  }

  if (gradeId <= 4) {
    return [
      {
        stageNumber: 1,
        title: 'مرحله ۱ · ایستگاه ماه و مدار',
        planetName: 'سیاره زحل',
        planetAccent: '#FBBF24',
        gates: [
          {
            prompt: 'دروازه صحیح ۶ × ۷ را انتخاب کن:',
            options: ['۴۲', '۳۶', '۴۸'],
            correctLane: 0,
            explanation: '۶ × ۷ = ۴۲! موشک شتاب فضایی گرفت.',
            bookId: 'math',
          },
          {
            prompt: 'کدام سیاره به «سیاره سرخ» معروف است؟',
            options: ['زهره', 'مریخ', 'عطارد'],
            correctLane: 1,
            explanation: 'خاک مریخ پر از اکسید آهن است و به همین دلیل سرخ‌رنگ دیده می‌شود.',
            bookId: 'science',
          },
          {
            prompt: 'محیط مربعی به ضلع ۶ سانتی‌متر چقدر است؟',
            options: ['۱۲', '۱۸', '۲۴'],
            correctLane: 2,
            explanation: 'محیط مربع برابر ۴ × ضلع است؛ پس ۴ × ۶ = ۲۴ سانتی‌متر.',
            bookId: 'math',
          },
          {
            prompt: 'گیاهان برای غذاسازی (فتوسنتز) به چه چیزی نیاز دارند؟',
            options: ['نور خورشید و آب', 'تاریکی مطلق', 'سنگ و پلاستیک'],
            correctLane: 0,
            explanation: 'گیاهان سبز با نور خورشید، آب و هوا غذاسازی می‌کنند.',
            bookId: 'science',
          },
        ],
      },
      {
        stageNumber: 2,
        title: 'مرحله ۲ · سحابی دانش ایران',
        planetName: 'نپتون آبی',
        planetAccent: '#38BDF8',
        gates: [
          {
            prompt: 'پایتخت کشور عزیزمان ایران کدام شهر است؟',
            options: ['اصفهان', 'تهران', 'شیراز'],
            correctLane: 1,
            explanation: 'تهران پایتخت ایران است و در دامنه کوه‌های البرز قرار دارد.',
            bookId: 'social',
          },
          {
            prompt: 'دروازه برابر با ۷۲ ÷ ۹ کدام است؟',
            options: ['۷', '۹', '۸'],
            correctLane: 2,
            explanation: '۸ × ۹ = ۷۲، پس ۷۲ تقسیم بر ۹ می‌شود ۸.',
            bookId: 'math',
          },
          {
            prompt: 'وقتی آب مایع یخ می‌زند، به چه حالتی تبدیل می‌شود؟',
            options: ['جامد', 'گاز', 'بخار'],
            correctLane: 0,
            explanation: 'با سرد شدن شدید، آب مایع به یخ (حالت جامد) تبدیل می‌شود.',
            bookId: 'science',
          },
          {
            prompt: 'بلندترین قله ایران کدام است؟',
            options: ['دنا', 'دماوند', 'سبلان'],
            correctLane: 1,
            explanation: 'قله دماوند در رشته کوه البرز بلندترین قله ایران است.',
            bookId: 'social',
          },
        ],
      },
    ];
  }

  return [
    {
      stageNumber: 1,
      title: 'مرحله ۱ · گذرگاه مشتری',
      planetName: 'مشتری غول‌پیکر',
      planetAccent: '#F59E0B',
      gates: [
        {
          prompt: 'بزرگ‌ترین سیاره منظومه شمسی کدام است؟',
          options: ['مشتری', 'زحل', 'زمین'],
          correctLane: 0,
          explanation: 'مشتری بزرگ‌ترین سیاره منظومه شمسی است و لکه سرخ بزرگی دارد.',
          bookId: 'science',
        },
        {
          prompt: '۲۵٪ از ۸۰ برابر با کدام دروازه است؟',
          options: ['۲۵', '۲۰', '۱۶'],
          correctLane: 1,
          explanation: '۲۵٪ یعنی یک‌چهارم؛ یک‌چهارم ۸۰ برابر ۲۰ می‌شود.',
          bookId: 'math',
        },
        {
          prompt: 'نور خورشید برای رسیدن به زمین حدود چند دقیقه طول می‌کشد؟',
          options: ['۱ ثانیه', '۶۰ دقیقه', '۸ دقیقه'],
          correctLane: 2,
          explanation: 'نور با سرعت باورنکردنی حدود ۸ دقیقه طول می‌کشد از خورشید به زمین برسد.',
          bookId: 'science',
        },
        {
          prompt: 'مجموع زاویه‌های داخلی هر مثلث چند درجه است؟',
          options: ['۱۸۰ درجه', '۳۶۰ درجه', '۹۰ درجه'],
          correctLane: 0,
          explanation: 'مجموع سه زاویه داخلی در هر مثلثی همیشه برابر ۱۸۰ درجه است.',
          bookId: 'math',
        },
      ],
    },
    {
      stageNumber: 2,
      title: 'مرحله ۲ · رصدخانه کهکشان',
      planetName: 'اورانوس فیروزه‌ای',
      planetAccent: '#2DD4BF',
      gates: [
        {
          prompt: 'کدام شهر ایران به «نصف جهان» معروف است؟',
          options: ['تبریز', 'اصفهان', 'یزد'],
          correctLane: 1,
          explanation: 'اصفهان با میدان نقش جهان و پل‌های تاریخی به نصف جهان مشهور است.',
          bookId: 'social',
        },
        {
          prompt: 'حاصل عبارت ۳ × (۱۲ − ۴) کدام است؟',
          options: ['۳۲', '۱۸', '۲۴'],
          correctLane: 2,
          explanation: 'ابتدا داخل پرانتز: ۱۲ − ۴ = ۸، سپس ۳ × ۸ = ۲۴.',
          bookId: 'math',
        },
        {
          prompt: 'کدام لایه زمین داغ‌ترین بخش کره زمین است؟',
          options: ['هسته', 'پوسته', 'جو'],
          correctLane: 0,
          explanation: 'هسته زمین در مرکز کره زمین قرار دارد و بسیار داغ است.',
          bookId: 'science',
        },
        {
          prompt: 'واحد اندازه‌گیری نیرو در علوم چیست؟',
          options: ['متر', 'نیوتون', 'لیتر'],
          correctLane: 1,
          explanation: 'نیرو را با نیروسنج و بر حسب واحد «نیوتون» اندازه می‌گیرند.',
          bookId: 'science',
        },
      ],
    },
  ];
}

export interface MemoryPairItem {
  pairId: string;
  left: string;
  right: string;
  explanation: string;
}

export interface MemoryBoardConfig {
  boardNumber: number;
  title: string;
  subtitle: string;
  bookId: 'math' | 'persian' | 'science' | 'social' | 'quran_hedyeh';
  pairs: MemoryPairItem[];
}

export function getMemoryBoardsForGrade(gradeId: number): MemoryBoardConfig[] {
  if (gradeId <= 2) {
    return [
      {
        boardNumber: 1,
        title: 'لوح اول · جفت‌های جادویی ریاضی',
        subtitle: 'هر جمع یا عدد را به جواب درست خودش وصل کن!',
        bookId: 'math',
        pairs: [
          { pairId: 'm1', left: '۵ + ۵', right: '۱۰', explanation: '۵ + ۵ برابر با یک دسته ده‌تایی یعنی ۱۰ است.' },
          { pairId: 'm2', left: '۸ + ۴', right: '۱۲', explanation: '۸ + ۴ برابر ۱۲ می‌شود.' },
          { pairId: 'm3', left: '۹ − ۳', right: '۶', explanation: 'اگر از ۹ تا ۳ تا برداریم، ۶ می‌ماند.' },
          { pairId: 'm4', left: 'دوبرابر ۷', right: '۱۴', explanation: '۷ + ۷ = ۱۴.' },
          { pairId: 'm5', left: '۱۰ + ۹', right: '۱۹', explanation: 'یک ده‌تایی و ۹ یکی می‌شود ۱۹.' },
          { pairId: 'm6', left: 'نصف ۱۰', right: '۵', explanation: 'نصف ۱۰ برابر ۵ است.' },
        ],
      },
      {
        boardNumber: 2,
        title: 'لوح دوم · واژه‌ها و دنیای زنده',
        subtitle: 'متضادها و دانستنی‌های علوم را جفت کن!',
        bookId: 'persian',
        pairs: [
          { pairId: 'p1', left: 'متضاد روز', right: 'شب', explanation: 'روز و شب متضاد هم هستند.' },
          { pairId: 'p2', left: 'متضاد سرد', right: 'گرم', explanation: 'متضاد کلمه سرد، گرم است.' },
          { pairId: 'p3', left: 'خانه زنبور', right: 'کندو', explanation: 'زنبورها در کندو عسل می‌سازند.' },
          { pairId: 'p4', left: 'فصل شکوفه‌ها', right: 'بهار', explanation: 'در بهار درختان شکوفه می‌دهند.' },
          { pairId: 'p5', left: 'نام کتاب مسلمانان', right: 'قرآن کریم', explanation: 'قرآن کریم کتاب آسمانی ما مسلمانان است.' },
          { pairId: 'p6', left: 'حیوان پرنده', right: 'کبوتر', explanation: 'کبوتر پر و بال دارد و پرواز می‌کند.' },
        ],
      },
    ];
  }

  if (gradeId <= 4) {
    return [
      {
        boardNumber: 1,
        title: 'لوح اول · گنجینه ضرب و کسر',
        subtitle: 'عبارت‌های ریاضی را با پاسخ دقیقشان جفت کن!',
        bookId: 'math',
        pairs: [
          { pairId: 'm1', left: '۴ × ۸', right: '۳۲', explanation: '۴ تا ۸ تا می‌شود ۳۲.' },
          { pairId: 'm2', left: '۶ × ۹', right: '۵۴', explanation: '۶ × ۹ = ۵۴.' },
          { pairId: 'm3', left: 'کسر معادل ۲/۴', right: '۱/۲', explanation: 'چون ۲ نصف ۴ است، کسر ۲/۴ برابر ۱/۲ می‌شود.' },
          { pairId: 'm4', left: '۴۸ ÷ ۶', right: '۸', explanation: '۶ × ۸ = ۴۸؛ پس ۴۸ ÷ ۶ = ۸.' },
          { pairId: 'm5', left: 'محیط مربع ضلع ۵', right: '۲۰', explanation: '۴ × ۵ = ۲۰.' },
          { pairId: 'm6', left: 'یک ساعت', right: '۶۰ دقیقه', explanation: 'هر ساعت دقیقاً ۶۰ دقیقه است.' },
        ],
      },
      {
        boardNumber: 2,
        title: 'لوح دوم · علوم، ایران و هدیه‌ها',
        subtitle: 'مفاهیم هم‌معنی و علمی را کنار هم بگذار!',
        bookId: 'science',
        pairs: [
          { pairId: 's1', left: 'رسانای برق', right: 'سیم مسی', explanation: 'مس فلزی است که برق را به خوبی عبور می‌دهد.' },
          { pairId: 's2', left: 'هم‌معنی سپاس', right: 'تشکر', explanation: 'سپاس و تشکر هم‌معنی هستند.' },
          { pairId: 's3', left: 'بزرگ‌ترین دریاچه شمال', right: 'دریای خزر', explanation: 'دریای خزر در شمال ایران قرار دارد.' },
          { pairId: 's4', left: 'تغییر مایع به بخار', right: 'تبخیر', explanation: 'وقتی آب گرم می‌شود و به بخار تبدیل می‌شود، تبخیر رخ داده است.' },
          { pairId: 's5', left: 'نخستین سوره قرآن', right: 'حمد', explanation: 'قرآن با سوره مبارکه حمد (فاتحه) آغاز می‌شود.' },
          { pairId: 's6', left: 'جشن پایان سال', right: 'نوروز', explanation: 'نوروز جشن باستانی و زیبای آغاز بهار است.' },
        ],
      },
    ];
  }

  return [
    {
      boardNumber: 1,
      title: 'لوح اول · معمای درصد، کسر و زاویه',
      subtitle: 'هر کارت را به هم‌ارز علمی یا ریاضی خودش برسان!',
      bookId: 'math',
      pairs: [
        { pairId: 'm1', left: '۵۰٪', right: '۰٫۵', explanation: '۵۰ درصد همان نصف یعنی ۰٫۵ است.' },
        { pairId: 'm2', left: '۳/۴', right: '۷۵٪', explanation: 'سه‌چهارم مساوی ۷۵ درصد است.' },
        { pairId: 'm3', left: 'زاویه قائمه', right: '۹۰ درجه', explanation: 'زاویه راست یا قائمه دقیقاً ۹۰ درجه است.' },
        { pairId: 'm4', left: '۱۲ × ۱۲', right: '۱۴۴', explanation: '۱۲ ضربدر ۱۲ برابر ۱۴۴ می‌شود.' },
        { pairId: 'm5', left: 'تنها عدد اول زوج', right: '۲', explanation: 'عدد ۲ فقط بر ۱ و ۲ بخش‌پذیر است.' },
        { pairId: 'm6', left: '۱ کیلومتر', right: '۱۰۰۰ متر', explanation: 'هر کیلومتر برابر ۱۰۰۰ متر است.' },
      ],
    },
    {
      boardNumber: 2,
      title: 'لوح دوم · علوم، جغرافیا و ادب فارسی',
      subtitle: 'مفاهیم کلیدی پایه پنجم و ششم را کشف کن!',
      bookId: 'science',
      pairs: [
        { pairId: 's1', left: 'انرژی پاک خورشید', right: 'تجدیدپذیر', explanation: 'انرژی خورشیدی تمام‌نشدنی و بدون آلودگی است.' },
        { pairId: 's2', left: 'واحد سنجش جرم', right: 'کیلوگرم', explanation: 'جرم اجسام با ترازو و بر حسب گرم و کیلوگرم سنجیده می‌شود.' },
        { pairId: 's3', left: 'شاعر شاهنامه', right: 'فردوسی', explanation: 'حکیم ابوالقاسم فردوسی سراینده حماسه بزرگ شاهنامه است.' },
        { pairId: 's4', left: 'بزرگ‌ترین قاره جهان', right: 'آسیا', explanation: 'ایران در قاره پهناور آسیا قرار دارد.' },
        { pairId: 's5', left: 'تبدیل بخار به مایع', right: 'میعان', explanation: 'سرد شدن بخار آب و تبدیل آن به قطره آب، میعان نام دارد.' },
        { pairId: 's6', left: 'هم‌خانواده شکر', right: 'شاکر', explanation: 'شکر، شاکر و تشکر هم‌خانواده هستند.' },
      ],
    },
  ];
}

export interface GardenRoundConfig {
  roundNumber: number;
  title: string;
  bookId: 'science' | 'persian' | 'social' | 'quran_hedyeh';
  prompt: string;
  leftBasketLabel: string;
  leftBasketHint: string;
  rightBasketLabel: string;
  rightBasketHint: string;
  items: Array<{
    id: string;
    label: string;
    basket: 'left' | 'right';
    reason: string;
  }>;
}

export function getGardenSorterRoundsForGrade(gradeId: number): GardenRoundConfig[] {
  if (gradeId <= 2) {
    return [
      {
        roundNumber: 1,
        title: 'گلخانه ۱ · دوست طبیعت یا آسیب به زمین؟',
        bookId: 'social',
        prompt: 'هر رفتار را داخل سبد درست بینداز تا گل‌ها رشد کنند!',
        leftBasketLabel: 'دوست طبیعت 🌱',
        leftBasketHint: 'کارهای خوب برای زمین',
        rightBasketLabel: 'آسیب به طبیعت ⚠️',
        rightBasketHint: 'کارهای اشتباه',
        items: [
          { id: 'g1', label: 'کاشتن نهال درخت', basket: 'left', reason: 'درختان هوا را پاک و زمین را زیبا می‌کنند.' },
          { id: 'g2', label: 'ریختن زباله در پارک', basket: 'right', reason: 'زباله‌ها باید در سطل زباله ریخته شوند.' },
          { id: 'g3', label: 'بستن شیر آب اضافی', basket: 'left', reason: 'صرفه‌جویی در آب نشانه مهربانی با زمین است.' },
          { id: 'g4', label: 'کندن شاخه گل‌ها', basket: 'right', reason: 'نباید شاخه و گل‌های پارک را بشکنیم.' },
          { id: 'g5', label: 'آب دادن به باغچه', basket: 'left', reason: 'گیاهان برای رشد به آب کافی نیاز دارند.' },
          { id: 'g6', label: 'روشن گذاشتن لامپ اضافی', basket: 'right', reason: 'خاموش کردن لامپ اضافی برق را ذخیره می‌کند.' },
        ],
      },
      {
        roundNumber: 2,
        title: 'گلخانه ۲ · میوه یا سبزی؟',
        bookId: 'science',
        prompt: 'خوراکی‌های سالم را در سبد مناسبشان قرار بده!',
        leftBasketLabel: 'میوه‌ها 🍎',
        leftBasketHint: 'روی درخت یا بوته شیرین',
        rightBasketLabel: 'سبزیجات 🥕',
        rightBasketHint: 'برگ و ریشه خوراکی',
        items: [
          { id: 'f1', label: 'سیب سرخ', basket: 'left', reason: 'سیب یک میوه خوشمزه درختی است.' },
          { id: 'f2', label: 'هویج نارنجی', basket: 'right', reason: 'هویج ریشه خوراکی و جزو سبزیجات است.' },
          { id: 'f3', label: 'انار شیرین', basket: 'left', reason: 'انار یک میوه پاییزی پر از دانه است.' },
          { id: 'f4', label: 'اسفناج تازه', basket: 'right', reason: 'اسفناج برگ سبز و مقوی از سبزیجات است.' },
          { id: 'f5', label: 'پرتقال', basket: 'left', reason: 'پرتقال میوه پر از ویتامین C است.' },
          { id: 'f6', label: 'کاهو', basket: 'right', reason: 'کاهو جزو سبزیجات برگی سالم است.' },
        ],
      },
    ];
  }

  if (gradeId <= 4) {
    return [
      {
        roundNumber: 1,
        title: 'گلخانه ۱ · حالت‌های ماده (جامد یا مایع)',
        bookId: 'science',
        prompt: 'هر ماده را در سبد حالت فیزیکی درست خودش بگذار!',
        leftBasketLabel: 'مواد جامد 🧱',
        leftBasketHint: 'شکل مشخص دارند',
        rightBasketLabel: 'مواد مایع 💧',
        rightBasketHint: 'شکل ظرف را می‌گیرند',
        items: [
          { id: 'm1', label: 'تکه یخ', basket: 'left', reason: 'یخ شکل ثابت دارد و جامد است.' },
          { id: 'm2', label: 'شیر تازه', basket: 'right', reason: 'شیر جاری می‌شود و مایع است.' },
          { id: 'm3', label: 'مداد چوبی', basket: 'left', reason: 'مداد شکل مشخصی دارد و جامد است.' },
          { id: 'm4', label: 'روغن مایع', basket: 'right', reason: 'روغن به شکل ظرف درمی‌آید و مایع است.' },
          { id: 'm5', label: 'سنگ کوه', basket: 'left', reason: 'سنگ ماده سخت و جامد است.' },
          { id: 'm6', label: 'آبمیوه', basket: 'right', reason: 'آبمیوه جاری می‌شود و مایع است.' },
        ],
      },
      {
        roundNumber: 2,
        title: 'گلخانه ۲ · دستور زبان (اسم یا فعل)',
        bookId: 'persian',
        prompt: 'کلمه‌ها را بین سبد «اسم» و سبد «فعل (کار و حرکت)» دسته‌بندی کن!',
        leftBasketLabel: 'اسم (نام‌ها) 📖',
        leftBasketHint: 'نام شخص، مکان یا چیز',
        rightBasketLabel: 'فعل (کارها) ⚡',
        rightBasketHint: 'انجام دادن کاری در زمان',
        items: [
          { id: 'w1', label: 'کتابخانه', basket: 'left', reason: 'کتابخانه نام یک مکان است، پس اسم است.' },
          { id: 'w2', label: 'دوید', basket: 'right', reason: 'دوید انجام کاری را در گذشته نشان می‌دهد و فعل است.' },
          { id: 'w3', label: 'پروانه', basket: 'left', reason: 'پروانه نام یک موجود زنده است و اسم است.' },
          { id: 'w4', label: 'می‌نویسد', basket: 'right', reason: 'می‌نویسد کار نوشتن را در زمان حال نشان می‌دهد.' },
          { id: 'w5', label: 'کوه دماوند', basket: 'left', reason: 'دماوند اسم یک کوه معروف است.' },
          { id: 'w6', label: 'خواندیم', basket: 'right', reason: 'خواندیم فعل است و انجام کار خواندن را نشان می‌دهد.' },
        ],
      },
    ];
  }

  return [
    {
      roundNumber: 1,
      title: 'گلخانه ۱ · تغییر فیزیکی یا تغییر شیمیایی؟',
      bookId: 'science',
      prompt: 'ببین در کدام تغییر ماده جدیدی ساخته می‌شود و در کدام فقط ظاهرش عوض می‌شود!',
      leftBasketLabel: 'تغییر فیزیکی ❄️',
      leftBasketHint: 'ماده جدید ساخته نمی‌شود',
      rightBasketLabel: 'تغییر شیمیایی 🔥',
      rightBasketHint: 'ماده جدید تولید می‌شود',
      items: [
        { id: 'c1', label: 'ذوب شدن یخ', basket: 'left', reason: 'یخ و آب هر دو از یک جنس هستند؛ تغییر فیزیکی است.' },
        { id: 'c2', label: 'سوختن چوب', basket: 'right', reason: 'از سوختن چوب خاکستر و دود ساخته می‌شود؛ تغییر شیمیایی است.' },
        { id: 'c3', label: 'پاره کردن کاغذ', basket: 'left', reason: 'تکه‌های کاغذ هنوز کاغذ هستند؛ تغییر فیزیکی است.' },
        { id: 'c4', label: 'زنگ زدن آهن', basket: 'right', reason: 'در زنگ زدن ماده جدیدی به نام زنگ آهن ساخته می‌شود.' },
        { id: 'c5', label: 'حل شدن شکر در آب', basket: 'left', reason: 'شکر با تبخیر آب دوباره جدا می‌شود؛ تغییر فیزیکی است.' },
        { id: 'c6', label: 'پختن نان در تنور', basket: 'right', reason: 'خمیر با پختن به ماده جدیدی یعنی نان تبدیل می‌شود.' },
      ],
    },
    {
      roundNumber: 2,
      title: 'گلخانه ۲ · زیست‌بوم ایران (شمال یا کویر/جنوب)',
      bookId: 'social',
      prompt: 'ویژگی‌ها و شهرهای ایران را در سبد اقلیم درستشان بگذار!',
      leftBasketLabel: 'اقلیم مرطوب شمال 🌿',
      leftBasketHint: 'بارانی و جنگلی',
      rightBasketLabel: 'اقلیم گرم و خشک / جنوب ☀️',
      rightBasketHint: 'آفتابی و نخلستان',
      items: [
        { id: 'i1', label: 'جنگل‌های هیرکانی گیلان', basket: 'left', reason: 'شمال ایران دارای جنگل‌های انبوه و بارش فراوان است.' },
        { id: 'i2', label: 'بادگیرهای شهر یزد', basket: 'right', reason: 'در مناطق گرم و کویری مثل یزد برای خنک‌کردن خانه بادگیر می‌سازند.' },
        { id: 'i3', label: 'شالیزارهای برنج مازندران', basket: 'left', reason: 'کشت برنج به آب فراوان و هوای مرطوب شمال نیاز دارد.' },
        { id: 'i4', label: 'نخلستان‌های خوزستان و بوشهر', basket: 'right', reason: 'درخت خرما در مناطق گرم و آفتابی جنوب رشد می‌کند.' },
        { id: 'i5', label: 'رشت، شهر باران', basket: 'left', reason: 'رشت مرکز استان گیلان و بسیار پرباران است.' },
        { id: 'i6', label: 'بندرعباس در کنار خلیج فارس', basket: 'right', reason: 'بندرعباس از بنادر مهم و گرم جنوب ایران است.' },
      ],
    },
  ];
}
