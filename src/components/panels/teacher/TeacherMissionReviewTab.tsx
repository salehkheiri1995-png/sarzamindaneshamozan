import React, { useMemo, useState } from 'react';
import {
  QUESTION_TYPE_LABELS,
  QuestionType,
  REALMS,
  formatPersianDigits,
} from '../../../shared/curriculum';
import { apiFetch } from '../../../lib/api';
import { soundEngine } from '../../../lib/sound';
import { useToast } from '../../../context/ToastContext';
import {
  TeacherClassroomRow,
  TeacherQuestionResponseRow,
} from './types';
import { VoiceNotePlayer, VoiceNoteRecorder } from '../../common/VoiceNoteControl';
import {
  AlertCircle,
  CheckCircle2,
  ChevronDown,
  ChevronUp,
  ClipboardCheck,
  Clock,
  Pencil,
  Save,
  Search,
  Sparkles,
  XCircle,
} from 'lucide-react';

interface TeacherMissionReviewTabProps {
  classrooms: TeacherClassroomRow[];
  responses: TeacherQuestionResponseRow[];
  onRefresh: () => Promise<void> | void;
  onEditSourceQuestion?: (contentId: number) => void;
}

type ReviewFilterMode = 'needs_review' | 'errors' | 'descriptive' | 'reviewed' | 'all';

const DESCRIPTIVE_TYPES = new Set(['fill_blank', 'word_builder', 'spelling_fix']);
const PAGE_SIZE = 12;

const QUICK_FEEDBACK_PRESETS = [
  'پاسخ تشریحی شما از نظر مفهومی درست است و تأیید شد.',
  'بسیار نزدیک بودی؛ صورت سؤال و واحد پاسخ را دوباره مرور کن.',
  'در محاسبه یا املای کلمه دقت بیشتری داشته باش و دوباره تمرین کن.',
  'آفرین بر تلاش منظم تو! نکته کلیدی این مبحث را به خوبی یاد گرفته‌ای.',
];

interface DraftState {
  isCorrect: boolean;
  correctedAnswer: string;
  teacherFeedback: string;
  teacherVoiceNote: string | null;
  scoreEarned: string;
}

