import React, { useState } from 'react';
import {
  Bell,
  ClipboardCheck,
  MessageSquare,
  PlusCircle,
} from 'lucide-react';
import { StudentProfile } from '../../../context/AuthContext';
import {
  AnnouncementItem,
  ExamAttemptItem,
  HomeworkItem,
  MissionAttemptItem,
} from '../../../types/game';
import { BookId, REALMS, formatPersianDigits } from '../../../shared/curriculum';
import { VoiceNotePlayer } from '../../common/VoiceNoteControl';
import { soundEngine } from '../../../lib/sound';

interface ParentSchoolTabProps {
  activeStudent: StudentProfile;
  homeworks: HomeworkItem[];
  examAttempts: ExamAttemptItem[];
  announcements: AnnouncementItem[];
  homeworkFeedbackItems: HomeworkItem[];
  examFeedbackItems: ExamAttemptItem[];
  missionFeedbackItems: MissionAttemptItem[];
  hwTitle: string;
  hwBook: BookId;
  hwDesc: string;
  hwDueDate: string;
  hwMsg: string | null;
  onChangeHwTitle: (v: string) => void;
  onChangeHwBook: (v: BookId) => void;
  onChangeHwDesc: (v: string) => void;
  onChangeHwDueDate: (v: string) => void;
  onCreateHomeHomework: (e: React.FormEvent) => void;
}

