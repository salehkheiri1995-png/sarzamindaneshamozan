import { BookId, DifficultyLevel, QuestionType, RealmId } from './curriculum';

export interface ShowcaseExamDef {
  gradeId: number;
  bookId: BookId;
  examType: string;
  title: string;
  durationMinutes: number;
  maxScore: number;
  difficulty: DifficultyLevel;
  questions: Array<{
    id: string;
    topicId: string;
    bookId: BookId;
    promptText: string;
    options: string[];
    correctAnswer: string;
    explanation: string;
  }>;
}

export interface ShowcaseVideoDef {
  gradeId: number;
  bookId: BookId;
  chapterId: string;
  title: string;
  description: string;
  durationLabel: string;
  videoUrl: string;
  followUpQuestion: {
    promptText: string;
    options: string[];
    correctAnswer: string;
  };
}

export interface ShowcaseHomeworkDef {
  gradeId: number;
  bookId: BookId;
  chapterId: string;
  topicId: string;
  title: string;
  description: string;
  dueDate: string;
  questions: Array<{
    promptText: string;
    options: string[];
    correctAnswer: string;
    hintText?: string;
    explanation: string;
  }>;
}

export interface ShowcaseTeacherMissionDef {
  gradeId: number;
  bookId: BookId;
  realmId: RealmId;
  chapterId: string;
  topicId: string;
  difficulty: DifficultyLevel;
  learningObjective: string;
  storyIntro: string;
  hintText: string;
  questionType: QuestionType;
  promptText: string;
  payload: Record<string, unknown>;
  correctAnswer: string;
  explanation: string;
}

