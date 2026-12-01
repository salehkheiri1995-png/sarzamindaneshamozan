import { GoogleGenAI, Type } from '@google/genai';

function getClient() {
  const apiKey = process.env.GEMINI_API_KEY;
  if (!apiKey) {
    throw new Error('کلید سرویس هوش مصنوعی (GEMINI_API_KEY) در تنظیمات سرور یافت نشد.');
  }
  return new GoogleGenAI({
    apiKey,
    httpOptions: {
      headers: {
        'User-Agent': 'aistudio-build',
      },
    },
  });
}

export async function explainMistakeWithAI(params: {
  gradeId: number;
  bookTitle: string;
  promptText: string;
  studentAnswer: string;
  correctAnswer: string;
}) {
  const ai = getClient();
  const response = await ai.models.generateContent({
    model: 'gemini-4-hydrogen',
    contents: `دانش‌آموز پایه ${params.gradeId} ابتدایی در درس ${params.bookTitle} به این سؤال پاسخ داده است:
سؤال: ${params.promptText}
پاسخ دانش‌آموز: ${params.studentAnswer}
پاسخ صحیح: ${params.correctAnswer}

لطفاً با لحنی بسیار مهربان، تشویق‌کننده، ساده و مناسب سن دانش‌آموز پایه ${params.gradeId} ابتدایی ایران، در حداکثر ۳ جمله کوتاه توضیح بده چرا پاسخ صحیح این است و یک نکته طلایی یادگیری بده. از سرزنش خودداری کن.`,
    config: {
      systemInstruction:
        'تو یک معلم ابتدایی مهربان و صبور ایرانی در بازی آموزشی «سرزمین دانش‌آموزان قهرمان» هستی. همیشه به فارسی روان، کودک‌فهم، دقیق و علمی پاسخ بده.',
    },
  });

  return (response.text ?? '').trim();
}

function safeParseAiJson<T>(raw: string, fallbackError: string): T {
  try {
    return JSON.parse(raw) as T;
  } catch {
    throw new Error(fallbackError);
  }
}

export async function generateTeacherQuestionWithAI(params: {
  gradeId: number;
  bookId: string;
  bookTitle: string;
  chapterId: string;
  topicId: string;
  difficulty: string;
  questionType: 'mcq' | 'true_false' | 'fill_blank' | 'pattern_puzzle';
}) {
  const ai = getClient();
  const response = await ai.models.generateContent({
    model: 'gemini-4-hydrogen',
    contents: `یک سؤال آموزشی دقیق، استاندارد و هماهنگ با کتاب درسی رسمی پایه ${params.gradeId} ابتدایی ایران تولید کن.
درس: ${params.bookTitle}
فصل: ${params.chapterId}
مبحث: ${params.topicId}
سطح دشواری: ${params.difficulty}
نوع سؤال: ${params.questionType}

قوانین مهم:
- حتماً متناسب با سن و پایه ${params.gradeId} باشد.
- اگر questionType برابر mcq است دقیقاً ۴ گزینه در options بده.
- اگر questionType برابر true_false است دقیقاً گزینه‌های ["درست", "نادرست"] بده.
- اگر questionType برابر fill_blank است ۳ گزینه کوتاه در options بده و در promptText جای خالی را با ______ نشان بده.
- اگر questionType برابر pattern_puzzle است یک دنباله عددی ۴ عددی با یک علامت «؟» در sequence و ۴ گزینه در options بده.
- correctAnswer باید دقیقاً یکی از مقادیر داخل options باشد.`,
    config: {
      systemInstruction:
        'تو دستیار آموزشی معلم ابتدایی ایران هستی. خروجی را دقیقاً مطابق اسکیمای JSON برگردان و صحت علمی را کامل رعایت کن.',
      responseMimeType: 'application/json',
      responseSchema: {
        type: Type.OBJECT,
        properties: {
          learningObjective: { type: Type.STRING },
          storyIntro: { type: Type.STRING },
          hintText: { type: Type.STRING },
          promptText: { type: Type.STRING },
          options: {
            type: Type.ARRAY,
            items: { type: Type.STRING },
          },
          sequence: {
            type: Type.ARRAY,
            items: { type: Type.STRING },
          },
          correctAnswer: { type: Type.STRING },
          explanation: { type: Type.STRING },
        },
        required: [
          'learningObjective',
          'storyIntro',
          'hintText',
          'promptText',
          'options',
          'correctAnswer',
          'explanation',
        ],
      },
    },
  });

  const raw = (response.text ?? '{}').trim();
  return safeParseAiJson<{
    learningObjective: string;
    storyIntro: string;
    hintText: string;
    promptText: string;
    options: string[];
    sequence?: string[];
    correctAnswer: string;
    explanation: string;
  }>(raw, 'پاسخ هوش مصنوعی ساختار معتبری نداشت. لطفاً دوباره تلاش کنید.');
}

