import React, { useMemo, useState } from 'react';
import {
  CartesianGrid,
  Legend,
  Line,
  LineChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { ExamAttemptItem, HomeworkItem, MissionAttemptItem } from '../../types/game';
import { formatPersianDigits } from '../../shared/curriculum';
import { soundEngine } from '../../lib/sound';
import { TrendingUp, TrendingDown, Minus, CalendarRange } from 'lucide-react';

interface MonthlyProgressChartProps {
  studentName: string;
  attempts: MissionAttemptItem[];
  examAttempts: ExamAttemptItem[];
  homeworks: HomeworkItem[];
}

type ChartMetricMode = 'performance' | 'xp' | 'activity';

interface DailyProgressPoint {
  dateKey: string;
  shortLabel: string;
  fullLabel: string;
  attemptsCount: number;
  correctCount: number;
  dailyXp: number;
  cumulativeXp: number;
  dailyAccuracyPct: number | null;
  rollingAccuracyPct: number | null;
  examScorePct: number | null;
  homeworkCount: number;
}

function toLocalDateKey(input: Date | string): string | null {
  const d = input instanceof Date ? input : new Date(input);
  if (Number.isNaN(d.getTime())) return null;
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, '0');
  const day = String(d.getDate()).padStart(2, '0');
  return `${y}-${m}-${day}`;
}

function formatShortPersianDate(d: Date): string {
  try {
    return new Intl.DateTimeFormat('fa-IR', {
      month: 'numeric',
      day: 'numeric',
    }).format(d);
  } catch {
    return `${d.getMonth() + 1}/${d.getDate()}`;
  }
}

function formatFullPersianDate(d: Date): string {
  try {
    return new Intl.DateTimeFormat('fa-IR', {
      weekday: 'long',
      month: 'long',
      day: 'numeric',
    }).format(d);
  } catch {
    return d.toISOString().slice(0, 10);
  }
}

interface CustomTooltipProps {
  active?: boolean;
  payload?: Array<{
    name?: string;
    value?: number | string | null;
    color?: string;
    dataKey?: string;
    payload?: DailyProgressPoint;
  }>;
  mode: ChartMetricMode;
}

function MonthlyChartTooltip({ active, payload, mode }: CustomTooltipProps) {
  if (!active || !payload || payload.length === 0) return null;
  const point = payload[0]?.payload;
  if (!point) return null;

  return (
    <div
      dir="rtl"
      className="rounded-xl border border-[#E5DAC5] bg-white/95 backdrop-blur-xs px-3.5 py-2.5 text-xs shadow-sm space-y-1.5 min-w-[190px]"
    >
      <p className="font-extrabold text-stone-900 border-b border-[#EFE6D5] pb-1">
        {point.fullLabel}
      </p>

      {mode === 'performance' && (
        <div className="space-y-1 text-stone-700 tabular-nums">
          <div className="flex items-center justify-between gap-3">
            <span className="font-semibold text-teal-800">روند دقت (میانگین ۷ روزه):</span>
            <span className="font-extrabold">
              {point.rollingAccuracyPct !== null
                ? `${formatPersianDigits(point.rollingAccuracyPct)}٪`
                : 'بدون داده'}
            </span>
          </div>
          <div className="flex items-center justify-between gap-3">
            <span className="font-semibold text-amber-700">دقت همان روز:</span>
            <span className="font-extrabold">
              {point.dailyAccuracyPct !== null
                ? `${formatPersianDigits(point.dailyAccuracyPct)}٪`
                : 'بدون تمرین'}
            </span>
          </div>
          {point.examScorePct !== null && (
            <div className="flex items-center justify-between gap-3">
              <span className="font-semibold text-indigo-700">نمره آزمون:</span>
              <span className="font-extrabold">{formatPersianDigits(point.examScorePct)}٪</span>
            </div>
          )}
        </div>
      )}

      {mode === 'xp' && (
        <div className="space-y-1 text-stone-700 tabular-nums">
          <div className="flex items-center justify-between gap-3">
            <span className="font-semibold text-teal-800">امتیاز تجمعی ماه:</span>
            <span className="font-extrabold">{formatPersianDigits(point.cumulativeXp)} XP</span>
          </div>
          <div className="flex items-center justify-between gap-3">
            <span className="font-semibold text-amber-700">امتیاز کسب‌شده در این روز:</span>
            <span className="font-extrabold">+{formatPersianDigits(point.dailyXp)} XP</span>
          </div>
        </div>
      )}

      {mode === 'activity' && (
        <div className="space-y-1 text-stone-700 tabular-nums">
          <div className="flex items-center justify-between gap-3">
            <span className="font-semibold text-teal-800">کل مأموریت‌های حل‌شده:</span>
            <span className="font-extrabold">{formatPersianDigits(point.attemptsCount)}</span>
          </div>
          <div className="flex items-center justify-between gap-3">
            <span className="font-semibold text-emerald-700">پاسخ‌های درست:</span>
            <span className="font-extrabold">{formatPersianDigits(point.correctCount)}</span>
          </div>
          <div className="flex items-center justify-between gap-3">
            <span className="font-semibold text-amber-700">تکلیف ارسال‌شده:</span>
            <span className="font-extrabold">{formatPersianDigits(point.homeworkCount)}</span>
          </div>
        </div>
      )}

      <p className="text-[11px] text-stone-500 pt-0.5 border-t border-[#F4EDE0] tabular-nums">
        {point.attemptsCount > 0
          ? `${formatPersianDigits(point.correctCount)} از ${formatPersianDigits(point.attemptsCount)} تمرین درست`
          : 'در این روز تمرینی ثبت نشده'}
      </p>
    </div>
  );
}