export const GRADE4_SHOWCASE_EXAMS: ShowcaseExamDef[] = [
  {
    gradeId: 4,
    bookId: 'math',
    examType: 'chapter_end',
    title: 'آزمون پایان فصل کسرها، ضرب و مساحت (ریاضی چهارم)',
    durationMinutes: 15,
    maxScore: 20,
    difficulty: 'medium',
    questions: [
      {
        id: 'g4_math_q1',
        topicId: 'کسرهای مساوی',
        bookId: 'math',
        promptText: 'کدام کسر با کسر ۲/۳ (دو سوم) برابر است؟',
        options: ['۴/۶', '۳/۶', '۴/۹', '۲/۶'],
        correctAnswer: '۴/۶',
        explanation: 'اگر صورت و مخرج کسر ۲/۳ را در ۲ ضرب کنیم، کسر مساوی ۴/۶ به دست می‌آید.',
      },
      {
        id: 'g4_math_q2',
        topicId: 'ضرب عددهای دورقمی',
        bookId: 'math',
        promptText: 'در یک سالن ۱۴ ردیف صندلی هست و در هر ردیف ۱۲ صندلی چیده شده است. کل صندلی‌ها چندتاست؟',
        options: ['۱۴۸', '۱۶۸', '۱۵۶', '۱۷۲'],
        correctAnswer: '۱۶۸',
        explanation: '۱۴ × ۱۲ برابر است با (۱۴ × ۱۰) + (۱۴ × ۲) = ۱۴۰ + ۲۸ = ۱۶۸.',
      },
      {
        id: 'g4_math_q3',
        topicId: 'محیط و مساحت مستطیل',
        bookId: 'math',
        promptText: 'مساحت یک باغچه مستطیل‌شکل به طول ۸ متر و عرض ۵ متر چند متر مربع است؟',
        options: ['۱۳ متر مربع', '۲۶ متر مربع', '۴۰ متر مربع', '۳۵ متر مربع'],
        correctAnswer: '۴۰ متر مربع',
        explanation: 'مساحت مستطیل برابر با طول × عرض است؛ یعنی ۸ × ۵ = ۴۰ متر مربع.',
      },
      {
        id: 'g4_math_q4',
        topicId: 'تقسیم باقیمانده‌دار',
        bookId: 'math',
        promptText: 'اگر ۳۸ مداد را به طور مساوی بین ۵ دانش‌آموز تقسیم کنیم، چند مداد باقی می‌ماند؟',
        options: ['۲ مداد', '۳ مداد', '۴ مداد', '۱ مداد'],
        correctAnswer: '۳ مداد',
        explanation: '۵ × ۷ = ۳۵ و ۳۸ − ۳۵ = ۳؛ پس هر نفر ۷ مداد می‌گیرد و ۳ مداد باقی می‌ماند.',
      },
      {
        id: 'g4_math_q5',
        topicId: 'مقایسه کسرها',
        bookId: 'math',
        promptText: 'کدام کسر از بقیه بزرگ‌تر است؟',
        options: ['۱/۴', '۱/۲', '۱/۸', '۱/۶'],
        correctAnswer: '۱/۲',
        explanation: 'وقتی صورت کسرها برابر (۱) باشد، کسری که مخرج کوچک‌تری دارد بزرگ‌تر است؛ پس ۱/۲ بزرگ‌ترین است.',
      },
    ],
  },
  {
    gradeId: 4,
    bookId: 'science',
    examType: 'weekly',
    title: 'آزمون هفتگی علوم تجربی و فارسی (کلاس چهارم)',
    durationMinutes: 12,
    maxScore: 20,
    difficulty: 'medium',
    questions: [
      {
        id: 'g4_sc_q1',
        topicId: 'مدار الکتریکی و رساناها',
        bookId: 'science',
        promptText: 'برای پوشاندن سیم‌های برق از چه ماده‌ای استفاده می‌کنند تا دست ما دچار برق‌گرفتگی نشود؟',
        options: ['پلاستیک نارسانا', 'سیم مسی', 'آلومینیوم', 'میخ آهنی'],
        correctAnswer: 'پلاستیک نارسانا',
        explanation: 'پلاستیک نارسانای جریان برق است و مانند عایق محافظ روی سیم‌های فلزی قرار می‌گیرد.',
      },
      {
        id: 'g4_sc_q2',
        topicId: 'آهنربا و کاربردها',
        bookId: 'science',
        promptText: 'کدام جسم توسط آهنربا جذب می‌شود؟',
        options: ['تکه چوب', 'گیره کاغذ آهنی', 'بطری شیشه‌ای', 'مدادپاک‌کن'],
        correctAnswer: 'گیره کاغذ آهنی',
        explanation: 'آهنربا اجسام آهنی و فولادی را جذب می‌کند؛ چوب، شیشه و لاستیک جذب نمی‌شوند.',
      },
      {
        id: 'g4_sc_q3',
        topicId: 'مهره‌داران و بی‌مهرگان',
        bookId: 'science',
        promptText: 'کدام‌یک از جانوران زیر جزو «بی‌مهرگان» است؟',
        options: ['عقاب', 'لاک‌پشت', 'زنبور عسل', 'ماهی قزل‌آلا'],
        correctAnswer: 'زنبور عسل',
        explanation: 'زنبور عسل حشره است و ستون مهره ندارد، اما عقاب، لاک‌پشت و ماهی همگی مهره‌دارند.',
      },
      {
        id: 'g4_sc_q4',
        topicId: 'املای واژه‌های هم‌آوا',
        bookId: 'persian',
        promptText: 'در جمله «امیدوارم همیشه در زندگی و ______ شاد و سلامت باشی»، کدام کلمه درست است؟',
        options: ['حیاط', 'حیات', 'هیات', 'حیاظ'],
        correctAnswer: 'حیات',
        explanation: '«حیات» با «ت» به معنی زندگی است، در حالی که «حیاط» با «ط» به معنی صحن خانه است.',
      },
      {
        id: 'g4_sc_q5',
        topicId: 'واژه‌آموزی و هم‌معنی',
        bookId: 'persian',
        promptText: 'کدام واژه با کلمه «دلاور» هم‌معنی است؟',
        options: ['شجاع و نترس', 'خسته و ناتوان', 'آرام و ساکت', 'غمگین'],
        correctAnswer: 'شجاع و نترس',
        explanation: 'دلاور یعنی شجاع، دلیر و نترس.',
      },
    ],
  },
  {
    gradeId: 4,
    bookId: 'social',
    examType: 'midterm',
    title: 'آزمون جامع هوش، مطالعات و هدیه‌های آسمان (پایه چهارم)',
    durationMinutes: 12,
    maxScore: 20,
    difficulty: 'medium',
    questions: [
      {
        id: 'g4_soc_q1',
        topicId: 'الگوی منطقی و هوش ریاضی',
        bookId: 'math',
        promptText: 'در الگوی «۵، ۹، ۱۳، ۱۷، ...» عدد بعدی کدام است؟',
        options: ['۱۹', '۲۰', '۲۱', '۲۳'],
        correctAnswer: '۲۱',
        explanation: 'در این الگو هر بار ۴ واحد اضافه می‌شود؛ پس ۱۷ + ۴ = ۲۱.',
      },
      {
        id: 'g4_soc_q2',
        topicId: 'میراث فرهنگی ایران',
        bookId: 'social',
        promptText: 'مجموعه تاریخی «تخت جمشید» در کدام استان ایران قرار دارد؟',
        options: ['استان فارس', 'استان اصفهان', 'استان گیلان', 'استان آذربایجان شرقی'],
        correctAnswer: 'استان فارس',
        explanation: 'تخت جمشید یادگار باشکوه ایران باستان در نزدیکی مرودشت در استان فارس است.',
      },
      {
        id: 'g4_soc_q3',
        topicId: 'جهت‌یابی جغرافیایی',
        bookId: 'social',
        promptText: 'اگر صبح زود رو به سمت طلوع خورشید (شرق) بایستیم، جهت «شمال» در کدام سمت ماست؟',
        options: ['سمت چپ', 'سمت راست', 'پشت سر', 'روبه‌رو'],
        correctAnswer: 'سمت چپ',
        explanation: 'وقتی رو به شرق بایستیم، شمال در سمت چپ، جنوب در سمت راست و غرب پشت سر ما قرار می‌گیرد.',
      },
      {
        id: 'g4_soc_q4',
        topicId: 'هدیه‌های آسمان: نماز و قبله',
        bookId: 'quran_hedyeh',
        promptText: 'اولین و مهم‌ترین شرط پاکیزگی پیش از خواندن نماز چیست؟',
        options: ['گرفتن وضو', 'ورزش کردن', 'نقاشی کشیدن', 'مطالعه درس'],
        correctAnswer: 'گرفتن وضو',
        explanation: 'وضو گرفتن با آب پاک پیش از اقامه نماز جسم و روح ما را آماده راز و نیاز با خدا می‌کند.',
      },
      {
        id: 'g4_soc_q5',
        topicId: 'مسئولیت‌پذیری در کلاس',
        bookId: 'social',
        promptText: 'کدام رفتار نشان‌دهنده مسئولیت‌پذیری یک دانش‌آموز پایه چهارم است؟',
        options: [
          'انجام به‌موقع تکالیف و حفظ پاکیزگی کلاس',
          'ریختن زباله در حیاط مدرسه',
          'قطع کردن صحبت همکلاسی‌ها',
          'رها کردن وسایل مدرسه بدون نظم',
        ],
        correctAnswer: 'انجام به‌موقع تکالیف و حفظ پاکیزگی کلاس',
        explanation: 'دانش‌آموز مسئولیت‌پذیر به قوانین مدرسه احترام می‌گذارد، تکالیفش را به موقع انجام می‌دهد و از محیط مدرسه مراقبت می‌کند.',
      },
    ],
  },
];

