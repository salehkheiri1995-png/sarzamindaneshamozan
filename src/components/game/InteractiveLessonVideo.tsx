import React, { useEffect, useState } from 'react';
import { motion } from 'motion/react';
import { TeacherVideoItem } from '../../types/game';
import { formatPersianDigits } from '../../shared/curriculum';
import { soundEngine } from '../../lib/sound';
import {
  Play,
  Pause,
  RotateCcw,
  ChevronRight,
  ChevronLeft,
  ExternalLink,
  Lightbulb,
  Zap,
  BookOpen,
} from 'lucide-react';

interface InteractiveLessonVideoProps {
  video: TeacherVideoItem;
}

interface LessonSlide {
  title: string;
  caption: string;
  keyTakeaway: string;
}

const FRACTION_SLIDES: LessonSlide[] = [
  {
    title: 'صحنه ۱: تقسیم یک کل به ۲ قسمت مساوی',
    caption: 'وقتی یک پیتزا را دقیقاً به ۲ قسمت مساوی تقسیم کنیم و ۱ قسمت را برداریم، کسر ۱/۲ داریم.',
    keyTakeaway: 'صورت کسر = تعداد قسمت‌های رنگ‌شده · مخرج کسر = کل قسمت‌های مساوی',
  },
  {
    title: 'صحنه ۲: ضرب صورت و مخرج در ۲',
    caption: 'اگر همان پیتزا را به ۴ قسمت مساوی برش بزنیم و ۲ قسمت برداریم (۲/۴)، مقدارش با ۱/۲ برابر است!',
    keyTakeaway: '۱/۲ = ۲/۴ (صورت و مخرج هر دو در ۲ ضرب شدند)',
  },
  {
    title: 'صحنه ۳: کسرهای مساوی با ضریب ۳',
    caption: 'با ضرب صورت و مخرج ۱/۲ در عدد ۳، کسر ۳/۶ ساخته می‌شود که دقیقاً نصف کل شکل است.',
    keyTakeaway: 'نتیجه طلایی: ۱/۲ = ۲/۴ = ۳/۶ = ۴/۸',
  },
];

const CIRCUIT_SLIDES: LessonSlide[] = [
  {
    title: 'صحنه ۱: اجزای یک مدار الکتریکی ساده',
    caption: 'برای روشن شدن لامپ، به باتری (منبع انرژی)، سیم رسانای مسی و یک مدار بسته نیاز داریم.',
    keyTakeaway: 'جریان برق از قطب منفی باتری به سمت لامپ و قطب مثبت حرکت می‌کند.',
  },
  {
    title: 'صحنه ۲: آزمایش جسم رسانا (کلید مسی)',
    caption: 'وقتی کلید مسی را در مدار قرار می‌دهیم، فلز مس جریان برق را عبور می‌دهد و لامپ روشن می‌شود.',
    keyTakeaway: 'فلزاتی مثل مس، آهن و آلومینیوم رسانای خوب برق هستند.',
  },
  {
    title: 'صحنه ۳: آزمایش جسم نارسانا (خط‌کش پلاستیکی)',
    caption: 'پلاستیک، لاستیک و چوب خشک جریان برق را عبور نمی‌دهند؛ به همین دلیل روکش سیم‌ها پلاستیکی است.',
    keyTakeaway: 'پلاستیک و چوب خشک عایق (نارسانا) هستند و از ما محافظت می‌کنند.',
  },
];

const PERSIAN_SLIDES: LessonSlide[] = [
  {
    title: 'صحنه ۱: راز واژه‌های هم‌آوا در فارسی چهارم',
    caption: 'واژه‌های هم‌آوا صدای یکسان دارند اما املا و معنای آن‌ها کاملاً متفاوت است.',
    keyTakeaway: 'معنای جمله به ما نشان می‌دهد کدام املا درست است.',
  },
  {
    title: 'صحنه ۲: تفاوت «حیاط» و «حیات»',
    caption: '«حیاط» با «ط» یعنی فضای باز خانه یا مدرسه، اما «حیات» با «ت» به معنی زندگی و زنده بودن است.',
    keyTakeaway: 'در حیاط مدرسه بازی کردیم · آب مایه حیات است.',
  },
  {
    title: 'صحنه ۳: تفاوت «خواست» و «خاست»',
    caption: '«خواست» با «واو» به معنی آرزو و طلب کردن است؛ «خاست» یعنی از جا بلند شد.',
    keyTakeaway: 'دانش‌آموز کتاب را خواست · قهرمان از جا برخاست.',
  },
];