export function ParentSchoolTab({
  activeStudent,
  homeworks,
  examAttempts,
  announcements,
  homeworkFeedbackItems,
  examFeedbackItems,
  missionFeedbackItems,
  hwTitle,
  hwBook,
  hwDesc,
  hwDueDate,
  hwMsg,
  onChangeHwTitle,
  onChangeHwBook,
  onChangeHwDesc,
  onChangeHwDueDate,
  onCreateHomeHomework,
}: ParentSchoolTabProps) {
  const [hwFilter, setHwFilter] = useState<'all' | 'pending' | 'submitted'>('all');

  const filteredHomeworks = homeworks.filter((hw) => {
    if (hwFilter === 'pending') return !hw.submission;
    if (hwFilter === 'submitted') return Boolean(hw.submission);
    return true;
  });

  const totalFeedbackCount =
    homeworkFeedbackItems.length + examFeedbackItems.length + missionFeedbackItems.length;

  return (
    <div className="space-y-6">
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        {/* Main Column: Exams, Homeworks, Feedback */}
        <div className="lg:col-span-7 space-y-6">
          {/* Teacher Feedback Section */}
          <section className="rounded-2xl border border-[#E5DAC5] bg-white p-6 space-y-4">
            <div className="flex items-center justify-between gap-2">
              <h3 className="text-base font-extrabold text-stone-900 flex items-center gap-2">
                <MessageSquare className="h-5 w-5 text-indigo-700 shrink-0" />
                <span>بازخورد معلم برای {activeStudent.nickname}</span>
              </h3>
              {totalFeedbackCount > 0 && (
                <span className="text-xs font-bold text-stone-500 tabular-nums">
                  {formatPersianDigits(totalFeedbackCount)} مورد ثبت‌شده
                </span>
              )}
            </div>

            {totalFeedbackCount === 0 ? (
              <div className="rounded-xl border border-dashed border-[#E5DAC5] bg-[#FBF7EF] px-4 py-6 text-center text-xs text-stone-500">
                هنوز بازخوردی از سوی معلم روی تکالیف، آزمون‌ها یا مأموریت‌های فرزند شما ثبت نشده است.
              </div>
            ) : (
              <div className="space-y-3">
                {homeworkFeedbackItems.map((hw) => (
                  <div
                    key={`hf_${hw.id}`}
                    className="rounded-xl border border-emerald-200 bg-emerald-50/50 p-4 text-xs space-y-2"
                  >
                    <div className="flex flex-wrap items-center justify-between gap-2 font-extrabold text-emerald-950">
                      <span>تکلیف: {hw.title}</span>
                      {hw.submission?.teacherScore !== null && (
                        <span className="tabular-nums text-emerald-800">
                          نمره معلم: {formatPersianDigits(hw.submission!.teacherScore!)} از ۲۰
                        </span>
                      )}
                    </div>
                    {hw.submission?.teacherFeedback && (
                      <p className="text-stone-700 leading-relaxed">{hw.submission.teacherFeedback}</p>
                    )}
                    {hw.submission?.teacherVoiceNote && (
                      <VoiceNotePlayer
                        src={hw.submission.teacherVoiceNote}
                        title="یادداشت صوتی معلم برای این تکلیف"
                        compact
                      />
                    )}
                  </div>
                ))}

                {examFeedbackItems.map((ea) => (
                  <div
                    key={`ef_${ea.id}`}
                    className="rounded-xl border border-indigo-200 bg-indigo-50/50 p-4 text-xs space-y-1.5"
                  >
                    <div className="flex flex-wrap items-center justify-between gap-2 font-extrabold text-indigo-950">
                      <span>آزمون: {ea.examTitle || `#${formatPersianDigits(ea.examId)}`}</span>
                      <span className="tabular-nums text-indigo-800">
                        نمره معلم: {formatPersianDigits(ea.teacherScore ?? ea.score)} از{' '}
                        {formatPersianDigits(ea.maxScore)}
                      </span>
                    </div>
                    {ea.teacherFeedback && (
                      <p className="text-stone-700 leading-relaxed">{ea.teacherFeedback}</p>
                    )}
                  </div>
                ))}

                {missionFeedbackItems.slice(0, 6).map((ma) => (
                  <div
                    key={`mf_${ma.id}`}
                    className="rounded-xl border border-teal-200 bg-teal-50/50 p-4 text-xs space-y-2"
                  >
                    <div className="flex flex-wrap items-center justify-between gap-2 font-extrabold text-teal-950">
                      <span>بازبینی مأموریت: {ma.topicId}</span>
                      <span className={ma.isCorrect ? 'text-emerald-700' : 'text-amber-800'}>
                        {ma.isCorrect ? 'تأییدشده (درست)' : 'نیازمند تمرین'}
                      </span>
                    </div>
                    {ma.correctedAnswer && (
                      <p className="text-indigo-900 font-bold">
                        پاسخ اصلاح‌شده: {ma.correctedAnswer}
                      </p>
                    )}
                    {ma.teacherFeedback && (
                      <p className="text-stone-700 leading-relaxed">{ma.teacherFeedback}</p>
                    )}
                    {ma.teacherVoiceNote && (
                      <VoiceNotePlayer
                        src={ma.teacherVoiceNote}
                        title="یادداشت صوتی معلم"
                        compact
                      />
                    )}
                  </div>
                ))}
              </div>
            )}
          </section>

          {/* Exam Results & Homework List */}
          <section className="rounded-2xl border border-[#E5DAC5] bg-white p-6 space-y-5">
            <h3 className="text-base font-extrabold text-stone-900 flex items-center gap-2">
              <ClipboardCheck className="h-5 w-5 text-amber-700 shrink-0" />
              <span>کارنامه آزمون‌ها و پیگیری تکالیف</span>
            </h3>

            {/* Exams Table */}
            <div className="space-y-2">
              <p className="text-xs font-extrabold text-stone-700">نتایج آزمون‌های ثبت‌شده</p>
              {examAttempts.length === 0 ? (
                <p className="text-xs text-stone-500 rounded-xl bg-[#FBF7EF] px-4 py-3">
                  هنوز آزمونی توسط فرزند شما ثبت نشده است.
                </p>
              ) : (
                <div className="overflow-x-auto rounded-xl border border-[#EFE6D5]">
                  <table className="w-full text-right text-xs">
                    <thead className="bg-[#FBF7EF]">
                      <tr className="border-b border-[#EFE6D5] text-stone-600">
                        <th className="px-3.5 py-2.5 font-bold">عنوان آزمون</th>
                        <th className="px-3.5 py-2.5 font-bold">نمره</th>
                        <th className="px-3.5 py-2.5 font-bold">پاسخ درست</th>
                        <th className="px-3.5 py-2.5 font-bold">زمان</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-[#F5EFE2]">
                      {examAttempts.slice(0, 10).map((ea) => (
                        <tr key={ea.id} className="hover:bg-[#FAF7F0]/60">
                          <td className="px-3.5 py-2.5 font-bold text-stone-900">
                            {ea.examTitle || `آزمون #${formatPersianDigits(ea.examId)}`}
                          </td>
                          <td className="px-3.5 py-2.5 font-extrabold text-emerald-700 tabular-nums">
                            {formatPersianDigits(ea.teacherScore ?? ea.score)} از{' '}
                            {formatPersianDigits(ea.maxScore)}
                          </td>
                          <td className="px-3.5 py-2.5 tabular-nums text-stone-700">
                            {formatPersianDigits(ea.correctCount)} از{' '}
                            {formatPersianDigits(ea.totalQuestions)}
                          </td>
                          <td className="px-3.5 py-2.5 tabular-nums text-stone-500">
                            {formatPersianDigits(Math.round(ea.durationSeconds / 60))} دقیقه
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}
            </div>

            {/* Homeworks Filter & List */}
            <div className="pt-3 border-t border-[#F1E8D8] space-y-3">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <p className="text-xs font-extrabold text-stone-700">
                  فهرست تکالیف ({formatPersianDigits(homeworks.length)})
                </p>
                <div className="flex items-center gap-1 rounded-xl bg-[#EFE6D5] p-1">
                  {(
                    [
                      ['all', 'همه'],
                      ['pending', 'در انتظار'],
                      ['submitted', 'تحویل‌شده'],
                    ] as const
                  ).map(([k, label]) => (
                    <button
                      key={k}
                      type="button"
                      onClick={() => {
                        soundEngine.playClick();
                        setHwFilter(k);
                      }}
                      className={`rounded-lg px-2.5 py-1 text-[11px] font-bold transition-colors cursor-pointer whitespace-nowrap shrink-0 ${
                        hwFilter === k
                          ? 'bg-white text-stone-950 shadow-xs'
                          : 'text-stone-700 hover:text-stone-950'
                      }`}
                    >
                      {label}
                    </button>
                  ))}
                </div>
              </div>

              {filteredHomeworks.length === 0 ? (
                <p className="text-xs text-stone-500 rounded-xl bg-[#FBF7EF] px-4 py-3">
                  تکلیفی در این بخش وجود ندارد.
                </p>
              ) : (
                <div className="space-y-2">
                  {filteredHomeworks.slice(0, 12).map((hw) => (
                    <div
                      key={hw.id}
                      className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-[#EFE6D5] bg-[#FBF7EF] px-3.5 py-2.5 text-xs"
                    >
                      <div className="min-w-0">
                        <p className="font-bold text-stone-900">
                          {hw.title}
                          {hw.classroomName ? (
                            <span className="font-medium text-stone-500"> ({hw.classroomName})</span>
                          ) : null}
                        </p>
                        <p className="text-[11px] text-stone-500 mt-0.5 tabular-nums">
                          مهلت انجام: {hw.dueDate}
                        </p>
                      </div>
                      <span
                        className={`font-extrabold tabular-nums whitespace-nowrap shrink-0 ${
                          hw.submission ? 'text-emerald-700' : 'text-amber-700'
                        }`}
                      >
                        {hw.submission
                          ? `تحویل‌شده (${formatPersianDigits(hw.submission.autoScore)}٪)`
                          : 'در انتظار انجام'}
                      </span>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </section>
        </div>

        {/* Side Column: Classroom Announcements + Home-Practice Homework Creator */}
        <div className="lg:col-span-5 space-y-6">
          {/* Classroom Announcements */}
          <section className="rounded-2xl border border-[#E5DAC5] bg-white p-6 space-y-3.5">
            <h3 className="text-base font-extrabold text-stone-900 flex items-center gap-2">
              <Bell className="h-5 w-5 text-amber-600 shrink-0" />
              <span>اطلاعیه‌ها و یادآورهای معلم کلاس</span>
            </h3>
            {announcements.length === 0 ? (
              <p className="text-xs text-stone-500 leading-relaxed">
                در حال حاضر اطلاعیه جدیدی از سوی معلم‌های کلاس ثبت نشده است.
              </p>
            ) : (
              <div className="space-y-2.5">
                {announcements.map((a) => (
                  <div
                    key={a.id}
                    className="rounded-xl border border-[#EFE6D5] bg-[#FBF7EF] p-3.5 text-xs space-y-1"
                  >
                    <p className="font-bold text-amber-900">
                      معلم {a.senderName} {a.classroomName ? `(${a.classroomName})` : ''}{' '}
                      {a.scheduledDate ? `· تاریخ: ${a.scheduledDate}` : ''}
                    </p>
                    <p className="text-sm text-stone-800 leading-relaxed">{a.message}</p>
                  </div>
                ))}
              </div>
            )}
          </section>

          {/* Parent Home Homework Creator */}
          <form
            onSubmit={onCreateHomeHomework}
            className="no-print rounded-2xl border border-[#E5DAC5] bg-white p-6 space-y-4"
          >
            <div>
              <h3 className="text-base font-extrabold text-stone-900 flex items-center gap-2">
                <PlusCircle className="h-5 w-5 text-teal-700 shrink-0" />
                <span>ثبت تمرین یا تکلیف خانگی</span>
              </h3>
              <p className="text-xs text-stone-500 mt-0.5">
                به‌طور خودکار در دفتر تکالیف بازی برای {activeStudent.nickname} ظاهر می‌شود.
              </p>
            </div>

            <div className="space-y-3">
              <div>
                <label className="block text-xs font-bold text-stone-700 mb-1">عنوان تمرین</label>
                <input
                  type="text"
                  value={hwTitle}
                  onChange={(e) => onChangeHwTitle(e.target.value)}
                  placeholder="مثلاً: تمرین ضرب جدول ۶"
                  className="w-full rounded-xl border border-stone-300 px-3.5 py-2.5 text-sm focus:border-teal-700 focus:outline-none"
                  required
                />
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-bold text-stone-700 mb-1">کتاب درسی</label>
                  <select
                    value={hwBook}
                    onChange={(e) => onChangeHwBook(e.target.value as BookId)}
                    className="w-full rounded-xl border border-stone-300 bg-white px-3 py-2.5 text-sm font-bold focus:border-teal-700 focus:outline-none"
                  >
                    {REALMS.map((r) => (
                      <option key={r.bookId} value={r.bookId}>
                        {r.bookTitle}
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className="block text-xs font-bold text-stone-700 mb-1">مهلت انجام</label>
                  <input
                    type="text"
                    value={hwDueDate}
                    onChange={(e) => onChangeHwDueDate(e.target.value)}
                    placeholder="۱۴۰۴/۰۹/۱۵"
                    className="w-full rounded-xl border border-stone-300 px-3.5 py-2.5 text-sm focus:border-teal-700 focus:outline-none"
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs font-bold text-stone-700 mb-1">توضیح کوتاه (اختیاری)</label>
                <input
                  type="text"
                  value={hwDesc}
                  onChange={(e) => onChangeHwDesc(e.target.value)}
                  placeholder="توضیح کوتاه برای فرزند..."
                  className="w-full rounded-xl border border-stone-300 px-3.5 py-2.5 text-sm focus:border-teal-700 focus:outline-none"
                />
              </div>
            </div>

            {hwMsg && <p className="text-xs font-bold text-emerald-700">{hwMsg}</p>}

            <button
              type="submit"
              className="w-full rounded-xl bg-teal-700 hover:bg-teal-800 px-5 py-2.5 text-sm font-extrabold text-white cursor-pointer transition-colors"
            >
              ثبت تکلیف خانگی
            </button>
          </form>
        </div>
      </div>
    </div>
  );
}