export function TeacherMissionReviewTab({
  classrooms,
  responses,
  onRefresh,
  onEditSourceQuestion,
}: TeacherMissionReviewTabProps) {
  const { showToast } = useToast();

  const [filterMode, setFilterMode] = useState<ReviewFilterMode>('needs_review');
  const [searchQuery, setSearchQuery] = useState('');
  const [classFilter, setClassFilter] = useState<number | 'all'>('all');
  const [bookFilter, setBookFilter] = useState<string>('all');
  const [visibleCount, setVisibleCount] = useState(PAGE_SIZE);

  const [openIds, setOpenIds] = useState<Record<number, boolean>>({});
  const [drafts, setDrafts] = useState<Record<number, DraftState>>({});
  const [savingId, setSavingId] = useState<number | null>(null);

  const metrics = useMemo(() => {
    const total = responses.length;
    const unreviewedErrors = responses.filter((r) => !r.isCorrect && !r.teacherReviewed).length;
    const descriptiveCount = responses.filter(
      (r) =>
        (r.questionType && DESCRIPTIVE_TYPES.has(r.questionType)) ||
        (Boolean(r.studentAnswer) && !r.isCorrect)
    ).length;
    const reviewedCount = responses.filter((r) => Boolean(r.teacherReviewed)).length;
    return { total, unreviewedErrors, descriptiveCount, reviewedCount };
  }, [responses]);

  const filteredResponses = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return responses.filter((r) => {
      if (classFilter !== 'all' && r.classroomId !== classFilter) return false;
      if (bookFilter !== 'all' && r.bookId !== bookFilter) return false;

      const isDescriptive =
        (r.questionType && DESCRIPTIVE_TYPES.has(r.questionType)) || Boolean(r.studentAnswer);

      if (filterMode === 'needs_review') {
        if (r.teacherReviewed) return false;
        if (r.isCorrect && !(r.questionType && DESCRIPTIVE_TYPES.has(r.questionType))) {
          return false;
        }
      } else if (filterMode === 'errors') {
        if (r.isCorrect) return false;
      } else if (filterMode === 'descriptive') {
        if (!isDescriptive) return false;
      } else if (filterMode === 'reviewed') {
        if (!r.teacherReviewed) return false;
      }

      if (q) {
        const haystack = [
          r.studentName,
          r.promptText || '',
          r.topicId || '',
          r.studentAnswer || '',
          r.correctedAnswer || '',
          r.teacherFeedback || '',
          r.classroomName || '',
        ]
          .join(' ')
          .toLowerCase();
        if (!haystack.includes(q)) return false;
      }
      return true;
    });
  }, [responses, filterMode, searchQuery, classFilter, bookFilter]);

  const getDraft = (r: TeacherQuestionResponseRow): DraftState => {
    const existing = drafts[r.id];
    if (existing) return existing;
    return {
      isCorrect: r.isCorrect,
      correctedAnswer: r.correctedAnswer ?? r.studentAnswer ?? '',
      teacherFeedback: r.teacherFeedback ?? '',
      teacherVoiceNote: r.teacherVoiceNote ?? null,
      scoreEarned: String(r.scoreEarned ?? (r.isCorrect ? 40 : 10)),
    };
  };

  const updateDraft = (r: TeacherQuestionResponseRow, patch: Partial<DraftState>) => {
    const current = getDraft(r);
    setDrafts((prev) => ({
      ...prev,
      [r.id]: { ...current, ...patch },
    }));
  };

  const toggleEditor = (r: TeacherQuestionResponseRow) => {
    soundEngine.playClick();
    setOpenIds((prev) => ({ ...prev, [r.id]: !prev[r.id] }));
    if (!drafts[r.id]) {
      setDrafts((prev) => ({
        ...prev,
        [r.id]: getDraft(r),
      }));
    }
  };

  const handleSaveReview = async (r: TeacherQuestionResponseRow) => {
    const draft = getDraft(r);
    const parsedScore = Number(draft.scoreEarned);
    setSavingId(r.id);
    try {
      await apiFetch(`/api/teacher/mission-attempts/${r.id}`, {
        method: 'PATCH',
        body: JSON.stringify({
          isCorrect: draft.isCorrect,
          correctedAnswer: draft.correctedAnswer.trim() || null,
          teacherFeedback: draft.teacherFeedback.trim() || null,
          teacherVoiceNote: draft.teacherVoiceNote,
          scoreEarned: Number.isFinite(parsedScore) ? parsedScore : undefined,
        }),
      });
      soundEngine.playCorrect();
      showToast(
        `بازبینی و اصلاح پاسخ «${r.studentName}» ثبت شد و به دانش‌آموز و والدین اطلاع داده شد.`,
        'success'
      );
      setOpenIds((prev) => ({ ...prev, [r.id]: false }));
      await onRefresh();
    } catch (err) {
      showToast(
        err instanceof Error ? err.message : 'ثبت بازبینی پاسخ مأموریت ناموفق بود.',
        'error'
      );
    } finally {
      setSavingId(null);
    }
  };

  return (
    <div className="space-y-6">
      {/* KPI Summary Strip */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3.5">
        <button
          type="button"
          onClick={() => {
            soundEngine.playClick();
            setFilterMode('all');
            setVisibleCount(PAGE_SIZE);
          }}
          className="rounded-2xl border border-[#E5DAC5] bg-white hover:border-teal-400 p-4 text-right transition-colors cursor-pointer"
        >
          <p className="text-xs font-semibold text-stone-500">کل مأموریت‌های ثبت‌شده</p>
          <p className="mt-1 text-2xl font-extrabold text-stone-900 tabular-nums">
            {formatPersianDigits(metrics.total)} پاسخ
          </p>
          <p className="mt-0.5 text-[11px] font-semibold text-stone-500">
            ثبت‌شده در کلاس‌ها و سؤالات شما
          </p>
        </button>

        <button
          type="button"
          onClick={() => {
            soundEngine.playClick();
            setFilterMode('errors');
            setVisibleCount(PAGE_SIZE);
          }}
          className="rounded-2xl border border-[#E5DAC5] bg-white hover:border-rose-400 p-4 text-right transition-colors cursor-pointer"
        >
          <p className="text-xs font-semibold text-stone-500">خطاهای نیازمند بازبینی</p>
          <p
            className={`mt-1 text-2xl font-extrabold tabular-nums ${
              metrics.unreviewedErrors > 0 ? 'text-rose-700' : 'text-emerald-700'
            }`}
          >
            {formatPersianDigits(metrics.unreviewedErrors)} خطا
          </p>
          <p className="mt-0.5 text-[11px] font-semibold text-stone-500">
            پاسخ‌های نادرست منتظر بررسی معلم
          </p>
        </button>

        <button
          type="button"
          onClick={() => {
            soundEngine.playClick();
            setFilterMode('descriptive');
            setVisibleCount(PAGE_SIZE);
          }}
          className="rounded-2xl border border-[#E5DAC5] bg-white hover:border-amber-400 p-4 text-right transition-colors cursor-pointer"
        >
          <p className="text-xs font-semibold text-stone-500">پاسخ‌های متنی و تشریحی</p>
          <p className="mt-1 text-2xl font-extrabold text-amber-700 tabular-nums">
            {formatPersianDigits(metrics.descriptiveCount)} مورد
          </p>
          <p className="mt-0.5 text-[11px] font-semibold text-stone-500">
            جای خالی، ساخت کلمه و پاسخ نوشتاری
          </p>
        </button>

        <button
          type="button"
          onClick={() => {
            soundEngine.playClick();
            setFilterMode('reviewed');
            setVisibleCount(PAGE_SIZE);
          }}
          className="rounded-2xl border border-[#E5DAC5] bg-white hover:border-emerald-400 p-4 text-right transition-colors cursor-pointer"
        >
          <p className="text-xs font-semibold text-stone-500">بازبینی و اصلاح‌شده</p>
          <p className="mt-1 text-2xl font-extrabold text-emerald-700 tabular-nums">
            {formatPersianDigits(metrics.reviewedCount)} مورد
          </p>
          <p className="mt-0.5 text-[11px] font-semibold text-stone-500">
            دارای بازخورد یا نمره اصلاح‌شده معلم
          </p>
        </button>
      </div>

      {/* Main Review Workspace */}
      <section className="rounded-2xl border border-[#E5DAC5] bg-white p-5 sm:p-6 space-y-5">
        <div className="flex flex-wrap items-start justify-between gap-3">
          <div>
            <h3 className="text-base sm:text-lg font-extrabold text-stone-900 flex items-center gap-2">
              <ClipboardCheck className="h-5 w-5 text-teal-700" />
              <span>بازبینی پاسخ‌های تشریحی و خطاهای دانش‌آموزان در مأموریت‌ها</span>
            </h3>
            <p className="mt-1 text-xs text-stone-600">
              پاسخ‌های ثبت‌شده دانش‌آموزان در مأموریت‌ها را بررسی کنید، پاسخ نوشتاری یا وضعیت درستی را اصلاح نمایید و بازخورد آموزشی بفرستید.
            </p>
          </div>
          <span className="text-xs font-bold text-stone-600 tabular-nums">
            نمایش {formatPersianDigits(Math.min(visibleCount, filteredResponses.length))} از{' '}
            {formatPersianDigits(filteredResponses.length)} مورد
          </span>
        </div>

        {/* Interactive Filter Segmented Bar + Dropdowns */}
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-3">
          <div className="flex flex-wrap items-center gap-1 rounded-xl bg-[#EFE6D5] p-1">
            {(
              [
                ['needs_review', 'نیازمند بازبینی'],
                ['errors', 'خطاهای دانش‌آموزان'],
                ['descriptive', 'پاسخ‌های متنی'],
                ['reviewed', 'بازبینی‌شده'],
                ['all', 'همه'],
              ] as const
            ).map(([key, label]) => (
              <button
                key={key}
                type="button"
                onClick={() => {
                  soundEngine.playClick();
                  setFilterMode(key);
                  setVisibleCount(PAGE_SIZE);
                }}
                className={`rounded-lg px-3 py-1.5 text-xs font-bold transition-colors cursor-pointer whitespace-nowrap ${
                  filterMode === key
                    ? 'bg-white text-stone-950 shadow-xs'
                    : 'text-stone-700 hover:text-stone-950'
                }`}
              >
                {label}
              </button>
            ))}
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <div className="relative">
              <Search className="h-4 w-4 text-stone-400 absolute right-3 top-1/2 -translate-y-1/2" />
              <input
                type="text"
                value={searchQuery}
                onChange={(e) => {
                  setSearchQuery(e.target.value);
                  setVisibleCount(PAGE_SIZE);
                }}
                placeholder="جستجوی دانش‌آموز، سؤال یا پاسخ..."
                className="rounded-xl border border-stone-300 pr-9 pl-3 py-1.5 text-xs w-52"
              />
            </div>

            <select
              value={classFilter}
              onChange={(e) => {
                setClassFilter(e.target.value === 'all' ? 'all' : Number(e.target.value));
                setVisibleCount(PAGE_SIZE);
              }}
              className="rounded-xl border border-stone-300 bg-white px-3 py-1.5 text-xs font-bold"
            >
              <option value="all">همه کلاس‌ها</option>
              {classrooms.map((c) => (
                <option key={c.id} value={c.id}>
                  {c.name}
                </option>
              ))}
            </select>

            <select
              value={bookFilter}
              onChange={(e) => {
                setBookFilter(e.target.value);
                setVisibleCount(PAGE_SIZE);
              }}
              className="rounded-xl border border-stone-300 bg-white px-3 py-1.5 text-xs font-bold"
            >
              <option value="all">همه درس‌ها</option>
              {REALMS.map((r) => (
                <option key={r.bookId} value={r.bookId}>
                  {r.bookTitle}
                </option>
              ))}
            </select>
          </div>
        </div>

        {/* Recorded Attempts List */}
        {filteredResponses.length === 0 ? (
          <div className="rounded-2xl border border-[#EFE6D5] bg-[#FBF7EF] p-8 text-center space-y-2">
            <p className="text-sm font-bold text-stone-800">
              {responses.length === 0
                ? 'هنوز هیچ پاسخی در مأموریت‌های دانش‌آموزان شما ثبت نشده است.'
                : 'موردی با فیلترهای انتخابی یافت نشد.'}
            </p>
            {responses.length > 0 && filterMode !== 'all' && (
              <button
                type="button"
                onClick={() => setFilterMode('all')}
                className="inline-flex items-center gap-1.5 rounded-xl border border-stone-300 bg-white px-4 py-2 text-xs font-bold text-stone-800 hover:bg-stone-50 cursor-pointer"
              >
                مشاهده همه مأموریت‌های ثبت‌شده
              </button>
            )}
          </div>
        ) : (
          <>
            <div className="divide-y divide-[#F1E8D8]">
              {filteredResponses.slice(0, visibleCount).map((r) => {
                const realm = REALMS.find((x) => x.bookId === r.bookId);
                const qTypeLabel =
                  (r.questionType &&
                    QUESTION_TYPE_LABELS[r.questionType as QuestionType]) ||
                  r.questionType ||
                  'تمرین';
                const isOpen = Boolean(openIds[r.id]);
                const draft = getDraft(r);

                return (
                  <div key={r.id} className="py-5 first:pt-2 last:pb-2 space-y-3">
                    {/* Top Metadata Row (Zero-Pill) */}
                    <div className="flex flex-wrap items-start justify-between gap-3">
                      <div className="space-y-1 max-w-3xl">
                        <div className="flex flex-wrap items-center gap-1.5 text-xs text-stone-500">
                          <span className="font-extrabold text-stone-900">{r.studentName}</span>
                          {r.classroomName && (
                            <>
                              <span aria-hidden="true">·</span>
                              <span className="font-bold text-teal-800">کلاس {r.classroomName}</span>
                            </>
                          )}
                          <span aria-hidden="true">·</span>
                          <span>{realm?.bookTitle || r.bookId || 'درس'}</span>
                          <span aria-hidden="true">·</span>
                          <span>{r.topicId}</span>
                          <span aria-hidden="true">·</span>
                          <span>{qTypeLabel}</span>
                          <span aria-hidden="true">·</span>
                          <span className="tabular-nums">
                            {new Date(r.createdAt).toLocaleDateString('fa-IR')}
                          </span>
                          <span aria-hidden="true">·</span>
                          <span className="tabular-nums">
                            {formatPersianDigits(r.scoreEarned ?? 0)} XP
                          </span>
                        </div>

                        <p className="text-sm font-extrabold text-stone-900 leading-relaxed">
                          {r.promptText || `مأموریت ${r.topicId}`}
                        </p>
                      </div>

                      <div className="flex flex-wrap items-center gap-2 shrink-0">
                        <span
                          className={`inline-flex items-center gap-1 text-xs font-extrabold whitespace-nowrap ${
                            r.isCorrect ? 'text-emerald-700' : 'text-rose-700'
                          }`}
                        >
                          {r.isCorrect ? (
                            <>
                              <CheckCircle2 className="h-4 w-4" />
                              <span>درست</span>
                            </>
                          ) : (
                            <>
                              <XCircle className="h-4 w-4" />
                              <span>نادرست (خطا)</span>
                            </>
                          )}
                        </span>

                        <span className="text-stone-300" aria-hidden="true">
                          |
                        </span>

                        {r.teacherReviewed ? (
                          <span className="inline-flex items-center gap-1 text-xs font-bold text-indigo-700 whitespace-nowrap">
                            <ClipboardCheck className="h-4 w-4" />
                            <span>بازبینی‌شده</span>
                          </span>
                        ) : (
                          <span className="inline-flex items-center gap-1 text-xs font-bold text-amber-700 whitespace-nowrap">
                            <Clock className="h-3.5 w-3.5" />
                            <span>منتظر بازبینی</span>
                          </span>
                        )}

                        <button
                          type="button"
                          onClick={() => toggleEditor(r)}
                          className={`inline-flex items-center gap-1.5 rounded-xl px-3 py-1.5 text-xs font-bold cursor-pointer whitespace-nowrap transition-colors ${
                            isOpen
                              ? 'bg-stone-900 text-white'
                              : 'border border-teal-300 bg-teal-50 text-teal-900 hover:bg-teal-100'
                          }`}
                        >
                          <Pencil className="h-3.5 w-3.5" />
                          <span>{r.teacherReviewed ? 'ویرایش بازبینی' : 'بازبینی و اصلاح'}</span>
                          {isOpen ? (
                            <ChevronUp className="h-3.5 w-3.5" />
                          ) : (
                            <ChevronDown className="h-3.5 w-3.5" />
                          )}
                        </button>
                      </div>
                    </div>

                    {/* Recorded Answer vs Reference Answer Comparison */}
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-3 rounded-xl bg-[#FBF7EF] border border-[#EFE6D5] p-3.5 text-xs">
                      <div className="space-y-1">
                        <p className="font-bold text-stone-500">پاسخ ثبت‌شده دانش‌آموز:</p>
                        <p className="font-extrabold text-stone-900">
                          {r.studentAnswer || 'پاسخ متنی ثبت نشده (تعامل مستقیم در بازی)'}
                        </p>
                      </div>
                      <div className="space-y-1">
                        <p className="font-bold text-stone-500">پاسخ صحیح مرجع:</p>
                        <p className="font-extrabold text-emerald-800">
                          {r.correctAnswer || 'مطابق الگوی مأموریت'}
                        </p>
                      </div>
                      {(r.correctedAnswer || r.teacherFeedback || r.teacherVoiceNote) && (
                        <div className="md:col-span-2 border-t border-[#E5DAC5] pt-2.5 space-y-2">
                          {r.correctedAnswer && (
                            <p className="text-indigo-900 font-bold">
                              پاسخ اصلاح‌شده توسط معلم:{' '}
                              <span className="font-extrabold">{r.correctedAnswer}</span>
                            </p>
                          )}
                          {r.teacherFeedback && (
                            <p className="text-stone-700 font-semibold">
                              بازخورد معلم: {r.teacherFeedback}
                            </p>
                          )}
                          {r.teacherVoiceNote && (
                            <VoiceNotePlayer
                              src={r.teacherVoiceNote}
                              title="یادداشت صوتی ثبت‌شده برای دانش‌آموز"
                              compact
                            />
                          )}
                        </div>
                      )}
                    </div>

                    {/* Expandable Review & Correction Form */}
                    {isOpen && (
                      <div className="rounded-2xl border border-teal-200 bg-white p-4 sm:p-5 space-y-4">
                        <div className="flex flex-wrap items-center justify-between gap-2">
                          <p className="text-xs font-extrabold text-stone-900 flex items-center gap-1.5">
                            <AlertCircle className="h-4 w-4 text-teal-700" />
                            <span>اصلاح نتیجه، متن پاسخ و ثبت بازخورد برای {r.studentName}</span>
                          </p>
                          {r.isTeacherQuestion && r.contentId && onEditSourceQuestion && (
                            <button
                              type="button"
                              onClick={() => onEditSourceQuestion(r.contentId!)}
                              className="inline-flex items-center gap-1 text-xs font-bold text-indigo-700 hover:underline cursor-pointer whitespace-nowrap"
                            >
                              <Pencil className="h-3.5 w-3.5" />
                              <span>اصلاح صورت یا کلید سؤال اصلی</span>
                            </button>
                          )}
                        </div>

                        <div className="grid grid-cols-1 md:grid-cols-12 gap-3.5">
                          {/* Correct / Incorrect Override */}
                          <div className="md:col-span-4 space-y-1.5">
                            <label className="block text-xs font-bold text-stone-700">
                              وضعیت ارزیابی نهایی
                            </label>
                            <div className="grid grid-cols-2 gap-2">
                              <button
                                type="button"
                                onClick={() =>
                                  updateDraft(r, {
                                    isCorrect: true,
                                    scoreEarned: String(Math.max(Number(draft.scoreEarned) || 0, 40)),
                                  })
                                }
                                className={`inline-flex items-center justify-center gap-1 rounded-xl border px-3 py-2 text-xs font-bold cursor-pointer transition-colors whitespace-nowrap ${
                                  draft.isCorrect
                                    ? 'border-emerald-600 bg-emerald-600 text-white'
                                    : 'border-stone-300 bg-white text-stone-700 hover:bg-stone-50'
                                }`}
                              >
                                <CheckCircle2 className="h-3.5 w-3.5" />
                                <span>تأیید درست</span>
                              </button>
                              <button
                                type="button"
                                onClick={() =>
                                  updateDraft(r, {
                                    isCorrect: false,
                                    scoreEarned: String(Math.min(Number(draft.scoreEarned) || 10, 10)),
                                  })
                                }
                                className={`inline-flex items-center justify-center gap-1 rounded-xl border px-3 py-2 text-xs font-bold cursor-pointer transition-colors whitespace-nowrap ${
                                  !draft.isCorrect
                                    ? 'border-rose-600 bg-rose-600 text-white'
                                    : 'border-stone-300 bg-white text-stone-700 hover:bg-stone-50'
                                }`}
                              >
                                <XCircle className="h-3.5 w-3.5" />
                                <span>نادرست / تمرین</span>
                              </button>
                            </div>
                          </div>

                          {/* Corrected Answer Text */}
                          <div className="md:col-span-5 space-y-1.5">
                            <label className="block text-xs font-bold text-stone-700">
                              پاسخ اصلاح‌شده / متن صحیح پیشنهادی
                            </label>
                            <input
                              type="text"
                              value={draft.correctedAnswer}
                              onChange={(e) =>
                                updateDraft(r, { correctedAnswer: e.target.value })
                              }
                              placeholder="پاسخ اصلاح‌شده یا نسخه درست را بنویسید..."
                              className="w-full rounded-xl border border-stone-300 px-3 py-2 text-xs"
                            />
                          </div>

                          {/* XP Adjustment */}
                          <div className="md:col-span-3 space-y-1.5">
                            <label className="block text-xs font-bold text-stone-700">
                              امتیاز مأموریت (۰ تا ۱۰۰ XP)
                            </label>
                            <input
                              type="number"
                              min={0}
                              max={100}
                              value={draft.scoreEarned}
                              onChange={(e) =>
                                updateDraft(r, { scoreEarned: e.target.value })
                              }
                              className="w-full rounded-xl border border-stone-300 px-3 py-2 text-xs font-bold tabular-nums"
                            />
                          </div>
                        </div>

                        {/* Quick Feedback Presets */}
                        <div className="space-y-1.5">
                          <span className="text-[11px] font-bold text-stone-500 flex items-center gap-1">
                            <Sparkles className="h-3.5 w-3.5 text-amber-600" />
                            <span>پیشنهادهای سریع بازخورد:</span>
                          </span>
                          <div className="flex flex-wrap gap-1.5">
                            {QUICK_FEEDBACK_PRESETS.map((preset) => (
                              <button
                                key={preset}
                                type="button"
                                onClick={() => updateDraft(r, { teacherFeedback: preset })}
                                className="rounded-lg border border-[#E5DAC5] bg-[#FBF7EF] hover:bg-[#EFE6D5] px-2.5 py-1 text-[11px] font-semibold text-stone-700 cursor-pointer text-right"
                              >
                                {preset}
                              </button>
                            ))}
                          </div>
                        </div>

                        <div className="space-y-1.5">
                          <label className="block text-xs font-bold text-stone-700">
                            توضیح و راهنمای اصلاحی معلم (ارسال به دانش‌آموز و والدین)
                          </label>
                          <textarea
                            rows={2}
                            value={draft.teacherFeedback}
                            onChange={(e) =>
                              updateDraft(r, { teacherFeedback: e.target.value })
                            }
                            placeholder="علت خطا، نکته کلیدی یا دلیل تأیید پاسخ تشریحی را بنویسید..."
                            className="w-full rounded-xl border border-stone-300 px-3.5 py-2 text-xs leading-relaxed"
                          />
                        </div>

                        <VoiceNoteRecorder
                          value={draft.teacherVoiceNote}
                          onChange={(audio) => updateDraft(r, { teacherVoiceNote: audio })}
                          label="ضبط یادداشت صوتی معلم (پخش در دفتر تکالیف دانش‌آموز)"
                        />

                        <div className="flex flex-wrap items-center justify-end gap-2">
                          <button
                            type="button"
                            onClick={() =>
                              setOpenIds((prev) => ({ ...prev, [r.id]: false }))
                            }
                            className="rounded-xl border border-stone-300 px-4 py-2 text-xs font-bold text-stone-700 hover:bg-stone-50 cursor-pointer"
                          >
                            انصراف
                          </button>
                          <button
                            type="button"
                            disabled={savingId === r.id}
                            onClick={() => handleSaveReview(r)}
                            className="inline-flex items-center gap-1.5 rounded-xl bg-teal-700 hover:bg-teal-800 disabled:opacity-60 px-5 py-2 text-xs font-bold text-white cursor-pointer whitespace-nowrap"
                          >
                            <Save className="h-3.5 w-3.5" />
                            <span>
                              {savingId === r.id
                                ? 'در حال ثبت...'
                                : 'ذخیره بازبینی و ارسال بازخورد'}
                            </span>
                          </button>
                        </div>
                      </div>
                    )}
                  </div>
                );
              })}
            </div>

            {filteredResponses.length > visibleCount && (
              <div className="pt-2 text-center">
                <button
                  type="button"
                  onClick={() => setVisibleCount((c) => c + PAGE_SIZE)}
                  className="rounded-xl border border-stone-300 bg-[#FBF7EF] hover:bg-[#EFE6D5] px-5 py-2 text-xs font-bold text-stone-800 cursor-pointer"
                >
                  نمایش بیشتر (
                  {formatPersianDigits(filteredResponses.length - visibleCount)} مورد باقی‌مانده)
                </button>
              </div>
            )}
          </>
        )}
      </section>
    </div>
  );
}