export const GRADE4_SHOWCASE_VIDEOS: ShowcaseVideoDef[] = [
  {
    gradeId: 4,
    bookId: 'math',
    chapterId: 'فصل ۲: کسرها',
    title: 'فیلم آموزشی تعاملی: کسرهای مساوی و مقایسه کسرها',
    description:
      'در این ویدیوی تعاملی به زبان ساده و تصویری می‌بینیم چرا کسرهای ۱/۲، ۲/۴ و ۳/۶ کاملاً هم‌اندازه هستند و چطور کسرها را مقایسه کنیم.',
    durationLabel: '04:20',
    videoUrl: 'https://heroland.ir/lessons/g4-fractions',
    followUpQuestion: {
      promptText: 'با توجه به فیلم آموزشی کسرها، اگر صورت و مخرج کسر ۱/۳ را در ۲ ضرب کنیم کدام کسر مساوی به دست می‌آید؟',
      options: ['۲/۶', '۲/۳', '۳/۶', '۱/۶'],
      correctAnswer: '۲/۶',
    },
  },
  {
    gradeId: 4,
    bookId: 'science',
    chapterId: 'فصل ۴: انرژی الکتریکی',
    title: 'آزمایشگاه ویدیویی: مدار الکتریکی ساده و مواد رسانا',
    description:
      'شبیه‌ساز تصویری باتری، سیم، کلید و لامپ! ببینید کدام وسایل جریان برق را عبور می‌دهند و لامپ رصدخانه را روشن می‌کنند.',
    durationLabel: '03:50',
    videoUrl: 'https://heroland.ir/lessons/g4-circuits',
    followUpQuestion: {
      promptText: 'در آزمایش مدار الکتریکی فیلم، قرار دادن کدام جسم باعث روشن شدن لامپ شد؟',
      options: ['کلید مسی', 'خط‌کش پلاستیکی', 'پاک‌کن لاستیکی', 'چوب خشک'],
      correctAnswer: 'کلید مسی',
    },
  },
];

