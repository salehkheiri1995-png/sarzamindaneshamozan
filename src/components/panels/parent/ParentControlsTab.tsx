import React from 'react';
import {
  Clock,
  GraduationCap,
  Link2,
  LogOut,
  Shield,
} from 'lucide-react';
import { StudentProfile } from '../../../context/AuthContext';
import { EnrollmentItem } from '../../../types/game';
import { GRADES, formatPersianDigits } from '../../../shared/curriculum';
import { soundEngine } from '../../../lib/sound';
import { ParentConfirmAction } from './types';

interface ParentControlsTabProps {
  activeStudent: StudentProfile;
  enrollments: EnrollmentItem[];
  savingSettings: boolean;
  settingsMsg: string | null;
  joinCode: string;
  joinMsg: string | null;
  screenTimePct: number;
  screenTimeBarColor: string;
  onChangeJoinCode: (v: string) => void;
  onJoinClass: (e: React.FormEvent) => void;
  onUpdateStudentField: (patch: {
    gradeId?: number;
    dailyLimitMinutes?: number;
    allowOptionalAds?: boolean;
    allowClassJoin?: boolean;
  }) => void;
  onRequestConfirm: (action: ParentConfirmAction) => void;
}

const DAILY_LIMIT_PRESETS = [20, 30, 45, 60, 90, 120] as const;

