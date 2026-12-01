import React, { useEffect, useState } from 'react';
import { BookId, REALMS, formatPersianDigits } from '../../../shared/curriculum';
import { apiFetch } from '../../../lib/api';
import { soundEngine } from '../../../lib/sound';
import { useToast } from '../../../context/ToastContext';
import {
  TeacherAnnouncementRow,
  TeacherClassroomRow,
  TeacherDeleteTarget,
  TeacherVideoRow,
} from './types';
import { Calendar, Megaphone, Send, Trash2, Video } from 'lucide-react';

interface TeacherMediaAndNoticesTabProps {
  classrooms: TeacherClassroomRow[];
  videos: TeacherVideoRow[];
  announcements: TeacherAnnouncementRow[];
  onRefresh: () => Promise<void> | void;
  onRequestDelete: (target: TeacherDeleteTarget) => void;
}

const ANNOUNCEMENT_KIND_LABELS: Record<string, string> = {
  schedule: 'برنامه و تقویم',
  encouragement: 'پیام تشویقی',
  homework: 'یادآور تکلیف',
};

export function TeacherMediaAndNoticesTab({
  classrooms,
  videos,
  announcements,
  onRefresh,
  onRequestDelete,
}: TeacherMediaAndNoticesTabProps) {
  const { showToast } = useToast();
  const [subMode, setSubMode] = useState<'videos' | 'announcements'>('videos');

  // Video form state
  const [vidClassId, setVidClassId] = useState<number | ''>(classrooms[0]?.id ?? '');
  const [vidBook, setVidBook] = useState<BookId>('math');
  const [vidTitle, setVidTitle] = useState('');
  const [vidUrl, setVidUrl] = useState('');
  const [vidChapter, setVidChapter] = useState('فصل ۱');
  const [vidDuration, setVidDuration] = useState('05:00');
  const [vidFollowUpPrompt, setVidFollowUpPrompt] = useState('');
  const [vidFollowUpOpt1, setVidFollowUpOpt1] = useState('');
  const [vidFollowUpOpt2, setVidFollowUpOpt2] = useState('');
  const [publishingVideo, setPublishingVideo] = useState(false);
  const [updatingVideoClassId, setUpdatingVideoClassId] = useState<number | null>(null);

  // Announcement form state
  const [annClassId, setAnnClassId] = useState<number | ''>(classrooms[0]?.id ?? '');
  const [annKind, setAnnKind] = useState<'schedule' | 'encouragement' | 'homework'>('schedule');
  const [annTitle, setAnnTitle] = useState('');
  const [annMessage, setAnnMessage] = useState('');
  const [annDate, setAnnDate] = useState('۱۴۰۴/۰۹/۱۵');
  const [sendingAnnouncement, setSendingAnnouncement] = useState(false);

  useEffect(() => {
    if (classrooms.length > 0) {
      setVidClassId((prev) => (prev === '' ? classrooms[0].id : prev));
      setAnnClassId((prev) => (prev === '' ? classrooms[0].id : prev));
    }
  }, [classrooms]);

  const handlePublishVideo = async (e: React.FormEvent) => {
    e.preventDefault();
    const cls = classrooms.find((c) => c.id === Number(vidClassId));
    if (!cls) {
      showToast('لطفاً ابتدا یک کلاس را برای انتشار ویدیو انتخاب کنید.', 'error');
      return;
    }
    const followOpts = [vidFollowUpOpt1.trim(), vidFollowUpOpt2.trim()].filter(Boolean);
    const hasCustomFollowUp = Boolean(vidFollowUpPrompt.trim() && followOpts.length >= 2);
    setPublishingVideo(true);
    try {
      await apiFetch('/api/teacher/videos', {
        method: 'POST',
        body: JSON.stringify({
          classroomId: cls.id,
          gradeId: cls.gradeId || 4,
          bookId: vidBook,
          chapterId: vidChapter.trim() || 'درس آموزشی',
          title: vidTitle.trim(),
          description: 'فیلم آموزشی اختصاصی کلاس',
          durationLabel: vidDuration.trim() || '05:00',
          videoUrl: vidUrl.trim(),
          followUpQuestion: hasCustomFollowUp
            ? {
                promptText: vidFollowUpPrompt.trim(),
                options: followOpts,
                correctAnswer: followOpts[0],
              }
            : undefined,
        }),
      });
      soundEngine.playVictory();
      setVidTitle('');
      setVidUrl('');
      setVidFollowUpPrompt('');
      setVidFollowUpOpt1('');
      setVidFollowUpOpt2('');
      showToast('فیلم آموزشی و پرسش سنجش پس از تماشا در کلاس منتشر شد.', 'success');
      await onRefresh();
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'انتشار فیلم ناموفق بود.', 'error');
    } finally {
      setPublishingVideo(false);
    }
  };

  const handleAssignVideoClassroom = async (videoId: number, classroomId: number | null) => {
    setUpdatingVideoClassId(videoId);
    try {
      await apiFetch(`/api/teacher/videos/${videoId}`, {
        method: 'PATCH',
        body: JSON.stringify({ classroomId }),
      });
      soundEngine.playClick();
      showToast('کلاس مقصد فیلم آموزشی به‌روزرسانی شد.', 'success');
      await onRefresh();
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'تغییر کلاس فیلم ناموفق بود.', 'error');
    } finally {
      setUpdatingVideoClassId(null);
    }
  };

  const handleSendAnnouncement = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!annClassId || !annMessage.trim()) return;
    setSendingAnnouncement(true);
    try {
      await apiFetch('/api/teacher/announcements', {
        method: 'POST',
        body: JSON.stringify({
          classroomId: Number(annClassId),
          kind: annKind,
          title: annTitle.trim() || undefined,
          message: annMessage.trim(),
          scheduledDate: annDate.trim() || undefined,
        }),
      });
      soundEngine.playClick();
      setAnnTitle('');
      setAnnMessage('');
      showToast('اطلاعیه کلاسی با موفقیت ارسال شد و اعلان آن برای دانش‌آموزان و والدین ثبت گردید.', 'success');
      await onRefresh();
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'ارسال پیام ناموفق بود.', 'error');
    } finally {
      setSendingAnnouncement(false);
    }
  };

  return (
    <div className="space-y-5">
      {/* Sub-mode Switcher */}
      <div className="inline-flex flex-wrap items-center gap-1 rounded-xl border border-[#E5DAC5] bg-white p-1">
        <button
          type="button"
          onClick={() => {
            soundEngine.playClick();
            setSubMode('videos');
          }}
          className={`inline-flex items-center gap-2 rounded-lg px-4 py-2 text-xs font-bold transition-colors cursor-pointer whitespace-nowrap shrink-0 tabular-nums ${
            subMode === 'videos'
              ? 'bg-teal-700 text-white'
              : 'text-stone-700 hover:bg-[#FBF7EF]'
          }`}
        >
          <Video className="h-4 w-4" />
          <span>فیلم‌های آموزشی ({formatPersianDigits(videos.length)})</span>
        </button>
        <button
          type="button"
          onClick={() => {
            soundEngine.playClick();
            setSubMode('announcements');
          }}
          className={`inline-flex items-center gap-2 rounded-lg px-4 py-2 text-xs font-bold transition-colors cursor-pointer whitespace-nowrap shrink-0 tabular-nums ${
            subMode === 'announcements'
              ? 'bg-teal-700 text-white'
              : 'text-stone-700 hover:bg-[#FBF7EF]'
          }`}
        >
          <Megaphone className="h-4 w-4" />
          <span>اطلاعیه‌ها و تقویم ({formatPersianDigits(announcements.length)})</span>
        </button>
      </div>

      {classrooms.length === 0 ? (
        <div className="rounded-2xl border border-[#E5DAC5] bg-white p-8 text-center space-y-2">
          <p className="text-sm font-extrabold text-stone-900">هنوز کلاسی برای انتشار محتوا ندارید</p>
          <p className="text-xs text-stone-600">
            برای ارسال فیلم آموزشی یا اطلاعیه به دانش‌آموزان، ابتدا از بخش «نمای کلی و کلاس‌ها» یک کلاس بسازید.
          </p>
        </div>
      ) : subMode === 'videos' ? (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
          {/* Publish Video Form */}
          <form
            onSubmit={handlePublishVideo}
            className="lg:col-span-5 rounded-2xl border border-[#E5DAC5] bg-white p-6 space-y-4"
          >
            <div className="space-y-1">
              <h3 className="text-base font-extrabold text-stone-900 flex items-center gap-2">
                <Video className="h-5 w-5 text-teal-700" />
                <span>انتشار فیلم آموزشی جدید</span>
              </h3>
              <p className="text-xs text-stone-500">
                دانش‌آموزان کلاس منتخب پس از تماشای فیلم، به پرسش کوتاه درک مطلب پاسخ می‌دهند.
              </p>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div>
                <label className="block text-xs font-bold text-stone-700 mb-1">کلاس هدف</label>
                <select
                  value={vidClassId}
                  onChange={(e) => setVidClassId(e.target.value ? Number(e.target.value) : '')}
                  className="w-full rounded-xl border border-stone-300 bg-white px-3 py-2 text-sm font-bold"
                  required
                >
                  {classrooms.map((c) => (
                    <option key={c.id} value={c.id}>
                      {c.name}
                    </option>
                  ))}
                </select>
              </div>
              <div>
                <label className="block text-xs font-bold text-stone-700 mb-1">کتاب درسی</label>
                <select
                  value={vidBook}
                  onChange={(e) => setVidBook(e.target.value as BookId)}
                  className="w-full rounded-xl border border-stone-300 bg-white px-3 py-2 text-sm font-bold"
                >
                  {REALMS.map((r) => (
                    <option key={r.bookId} value={r.bookId}>
                      {r.bookTitle}
                    </option>
                  ))}
                </select>
              </div>
            </div>

            <div>
              <label className="block text-xs font-bold text-stone-700 mb-1">عنوان فیلم</label>
              <input
                type="text"
                value={vidTitle}
                onChange={(e) => setVidTitle(e.target.value)}
                placeholder="مثلاً: آموزش گام‌به‌گام کسرهای مساوی"
                className="w-full rounded-xl border border-stone-300 px-3 py-2 text-sm"
                required
              />
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
              <div className="sm:col-span-2">
                <label className="block text-xs font-bold text-stone-700 mb-1">فصل و مبحث</label>
                <input
                  type="text"
                  value={vidChapter}
                  onChange={(e) => setVidChapter(e.target.value)}
                  placeholder="فصل دوم · کسر"
                  className="w-full rounded-xl border border-stone-300 px-3 py-2 text-sm"
                />
              </div>
              <div>
                <label className="block text-xs font-bold text-stone-700 mb-1">مدت زمان</label>
                <input
                  type="text"
                  value={vidDuration}
                  onChange={(e) => setVidDuration(e.target.value)}
                  placeholder="05:00"
                  className="w-full rounded-xl border border-stone-300 px-3 py-2 text-sm tabular-nums"
                />
              </div>
            </div>

            <div>
              <label className="block text-xs font-bold text-stone-700 mb-1">لینک مستقیم ویدیو</label>
              <input
                type="url"
                value={vidUrl}
                onChange={(e) => setVidUrl(e.target.value)}
                placeholder="https://..."
                dir="ltr"
                className="w-full rounded-xl border border-stone-300 px-3 py-2 text-sm text-left"
                required
              />
            </div>

            <div className="border-t border-[#EFE6D5] pt-3 space-y-2.5">
              <p className="text-xs font-bold text-stone-700">
                پرسش درک مطلب پس از تماشا (اختیاری)
              </p>
              <input
                type="text"
                value={vidFollowUpPrompt}
                onChange={(e) => setVidFollowUpPrompt(e.target.value)}
                placeholder="در صورت خالی ماندن، سؤال خودکار ثبت می‌شود"
                className="w-full rounded-xl border border-stone-300 px-3 py-2 text-xs"
              />
              <div className="grid grid-cols-2 gap-2">
                <input
                  type="text"
                  value={vidFollowUpOpt1}
                  onChange={(e) => setVidFollowUpOpt1(e.target.value)}
                  placeholder="گزینه صحیح"
                  className="rounded-xl border border-stone-300 px-3 py-2 text-xs"
                />
                <input
                  type="text"
                  value={vidFollowUpOpt2}
                  onChange={(e) => setVidFollowUpOpt2(e.target.value)}
                  placeholder="گزینه نادرست"
                  className="rounded-xl border border-stone-300 px-3 py-2 text-xs"
                />
              </div>
            </div>

            <button
              type="submit"
              disabled={publishingVideo}
              className="w-full rounded-xl bg-teal-700 hover:bg-teal-800 disabled:opacity-60 py-2.5 px-4 text-sm font-bold text-white cursor-pointer whitespace-nowrap"
            >
              {publishingVideo ? 'در حال انتشار...' : 'انتشار فیلم برای کلاس'}
            </button>
          </form>

          {/* Published Videos List */}
          <div className="lg:col-span-7 rounded-2xl border border-[#E5DAC5] bg-white p-6 space-y-4">
            <div className="flex items-center justify-between gap-2">
              <h3 className="text-base font-extrabold text-stone-900">
                ویدیوهای منتشرشده ({formatPersianDigits(videos.length)})
              </h3>
              <span className="text-xs text-stone-500">
                تغییر کلاس مقصد بلافاصله برای دانش‌آموزان اعمال می‌شود
              </span>
            </div>

            {videos.length === 0 ? (
              <div className="py-10 text-center space-y-2">
                <p className="text-sm font-bold text-stone-700">هنوز فیلمی منتشر نکرده‌اید</p>
                <p className="text-xs text-stone-500">
                  از فرم سمت راست اولین فیلم آموزشی خود را به کلاس ارسال کنید.
                </p>
              </div>
            ) : (
              <div className="divide-y divide-[#F1E8D8]">
                {videos.map((v) => {
                  const realm = REALMS.find((r) => r.bookId === v.bookId);
                  const cls = classrooms.find((c) => c.id === v.classroomId);
                  return (
                    <div
                      key={v.id}
                      className="py-3.5 first:pt-0 last:pb-0 flex flex-wrap items-center justify-between gap-3"
                    >
                      <div className="min-w-0 flex-1 space-y-1">
                        <p className="text-sm font-extrabold text-stone-900">{v.title}</p>
                        <p className="text-xs text-stone-500 flex flex-wrap items-center gap-1.5 tabular-nums">
                          <span className="font-bold text-teal-800">
                            {cls ? cls.name : 'بدون کلاس'}
                          </span>
                          <span aria-hidden="true">·</span>
                          <span>پایه {formatPersianDigits(v.gradeId)}</span>
                          <span aria-hidden="true">·</span>
                          <span>{realm?.bookTitle || v.bookId}</span>
                          <span aria-hidden="true">·</span>
                          <span>{v.chapterId}</span>
                          <span aria-hidden="true">·</span>
                          <span>{v.durationLabel}</span>
                        </p>
                      </div>

                      <div className="flex items-center gap-2 shrink-0">
                        <select
                          aria-label={`کلاس فیلم ${v.title}`}
                          disabled={updatingVideoClassId === v.id}
                          value={v.classroomId ?? ''}
                          onChange={(e) =>
                            handleAssignVideoClassroom(
                              v.id,
                              e.target.value ? Number(e.target.value) : null
                            )
                          }
                          className="rounded-lg border border-stone-300 bg-white px-2.5 py-1.5 text-xs font-bold text-stone-800"
                        >
                          <option value="">بدون کلاس</option>
                          {classrooms.map((c) => (
                            <option key={c.id} value={c.id}>
                              {c.name}
                            </option>
                          ))}
                        </select>
                        <button
                          type="button"
                          onClick={() =>
                            onRequestDelete({ kind: 'video', id: v.id, label: v.title })
                          }
                          className="inline-flex items-center gap-1 rounded-lg border border-rose-300 bg-white px-2.5 py-1.5 text-xs font-bold text-rose-700 hover:bg-rose-50 cursor-pointer whitespace-nowrap shrink-0"
                        >
                          <Trash2 className="h-3.5 w-3.5" />
                          <span>حذف</span>
                        </button>
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </div>
        </div>
      ) : (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
          {/* Send Classroom Announcement Form */}
          <form
            onSubmit={handleSendAnnouncement}
            className="lg:col-span-5 rounded-2xl border border-[#E5DAC5] bg-white p-6 space-y-4"
          >
            <div className="space-y-1">
              <h3 className="text-base font-extrabold text-stone-900 flex items-center gap-2">
                <Send className="h-5 w-5 text-teal-700" />
                <span>ارسال اطلاعیه یا رویداد تقویم</span>
              </h3>
              <p className="text-xs text-stone-500">
                اطلاعیه‌ها به‌صورت خودکار در پنل دانش‌آموزان و والدین همان کلاس نمایش داده می‌شوند.
              </p>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div>
                <label className="block text-xs font-bold text-stone-700 mb-1">کلاس هدف</label>
                <select
                  value={annClassId}
                  onChange={(e) => setAnnClassId(e.target.value ? Number(e.target.value) : '')}
                  className="w-full rounded-xl border border-stone-300 bg-white px-3 py-2 text-sm font-bold"
                  required
                >
                  <option value="">انتخاب کلاس</option>
                  {classrooms.map((c) => (
                    <option key={c.id} value={c.id}>
                      {c.name}
                    </option>
                  ))}
                </select>
              </div>
              <div>
                <label className="block text-xs font-bold text-stone-700 mb-1">نوع پیام</label>
                <select
                  value={annKind}
                  onChange={(e) =>
                    setAnnKind(e.target.value as 'schedule' | 'encouragement' | 'homework')
                  }
                  className="w-full rounded-xl border border-stone-300 bg-white px-3 py-2 text-sm font-bold"
                >
                  <option value="schedule">برنامه و تقویم کلاسی</option>
                  <option value="encouragement">پیام تشویقی</option>
                  <option value="homework">یادآور تکلیف</option>
                </select>
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div>
                <label className="block text-xs font-bold text-stone-700 mb-1">عنوان کوتاه</label>
                <input
                  type="text"
                  value={annTitle}
                  onChange={(e) => setAnnTitle(e.target.value)}
                  placeholder="اختیاری"
                  className="w-full rounded-xl border border-stone-300 px-3 py-2 text-sm"
                />
              </div>
              <div>
                <label className="block text-xs font-bold text-stone-700 mb-1">تاریخ رویداد</label>
                <input
                  type="text"
                  value={annDate}
                  onChange={(e) => setAnnDate(e.target.value)}
                  placeholder="مثلاً ۱۴۰۴/۰۹/۱۵"
                  className="w-full rounded-xl border border-stone-300 px-3 py-2 text-sm tabular-nums"
                />
              </div>
            </div>

            <div>
              <label className="block text-xs font-bold text-stone-700 mb-1">متن اطلاعیه</label>
              <textarea
                rows={4}
                value={annMessage}
                onChange={(e) => setAnnMessage(e.target.value)}
                placeholder="یادآوری امتحان، برنامه هفتگی یا پیام تشویقی برای کلاس..."
                className="w-full rounded-xl border border-stone-300 px-3 py-2 text-sm"
                required
              />
            </div>

            <button
              type="submit"
              disabled={sendingAnnouncement}
              className="w-full rounded-xl bg-teal-700 hover:bg-teal-800 disabled:opacity-60 py-2.5 px-4 text-sm font-bold text-white cursor-pointer whitespace-nowrap"
            >
              {sendingAnnouncement ? 'در حال ارسال...' : 'ارسال اطلاعیه به کلاس'}
            </button>
          </form>

          {/* Sent Announcements List */}
          <div className="lg:col-span-7 rounded-2xl border border-[#E5DAC5] bg-white p-6 space-y-4">
            <h3 className="text-base font-extrabold text-stone-900 flex items-center gap-2">
              <Calendar className="h-5 w-5 text-teal-700" />
              <span>اطلاعیه‌های ارسال‌شده ({formatPersianDigits(announcements.length)})</span>
            </h3>

            {announcements.length === 0 ? (
              <div className="py-10 text-center space-y-2">
                <p className="text-sm font-bold text-stone-700">هنوز اطلاعیه‌ای ارسال نشده است</p>
                <p className="text-xs text-stone-500">
                  می‌توانید برنامه امتحان‌ها، یادآور تکالیف یا پیام‌های تشویقی را برای کلاس ثبت کنید.
                </p>
              </div>
            ) : (
              <div className="divide-y divide-[#F1E8D8]">
                {announcements.map((a) => {
                  const cls = classrooms.find((c) => c.id === a.classroomId);
                  return (
                    <div
                      key={a.id}
                      className="py-3.5 first:pt-0 last:pb-0 flex items-start justify-between gap-3"
                    >
                      <div className="space-y-1 min-w-0 flex-1">
                        <p className="text-xs font-semibold text-stone-500 flex flex-wrap items-center gap-1.5 tabular-nums">
                          <span className="font-bold text-teal-800">{cls ? cls.name : 'کلاس'}</span>
                          <span aria-hidden="true">·</span>
                          <span>{ANNOUNCEMENT_KIND_LABELS[a.kind] || a.kind}</span>
                          {a.scheduledDate && (
                            <>
                              <span aria-hidden="true">·</span>
                              <span>تاریخ: {a.scheduledDate}</span>
                            </>
                          )}
                        </p>
                        {a.title && <p className="text-sm font-extrabold text-stone-900">{a.title}</p>}
                        <p className="text-xs text-stone-700 leading-relaxed">{a.message}</p>
                      </div>

                      <button
                        type="button"
                        onClick={() =>
                          onRequestDelete({
                            kind: 'announcement',
                            id: a.id,
                            label: (a.title || a.message).slice(0, 50),
                          })
                        }
                        className="inline-flex items-center gap-1 rounded-lg border border-rose-300 bg-white px-2.5 py-1.5 text-xs font-bold text-rose-700 hover:bg-rose-50 cursor-pointer shrink-0 whitespace-nowrap"
                      >
                        <Trash2 className="h-3.5 w-3.5" />
                        <span>حذف</span>
                      </button>
                    </div>
                  );
                })}
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
