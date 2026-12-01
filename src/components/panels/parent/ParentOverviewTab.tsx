import React from 'react';
import {
  BarChart3,
  Calendar,
  ArrowLeft,
  BookOpen,
  ClipboardCheck,
  MessageSquare,
  Sparkles,
} from 'lucide-react';
import { StudentProfile } from '../../../context/AuthContext';
import { ExamAttemptItem, HomeworkItem, MissionAttemptItem } from '../../../types/game';
import { formatPersianDigits } from '../../../shared/curriculum';
import { soundEngine } from '../../../lib/sound';
import { MonthlyProgressChart } from '../MonthlyProgressChart';
import { BadgeShowcase } from '../../game/BadgeShowcase';
import { BookAccuracyStat, ParentTab, ReportPeriod, WeeklyDayPoint } from './types';

interface ParentOverviewTabProps {
  activeStudent: StudentProfile;
  period: ReportPeriod;
  onChangePeriod: (p: ReportPeriod) => void;
  periodTotal: number;
  periodCorrect: number;
  periodAccuracy: number;
  periodXp: number;
  periodMinutes: number;
  completedHomeworks: number;
  pendingHomeworks: number;
  totalHomeworks: number;
  homeworkDeliveryRate: number;
  avgExamPct: number | null;
  examAttempts: ExamAttemptItem[];
  allAttempts: MissionAttemptItem[];
  homeworks: HomeworkItem[];
  weeklyDays: WeeklyDayPoint[];
  maxWeeklyDayCount: number;
  bookAccuracyStats: BookAccuracyStat[];
  screenTimePct: number;
  screenTimeBarColor: string;
  feedbackCount: number;
  onNavigateTab: (tab: ParentTab) => void;
}