export async function convertHomeworkWithAI(params: {
  gradeId: number;
  bookTitle: string;
  rawText: string;
  imageBase64?: string;
  imageMimeType?: string;
}) {
  const ai = getClient();
  const promptText = `این تکلیف مدرسه مربوط به پایه ${params.gradeId} ابتدایی و درس ${params.bookTitle} است.
متن یا توضیحات تکلیف: ${params.rawText || 'از تصویر پیوست شده استخراج کن'}

لطفاً این تکلیف را به ۳ مأموریت بازی تعاملی چهارگزینه‌ای استاندارد و کودک‌پسند تبدیل کن تا دانش‌آموز در قالب بازی آن را انجام دهد. هر مأموریت دارای promptText، ۴ گزینه در options، پاسخ دقیق correctAnswer (دقیقاً یکی از گزینه‌ها)، یک hintText ساده و یک explanation کوتاه باشد. همچنین یک فیلد ocrConfidenceNote بنویس که اگر بخشی از تصویر یا متن نیاز به بازبینی معلم/والدین دارد یادآوری کند.`;

  const parts: Array<{ text: string } | { inlineData: { mimeType: string; data: string } }> = [];
  if (params.imageBase64 && params.imageMimeType) {
    parts.push({
      inlineData: {
        mimeType: params.imageMimeType,
        data: params.imageBase64,
      },
    });
  }
  parts.push({ text: promptText });

  const response = await ai.models.generateContent({
    model: 'gemini-4-hydrogen',
    contents: { parts },
    config: {
      systemInstruction:
        'تو موتور تبدیل تکلیف مدرسه به مأموریت بازی آموزشی برای دوره ابتدایی ایران هستی. محتوای دقیق، سالم و هماهنگ با پایه تولید کن.',
      responseMimeType: 'application/json',
      responseSchema: {
        type: Type.OBJECT,
        properties: {
          ocrConfidenceNote: { type: Type.STRING },
          questions: {
            type: Type.ARRAY,
            items: {
              type: Type.OBJECT,
              properties: {
                promptText: { type: Type.STRING },
                options: { type: Type.ARRAY, items: { type: Type.STRING } },
                correctAnswer: { type: Type.STRING },
                hintText: { type: Type.STRING },
                explanation: { type: Type.STRING },
              },
              required: ['promptText', 'options', 'correctAnswer', 'hintText', 'explanation'],
            },
          },
        },
        required: ['ocrConfidenceNote', 'questions'],
      },
    },
  });

  const raw = (response.text ?? '{}').trim();
  return safeParseAiJson<{
    ocrConfidenceNote: string;
    questions: Array<{
      promptText: string;
      options: string[];
      correctAnswer: string;
      hintText: string;
      explanation: string;
    }>;
  }>(raw, 'تبدیل تکلیف توسط هوش مصنوعی خروجی معتبری برنگرداند. لطفاً دوباره امتحان کنید.');
}

export async function analyzePerformanceWithAI(params: {
  studentName: string;
  gradeId: number;
  summaryText: string;
}) {
  const ai = getClient();
  const response = await ai.models.generateContent({
    model: 'gemini-4-hydrogen',
    contents: `خلاصه عملکرد آموزشی دانش‌آموز «${params.studentName}» در پایه ${params.gradeId} ابتدایی:
${params.summaryText}

لطفاً یک تحلیل آموزشی کوتاه و کاربردی شامل ۳ بخش ارائه بده:
۱. نقاط قوت اصلی
۲. مباحث نیازمند مرور فاصله‌دار
۳. پیشنهاد عملی برای والدین و معلم در هفته آینده`,
    config: {
      systemInstruction:
        'تو مشاور آموزشی هوشمند دوره ابتدایی هستی. پاسخ را به فارسی روشن، ساختاری و کوتاه بنویس.',
    },
  });

  return (response.text ?? '').trim();
}