export const GRADE4_SHOWCASE_HOMEWORKS: ShowcaseHomeworkDef[] = [
  {
    gradeId: 4,
    bookId: 'math',
    chapterId: 'فصل ۲ و ۳: کسر و ضرب',
    topicId: 'کسرهای مساوی و ضرب سریع',
    title: 'تکلیف تعاملی ریاضی چهارم: کسرهای مساوی و ضرب',
    description: 'تمرین کلاسی چهارمرحله‌ای برای تسلط بر کسرهای هم‌ارز، جدول ضرب و محیط مستطیل.',
    dueDate: '۱۴۰۴/۰۹/۱۸',
    questions: [
      {
        promptText: 'کدام کسر با ۳/۴ مساوی است؟',
        options: ['۶/۸', '۴/۸', '۳/۸', '۵/۶'],
        correctAnswer: '۶/۸',
        hintText: 'صورت و مخرج ۳/۴ را در ۲ ضرب کن.',
        explanation: '۳×۲ = ۶ و ۴×۲ = ۸؛ بنابراین ۶/۸ با ۳/۴ برابر است.',
      },
      {
        promptText: 'حاصل ضرب ۸ × ۷ کدام است؟',
        options: ['۵۴', '۵۶', '۴۸', '۶۴'],
        correctAnswer: '۵۶',
        hintText: '۷ تا ۸ تایی را بشمار (۷×۷=۴۹ به علاوه ۷).',
        explanation: '۸ × ۷ = ۵۶.',
      },
      {
        promptText: 'محیط یک مربع به ضلع ۶ سانتی‌متر چند سانتی‌متر است؟',
        options: ['۱۲ سانتی‌متر', '۱۸ سانتی‌متر', '۲۴ سانتی‌متر', '۳۶ سانتی‌متر'],
        correctAnswer: '۲۴ سانتی‌متر',
        hintText: 'مربع ۴ ضلع مساوی دارد؛ پس ۴ × ۶ را حساب کن.',
        explanation: 'محیط مربع برابر با ۴ × ضلع است: ۴ × ۶ = ۲۴ سانتی‌متر.',
      },
      {
        promptText: 'کدام عدد بزرگ‌تر از ۳۵۰۰ و کوچک‌تر از ۴۲۰۰ است؟',
        options: ['۳۲۹۰', '۳۸۵۰', '۴۳۰۰', '۲۹۹۰'],
        correctAnswer: '۳۸۵۰',
        hintText: 'عددی را پیدا کن که بین ۳۵۰۰ و ۴۲۰۰ قرار بگیرد.',
        explanation: 'عدد ۳۸۵۰ بین ۳۵۰۰ و ۴۲۰۰ است.',
      },
    ],
  },
  {
    gradeId: 4,
    bookId: 'science',
    chapterId: 'فصل ۴ و ۵: انرژی و آهنربا',
    topicId: 'مدار برق، آهنربا و املای فارسی',
    title: 'تکلیف ترکیبی علوم و فارسی (کلاس چهارم)',
    description: 'مرور مفاهیم انرژی الکتریکی، خاصیت مغناطیسی و واژه‌های هم‌آوا در قالب بازی.',
    dueDate: '۱۴۰۴/۰۹/۲۰',
    questions: [
      {
        promptText: 'برای روشن شدن لامپ در یک مدار ساده، وجود کدام اجزا ضروری است؟',
        options: [
          'باتری، سیم رسانای بسته و لامپ',
          'فقط یک لامپ و چوب خشک',
          'پلاستیک و شیشه',
          'تنها یک کلید پلاستیکی',
        ],
        correctAnswer: 'باتری، سیم رسانای بسته و لامپ',
        explanation: 'مدار الکتریکی زمانی کار می‌کند که منبع انرژی (باتری)، مسیر رسانا (سیم) و مصرف‌کننده (لامپ) به هم متصل و مدار بسته باشد.',
      },
      {
        promptText: 'کدام گزینه یک تغییر شکل انرژی الکتریکی به انرژی حرکتی است؟',
        options: ['پنکه برقی', 'چراغ‌قوه', 'بخاری برقی', 'رادیو'],
        correctAnswer: 'پنکه برقی',
        explanation: 'پنکه برقی با دریافت انرژی الکتریکی، پره‌ها را می‌چرخاند و انرژی حرکتی تولید می‌کند.',
      },
      {
        promptText: 'در کدام گزینه املای هر دو کلمه کاملاً درست است؟',
        options: [
          'حیاط مدرسه و خورشید تابان',
          'حیات مدرسه و حورشید تابان',
          'حیاط مدرسه و هورشید تابان',
          'حیادت مدرسه و خورشید تابان',
        ],
        correctAnswer: 'حیاط مدرسه و خورشید تابان',
        explanation: '«حیاط» با «ط» به معنای صحن مدرسه و «خورشید» با «خ» املای درست دارند.',
      },
    ],
  },
];