export function ParentOverviewTab({
  activeStudent,
  period,
  onChangePeriod,
  periodTotal,
  periodCorrect,
  periodAccuracy,
  periodXp,
  periodMinutes,
  completedHomeworks,
  pendingHomeworks,
  totalHomeworks,
  homeworkDeliveryRate,
  avgExamPct,
  examAttempts,
  allAttempts,
  homeworks,
  weeklyDays,
  maxWeeklyDayCount,
  bookAccuracyStats,
  screenTimePct,
  screenTimeBarColor,
  feedbackCount,
  onNavigateTab,
}: ParentOverviewTabProps) {
  const earnedBadges: string[] = (() => {
    try {
      const parsed = JSON.parse(activeStudent.earnedBadges || '[]');
      return Array.isArray(parsed) ? parsed : [];
    } catch {
      return [];
    }
  })();

  const weeklyTotalCount = weeklyDays.reduce((s, d) => s + d.total, 0);

  return (
    <div className="space-y-6">
      {/* Report Period Header */}
      <div className="printable-report space-y-5">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h3 className="text-base sm:text-lg font-extrabold text-stone-900">
              کارنامه عملکرد و روند یادگیری — {activeStudent.nickname}
            </h3>
            <p className="text-xs text-stone-500 mt-0.5">
              خلاصه تمرین‌ها، تحویل تکالیف، نمرات آزمون و مدیریت زمان در یک نگاه
            </p>
          </div>

          <div className="no-print flex items-center gap-1 rounded-xl bg-[#EFE6D5] p-1">
            {(
              [
                ['daily', 'امروز'],
                ['weekly', '۷ روز اخیر'],
                ['monthly', '۳۰ روز اخیر'],
              ] as const
            ).map(([k, label]) => (
              <button
                key={k}
                type="button"
                onClick={() => {
                  soundEngine.playClick();
                  onChangePeriod(k);
                }}
                className={`rounded-lg px-3.5 py-1.5 text-xs font-bold transition-colors cursor-pointer whitespace-nowrap shrink-0 ${
                  period === k
                    ? 'bg-white text-stone-950 shadow-xs'
                    : 'text-stone-700 hover:text-stone-950'
                }`}
              >
                {label}
              </button>
            ))}
          </div>
        </div>

        {/* 4 Crisp KPI Cards */}
        <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4">
          <div className="rounded-2xl border border-[#E5DAC5] bg-white p-5 space-y-1.5">
            <p className="text-xs font-semibold text-stone-500">مأموریت‌های حل‌شده و دقت</p>
            <p className="text-xl sm:text-2xl font-extrabold text-emerald-700 tabular-nums">
              {formatPersianDigits(periodCorrect)} از {formatPersianDigits(periodTotal)} (
              {formatPersianDigits(periodAccuracy)}٪)
            </p>
            <p className="text-[11px] font-semibold text-stone-500 tabular-nums">
              +{formatPersianDigits(periodXp)} امتیاز تجربه (XP) در این بازه
            </p>
          </div>

          <div className="rounded-2xl border border-[#E5DAC5] bg-white p-5 space-y-1.5">
            <p className="text-xs font-semibold text-stone-500">نرخ تحویل تکالیف</p>
            <p className="text-xl sm:text-2xl font-extrabold text-amber-700 tabular-nums">
              {formatPersianDigits(homeworkDeliveryRate)}٪ ({formatPersianDigits(completedHomeworks)}/
              {formatPersianDigits(totalHomeworks)})
            </p>
            <p className="text-[11px] font-semibold text-stone-500 tabular-nums">
              {pendingHomeworks > 0
                ? `${formatPersianDigits(pendingHomeworks)} تکلیف در انتظار انجام`
                : 'همه تکالیف ارسال شده‌اند'}
            </p>
          </div>

          <div className="rounded-2xl border border-[#E5DAC5] bg-white p-5 space-y-1.5">
            <p className="text-xs font-semibold text-stone-500">میانگین نمرات آزمون</p>
            <p className="text-xl sm:text-2xl font-extrabold text-teal-800 tabular-nums">
              {avgExamPct !== null ? `${formatPersianDigits(avgExamPct)}٪` : 'بدون آزمون'}
            </p>
            <p className="text-[11px] font-semibold text-stone-500 tabular-nums">
              {formatPersianDigits(examAttempts.length)} آزمون ثبت‌شده
            </p>
          </div>

          <div className="rounded-2xl border border-[#E5DAC5] bg-white p-5 space-y-2">
            <p className="text-xs font-semibold text-stone-500">زمان استفاده</p>
            <p className="text-xl sm:text-2xl font-extrabold text-stone-900 tabular-nums">
              {formatPersianDigits(
                period === 'daily' ? activeStudent.minutesUsedToday : periodMinutes
              )}{' '}
              دقیقه
            </p>
            <div className="space-y-1">
              <div className="h-2 w-full rounded-full bg-[#EFE6D5] overflow-hidden">
                <div
                  className={`h-full rounded-full transition-all duration-300 ${screenTimeBarColor}`}
                  style={{ width: `${screenTimePct}%` }}
                />
              </div>
              <p className="text-[11px] font-semibold text-stone-500 tabular-nums">
                امروز {formatPersianDigits(activeStudent.minutesUsedToday)} از سقف{' '}
                {formatPersianDigits(activeStudent.dailyLimitMinutes)} دقیقه (
                {formatPersianDigits(screenTimePct)}٪)
              </p>
            </div>
          </div>
        </div>

        {/* Actionable Quick-Jump Strip */}
        <div className="no-print grid grid-cols-1 md:grid-cols-3 gap-3">
          <button
            type="button"
            onClick={() => {
              soundEngine.playClick();
              onNavigateTab('school_teacher');
            }}
            className="flex items-center justify-between gap-3 rounded-2xl border border-[#E5DAC5] bg-[#FBF7EF] hover:bg-[#F5EFE1] px-4 py-3.5 text-right transition-colors cursor-pointer"
          >
            <div className="flex items-center gap-3 min-w-0">
              <ClipboardCheck className="h-5 w-5 text-amber-700 shrink-0" />
              <div className="min-w-0">
                <p className="text-xs font-extrabold text-stone-900">تکالیف و آزمون‌ها</p>
                <p className="text-[11px] text-stone-600 truncate tabular-nums">
                  {pendingHomeworks > 0
                    ? `${formatPersianDigits(pendingHomeworks)} تکلیف در انتظار انجام`
                    : 'بررسی کارنامه آزمون‌ها و ثبت تکلیف خانگی'}
                </p>
              </div>
            </div>
            <ArrowLeft className="h-4 w-4 text-stone-400 shrink-0" />
          </button>

          <button
            type="button"
            onClick={() => {
              soundEngine.playClick();
              onNavigateTab('school_teacher');
            }}
            className="flex items-center justify-between gap-3 rounded-2xl border border-[#E5DAC5] bg-[#FBF7EF] hover:bg-[#F5EFE1] px-4 py-3.5 text-right transition-colors cursor-pointer"
          >
            <div className="flex items-center gap-3 min-w-0">
              <MessageSquare className="h-5 w-5 text-teal-700 shrink-0" />
              <div className="min-w-0">
                <p className="text-xs font-extrabold text-stone-900">بازخوردهای معلم</p>
                <p className="text-[11px] text-stone-600 truncate tabular-nums">
                  {feedbackCount > 0
                    ? `${formatPersianDigits(feedbackCount)} بازخورد و یادداشت ثبت‌شده`
                    : 'پیام‌ها و یادداشت‌های معلم کلاس'}
                </p>
              </div>
            </div>
            <ArrowLeft className="h-4 w-4 text-stone-400 shrink-0" />
          </button>

          <button
            type="button"
            onClick={() => {
              soundEngine.playClick();
              onNavigateTab('lessons_ai');
            }}
            className="flex items-center justify-between gap-3 rounded-2xl border border-[#E5DAC5] bg-[#FBF7EF] hover:bg-[#F5EFE1] px-4 py-3.5 text-right transition-colors cursor-pointer"
          >
            <div className="flex items-center gap-3 min-w-0">
              <Sparkles className="h-5 w-5 text-indigo-700 shrink-0" />
              <div className="min-w-0">
                <p className="text-xs font-extrabold text-stone-900">تحلیل هوشمند پیشرفت</p>
                <p className="text-[11px] text-stone-600 truncate">
                  برنامه مرور هفتگی و وضعیت هر درس
                </p>
              </div>
            </div>
            <ArrowLeft className="h-4 w-4 text-stone-400 shrink-0" />
          </button>
        </div>

        {/* Visual Charts Row: 7-Day Activity Bar Chart + Per-Book Accuracy */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-4">
          <div className="lg:col-span-6 rounded-2xl border border-[#E5DAC5] bg-white p-5 space-y-4">
            <div className="flex items-center justify-between gap-2">
              <h4 className="text-sm font-extrabold text-stone-900 flex items-center gap-2">
                <Calendar className="h-4 w-4 text-teal-700 shrink-0" />
                <span>نمودار فعالیت ۷ روز اخیر</span>
              </h4>
              <span className="text-[11px] font-semibold text-stone-500 tabular-nums">
                مجموع هفته: {formatPersianDigits(weeklyTotalCount)} تمرین
              </span>
            </div>

            <div className="grid grid-cols-7 gap-2 items-end h-40 pt-3">
              {weeklyDays.map((day) => {
                const heightPct =
                  day.total > 0
                    ? Math.max(14, Math.round((day.total / maxWeeklyDayCount) * 100))
                    : 6;
                const correctPct =
                  day.total > 0 ? Math.round((day.correct / day.total) * 100) : 0;
                return (
                  <div
                    key={day.key}
                    className="flex flex-col items-center justify-end h-full gap-1.5"
                  >
                    <span className="text-[10px] font-extrabold text-stone-600 tabular-nums">
                      {formatPersianDigits(day.total)}
                    </span>
                    <div className="w-full max-w-[34px] flex-1 flex items-end rounded-xl bg-[#FBF7EF] border border-[#EFE6D5] overflow-hidden p-0.5">
                      <div
                        title={`${day.label}: ${day.total} تمرین (${correctPct}٪ درست)`}
                        className={`w-full rounded-lg transition-all duration-300 ${
                          day.total > 0 ? 'bg-teal-600' : 'bg-[#E5DAC5]/60'
                        }`}
                        style={{ height: `${heightPct}%` }}
                      />
                    </div>
                    <span className="text-[10px] font-bold text-stone-500 whitespace-nowrap">
                      {day.label}
                    </span>
                  </div>
                );
              })}
            </div>
          </div>

          <div className="lg:col-span-6 rounded-2xl border border-[#E5DAC5] bg-white p-5 space-y-3.5">
            <div className="flex items-center justify-between gap-2">
              <h4 className="text-sm font-extrabold text-stone-900 flex items-center gap-2">
                <BarChart3 className="h-4 w-4 text-amber-600 shrink-0" />
                <span>نرخ دقت به تفکیک هر کتاب درسی</span>
              </h4>
              <button
                type="button"
                onClick={() => {
                  soundEngine.playClick();
                  onNavigateTab('lessons_ai');
                }}
                className="no-print text-[11px] font-bold text-teal-800 hover:text-teal-950 inline-flex items-center gap-1 cursor-pointer whitespace-nowrap"
              >
                <BookOpen className="h-3.5 w-3.5" />
                <span>جزئیات دروس</span>
              </button>
            </div>
            <div className="space-y-2.5">
              {bookAccuracyStats.map(({ realm, total, correct, accuracy }) => (
                <div key={realm.id} className="space-y-1">
                  <div className="flex items-center justify-between text-xs">
                    <span className="font-bold text-stone-800">{realm.bookTitle}</span>
                    <span className="font-bold text-stone-600 tabular-nums">
                      {total > 0
                        ? `${formatPersianDigits(accuracy)}٪ (${formatPersianDigits(correct)} از ${formatPersianDigits(total)})`
                        : 'هنوز تمرینی ثبت نشده'}
                    </span>
                  </div>
                  <div className="h-2.5 w-full rounded-full bg-[#EFE6D5] overflow-hidden">
                    <div
                      className="h-full rounded-full transition-all duration-300"
                      style={{ width: `${accuracy}%`, backgroundColor: realm.accentHex }}
                    />
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>

        {/* Monthly Academic Progress Line Chart */}
        <MonthlyProgressChart
          studentName={activeStudent.nickname}
          attempts={allAttempts}
          examAttempts={examAttempts}
          homeworks={homeworks}
        />
      </div>

      {/* Earned Badges Shelf */}
      <div className="printable-report">
        <BadgeShowcase
          earnedIds={earnedBadges}
          title={`نشان‌ها و افتخارات ${activeStudent.nickname}`}
          compact
        />
      </div>
    </div>
  );
}