export function MonthlyProgressChart({
  studentName,
  attempts,
  examAttempts,
  homeworks,
}: MonthlyProgressChartProps) {
  const [mode, setMode] = useState<ChartMetricMode>('performance');

  const {
    series,
    totalMonthAttempts,
    totalMonthCorrect,
    monthAccuracyPct,
    totalMonthXp,
    activeDaysCount,
    monthExamsCount,
    monthHomeworksCount,
    accuracyDeltaPct,
    hasAnyExams,
  } = useMemo(() => {
    const attemptByDay = new Map<string, { total: number; correct: number; xp: number }>();
    for (const a of attempts) {
      const key = toLocalDateKey(a.createdAt);
      if (!key) continue;
      const cur = attemptByDay.get(key) || { total: 0, correct: 0, xp: 0 };
      cur.total += 1;
      if (a.isCorrect) cur.correct += 1;
      cur.xp += a.scoreEarned || 0;
      attemptByDay.set(key, cur);
    }

    const examByDay = new Map<string, { pctSum: number; count: number }>();
    for (const ea of examAttempts) {
      const key = toLocalDateKey(ea.completedAt);
      if (!key) continue;
      const pct = ea.maxScore > 0 ? Math.round((ea.score / ea.maxScore) * 100) : 0;
      const cur = examByDay.get(key) || { pctSum: 0, count: 0 };
      cur.pctSum += pct;
      cur.count += 1;
      examByDay.set(key, cur);
    }

    const hwByDay = new Map<string, number>();
    for (const hw of homeworks) {
      if (!hw.submission?.submittedAt) continue;
      const key = toLocalDateKey(hw.submission.submittedAt);
      if (!key) continue;
      hwByDay.set(key, (hwByDay.get(key) || 0) + 1);
    }

    const days: Array<{ date: Date; key: string }> = [];
    const now = new Date();
    for (let i = 29; i >= 0; i--) {
      const d = new Date(now.getFullYear(), now.getMonth(), now.getDate() - i);
      const key = toLocalDateKey(d)!;
      days.push({ date: d, key });
    }

    let runningXp = 0;
    let totalAtt = 0;
    let totalCorr = 0;
    let activeDays = 0;
    let examsInWindow = 0;
    let hwInWindow = 0;
    let firstHalfCorrect = 0;
    let firstHalfTotal = 0;
    let secondHalfCorrect = 0;
    let secondHalfTotal = 0;

    const rawPoints: DailyProgressPoint[] = days.map((item, idx) => {
      const att = attemptByDay.get(item.key) || { total: 0, correct: 0, xp: 0 };
      const ex = examByDay.get(item.key);
      const hwCount = hwByDay.get(item.key) || 0;

      runningXp += att.xp;
      totalAtt += att.total;
      totalCorr += att.correct;
      if (att.total > 0 || (ex && ex.count > 0) || hwCount > 0) activeDays += 1;
      if (ex) examsInWindow += ex.count;
      hwInWindow += hwCount;

      if (idx < 15) {
        firstHalfTotal += att.total;
        firstHalfCorrect += att.correct;
      } else {
        secondHalfTotal += att.total;
        secondHalfCorrect += att.correct;
      }

      // Compute 7-day rolling accuracy up to day idx
      let winTotal = 0;
      let winCorrect = 0;
      for (let j = Math.max(0, idx - 6); j <= idx; j++) {
        const wAtt = attemptByDay.get(days[j].key);
        if (wAtt) {
          winTotal += wAtt.total;
          winCorrect += wAtt.correct;
        }
      }

      return {
        dateKey: item.key,
        shortLabel: formatShortPersianDate(item.date),
        fullLabel: formatFullPersianDate(item.date),
        attemptsCount: att.total,
        correctCount: att.correct,
        dailyXp: att.xp,
        cumulativeXp: runningXp,
        dailyAccuracyPct: att.total > 0 ? Math.round((att.correct / att.total) * 100) : null,
        rollingAccuracyPct: winTotal > 0 ? Math.round((winCorrect / winTotal) * 100) : null,
        examScorePct: ex && ex.count > 0 ? Math.round(ex.pctSum / ex.count) : null,
        homeworkCount: hwCount,
      };
    });

    const firstHalfAcc =
      firstHalfTotal > 0 ? Math.round((firstHalfCorrect / firstHalfTotal) * 100) : null;
    const secondHalfAcc =
      secondHalfTotal > 0 ? Math.round((secondHalfCorrect / secondHalfTotal) * 100) : null;
    const delta =
      firstHalfAcc !== null && secondHalfAcc !== null ? secondHalfAcc - firstHalfAcc : null;

    return {
      series: rawPoints,
      totalMonthAttempts: totalAtt,
      totalMonthCorrect: totalCorr,
      monthAccuracyPct: totalAtt > 0 ? Math.round((totalCorr / totalAtt) * 100) : 0,
      totalMonthXp: runningXp,
      activeDaysCount: activeDays,
      monthExamsCount: examsInWindow,
      monthHomeworksCount: hwInWindow,
      accuracyDeltaPct: delta,
      hasAnyExams: examsInWindow > 0,
    };
  }, [attempts, examAttempts, homeworks]);

  const hasChartData = totalMonthAttempts > 0 || monthExamsCount > 0 || monthHomeworksCount > 0;

  return (
    <div className="rounded-2xl border border-[#E5DAC5] bg-white p-5 sm:p-6 space-y-4 print:break-inside-avoid">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div className="space-y-1">
          <h4 className="text-sm sm:text-base font-extrabold text-stone-900 flex items-center gap-2">
            <CalendarRange className="h-4 w-4 text-teal-700 shrink-0" />
            <span>نمودار روند پیشرفت تحصیلی در ۳۰ روز گذشته — {studentName}</span>
          </h4>
          <div className="flex flex-wrap items-center gap-2 text-xs text-stone-500 tabular-nums">
            <span>{formatPersianDigits(activeDaysCount)} روز فعال در ماه</span>
            <span aria-hidden="true">·</span>
            <span>
              {formatPersianDigits(totalMonthCorrect)} از {formatPersianDigits(totalMonthAttempts)} تمرین درست ({formatPersianDigits(monthAccuracyPct)}٪)
            </span>
            <span aria-hidden="true">·</span>
            <span>+{formatPersianDigits(totalMonthXp)} XP ماهانه</span>
            {(monthHomeworksCount > 0 || monthExamsCount > 0) && (
              <>
                <span aria-hidden="true">·</span>
                <span>
                  {formatPersianDigits(monthHomeworksCount)} تکلیف و {formatPersianDigits(monthExamsCount)} آزمون
                </span>
              </>
            )}
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          {accuracyDeltaPct !== null && (
            <span
              className={`inline-flex items-center gap-1 text-xs font-extrabold tabular-nums ${
                accuracyDeltaPct > 0
                  ? 'text-emerald-700'
                  : accuracyDeltaPct < 0
                    ? 'text-amber-800'
                    : 'text-stone-600'
              }`}
            >
              {accuracyDeltaPct > 0 ? (
                <TrendingUp className="h-4 w-4 shrink-0" />
              ) : accuracyDeltaPct < 0 ? (
                <TrendingDown className="h-4 w-4 shrink-0" />
              ) : (
                <Minus className="h-4 w-4 shrink-0" />
              )}
              <span>
                {accuracyDeltaPct > 0
                  ? `رشد ${formatPersianDigits(accuracyDeltaPct)}٪ نسبت به نیمه اول ماه`
                  : accuracyDeltaPct < 0
                    ? `افت ${formatPersianDigits(Math.abs(accuracyDeltaPct))}٪ نسبت به نیمه اول ماه`
                    : 'ثبات دقت نسبت به نیمه اول ماه'}
              </span>
            </span>
          )}

          <div className="no-print flex items-center gap-1 rounded-xl bg-[#EFE6D5] p-1">
            {(
              [
                ['performance', 'روند دقت (٪)'],
                ['xp', 'رشد امتیاز (XP)'],
                ['activity', 'تعداد تمرین‌ها'],
              ] as const
            ).map(([k, label]) => (
              <button
                key={k}
                type="button"
                onClick={() => {
                  soundEngine.playClick();
                  setMode(k);
                }}
                className={`rounded-lg px-3 py-1.5 text-xs font-bold transition-colors cursor-pointer whitespace-nowrap shrink-0 ${
                  mode === k ? 'bg-white text-stone-950 shadow-xs' : 'text-stone-700 hover:text-stone-950'
                }`}
              >
                {label}
              </button>
            ))}
          </div>
        </div>
      </div>

      {!hasChartData ? (
        <div className="rounded-xl border border-dashed border-[#E5DAC5] bg-[#FBF7EF] px-5 py-10 text-center space-y-1.5">
          <p className="text-sm font-bold text-stone-800">
            هنوز فعالیتی در ۳۰ روز اخیر برای ترسیم نمودار ثبت نشده است.
          </p>
          <p className="text-xs text-stone-500">
            به‌محض حل اولین مأموریت آموزشی، ارسال تکلیف یا شرکت در آزمون، منحنی پیشرفت ماهانه به‌صورت خودکار رسم می‌شود.
          </p>
        </div>
      ) : (
        <div dir="ltr" className="w-full h-72 sm:h-80 pt-2">
          <ResponsiveContainer width="100%" height="100%" minWidth={0}>
            <LineChart
              data={series}
              margin={{ top: 10, right: 16, left: 0, bottom: 8 }}
            >
              <CartesianGrid strokeDasharray="3 3" stroke="#EFE6D5" vertical={false} />
              <XAxis
                dataKey="shortLabel"
                tick={{ fontSize: 11, fill: '#78716C', fontWeight: 600 }}
                tickLine={false}
                axisLine={{ stroke: '#E5DAC5' }}
                interval={4}
              />
              <YAxis
                tick={{ fontSize: 11, fill: '#78716C', fontWeight: 600 }}
                tickLine={false}
                axisLine={false}
                width={42}
                domain={mode === 'performance' ? [0, 100] : [0, 'auto']}
                allowDecimals={false}
                tickFormatter={(v) =>
                  mode === 'performance'
                    ? `${formatPersianDigits(v)}٪`
                    : formatPersianDigits(v)
                }
              />
              <Tooltip content={<MonthlyChartTooltip mode={mode} />} />
              <Legend
                wrapperStyle={{ fontSize: '12px', paddingTop: '8px', direction: 'rtl' }}
              />

              {mode === 'performance' && (
                <>
                  <Line
                    type="monotone"
                    dataKey="rollingAccuracyPct"
                    name="روند دقت (میانگین ۷ روزه)"
                    stroke="#0F766E"
                    strokeWidth={3}
                    dot={{ r: 3, fill: '#0F766E', strokeWidth: 0 }}
                    activeDot={{ r: 5 }}
                    connectNulls
                  />
                  <Line
                    type="monotone"
                    dataKey="dailyAccuracyPct"
                    name="دقت همان روز"
                    stroke="#D97706"
                    strokeWidth={2}
                    strokeDasharray="4 4"
                    dot={{ r: 3, fill: '#D97706', strokeWidth: 0 }}
                    activeDot={{ r: 5 }}
                    connectNulls
                  />
                  {hasAnyExams && (
                    <Line
                      type="monotone"
                      dataKey="examScorePct"
                      name="نمره آزمون (٪)"
                      stroke="#4F46E5"
                      strokeWidth={2.5}
                      dot={{ r: 5, fill: '#4F46E5', stroke: '#FFFFFF', strokeWidth: 1.5 }}
                      activeDot={{ r: 7 }}
                      connectNulls
                    />
                  )}
                </>
              )}

              {mode === 'xp' && (
                <>
                  <Line
                    type="monotone"
                    dataKey="cumulativeXp"
                    name="امتیاز تجمعی ماه (XP)"
                    stroke="#0F766E"
                    strokeWidth={3}
                    dot={false}
                    activeDot={{ r: 5 }}
                  />
                  <Line
                    type="monotone"
                    dataKey="dailyXp"
                    name="امتیاز کسب‌شده در روز"
                    stroke="#D97706"
                    strokeWidth={2}
                    dot={{ r: 2.5, fill: '#D97706', strokeWidth: 0 }}
                    activeDot={{ r: 5 }}
                  />
                </>
              )}

              {mode === 'activity' && (
                <>
                  <Line
                    type="monotone"
                    dataKey="attemptsCount"
                    name="کل مأموریت‌های روزانه"
                    stroke="#0F766E"
                    strokeWidth={2.5}
                    dot={{ r: 2.5, fill: '#0F766E', strokeWidth: 0 }}
                    activeDot={{ r: 5 }}
                  />
                  <Line
                    type="monotone"
                    dataKey="correctCount"
                    name="پاسخ‌های درست"
                    stroke="#059669"
                    strokeWidth={2.5}
                    dot={{ r: 2.5, fill: '#059669', strokeWidth: 0 }}
                    activeDot={{ r: 5 }}
                  />
                </>
              )}
            </LineChart>
          </ResponsiveContainer>
        </div>
      )}
    </div>
  );
}