export const GRADE4_SHOWCASE_TEACHER_MISSIONS: ShowcaseTeacherMissionDef[] = [
  {
    gradeId: 4,
    bookId: 'math',
    realmId: 'city_numbers',
    chapterId: 'فصل ۶: مساحت و محیط',
    topicId: 'مسئله چندگزینه‌ای معلم: حیاط مدرسه',
    difficulty: 'medium',
    learningObjective: 'محاسبه محیط مستطیل در مسائل روزمره کلاس چهارم',
    storyIntro: 'معلم کلاس چهارم یک چالش واقعی درباره حیاط مستطیلی مدرسه برایت طراحی کرده است!',
    hintText: 'محیط مستطیل برابر است با: (طول + عرض) × ۲.',
    questionType: 'mcq',
    promptText: 'طول زمین بازی مدرسه ۲۰ متر و عرض آن ۱۰ متر است. اگر قهرمان یک دور کامل دور زمین بدود، چند متر دویده است؟',
    payload: { options: ['۳۰ متر', '۶۰ متر', '۲۰۰ متر', '۴۰ متر'] },
    correctAnswer: '۶۰ متر',
    explanation: 'یک دور کامل یعنی محیط مستطیل: ۲۰ + ۱۰ = ۳۰ و ۳۰ × ۲ = ۶۰ متر.',
  },
  {
    gradeId: 4,
    bookId: 'math',
    realmId: 'city_numbers',
    chapterId: 'بازی فکری هوش ریاضی',
    topicId: 'بازی فکری معمای چرخ‌دنده‌های برج',
    difficulty: 'hard',
    learningObjective: 'کشف الگوی افزایشی چندمرحله‌ای برای تقویت هوش ریاضی',
    storyIntro: 'بازی فکری ویژه معلم! هر چرخ‌دنده به اندازه شماره مرحله به عدد قبلی اضافه می‌شود.',
    hintText: 'اختلاف‌ها را ببین: ۲(+۲)=۴، ۴(+۳)=۷، ۷(+۴)=۱۱، پس ۱۱(+۵) چند می‌شود؟',
    questionType: 'pattern_puzzle',
    promptText: 'عدد گمشده در این بازی فکری چند است؟',
    payload: { sequence: ['۲', '۴', '۷', '۱۱', '؟'], options: ['۱۴', '۱۵', '۱۶', '۱۸'] },
    correctAnswer: '۱۶',
    explanation: 'هر بار به ترتیب ۲، ۳، ۴ و سپس ۵ واحد اضافه می‌شود؛ بنابراین ۱۱ + ۵ = ۱۶.',
  },
  {
    gradeId: 4,
    bookId: 'math',
    realmId: 'city_numbers',
    chapterId: 'فصل ۴: اندازه‌گیری',
    topicId: 'بازی حافظه تبدیل واحدهای اندازه‌گیری',
    difficulty: 'medium',
    learningObjective: 'تثبیت تبدیل کیلومتر، متر، سانتی‌متر و کیلوگرم با بازی حافظه',
    storyIntro: 'بازی فکری حافظه معلم! کارت‌های مساوی واحدهای طول و جرم را جفت کن.',
    hintText: '۱ کیلومتر = ۱۰۰۰ متر، ۱ متر = ۱۰۰ سانتی‌متر، ۱ کیلوگرم = ۱۰۰۰ گرم.',
    questionType: 'memory_cards',
    promptText: 'هر واحد اندازه‌گیری را به مقدار برابر آن در بازی حافظه وصل کن:',
    payload: {
      memoryPairs: [
        { a: '۱ کیلومتر', b: '۱۰۰۰ متر' },
        { a: '۱ متر', b: '۱۰۰ سانتی‌متر' },
        { a: '۱ کیلوگرم', b: '۱۰۰۰ گرم' },
      ],
    },
    correctAnswer: 'ALL_MATCHED',
    explanation: 'آفرین! دانستن رابطه متر، کیلومتر و گرم در تمام مسائل اندازه‌گیری چهارم به تو کمک می‌کند.',
  },
  {
    gradeId: 4,
    bookId: 'science',
    realmId: 'island_science',
    chapterId: 'فصل ۴: انرژی الکتریکی',
    topicId: 'بازی دسته‌بندی هوشمند رسانا و نارسانا',
    difficulty: 'medium',
    learningObjective: 'تشخیص کاربردی مواد رسانای برق از مواد عایق و نارسانا',
    storyIntro: 'معلم علوم یک بازی دسته‌بندی برای آزمایشگاه کلاس چهارم آماده کرده است!',
    hintText: 'فلزها رسانا هستند و پلاستیک و چوب خشک نارسانا هستند.',
    questionType: 'category_sort',
    promptText: 'هر وسیله را در سبد «رسانای برق» یا «نارسانا (عایق)» قرار بده:',
    payload: {
      buckets: ['رسانای برق', 'نارسانا (عایق)'],
      sortItems: [
        { label: 'قاشق استیل', bucket: 'رسانای برق' },
        { label: 'روکش پلاستیکی سیم', bucket: 'نارسانا (عایق)' },
        { label: 'سکه مسی', bucket: 'رسانای برق' },
        { label: 'تخته چوب خشک', bucket: 'نارسانا (عایق)' },
      ],
    },
    correctAnswer: 'ALL_SORTED',
    explanation: 'فلزاتی مانند مس و استیل جریان برق را عبور می‌دهند، اما پلاستیک و چوب خشک مانع عبور برق می‌شوند.',
  },
  {
    gradeId: 4,
    bookId: 'math',
    realmId: 'city_numbers',
    chapterId: 'فصل ۲: کسرها',
    topicId: 'آزمایشگاه کسر ۳/۴ معلم',
    difficulty: 'easy',
    learningObjective: 'ساخت تصویری کسر سه‌چهارم روی شکل هندسی دایره‌ای',
    storyIntro: 'معلم ریاضی از تو خواسته سه چهارم (۳/۴) پیتزای آزمایشگاه هندسه را رنگ بزنی!',
    hintText: 'از ۴ برش دایره، ۳ برش را انتخاب کن.',
    questionType: 'shape_lab',
    promptText: 'کسر ۳/۴ (سه چهارم) را با لمس برش‌های شکل زیر رنگ‌آمیزی کن:',
    payload: { totalSlices: 4, targetSlices: 3, shapeLabel: 'دایره ۴ قسمتی معلم' },
    correctAnswer: '3',
    explanation: 'انتخاب ۳ بخش از ۴ بخش مساوی، کسر ۳/۴ را نشان می‌دهد.',
  },
];

export const GRADE4_SHOWCASE_ANNOUNCEMENTS = [
  {
    id: 901,
    senderName: 'استاد راهنمای پایه چهارم',
    classroomName: 'کلاس چهارم نمونه',
    kind: 'schedule',
    title: 'برنامه هفتگی تمرین و آزمون پایه چهارم',
    message:
      'والدین و قهرمانان عزیز پایه چهارم؛ این هفته پس از تماشای فیلم آموزشی کسرها و مدار الکتریکی، تکلیف ریاضی و آزمون پایان فصل را کامل کنید.',
    scheduledDate: '۱۴۰۴/۰۹/۱۸',
  },
  {
    id: 902,
    senderName: 'استاد راهنمای پایه چهارم',
    classroomName: 'کلاس چهارم نمونه',
    kind: 'encouragement',
    title: 'تبریک پیشرفت درخشان کلاس چهارم',
    message:
      'آفرین به تمام دانش‌آموزان کلاس چهارم که استریک مطالعه روزانه خود را حفظ کرده‌اند و در بازی‌های فکری ریاضی و علوم امتیاز کامل گرفته‌اند!',
    scheduledDate: '۱۴۰۴/۰۹/۱۵',
  },
];