export function ParentControlsTab({
  activeStudent,
  enrollments,
  savingSettings,
  settingsMsg,
  joinCode,
  joinMsg,
  screenTimePct,
  screenTimeBarColor,
  onChangeJoinCode,
  onJoinClass,
  onUpdateStudentField,
  onRequestConfirm,
}: ParentControlsTabProps) {
  return (
    <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
      {/* Screen Time, Grade & Safety Switches */}
      <section className="lg:col-span-6 rounded-2xl border border-[#E5DAC5] bg-white p-6 space-y-5">
        <div>
          <h3 className="text-base sm:text-lg font-extrabold text-stone-900 flex items-center gap-2">
            <Shield className="h-5 w-5 text-teal-700 shrink-0" />
            <span>تنظیمات پایه، زمان روزانه و امنیت</span>
          </h3>
          <p className="text-xs text-stone-500 mt-0.5">
            تغییرات بلافاصله در حساب بازی {activeStudent.nickname} اعمال می‌شوند.
          </p>
        </div>

        {/* Grade Selector */}
        <div>
          <label className="block text-xs font-bold text-stone-700 mb-1.5">
            پایه تحصیلی (تعیین‌کننده کتاب‌ها و آزمون‌ها)
          </label>
          <select
            disabled={savingSettings}
            value={activeStudent.gradeId}
            onChange={(e) => onUpdateStudentField({ gradeId: Number(e.target.value) })}
            className="w-full rounded-xl border border-stone-300 bg-white px-3.5 py-2.5 text-sm font-bold focus:border-teal-700 focus:outline-none"
          >
            {GRADES.map((g) => (
              <option key={g.id} value={g.id}>
                {g.title}
              </option>
            ))}
          </select>
        </div>

        {/* Quick Preset Daily Screen-Time Selector + Live Usage */}
        <div className="rounded-xl border border-[#EFE6D5] bg-[#FBF7EF] p-4 space-y-3">
          <div className="flex items-center justify-between gap-2">
            <span className="text-xs font-extrabold text-stone-900 flex items-center gap-1.5">
              <Clock className="h-4 w-4 text-amber-700 shrink-0" />
              <span>سقف زمان روزانه بازی</span>
            </span>
            <span className="text-xs font-bold text-stone-600 tabular-nums">
              امروز: {formatPersianDigits(activeStudent.minutesUsedToday)} از{' '}
              {formatPersianDigits(activeStudent.dailyLimitMinutes)} دقیقه
            </span>
          </div>

          <div className="h-2 w-full rounded-full bg-[#E5DAC5] overflow-hidden">
            <div
              className={`h-full rounded-full transition-all duration-300 ${screenTimeBarColor}`}
              style={{ width: `${screenTimePct}%` }}
            />
          </div>

          <div className="grid grid-cols-3 sm:grid-cols-6 gap-2 pt-1">
            {DAILY_LIMIT_PRESETS.map((min) => {
              const active = activeStudent.dailyLimitMinutes === min;
              return (
                <button
                  key={min}
                  type="button"
                  disabled={savingSettings}
                  onClick={() => {
                    soundEngine.playClick();
                    onUpdateStudentField({ dailyLimitMinutes: min });
                  }}
                  className={`rounded-xl py-2 px-2 text-xs font-extrabold transition-colors cursor-pointer tabular-nums whitespace-nowrap ${
                    active
                      ? 'bg-teal-700 text-white'
                      : 'border border-[#E5DAC5] bg-white text-stone-800 hover:bg-[#F5EFE1]'
                  }`}
                >
                  {formatPersianDigits(min)} دقیقه
                </button>
              );
            })}
          </div>
          <p className="text-[11px] text-stone-500">
            پس از رسیدن به سقف انتخابی، صفحه استراحت محترمانه برای چشم و ذهن کودک نمایش داده می‌شود.
          </p>
        </div>

        {/* Safety Toggle Switches */}
        <div className="space-y-3">
          <label className="flex items-center justify-between gap-3 rounded-xl border border-[#EFE6D5] bg-[#FBF7EF] px-4 py-3.5 cursor-pointer">
            <div>
              <p className="text-xs font-extrabold text-stone-900">صندوق جایزه اختیاری در فروشگاه</p>
              <p className="text-[11px] text-stone-600 mt-0.5">
                در صورت خاموش بودن، هیچ پیام جایزه اختیاری در فروشگاه نمایش داده نمی‌شود.
              </p>
            </div>
            <input
              type="checkbox"
              checked={activeStudent.allowOptionalAds !== false}
              disabled={savingSettings}
              onChange={(e) => onUpdateStudentField({ allowOptionalAds: e.target.checked })}
              className="h-5 w-5 accent-teal-700 cursor-pointer shrink-0"
            />
          </label>

          <label className="flex items-center justify-between gap-3 rounded-xl border border-[#EFE6D5] bg-[#FBF7EF] px-4 py-3.5 cursor-pointer">
            <div>
              <p className="text-xs font-extrabold text-stone-900">مجوز عضویت در کلاس مدرسه</p>
              <p className="text-[11px] text-stone-600 mt-0.5">
                اگر خاموش شود، دانش‌آموز در پنل خود نمی‌تواند با کد وارد کلاس جدید شود.
              </p>
            </div>
            <input
              type="checkbox"
              checked={activeStudent.allowClassJoin !== false}
              disabled={savingSettings}
              onChange={(e) => onUpdateStudentField({ allowClassJoin: e.target.checked })}
              className="h-5 w-5 accent-teal-700 cursor-pointer shrink-0"
            />
          </label>
        </div>

        {settingsMsg && <p className="text-xs font-bold text-emerald-700">{settingsMsg}</p>}
      </section>

      {/* Classroom Join & Enrolled Classrooms Manager */}
      <section className="lg:col-span-6 rounded-2xl border border-[#E5DAC5] bg-white p-6 space-y-5">
        <div>
          <h3 className="text-base sm:text-lg font-extrabold text-stone-900 flex items-center gap-2">
            <Link2 className="h-5 w-5 text-teal-700 shrink-0" />
            <span>کلاس‌های مدرسه و اتصال با کد معلم</span>
          </h3>
          <p className="text-xs text-stone-500 mt-0.5">
            با وارد کردن کد کلاس معلم، تکالیف، آزمون‌ها و بازی‌های اختصاصی کلاس برای {activeStudent.nickname} فعال می‌شوند.
          </p>
        </div>

        <form onSubmit={onJoinClass} className="flex gap-2">
          <input
            type="text"
            dir="ltr"
            value={joinCode}
            onChange={(e) => onChangeJoinCode(e.target.value)}
            placeholder="مثلاً HR3-A1B2"
            className="flex-1 rounded-xl border border-stone-300 px-3.5 py-2.5 text-sm font-mono uppercase text-left focus:border-teal-700 focus:outline-none"
          />
          <button
            type="submit"
            className="rounded-xl bg-teal-700 hover:bg-teal-800 px-5 py-2.5 text-sm font-bold text-white cursor-pointer whitespace-nowrap shrink-0 transition-colors"
          >
            اتصال به کلاس
          </button>
        </form>
        {joinMsg && <p className="text-xs font-bold text-amber-900">{joinMsg}</p>}

        <div className="pt-3 border-t border-[#F1E8D8] space-y-2.5">
          <p className="text-xs font-extrabold text-stone-700">
            کلاس‌های متصل‌شده ({formatPersianDigits(enrollments.length)})
          </p>
          {enrollments.length === 0 ? (
            <div className="rounded-xl border border-dashed border-[#E5DAC5] bg-[#FBF7EF] px-4 py-6 text-center text-xs text-stone-500">
              فرزند شما هنوز عضو هیچ کلاسی نشده است. کد کلاس را از معلم دریافت کرده و در کادر بالا وارد کنید.
            </div>
          ) : (
            <div className="space-y-2.5">
              {enrollments.map((en) => (
                <div
                  key={en.enrollmentId}
                  className="rounded-xl border border-[#EFE6D5] bg-[#FBF7EF] px-4 py-3 flex items-center justify-between gap-3 text-xs"
                >
                  <div className="min-w-0">
                    <p className="font-bold text-stone-900 inline-flex items-center gap-1.5 flex-wrap">
                      <GraduationCap className="h-4 w-4 text-teal-700 shrink-0" />
                      <span>{en.classroomName}</span>
                      <span
                        className={`text-[11px] font-extrabold ${
                          en.isActive === false ? 'text-rose-700' : 'text-emerald-700'
                        }`}
                      >
                        · {en.isActive === false ? 'بسته‌شده' : 'فعال'}
                      </span>
                    </p>
                    <p className="text-[11px] text-stone-500 mt-0.5">
                      معلم: {en.teacherName || 'معلم کلاس'} · کد:{' '}
                      <span className="font-mono font-bold text-stone-700">{en.joinCode}</span>
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={() =>
                      onRequestConfirm({
                        kind: 'unenroll_class',
                        studentId: activeStudent.id,
                        enrollmentId: en.enrollmentId,
                        classroomName: en.classroomName,
                      })
                    }
                    className="inline-flex items-center gap-1 rounded-lg border border-rose-300 bg-white px-3 py-1.5 text-[11px] font-bold text-rose-700 hover:bg-rose-50 cursor-pointer shrink-0 whitespace-nowrap transition-colors"
                  >
                    <LogOut className="h-3.5 w-3.5" />
                    <span>خروج از کلاس</span>
                  </button>
                </div>
              ))}
            </div>
          )}
        </div>
      </section>
    </div>
  );
}