function detectLessonKey(url: string): 'fractions' | 'circuits' | 'homophones' | null {
  if (url.includes('g4-fractions')) return 'fractions';
  if (url.includes('g4-circuits')) return 'circuits';
  if (url.includes('g4-persian-homophones')) return 'homophones';
  return null;
}

function getEmbedUrl(url: string): string | null {
  try {
    const u = new URL(url);
    if (u.hostname.includes('youtube.com') && u.searchParams.get('v')) {
      return `https://www.youtube.com/embed/${u.searchParams.get('v')}`;
    }
    if (u.hostname.includes('youtu.be') && u.pathname.length > 1) {
      return `https://www.youtube.com/embed/${u.pathname.slice(1)}`;
    }
    if (u.hostname.includes('aparat.com') && u.pathname.startsWith('/v/')) {
      const code = u.pathname.replace('/v/', '').split('/')[0];
      if (code) return `https://www.aparat.com/video/video/embed/videohash/${code}/vt/frame`;
    }
  } catch {
    return null;
  }
  return null;
}

export function InteractiveLessonVideo({ video }: InteractiveLessonVideoProps) {
  const lessonKey = detectLessonKey(video.videoUrl);
  const isDirectVideo = /\.(mp4|webm|ogg)(\?.*)?$/i.test(video.videoUrl);
  const embedUrl = getEmbedUrl(video.videoUrl);

  const slides =
    lessonKey === 'fractions'
      ? FRACTION_SLIDES
      : lessonKey === 'circuits'
        ? CIRCUIT_SLIDES
        : lessonKey === 'homophones'
          ? PERSIAN_SLIDES
          : [];

  const [slideIdx, setSlideIdx] = useState(0);
  const [playing, setPlaying] = useState(true);
  const [fractionMultiplier, setFractionMultiplier] = useState<1 | 2 | 3>(1);
  const [circuitMaterial, setCircuitMaterial] = useState<'copper' | 'plastic' | 'iron'>('copper');

  useEffect(() => {
    setSlideIdx(0);
    setPlaying(true);
    setFractionMultiplier(1);
    setCircuitMaterial('copper');
  }, [video.id]);

  useEffect(() => {
    if (lessonKey === 'fractions') {
      setFractionMultiplier((slideIdx + 1) as 1 | 2 | 3);
    } else if (lessonKey === 'circuits') {
      setCircuitMaterial(slideIdx === 2 ? 'plastic' : 'copper');
    }
  }, [lessonKey, slideIdx]);

  useEffect(() => {
    if (!playing || slides.length === 0) return;
    const timer = window.setInterval(() => {
      setSlideIdx((prev) => (prev + 1) % slides.length);
    }, 5000);
    return () => window.clearInterval(timer);
  }, [playing, slides.length]);

  if (isDirectVideo) {
    return (
      <div className="overflow-hidden rounded-2xl border border-[#E5DAC5] bg-[#131B2E]">
        <video
          src={video.videoUrl}
          controls
          className="w-full max-h-[320px] bg-black"
        />
      </div>
    );
  }

  if (embedUrl) {
    return (
      <div className="overflow-hidden rounded-2xl border border-[#E5DAC5] bg-[#131B2E] aspect-video">
        <iframe
          src={embedUrl}
          title={video.title}
          className="h-full w-full"
          allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
          allowFullScreen
        />
      </div>
    );
  }

  if (!lessonKey) {
    return (
      <div className="rounded-2xl border border-stone-200 bg-[#FBF7EF] p-4 flex items-center justify-between gap-3">
        <span className="text-xs font-semibold text-stone-700 truncate">
          لینک فیلم آموزشی معلم: {video.videoUrl}
        </span>
        <a
          href={video.videoUrl}
          target="_blank"
          rel="noopener noreferrer"
          className="inline-flex items-center gap-1.5 rounded-xl bg-amber-600 hover:bg-amber-700 px-3.5 py-2 text-xs font-bold text-white shrink-0"
        >
          <ExternalLink className="h-3.5 w-3.5" />
          <span>باز کردن فیلم</span>
        </a>
      </div>
    );
  }

  const activeSlide = slides[slideIdx] || slides[0];
  const circuitConducts = circuitMaterial === 'copper' || circuitMaterial === 'iron';
  const totalParts = 2 * fractionMultiplier;
  const shadedParts = 1 * fractionMultiplier;

  return (
    <div className="overflow-hidden rounded-2xl border border-[#D8C7A8] bg-[#131B2E] text-amber-50">
      {/* Animated Educational Video Stage */}
      <div className="p-5 sm:p-6 space-y-4">
        <div className="flex items-center justify-between gap-2 text-xs text-amber-200/90">
          <span className="font-bold">{activeSlide.title}</span>
          <span className="tabular-nums font-mono">
            {formatPersianDigits(slideIdx + 1)} / {formatPersianDigits(slides.length)} · {video.durationLabel}
          </span>
        </div>

        {/* Interactive Visual Canvas */}
        <div className="rounded-2xl border border-amber-200/20 bg-[#1B253E] p-4 sm:p-5 min-h-[195px] flex flex-col justify-between gap-4">
          {lessonKey === 'fractions' && (
            <div className="space-y-4">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <span className="text-xs font-bold text-teal-200">
                  شبیه‌ساز زنده کسر مساوی ({formatPersianDigits(shadedParts)}/{formatPersianDigits(totalParts)})
                </span>
                <div className="flex items-center gap-1.5">
                  {([1, 2, 3] as const).map((mult) => (
                    <button
                      key={mult}
                      type="button"
                      onClick={() => {
                        soundEngine.playClick();
                        setPlaying(false);
                        setFractionMultiplier(mult);
                        setSlideIdx(mult - 1);
                      }}
                      className={`rounded-lg px-2.5 py-1 text-xs font-extrabold tabular-nums cursor-pointer transition-colors ${
                        fractionMultiplier === mult
                          ? 'bg-amber-500 text-stone-950'
                          : 'bg-[#131B2E] text-amber-100 hover:bg-slate-800'
                      }`}
                    >
                      ضرب در {formatPersianDigits(mult)}
                    </button>
                  ))}
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 items-center">
                {/* Animated Fraction Bar */}
                <div className="space-y-2">
                  <div className="flex h-11 w-full overflow-hidden rounded-xl border-2 border-amber-300/60 bg-[#131B2E]">
                    {Array.from({ length: totalParts }).map((_, idx) => {
                      const filled = idx < shadedParts;
                      return (
                        <motion.div
                          key={`${totalParts}-${idx}`}
                          initial={{ opacity: 0.4, scaleY: 0.85 }}
                          animate={{ opacity: 1, scaleY: 1 }}
                          transition={{ duration: 0.25, delay: idx * 0.04 }}
                          className={`flex-1 border-l last:border-l-0 border-amber-200/35 flex items-center justify-center text-xs font-extrabold ${
                            filled ? 'bg-amber-500 text-stone-950' : 'text-amber-200/60'
                          }`}
                        >
                          {filled ? '۱' : ''}
                        </motion.div>
                      );
                    })}
                  </div>
                  <p className="text-center text-sm font-extrabold text-amber-200 tabular-nums">
                    کسر نمایشی: {formatPersianDigits(shadedParts)}/{formatPersianDigits(totalParts)} = ۱/۲
                  </p>
                </div>

                {/* Comparison Summary */}
                <div className="rounded-xl border border-teal-400/30 bg-teal-950/40 p-3 text-xs leading-relaxed text-teal-100">
                  <p className="font-extrabold text-amber-200 mb-1">مقایسه هم‌ارزی:</p>
                  <p className="tabular-nums">
                    نصف نوار همیشه طلایی باقی می‌ماند؛ چه به ۲ بخش تقسیم شود (۱/۲)، چه ۴ بخش (۲/۴) و چه ۶ بخش (۳/۶).
                  </p>
                </div>
              </div>
            </div>
          )}

          {lessonKey === 'circuits' && (
            <div className="space-y-4">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <span className="text-xs font-bold text-teal-200 inline-flex items-center gap-1.5">
                  <Zap className="h-4 w-4 text-amber-400" />
                  آزمایشگاه زنده مدار برق (قطعه آزمایش را انتخاب کن)
                </span>
                <div className="flex flex-wrap items-center gap-1.5">
                  {[
                    { id: 'copper' as const, label: 'کلید مسی' },
                    { id: 'iron' as const, label: 'میخ آهنی' },
                    { id: 'plastic' as const, label: 'خط‌کش پلاستیکی' },
                  ].map((item) => (
                    <button
                      key={item.id}
                      type="button"
                      onClick={() => {
                        soundEngine.playClick();
                        setPlaying(false);
                        setCircuitMaterial(item.id);
                      }}
                      className={`rounded-lg px-2.5 py-1 text-xs font-extrabold cursor-pointer transition-colors ${
                        circuitMaterial === item.id
                          ? 'bg-amber-500 text-stone-950'
                          : 'bg-[#131B2E] text-amber-100 hover:bg-slate-800'
                      }`}
                    >
                      {item.label}
                    </button>
                  ))}
                </div>
              </div>

              <div className="flex items-center justify-between gap-3 rounded-xl border border-amber-200/20 bg-[#131B2E] px-4 py-4">
                <div className="text-center">
                  <div className="mx-auto flex h-11 w-14 items-center justify-center rounded-lg border-2 border-teal-400 bg-teal-900/60 text-xs font-extrabold text-teal-100">
                    باتری ۱/۵V
                  </div>
                  <span className="mt-1 block text-[11px] text-amber-100/70">منبع نیرو</span>
                </div>

                <div className="flex-1 flex flex-col items-center gap-1">
                  <div
                    className={`h-1.5 w-full rounded-full transition-colors ${
                      circuitConducts ? 'bg-amber-400' : 'bg-rose-500/50'
                    }`}
                  />
                  <span
                    className={`rounded-lg px-2.5 py-1 text-xs font-extrabold ${
                      circuitConducts
                        ? 'bg-emerald-900/70 text-emerald-200 border border-emerald-400/40'
                        : 'bg-rose-900/70 text-rose-200 border border-rose-400/40'
                    }`}
                  >
                    {circuitMaterial === 'copper'
                      ? 'کلید مسی (رسانا · مدار بسته)'
                      : circuitMaterial === 'iron'
                        ? 'میخ آهنی (رسانا · مدار بسته)'
                        : 'خط‌کش پلاستیکی (نارسانا · مدار قطع)'}
                  </span>
                </div>

                <div className="text-center">
                  <motion.div
                    animate={circuitConducts ? { scale: [1, 1.08, 1] } : { scale: 1 }}
                    transition={{ duration: 1.4, repeat: circuitConducts ? Infinity : 0 }}
                    className={`mx-auto flex h-12 w-12 items-center justify-center rounded-full border-2 ${
                      circuitConducts
                        ? 'border-amber-300 bg-amber-400 text-stone-950 shadow-[0_0_24px_rgba(251,191,36,0.65)]'
                        : 'border-stone-600 bg-stone-800 text-stone-400'
                    }`}
                  >
                    <Lightbulb className="h-6 w-6" />
                  </motion.div>
                  <span className="mt-1 block text-[11px] font-bold text-amber-100">
                    {circuitConducts ? 'لامپ روشن شد' : 'لامپ خاموش ماند'}
                  </span>
                </div>
              </div>
            </div>
          )}

          {lessonKey === 'homophones' && (
            <div className="space-y-3">
              <div className="flex items-center gap-2 text-xs font-bold text-emerald-300">
                <BookOpen className="h-4 w-4" />
                <span>تخته آموزشی واژه‌های هم‌آوای فارسی چهارم</span>
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div className="rounded-xl border border-emerald-400/35 bg-emerald-950/40 p-3 space-y-1">
                  <p className="text-base font-extrabold text-amber-200">حیاط (با ط)</p>
                  <p className="text-xs text-emerald-100">فضای باز خانه یا مدرسه · «در حیاط مدرسه صف کشیدیم.»</p>
                </div>
                <div className="rounded-xl border border-teal-400/35 bg-teal-950/40 p-3 space-y-1">
                  <p className="text-base font-extrabold text-amber-200">حیات (با ت)</p>
                  <p className="text-xs text-teal-100">زندگی و جان‌بخشی · «آب تمیز مایه حیات است.»</p>
                </div>
              </div>
            </div>
          )}

          <div className="space-y-1.5 border-t border-amber-200/15 pt-3">
            <p className="text-sm font-semibold text-amber-50 leading-relaxed">{activeSlide.caption}</p>
            <p className="text-xs font-bold text-amber-300">{activeSlide.keyTakeaway}</p>
          </div>
        </div>

        {/* Video Playback Bar */}
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => {
                soundEngine.playClick();
                setPlaying((p) => !p);
              }}
              className="inline-flex items-center gap-1.5 rounded-xl bg-amber-500 hover:bg-amber-400 px-3.5 py-2 text-xs font-extrabold text-stone-950 cursor-pointer"
            >
              {playing ? <Pause className="h-3.5 w-3.5" /> : <Play className="h-3.5 w-3.5" />}
              <span>{playing ? 'توقف موقت' : 'پخش خودکار'}</span>
            </button>

            <button
              type="button"
              onClick={() => {
                soundEngine.playClick();
                setPlaying(false);
                setSlideIdx((prev) => (prev - 1 + slides.length) % slides.length);
              }}
              className="rounded-xl border border-amber-200/30 bg-[#1B253E] hover:bg-slate-800 p-2 text-amber-100 cursor-pointer"
              aria-label="صحنه قبلی"
            >
              <ChevronRight className="h-4 w-4" />
            </button>

            <button
              type="button"
              onClick={() => {
                soundEngine.playClick();
                setPlaying(false);
                setSlideIdx((prev) => (prev + 1) % slides.length);
              }}
              className="rounded-xl border border-amber-200/30 bg-[#1B253E] hover:bg-slate-800 p-2 text-amber-100 cursor-pointer"
              aria-label="صحنه بعدی"
            >
              <ChevronLeft className="h-4 w-4" />
            </button>

            <button
              type="button"
              onClick={() => {
                soundEngine.playClick();
                setSlideIdx(0);
                setPlaying(true);
              }}
              className="rounded-xl border border-amber-200/30 bg-[#1B253E] hover:bg-slate-800 p-2 text-amber-100 cursor-pointer"
              aria-label="شروع دوباره"
            >
              <RotateCcw className="h-4 w-4" />
            </button>
          </div>

          {/* Step Dots */}
          <div className="flex items-center gap-1.5">
            {slides.map((s, idx) => (
              <button
                key={s.title}
                type="button"
                onClick={() => {
                  soundEngine.playClick();
                  setPlaying(false);
                  setSlideIdx(idx);
                }}
                className={`h-2.5 rounded-full transition-all cursor-pointer ${
                  idx === slideIdx ? 'w-7 bg-amber-400' : 'w-2.5 bg-amber-100/30 hover:bg-amber-100/50'
                }`}
                aria-label={`رفتن به صحنه ${idx + 1}`}
              />
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}
