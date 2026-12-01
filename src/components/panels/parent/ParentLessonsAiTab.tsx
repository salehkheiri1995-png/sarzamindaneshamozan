import React from 'react';
import {
  AlertCircle,
  BookOpen,
  CheckCircle2,
  RefreshCw,
  Sparkles,
} from 'lucide-react';
import { StudentProfile } from '../../../context/AuthContext';
import { MissionItem, StructuredAiReport } from '../../../types/game';
import { REALMS, formatPersianDigits } from '../../../shared/curriculum';
import { SkeletonLoader } from '../../common/SkeletonLoader';

interface ParentLessonsAiTabProps {
  activeStudent: StudentProfile;
  missions: MissionItem[];
  strongTopics: string[];
  weakTopics: string[];
  aiReport: StructuredAiReport | null;
  aiMeta: { cached: boolean; generatedAt?: string } | null;
  aiLoading: boolean;
  aiError: string | null;
  onAnalyzeWithAI: (forceRefresh?: boolean) => void;
}

export function ParentLessonsAiTab({
  activeStudent,
  missions,
  strongTopics,
  weakTopics,
  aiReport,
  aiMeta,
  aiLoading,
  aiError,
  onAnalyzeWithAI,
}: ParentLessonsAiTabProps) {
  return (
    <div className="space-y-6">
      {/* Structured AI Smart Progress Analyzer */}
      <section className="printable-report rounded-2xl border border-[#E5DAC5] bg-white p-6 space-y-5">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="space-y-1">
            <h3 className="text-base sm:text-lg font-extrabold text-stone-900 flex items-center gap-2">
              <Sparkles className="h-5 w-5 text-indigo-700 shrink-0" />
              <span>تحلیل هوشمند پیشرفت و برنامه مرور هفتگی</span>
            </h3>
            <p className="text-xs text-stone-600 leading-relaxed">
              تحلیل ساختاریافته بر اساس نتایج واقعی تمرین‌ها و آزمون‌های {activeStudent.nickname} (ذخیره هوشمند تا ۲۴ ساعت)
            </p>
          </div>

          <div className="no-print flex flex-wrap items-center gap-2">
            {aiReport && (
              <button
                type="button"
                disabled={aiLoading}
                onClick={() => onAnalyzeWithAI(true)}
                className="inline-flex items-center gap-1.5 rounded-xl border border-indigo-200 bg-indigo-50 hover:bg-indigo-100 disabled:opacity-60 px-3.5 py-2 text-xs font-bold text-indigo-900 cursor-pointer whitespace-nowrap shrink-0 transition-colors"
              >
                <RefreshCw className={`h-3.5 w-3.5 ${aiLoading ? 'animate-spin' : ''}`} />
                <span>بروزرسانی تحلیل</span>
              </button>
            )}
            <button
              type="button"
              disabled={aiLoading}
              onClick={() => onAnalyzeWithAI(false)}
              className="inline-flex items-center gap-2 rounded-xl bg-indigo-700 hover:bg-indigo-800 disabled:opacity-60 px-5 py-2.5 text-sm font-bold text-white cursor-pointer whitespace-nowrap shrink-0 transition-colors"
            >
              <Sparkles className="h-4 w-4" />
              <span>{aiLoading ? 'در حال تحلیل هوشمند...' : 'دریافت گزارش تحلیلی هوشمند'}</span>
            </button>
          </div>
        </div>

        {aiLoading && <SkeletonLoader variant="compact" />}
        {aiError && <p className="text-sm font-medium text-rose-700">{aiError}</p>}

        {!aiReport && !aiLoading && !aiError && (
          <div className="rounded-xl border border-dashed border-[#E5DAC5] bg-[#FBF7EF] px-5 py-6 text-center space-y-1.5">
            <p className="text-xs sm:text-sm font-bold text-stone-800">
              آماده تحلیل دقیق نقاط قوت و برنامه تمرین هفتگی برای {activeStudent.nickname}
            </p>
            <p className="text-xs text-stone-500">
              روی دکمه «دریافت گزارش تحلیلی هوشمند» کلیک کنید تا پیشنهادهای متناسب با عملکرد واقعی فرزندتان ساخته شود.
            </p>
          </div>
        )}

        {aiReport && !aiLoading && (
          <div className="space-y-3">
            {aiMeta && (
              <p className="text-[11px] font-semibold text-stone-500">
                {aiMeta.cached
                  ? 'بارگذاری‌شده از حافظه ۲۴ ساعته تحلیل هوشمند'
                  : 'تحلیل تازه تولیدشده بر اساس آخرین داده‌ها'}
              </p>
            )}
            <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
              <div className="rounded-2xl border border-emerald-200 bg-emerald-50/60 p-4 space-y-2">
                <h4 className="text-sm font-extrabold text-emerald-950 flex items-center gap-1.5">
                  <CheckCircle2 className="h-4 w-4 text-emerald-700 shrink-0" />
                  <span>نقاط قوت</span>
                </h4>
                <ul className="space-y-1.5 text-xs text-emerald-950 list-disc list-inside leading-relaxed">
                  {aiReport.strengths.map((item, idx) => (
                    <li key={idx}>{item}</li>
                  ))}
                </ul>
              </div>

              <div className="rounded-2xl border border-amber-200 bg-amber-50/60 p-4 space-y-2">
                <h4 className="text-sm font-extrabold text-amber-950 flex items-center gap-1.5">
                  <AlertCircle className="h-4 w-4 text-amber-700 shrink-0" />
                  <span>مباحث نیازمند تمرین بیشتر</span>
                </h4>
                <ul className="space-y-1.5 text-xs text-amber-950 list-disc list-inside leading-relaxed">
                  {aiReport.needsPractice.map((item, idx) => (
                    <li key={idx}>{item}</li>
                  ))}
                </ul>
              </div>

              <div className="rounded-2xl border border-indigo-200 bg-indigo-50/60 p-4 space-y-2">
                <h4 className="text-sm font-extrabold text-indigo-950 flex items-center gap-1.5">
                  <Sparkles className="h-4 w-4 text-indigo-700 shrink-0" />
                  <span>برنامه پیشنهادی هفته آینده</span>
                </h4>
                <ul className="space-y-1.5 text-xs text-indigo-950 list-disc list-inside leading-relaxed">
                  {aiReport.nextWeekPlan.map((item, idx) => (
                    <li key={idx}>{item}</li>
                  ))}
                </ul>
              </div>
            </div>
          </div>
        )}
      </section>

      {/* Curriculum Subject Progress & Strengths/Weaknesses */}
      <section className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        <div className="lg:col-span-7 rounded-2xl border border-[#E5DAC5] bg-white p-6 space-y-5">
          <div>
            <h3 className="text-base sm:text-lg font-extrabold text-stone-900 flex items-center gap-2">
              <BookOpen className="h-5 w-5 text-teal-700 shrink-0" />
              <span>میزان پیشرفت هر درس (پایه {formatPersianDigits(activeStudent.gradeId)})</span>
            </h3>
            <p className="text-xs text-stone-500 mt-0.5">
              تعداد مأموریت‌های کامل‌شده از مجموع مأموریت‌های فعال در هر کتاب درسی
            </p>
          </div>

          <div className="space-y-4">
            {REALMS.map((realm) => {
              const realmMissions = missions.filter((m) => m.bookId === realm.bookId);
              const done = realmMissions.filter((m) => m.completed).length;
              const pct =
                realmMissions.length > 0 ? Math.round((done / realmMissions.length) * 100) : 0;
              return (
                <div key={realm.id} className="space-y-1.5">
                  <div className="flex items-center justify-between text-sm">
                    <span className="font-bold text-stone-800">
                      {realm.bookTitle} <span className="text-xs font-medium text-stone-500">({realm.name})</span>
                    </span>
                    <span className="font-bold text-stone-700 tabular-nums text-xs sm:text-sm">
                      {formatPersianDigits(done)} از {formatPersianDigits(realmMissions.length)} ({formatPersianDigits(pct)}٪)
                    </span>
                  </div>
                  <div className="h-2.5 w-full rounded-full bg-[#EFE6D5] overflow-hidden">
                    <div
                      className="h-full rounded-full transition-all duration-300"
                      style={{ width: `${pct}%`, backgroundColor: realm.accentHex }}
                    />
                  </div>
                </div>
              );
            })}
          </div>
        </div>

        <div className="lg:col-span-5 space-y-4">
          <div className="rounded-2xl border border-[#E5DAC5] bg-white p-5 space-y-3">
            <h4 className="text-sm font-extrabold text-emerald-900 flex items-center gap-1.5">
              <CheckCircle2 className="h-4 w-4 text-emerald-700 shrink-0" />
              <span>نقاط قوت ثبت‌شده</span>
            </h4>
            {strongTopics.length > 0 ? (
              <ul className="space-y-2">
                {strongTopics.map((topic) => (
                  <li
                    key={topic}
                    className="rounded-xl bg-[#FBF7EF] border border-[#EFE6D5] px-3.5 py-2 text-xs font-bold text-stone-800"
                  >
                    {topic}
                  </li>
                ))}
              </ul>
            ) : (
              <p className="text-xs text-stone-500 leading-relaxed">
                پس از حل چند مأموریت آموزشی، مباحث مسلط‌شده در اینجا فهرست می‌شوند.
              </p>
            )}
          </div>

          <div className="rounded-2xl border border-[#E5DAC5] bg-white p-5 space-y-3">
            <h4 className="text-sm font-extrabold text-amber-900 flex items-center gap-1.5">
              <AlertCircle className="h-4 w-4 text-amber-700 shrink-0" />
              <span>مباحث نیازمند مرور فاصله‌دار</span>
            </h4>
            {weakTopics.length > 0 ? (
              <ul className="space-y-2">
                {weakTopics.map((topic) => (
                  <li
                    key={topic}
                    className="rounded-xl bg-amber-50/60 border border-amber-200 px-3.5 py-2 text-xs font-bold text-amber-950"
                  >
                    {topic}
                  </li>
                ))}
              </ul>
            ) : (
              <p className="text-xs text-stone-500 leading-relaxed">
                در حال حاضر خطای تکرارشونده‌ای که نیاز به مرور ویژه داشته باشد ثبت نشده است.
              </p>
            )}
          </div>
        </div>
      </section>
    </div>
  );
}