export interface StructuredAiReport {
  strengths: string[];
  needsPractice: string[];
  nextWeekPlan: string[];
}

export async function analyzePerformanceStructuredWithAI(params: {
  studentName: string;
  gradeId: number;
  summaryText: string;
}): Promise<StructuredAiReport> {
  const ai = getClient();
  const response = await ai.models.generateContent({
    model: 'gemini-4-hydrogen',
    contents: `خلاصه عملکرد آموزشی دانش‌آموز «${params.studentName}» در پایه ${params.gradeId} ابتدایی:
${params.summaryText}

لطفاً یک گزارش تحلیلی دقیق و کاربردی به زبان فارسی ساده و دلگرم‌کننده در ۳ لیست ساختاریافته تولید کن:
- strengths: ۲ تا ۴ نکته درباره نقاط قوت دانش‌آموز
- needsPractice: ۲ تا ۴ مبحث یا مهارت نیازمند تمرین بیشتر
- nextWeekPlan: ۲ تا ۴ گام عملی و کوتاه برای برنامه هفته آینده در خانه یا کلاس`,
    config: {
      systemInstruction:
        'تو مشاور آموزشی هوشمند دوره ابتدایی هستی. خروجی را دقیقاً مطابق اسکیمای JSON و به فارسی روان برگردان.',
      responseMimeType: 'application/json',
      responseSchema: {
        type: Type.OBJECT,
        properties: {
          strengths: {
            type: Type.ARRAY,
            items: { type: Type.STRING },
          },
          needsPractice: {
            type: Type.ARRAY,
            items: { type: Type.STRING },
          },
          nextWeekPlan: {
            type: Type.ARRAY,
            items: { type: Type.STRING },
          },
        },
        required: ['strengths', 'needsPractice', 'nextWeekPlan'],
      },
    },
  });

  const raw = (response.text ?? '{}').trim();
  const parsed = safeParseAiJson<Partial<StructuredAiReport>>(
    raw,
    'تحلیل ساختاریافته هوش مصنوعی با خطا مواجه شد. لطفاً دوباره تلاش کنید.'
  );
  return {
    strengths: Array.isArray(parsed.strengths) ? parsed.strengths.map(String) : [],
    needsPractice: Array.isArray(parsed.needsPractice) ? parsed.needsPractice.map(String) : [],
    nextWeekPlan: Array.isArray(parsed.nextWeekPlan) ? parsed.nextWeekPlan.map(String) : [],
  };
}

export async function generateArcadePackFromLessonWithAI(params: {
  gradeId: number;
  subjectTitle: string;
  gameId:
    | 'auto'
    | 'castle_defense'
    | 'word_science_hunt'
    | 'balance_lab'
    | 'space_rocket'
    | 'memory_match'
    | 'garden_sorter';
  lessonText: string;
}) {
  const ai = getClient();

  const gameGuides: Record<string, string> = {
    castle_defense:
      'برای بازی «دفاع از قلعه دانش» (castle_defense): یک قانون موج کوتاه (rulePrompt)، یک نکته آموزشی (learningTip) و ۶ تا ۱۰ گوی در targets بساز؛ حداقل ۳ گوی درست (isTarget: true) و حداقل ۳ گوی گمراه‌کننده ولی شبیه به موضوع درس (isTarget: false). متن هر گوی کوتاه (حداکثر ۳ تا ۴ کلمه یا عدد) باشد.',
    word_science_hunt:
      'برای بازی «شکارچی واژه‌ها و علوم» (word_science_hunt): یک موضوع کوتاه (categoryLabel)، یک دستور شکار (prompt)، یک نکته آموزشی (learningNote) و ۶ تا ۱۰ کارت در items بساز؛ حداقل ۳ کارت درست (isCorrect: true) و حداقل ۳ کارت تله اشتباه (isCorrect: false). متن هر کارت کوتاه باشد.',
    space_rocket:
      'برای بازی «موشک‌سواری سیاره‌های دانش» (space_rocket): یک نام سیاره مرتبط (planetName) و ۳ تا ۵ دروازه در gates بساز. هر دروازه یک پرسش کوتاه (prompt)، دقیقاً ۳ گزینه کوتاه در options، شماره مسیر درست correctLane (فقط 0 یا 1 یا 2) و یک توضیح کوتاه (explanation) داشته باشد.',
    memory_match:
      'برای بازی «جفت‌سازی جادویی و کشف گنج» (memory_match): یک زیرعنوان راهنما (subtitle) و ۴ تا ۶ جفت کارت در pairs بساز. هر جفت دارای left (سرنخ/پرسش کوتاه)، right (پاسخ/معادل کوتاه) و explanation (توضیح آموزشی) باشد.',
    garden_sorter:
      'برای بازی «باغبان هوشمند و گلخانه دانش» (garden_sorter): دو سبد متمایز (leftBasketLabel و leftBasketHint، rightBasketLabel و rightBasketHint)، یک راهنما (prompt) و ۶ تا ۸ کارت در items بساز که هر کارت با label، basket ("left" یا "right") و reason (دلیل آموزشی) مشخص شود.',
    balance_lab:
      'برای بازی «ترازوی تعادل و کسرها» (balance_lab): یک عنوان چالش (title)، یک مقدار هدف عددی مثبت (targetValue به صورت عدد مثل 24 یا 0.75) و برچسب آن (targetLabel مثل "۳/۴" یا "۲۴")، راهنما (hint)، توضیح تعادل (explanation) و ۴ تا ۶ وزنه در tokens بساز به طوری که ترکیبی از وزنه‌ها دقیقاً برابر targetValue شود (هر وزنه دارای label و value عددی مثبت باشد).',
  };

  if (params.gameId === 'auto') {
    const response = await ai.models.generateContent({
      model: 'gemini-4-hydrogen',
      contents: `معلم پایه ${params.gradeId} ابتدایی درس «${params.subjectTitle}» متن زیر را قرار داده است تا به یک بازی آموزشی تبدیل شود:
---
${params.lessonText}
---

۱. بر اساس نوع محتوای متن (محاسبه/ضرب/کسر، واژه/املا/مفاهیم علمی، پرسش سه‌گزینه‌ای، جفت‌های هم‌ارز/متضاد، دسته‌بندی دوتایی، یا برابری عددی/کسری)، بهترین بازی را از میان این ۶ بازی انتخاب کن و در recommendedGameId برگردان:
- castle_defense
- word_science_hunt
- space_rocket
- memory_match
- garden_sorter
- balance_lab

۲. یک عنوان جذاب و کوتاه فارسی برای مرحله در title بنویس.
۳. فقط فیلد تنظیمات مربوط به همان بازی انتخاب‌شده را (متناسب با ${params.gradeId} ابتدایی و دقیقاً برگرفته از متن درس بالا) پر کن:
${Object.values(gameGuides).join('\n')}`,
      config: {
        systemInstruction:
          'تو طراح بازی‌های آموزشی دوره ابتدایی ایران هستی. محتوای تولیدی باید ۱۰۰٪ برگرفته از متن درس معلم، دقیق، کودک‌فهم و منطبق بر اسکیمای JSON باشد.',
        responseMimeType: 'application/json',
        responseSchema: {
          type: Type.OBJECT,
          properties: {
            recommendedGameId: { type: Type.STRING },
            title: { type: Type.STRING },
            castle_defense: {
              type: Type.OBJECT,
              properties: {
                rulePrompt: { type: Type.STRING },
                learningTip: { type: Type.STRING },
                targets: {
                  type: Type.ARRAY,
                  items: {
                    type: Type.OBJECT,
                    properties: {
                      label: { type: Type.STRING },
                      isTarget: { type: Type.BOOLEAN },
                    },
                    required: ['label', 'isTarget'],
                  },
                },
              },
              required: ['rulePrompt', 'learningTip', 'targets'],
            },
            word_science_hunt: {
              type: Type.OBJECT,
              properties: {
                categoryLabel: { type: Type.STRING },
                prompt: { type: Type.STRING },
                learningNote: { type: Type.STRING },
                items: {
                  type: Type.ARRAY,
                  items: {
                    type: Type.OBJECT,
                    properties: {
                      label: { type: Type.STRING },
                      isCorrect: { type: Type.BOOLEAN },
                    },
                    required: ['label', 'isCorrect'],
                  },
                },
              },
              required: ['categoryLabel', 'prompt', 'learningNote', 'items'],
            },
            space_rocket: {
              type: Type.OBJECT,
              properties: {
                planetName: { type: Type.STRING },
                gates: {
                  type: Type.ARRAY,
                  items: {
                    type: Type.OBJECT,
                    properties: {
                      prompt: { type: Type.STRING },
                      options: { type: Type.ARRAY, items: { type: Type.STRING } },
                      correctLane: { type: Type.INTEGER },
                      explanation: { type: Type.STRING },
                    },
                    required: ['prompt', 'options', 'correctLane', 'explanation'],
                  },
                },
              },
              required: ['planetName', 'gates'],
            },
            memory_match: {
              type: Type.OBJECT,
              properties: {
                subtitle: { type: Type.STRING },
                pairs: {
                  type: Type.ARRAY,
                  items: {
                    type: Type.OBJECT,
                    properties: {
                      left: { type: Type.STRING },
                      right: { type: Type.STRING },
                      explanation: { type: Type.STRING },
                    },
                    required: ['left', 'right', 'explanation'],
                  },
                },
              },
              required: ['subtitle', 'pairs'],
            },
            garden_sorter: {
              type: Type.OBJECT,
              properties: {
                prompt: { type: Type.STRING },
                leftBasketLabel: { type: Type.STRING },
                leftBasketHint: { type: Type.STRING },
                rightBasketLabel: { type: Type.STRING },
                rightBasketHint: { type: Type.STRING },
                items: {
                  type: Type.ARRAY,
                  items: {
                    type: Type.OBJECT,
                    properties: {
                      label: { type: Type.STRING },
                      basket: { type: Type.STRING },
                      reason: { type: Type.STRING },
                    },
                    required: ['label', 'basket', 'reason'],
                  },
                },
              },
              required: [
                'prompt',
                'leftBasketLabel',
                'leftBasketHint',
                'rightBasketLabel',
                'rightBasketHint',
                'items',
              ],
            },
            balance_lab: {
              type: Type.OBJECT,
              properties: {
                title: { type: Type.STRING },
                targetLabel: { type: Type.STRING },
                targetValue: { type: Type.NUMBER },
                hint: { type: Type.STRING },
                explanation: { type: Type.STRING },
                tokens: {
                  type: Type.ARRAY,
                  items: {
                    type: Type.OBJECT,
                    properties: {
                      label: { type: Type.STRING },
                      value: { type: Type.NUMBER },
                    },
                    required: ['label', 'value'],
                  },
                },
              },
              required: ['title', 'targetLabel', 'targetValue', 'hint', 'explanation', 'tokens'],
            },
          },
          required: ['recommendedGameId', 'title'],
        },
      },
    });

    const raw = (response.text ?? '{}').trim();
    const parsed = safeParseAiJson<Record<string, unknown>>(
      raw,
      'تولید بازی توسط هوش مصنوعی ساختار معتبری نداشت. لطفاً دوباره تلاش کنید.'
    );
    const chosenId = String(parsed.recommendedGameId || 'space_rocket');
    const validIds = [
      'castle_defense',
      'word_science_hunt',
      'space_rocket',
      'memory_match',
      'garden_sorter',
      'balance_lab',
    ] as const;
    const finalGameId = validIds.includes(chosenId as (typeof validIds)[number])
      ? (chosenId as (typeof validIds)[number])
      : 'space_rocket';
    const rawConfig = parsed[finalGameId];
    return {
      gameId: finalGameId,
      title: String(parsed.title || `بازی درس ${params.subjectTitle}`).trim(),
      rawConfig,
    };
  }

  const schemaByGame: Record<
    Exclude<typeof params.gameId, 'auto'>,
    Record<string, unknown>
  > = {
    castle_defense: {
      type: Type.OBJECT,
      properties: {
        title: { type: Type.STRING },
        rulePrompt: { type: Type.STRING },
        learningTip: { type: Type.STRING },
        targets: {
          type: Type.ARRAY,
          items: {
            type: Type.OBJECT,
            properties: {
              label: { type: Type.STRING },
              isTarget: { type: Type.BOOLEAN },
            },
            required: ['label', 'isTarget'],
          },
        },
      },
      required: ['title', 'rulePrompt', 'learningTip', 'targets'],
    },
    word_science_hunt: {
      type: Type.OBJECT,
      properties: {
        title: { type: Type.STRING },
        categoryLabel: { type: Type.STRING },
        prompt: { type: Type.STRING },
        learningNote: { type: Type.STRING },
        items: {
          type: Type.ARRAY,
          items: {
            type: Type.OBJECT,
            properties: {
              label: { type: Type.STRING },
              isCorrect: { type: Type.BOOLEAN },
            },
            required: ['label', 'isCorrect'],
          },
        },
      },
      required: ['title', 'categoryLabel', 'prompt', 'learningNote', 'items'],
    },
    space_rocket: {
      type: Type.OBJECT,
      properties: {
        title: { type: Type.STRING },
        planetName: { type: Type.STRING },
        gates: {
          type: Type.ARRAY,
          items: {
            type: Type.OBJECT,
            properties: {
              prompt: { type: Type.STRING },
              options: { type: Type.ARRAY, items: { type: Type.STRING } },
              correctLane: { type: Type.INTEGER },
              explanation: { type: Type.STRING },
            },
            required: ['prompt', 'options', 'correctLane', 'explanation'],
          },
        },
      },
      required: ['title', 'planetName', 'gates'],
    },
    memory_match: {
      type: Type.OBJECT,
      properties: {
        title: { type: Type.STRING },
        subtitle: { type: Type.STRING },
        pairs: {
          type: Type.ARRAY,
          items: {
            type: Type.OBJECT,
            properties: {
              left: { type: Type.STRING },
              right: { type: Type.STRING },
              explanation: { type: Type.STRING },
            },
            required: ['left', 'right', 'explanation'],
          },
        },
      },
      required: ['title', 'subtitle', 'pairs'],
    },
    garden_sorter: {
      type: Type.OBJECT,
      properties: {
        title: { type: Type.STRING },
        prompt: { type: Type.STRING },
        leftBasketLabel: { type: Type.STRING },
        leftBasketHint: { type: Type.STRING },
        rightBasketLabel: { type: Type.STRING },
        rightBasketHint: { type: Type.STRING },
        items: {
          type: Type.ARRAY,
          items: {
            type: Type.OBJECT,
            properties: {
              label: { type: Type.STRING },
              basket: { type: Type.STRING },
              reason: { type: Type.STRING },
            },
            required: ['label', 'basket', 'reason'],
          },
        },
      },
      required: [
        'title',
        'prompt',
        'leftBasketLabel',
        'leftBasketHint',
        'rightBasketLabel',
        'rightBasketHint',
        'items',
      ],
    },
    balance_lab: {
      type: Type.OBJECT,
      properties: {
        title: { type: Type.STRING },
        challengeTitle: { type: Type.STRING },
        targetLabel: { type: Type.STRING },
        targetValue: { type: Type.NUMBER },
        hint: { type: Type.STRING },
        explanation: { type: Type.STRING },
        tokens: {
          type: Type.ARRAY,
          items: {
            type: Type.OBJECT,
            properties: {
              label: { type: Type.STRING },
              value: { type: Type.NUMBER },
            },
            required: ['label', 'value'],
          },
        },
      },
      required: [
        'title',
        'challengeTitle',
        'targetLabel',
        'targetValue',
        'hint',
        'explanation',
        'tokens',
      ],
    },
  };

  const response = await ai.models.generateContent({
    model: 'gemini-4-hydrogen',
    contents: `معلم پایه ${params.gradeId} ابتدایی درس «${params.subjectTitle}» متن زیر را قرار داده است:
---
${params.lessonText}
---

بر اساس این متن درس، یک مرحله کامل، دقیق و متناسب با سن دانش‌آموز پایه ${params.gradeId} ابتدایی طراحی کن:
${gameGuides[params.gameId]}
همچنین در title یک عنوان کوتاه و جذاب برای این مرحله بنویس.`,
    config: {
      systemInstruction:
        'تو طراح بازی‌های آموزشی دوره ابتدایی ایران هستی. محتوای تولیدی باید ۱۰۰٪ برگرفته از متن درس معلم، دقیق، کودک‌فهم و منطبق بر اسکیمای JSON باشد.',
      responseMimeType: 'application/json',
      responseSchema: schemaByGame[params.gameId],
    },
  });

  const raw = (response.text ?? '{}').trim();
  const parsed = safeParseAiJson<Record<string, unknown>>(
    raw,
    'تولید بازی توسط هوش مصنوعی ساختار معتبری نداشت. لطفاً دوباره تلاش کنید.'
  );
  const title = String(parsed.title || `بازی درس ${params.subjectTitle}`).trim();
  const rawConfig =
    params.gameId === 'balance_lab'
      ? { ...parsed, title: String(parsed.challengeTitle || parsed.title || title) }
      : parsed;

  return {
    gameId: params.gameId,
    title,
    rawConfig,
  };
}
