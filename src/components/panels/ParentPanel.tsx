import React, { useState, useEffect } from 'react';
import { StudentProfile, useAuth } from '../../context/AuthContext';
import { useToast } from '../../context/ToastContext';
import { StudentWorldData, StructuredAiReport } from '../../types/game';
import { BookId, GRADES, REALMS, formatPersianDigits } from '../../shared/curriculum';
import { apiFetch } from '../../lib/api';
import { soundEngine } from '../../lib/sound';
import { HeroAvatarSvg } from '../game/HeroAvatarSvg';
import { ChangePasswordCard } from './ChangePasswordCard';
import { ParentOverviewTab } from './parent/ParentOverviewTab';
import { ParentLessonsAiTab } from './parent/ParentLessonsAiTab';
import { ParentSchoolTab } from './parent/ParentSchoolTab';
import { ParentControlsTab } from './parent/ParentControlsTab';
import { ParentAccountTab } from './parent/ParentAccountTab';
import { ParentConfirmAction, ParentTab, ReportPeriod } from './parent/types';
import {
  UserPlus,
  Clock,
  GraduationCap,
  Sparkles,
  BookOpen,
  Shield,
  ClipboardCheck,
  Megaphone,
  AlertTriangle,
  Printer,
  Flame,
  LayoutDashboard,
  KeyRound,
  ChevronDown,
  ChevronUp,
  Coins,
  Zap,
  School,
} from 'lucide-react';

interface ParentPanelProps {
  students: StudentProfile[];
  activeStudent: StudentProfile | null;
  world: StudentWorldData | null;
  onSelectStudent: (id: number) => void;
  onAddStudent: () => void;
  onRefresh: () => void;
  onStudentUpdate: (s: StudentProfile) => void;
}

export function ParentPanel({
  students,
  activeStudent,
  world,
  onSelectStudent,
  onAddStudent,
  onRefresh,
  onStudentUpdate,
}: ParentPanelProps) {
  const { dbUser, refreshProfile, globalAnnouncements: authGlobalAnnouncements } = useAuth();
  const { showToast } = useToast();

  const [activeTab, setActiveTab] = useState<ParentTab>('overview');
  const [showGlobalNotices, setShowGlobalNotices] = useState(true);
  const [period, setPeriod] = useState<ReportPeriod>('weekly');

  const [joinCode, setJoinCode] = useState('');
  const [joinMsg, setJoinMsg] = useState<string | null>(null);
  const [savingSettings, setSavingSettings] = useState(false);
  const [settingsMsg, setSettingsMsg] = useState<string | null>(null);

  // Child profile + credentials form
  const [childNickname, setChildNickname] = useState(activeStudent?.nickname || '');
  const [childUsername, setChildUsername] = useState(activeStudent?.username || '');
  const [childPassword, setChildPassword] = useState('');
  const [credMsg, setCredMsg] = useState<string | null>(null);
  const [savingCreds, setSavingCreds] = useState(false);

  // Parent quick home-practice homework creator
  const [hwTitle, setHwTitle] = useState('');
  const [hwBook, setHwBook] = useState<BookId>('math');
  const [hwDesc, setHwDesc] = useState('');
  const [hwDueDate, setHwDueDate] = useState('۱۴۰۴/۰۹/۱۵');
  const [hwMsg, setHwMsg] = useState<string | null>(null);

  // Structured AI Progress Analyzer (24h cached on server)
  const [aiReport, setAiReport] = useState<StructuredAiReport | null>(null);
  const [aiMeta, setAiMeta] = useState<{ cached: boolean; generatedAt?: string } | null>(null);
  const [aiLoading, setAiLoading] = useState(false);
  const [aiError, setAiError] = useState<string | null>(null);

  // Confirm modal (delete child profile or unenroll class)
  const [confirmAction, setConfirmAction] = useState<ParentConfirmAction>(null);
  const [confirmBusy, setConfirmBusy] = useState(false);

  useEffect(() => {
    setChildNickname(activeStudent?.nickname || '');
    setChildUsername(activeStudent?.username || '');
    setChildPassword('');
    setCredMsg(null);
    setSettingsMsg(null);
    setJoinMsg(null);
    setHwMsg(null);
    setAiReport(null);
    setAiMeta(null);
    setAiError(null);
  }, [activeStudent?.id, activeStudent?.nickname, activeStudent?.username]);

  const globalNotices = world?.globalAnnouncements || authGlobalAnnouncements || [];

  const renderGlobalNoticesStrip = () => {
    if (globalNotices.length === 0) return null;
    return (
      <div className="no-print rounded-2xl border border-[#E5DAC5] bg-white px-4 py-3">
        <div className="flex items-center justify-between gap-3">
          <div className="flex items-center gap-2 min-w-0">
            <Megaphone className="h-4 w-4 text-teal-700 shrink-0" />
            <span className="text-xs font-extrabold text-stone-900">
              اطلاعیه‌های سراسری مدیر سامانه ({formatPersianDigits(globalNotices.length)})
            </span>
          </div>
          <button
            type="button"
            onClick={() => setShowGlobalNotices((v) => !v)}
            className="inline-flex items-center gap-1 text-xs font-bold text-stone-600 hover:text-stone-900 cursor-pointer whitespace-nowrap shrink-0"
          >
            <span>{showGlobalNotices ? 'بستن' : 'نمایش'}</span>
            {showGlobalNotices ? (
              <ChevronUp className="h-4 w-4" />
            ) : (
              <ChevronDown className="h-4 w-4" />
            )}
          </button>
        </div>

        {showGlobalNotices && (
          <div className="mt-3 grid grid-cols-1 md:grid-cols-2 gap-2.5">
            {globalNotices.slice(0, 4).map((a) => (
              <div
                key={a.id}
                className="rounded-xl border border-[#EFE6D5] bg-[#FBF7EF] px-3.5 py-2.5 text-xs"
              >
                <div className="flex items-center justify-between gap-2 font-bold text-stone-900">
                  <span>{a.title || `اطلاعیه از ${a.senderName}`}</span>
                  {a.scheduledDate && (
                    <span className="text-[11px] text-stone-500 tabular-nums">
                      {a.scheduledDate}
                    </span>
                  )}
                </div>
                <p className="mt-1 text-stone-700 leading-relaxed">{a.message}</p>
              </div>
            ))}
          </div>
        )}
      </div>
    );
  };

  if (!activeStudent) {
    return (
      <div className="space-y-6">
        {renderGlobalNoticesStrip()}

        <div className="rounded-3xl border border-[#E5DAC5] bg-white p-8 sm:p-12 text-center space-y-4">
          <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-2xl bg-[#FBF7EF] border border-[#E5DAC5] text-teal-700">
            <GraduationCap className="h-7 w-7" />
          </div>
          <h2 className="text-xl sm:text-2xl font-extrabold text-stone-900">
            هنوز پروفایل فرزندی ثبت نشده است
          </h2>
          <p className="text-sm text-stone-600 max-w-lg mx-auto leading-relaxed">
            پروفایل فرزند خود را بسازید و برای او نام کاربری و رمز عبور اختصاصی تعیین کنید تا از درگاه «ورود دانش‌آموز» مستقیم وارد دنیای یادگیری پایه خود شود.
          </p>
          <button
            type="button"
            onClick={onAddStudent}
            className="inline-flex items-center gap-2 rounded-xl bg-teal-700 hover:bg-teal-800 px-6 py-3 text-sm font-bold text-white cursor-pointer transition-colors"
          >
            <UserPlus className="h-4 w-4" />
            <span>ساخت پروفایل دانش‌آموز جدید</span>
          </button>
        </div>

        <div className="max-w-lg mx-auto">
          <ChangePasswordCard
            hasPassword={dbUser?.hasPassword}
            onChanged={() => refreshProfile()}
          />
        </div>
      </div>
    );
  }

  const handleUpdateStudentField = async (patch: {
    gradeId?: number;
    dailyLimitMinutes?: number;
    allowOptionalAds?: boolean;
    allowClassJoin?: boolean;
  }) => {
    setSavingSettings(true);
    setSettingsMsg(null);
    try {
      const res = await apiFetch<{ student: StudentProfile }>(`/api/students/${activeStudent.id}`, {
        method: 'PATCH',
        body: JSON.stringify(patch),
      });
      soundEngine.playCorrect();
      onStudentUpdate(res.student);
      onRefresh();
      const okMsg = 'تنظیمات پروفایل دانش‌آموز ذخیره شد و بلافاصله در پنل دانش‌آموز اعمال گردید.';
      setSettingsMsg(okMsg);
      showToast('تنظیمات فرزند ذخیره شد.', 'success');
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'بروزرسانی تنظیمات ناموفق بود.';
      setSettingsMsg(msg);
      showToast(msg, 'error');
    } finally {
      setSavingSettings(false);
    }
  };

  const handleSaveChildProfileAndCreds = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!childNickname.trim() && !childUsername.trim() && !childPassword.trim()) return;
    setSavingCreds(true);
    setCredMsg(null);
    try {
      const res = await apiFetch<{ student: StudentProfile }>(`/api/students/${activeStudent.id}`, {
        method: 'PATCH',
        body: JSON.stringify({
          nickname: childNickname.trim() || undefined,
          username: childUsername.trim() || undefined,
          password: childPassword.trim() || undefined,
        }),
      });
      soundEngine.playVictory();
      onStudentUpdate(res.student);
      setChildPassword('');
      const okMsg = `مشخصات و اطلاعات ورود «${res.student.nickname}» با موفقیت ذخیره شد.`;
      setCredMsg(okMsg);
      showToast(okMsg, 'success');
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'ذخیره اطلاعات فرزند ناموفق بود.';
      setCredMsg(msg);
      showToast(msg, 'error');
    } finally {
      setSavingCreds(false);
    }
  };

  const handleJoinClass = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!joinCode.trim()) return;
    setJoinMsg(null);
    try {
      const res = await apiFetch<{ classroom: { name: string }; alreadyJoined: boolean }>(
        `/api/students/${activeStudent.id}/join-class`,
        {
          method: 'POST',
          body: JSON.stringify({ joinCode: joinCode.trim() }),
        }
      );
      soundEngine.playVictory();
      setJoinCode('');
      const msg = res.alreadyJoined
        ? `فرزند شما قبلاً عضو کلاس «${res.classroom.name}» است.`
        : `عضویت در کلاس «${res.classroom.name}» با تأیید والدین انجام شد!`;
      setJoinMsg(msg);
      showToast(msg, 'success');
      onRefresh();
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'اتصال به کلاس ناموفق بود.';
      setJoinMsg(msg);
      showToast(msg, 'error');
    }
  };

  const handleCreateHomeHomework = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!hwTitle.trim()) return;
    setHwMsg(null);
    try {
      await apiFetch('/api/homeworks', {
        method: 'POST',
        body: JSON.stringify({
          gradeId: activeStudent.gradeId,
          bookId: hwBook,
          title: hwTitle.trim(),
          description: hwDesc.trim() || 'تمرین پیشنهادی والدین در خانه',
          dueDate: hwDueDate,
        }),
      });
      soundEngine.playVictory();
      setHwTitle('');
      setHwDesc('');
      const msg = 'تکلیف خانگی ثبت شد و در دفتر مأموریت‌های فرزند شما نمایش داده می‌شود.';
      setHwMsg(msg);
      showToast(msg, 'success');
      onRefresh();
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'ثبت تکلیف خانگی ناموفق بود.';
      setHwMsg(msg);
      showToast(msg, 'error');
    }
  };

  const handleAnalyzeWithAI = async (forceRefresh = false) => {
    setAiLoading(true);
    setAiError(null);
    try {
      const res = await apiFetch<{
        report: StructuredAiReport;
        cached: boolean;
        generatedAt?: string;
      }>(`/api/students/${activeStudent.id}/ai-report`, {
        method: 'POST',
        body: JSON.stringify({ forceRefresh }),
      });
      setAiReport(res.report);
      setAiMeta({ cached: res.cached, generatedAt: res.generatedAt });
      soundEngine.playCorrect();
      showToast(
        res.cached
          ? 'گزارش هوشمند ذخیره‌شده بارگذاری شد.'
          : 'تحلیل هوشمند جدید با موفقیت تولید شد.',
        'success'
      );
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'دریافت تحلیل هوشمند ناموفق بود.';
      setAiError(msg);
      showToast(msg, 'error');
    } finally {
      setAiLoading(false);
    }
  };

  const executeConfirmAction = async () => {
    if (!confirmAction) return;
    setConfirmBusy(true);
    try {
      if (confirmAction.kind === 'delete_student') {
        await apiFetch(`/api/students/${confirmAction.studentId}`, { method: 'DELETE' });
        soundEngine.playClick();
        showToast(`پروفایل «${confirmAction.nickname}» حذف شد.`, 'info');
        setConfirmAction(null);
        await refreshProfile();
      } else if (confirmAction.kind === 'unenroll_class') {
        await apiFetch(
          `/api/students/${confirmAction.studentId}/enrollments/${confirmAction.enrollmentId}`,
          { method: 'DELETE' }
        );
        soundEngine.playClick();
        setConfirmAction(null);
        const msg = `فرزند شما از کلاس «${confirmAction.classroomName}» خارج شد.`;
        setJoinMsg(msg);
        showToast(msg, 'info');
        onRefresh();
      }
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'اجرای عملیات با خطا مواجه شد.';
      setJoinMsg(msg);
      showToast(msg, 'error');
      setConfirmAction(null);
    } finally {
      setConfirmBusy(false);
    }
  };

  // Time-period filtered calculations
  const nowMs = Date.now();
  const windowMs =
    period === 'daily'
      ? 24 * 3600 * 1000
      : period === 'weekly'
        ? 7 * 24 * 3600 * 1000
        : 30 * 24 * 3600 * 1000;

  const allAttempts = world?.attempts || [];
  const filteredAttempts = allAttempts.filter((a) => {
    const t = new Date(a.createdAt).getTime();
    return Number.isNaN(t) ? true : nowMs - t <= windowMs;
  });

  const periodTotal = filteredAttempts.length;
  const periodCorrect = filteredAttempts.filter((a) => a.isCorrect).length;
  const periodAccuracy = periodTotal > 0 ? Math.round((periodCorrect / periodTotal) * 100) : 0;
  const periodMinutes = Math.max(
    0,
    Math.round(filteredAttempts.reduce((s, a) => s + (a.durationSeconds || 0), 0) / 60)
  );
  const periodXp = filteredAttempts.reduce((s, a) => s + (a.scoreEarned || 0), 0);

  const homeworks = world?.homeworks || [];
  const completedHomeworks = homeworks.filter((h) => Boolean(h.submission)).length;
  const pendingHomeworks = homeworks.length - completedHomeworks;
  const homeworkDeliveryRate =
    homeworks.length > 0 ? Math.round((completedHomeworks / homeworks.length) * 100) : 0;

  const examAttempts = world?.examAttempts || [];
  const avgExamPct =
    examAttempts.length > 0
      ? Math.round(
          examAttempts.reduce(
            (sum, ea) => sum + (ea.maxScore > 0 ? (ea.score / ea.maxScore) * 100 : 0),
            0
          ) / examAttempts.length
        )
      : null;

  const weakTopics = [
    ...new Set(allAttempts.filter((a) => !a.isCorrect).map((a) => a.topicId)),
  ].slice(0, 6);
  const strongTopics = [
    ...new Set(allAttempts.filter((a) => a.isCorrect).map((a) => a.topicId)),
  ].slice(0, 6);

  const homeworkFeedbackItems = homeworks.filter(
    (h) =>
      h.submission &&
      (h.submission.teacherFeedback ||
        h.submission.teacherScore !== null ||
        Boolean(h.submission.teacherVoiceNote))
  );
  const examFeedbackItems = examAttempts.filter(
    (ea) => ea.teacherFeedback || ea.teacherScore !== null
  );
  const missionFeedbackItems = allAttempts.filter((a) => Boolean(a.teacherReviewed));
  const totalFeedbackCount =
    homeworkFeedbackItems.length + examFeedbackItems.length + missionFeedbackItems.length;

  // Weekly 7-day activity data for bar chart
  const weeklyDays = (() => {
    const out: Array<{ key: string; label: string; total: number; correct: number }> = [];
    for (let i = 6; i >= 0; i--) {
      const d = new Date(Date.now() - i * 86400000);
      const y = d.getFullYear();
      const m = String(d.getMonth() + 1).padStart(2, '0');
      const day = String(d.getDate()).padStart(2, '0');
      const key = `${y}-${m}-${day}`;
      let label = key.slice(5);
      try {
        label = new Intl.DateTimeFormat('fa-IR', { weekday: 'short' }).format(d);
      } catch {
        // fallback
      }
      const dayAttempts = allAttempts.filter((a) => {
        const created = new Date(a.createdAt);
        if (Number.isNaN(created.getTime())) return false;
        const cy = created.getFullYear();
        const cm = String(created.getMonth() + 1).padStart(2, '0');
        const cday = String(created.getDate()).padStart(2, '0');
        return `${cy}-${cm}-${cday}` === key;
      });
      out.push({
        key,
        label,
        total: dayAttempts.length,
        correct: dayAttempts.filter((a) => a.isCorrect).length,
      });
    }
    return out;
  })();
  const maxWeeklyDayCount = Math.max(1, ...weeklyDays.map((d) => d.total));

  const bookAccuracyStats = REALMS.map((realm) => {
    const bookAttempts = allAttempts.filter((a) => a.bookId === realm.bookId);
    const correct = bookAttempts.filter((a) => a.isCorrect).length;
    const accuracy =
      bookAttempts.length > 0 ? Math.round((correct / bookAttempts.length) * 100) : 0;
    return {
      realm,
      total: bookAttempts.length,
      correct,
      accuracy,
    };
  });

  const dailyLimitSafe = Math.max(1, activeStudent.dailyLimitMinutes || 45);
  const screenTimePct = Math.min(
    100,
    Math.round((activeStudent.minutesUsedToday / dailyLimitSafe) * 100)
  );
  const screenTimeBarColor =
    screenTimePct >= 95 ? 'bg-rose-500' : screenTimePct >= 75 ? 'bg-amber-500' : 'bg-emerald-600';

  const enrollments = world?.enrollments || [];
  const announcements = world?.announcements || [];
  const schoolBadgeCount = pendingHomeworks + totalFeedbackCount;

  const navItems: Array<{
    id: ParentTab;
    label: string;
    subtitle: string;
    icon: React.ComponentType<{ className?: string }>;
    count?: number;
  }> = [
    {
      id: 'overview',
      label: 'نمای کلی و کارنامه',
      subtitle: 'نمودارها، دقت و نشان‌ها',
      icon: LayoutDashboard,
    },
    {
      id: 'lessons_ai',
      label: 'دروس و تحلیل هوشمند',
      subtitle: 'پیشرفت کتاب‌ها و برنامه مرور',
      icon: Sparkles,
    },
    {
      id: 'school_teacher',
      label: 'معلم، تکالیف و آزمون‌ها',
      subtitle: 'بازخورد، کارنامه و تمرین خانگی',
      icon: ClipboardCheck,
      count: schoolBadgeCount > 0 ? schoolBadgeCount : undefined,
    },
    {
      id: 'controls_classes',
      label: 'کلاس‌ها، زمان و امنیت',
      subtitle: 'سقف بازی، پایه و کد کلاس',
      icon: Shield,
      count: enrollments.length > 0 ? enrollments.length : undefined,
    },
    {
      id: 'account',
      label: 'پروفایل فرزند و حساب',
      subtitle: 'نام کاربری و رمزهای عبور',
      icon: KeyRound,
    },
  ];

  const handleSelectTab = (tab: ParentTab) => {
    soundEngine.playClick();
    setActiveTab(tab);
  };

  return (
    <div className="space-y-5">
      {renderGlobalNoticesStrip()}

      {/* Top Workspace Bar: Active Child Context & Child Switcher */}
      <section className="rounded-3xl border border-[#E5DAC5] bg-white px-5 py-4 sm:px-6 sm:py-5 flex flex-wrap items-center justify-between gap-4">
        <div className="flex items-center gap-4 min-w-0">
          <HeroAvatarSvg
            heroClass={activeStudent.heroClass}
            equippedOutfit={activeStudent.equippedOutfit}
            equippedPet={activeStudent.equippedPet}
            avatarColor={activeStudent.avatarColor}
            size={60}
          />
          <div className="min-w-0">
            <div className="flex flex-wrap items-center gap-x-2.5 gap-y-0.5">
              <h2 className="text-lg sm:text-xl font-extrabold text-stone-900">
                پنل مدیریت والدین
              </h2>
              {(activeStudent.currentStreak || 0) > 0 && (
                <span className="inline-flex items-center gap-1 text-xs font-extrabold text-amber-700 tabular-nums whitespace-nowrap">
                  <Flame className="h-3.5 w-3.5 text-amber-600 shrink-0" />
                  <span>{formatPersianDigits(activeStudent.currentStreak || 0)} روز پیوسته</span>
                </span>
              )}
            </div>
            <p className="text-xs sm:text-sm text-stone-600 mt-0.5 truncate">
              فرزند فعال: <span className="font-extrabold text-stone-900">{activeStudent.nickname}</span>
              {' · '}
              {GRADES.find((g) => g.id === activeStudent.gradeId)?.title}
              {activeStudent.username ? ` · نام کاربری: ${activeStudent.username}` : ''}
            </p>
          </div>
        </div>

        <div className="no-print flex flex-wrap items-center gap-2">
          {students.length > 1 && (
            <div className="flex flex-wrap items-center gap-1.5 rounded-xl bg-[#FBF7EF] border border-[#E5DAC5] p-1">
              {students.map((s) => (
                <button
                  key={s.id}
                  type="button"
                  onClick={() => {
                    soundEngine.playClick();
                    onSelectStudent(s.id);
                  }}
                  className={`rounded-lg px-3 py-1.5 text-xs font-bold transition-colors cursor-pointer whitespace-nowrap shrink-0 ${
                    s.id === activeStudent.id
                      ? 'bg-stone-900 text-white'
                      : 'text-stone-700 hover:bg-white'
                  }`}
                >
                  {s.nickname} (پایه {formatPersianDigits(s.gradeId)})
                </button>
              ))}
            </div>
          )}

          <button
            type="button"
            onClick={onAddStudent}
            className="inline-flex items-center gap-1.5 rounded-xl bg-amber-600 hover:bg-amber-700 px-3.5 py-2 text-xs sm:text-sm font-bold text-white cursor-pointer whitespace-nowrap shrink-0 transition-colors"
          >
            <UserPlus className="h-4 w-4" />
            <span>افزودن فرزند</span>
          </button>

          <button
            type="button"
            onClick={() => {
              soundEngine.playClick();
              window.print();
            }}
            className="inline-flex items-center gap-1.5 rounded-xl border border-[#E5DAC5] bg-white hover:bg-[#FBF7EF] px-3.5 py-2 text-xs sm:text-sm font-bold text-stone-800 cursor-pointer whitespace-nowrap shrink-0 transition-colors"
          >
            <Printer className="h-4 w-4 text-teal-700" />
            <span>چاپ کارنامه</span>
          </button>
        </div>
      </section>

      {/* Mobile Horizontal Scrollable Tab Bar */}
      <nav
        aria-label="بخش‌های پنل والدین"
        className="no-print lg:hidden -mx-1 px-1 flex items-center gap-2 overflow-x-auto pb-1"
      >
        {navItems.map((item) => {
          const Icon = item.icon;
          const active = activeTab === item.id;
          return (
            <button
              key={item.id}
              type="button"
              onClick={() => handleSelectTab(item.id)}
              className={`inline-flex items-center gap-2 rounded-xl px-3.5 py-2.5 text-xs font-bold transition-colors cursor-pointer whitespace-nowrap shrink-0 ${
                active
                  ? 'bg-teal-700 text-white'
                  : 'border border-[#E5DAC5] bg-white text-stone-700 hover:bg-[#FBF7EF]'
              }`}
            >
              <Icon className="h-4 w-4 shrink-0" />
              <span>{item.label}</span>
              {item.count !== undefined && (
                <span
                  className={`tabular-nums text-[11px] font-extrabold ${
                    active ? 'text-teal-100' : 'text-amber-700'
                  }`}
                >
                  ({formatPersianDigits(item.count)})
                </span>
              )}
            </button>
          );
        })}
      </nav>

      {/* Two-Zone RTL Workspace: Sticky Sidebar (Desktop) + Focused Active Content */}
      <div className="flex flex-col lg:flex-row gap-6 items-start">
        <aside className="no-print hidden lg:block w-64 shrink-0 sticky top-20 space-y-4">
          <nav
            aria-label="منوی پنل والدین"
            className="rounded-2xl border border-[#E5DAC5] bg-white p-2.5 space-y-1"
          >
            {navItems.map((item) => {
              const Icon = item.icon;
              const active = activeTab === item.id;
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => handleSelectTab(item.id)}
                  className={`w-full flex items-center justify-between gap-2.5 rounded-xl px-3 py-2.5 text-right transition-colors cursor-pointer ${
                    active
                      ? 'bg-teal-700 text-white'
                      : 'text-stone-700 hover:bg-[#FBF7EF] hover:text-stone-950'
                  }`}
                >
                  <div className="flex items-center gap-2.5 min-w-0">
                    <Icon
                      className={`h-4 w-4 shrink-0 ${active ? 'text-white' : 'text-teal-700'}`}
                    />
                    <div className="min-w-0">
                      <p className="text-xs font-extrabold truncate">{item.label}</p>
                      <p
                        className={`text-[10px] truncate mt-0.5 ${
                          active ? 'text-teal-100' : 'text-stone-500'
                        }`}
                      >
                        {item.subtitle}
                      </p>
                    </div>
                  </div>
                  {item.count !== undefined && (
                    <span
                      className={`text-xs font-extrabold tabular-nums shrink-0 ${
                        active ? 'text-teal-100' : 'text-amber-700'
                      }`}
                    >
                      {formatPersianDigits(item.count)}
                    </span>
                  )}
                </button>
              );
            })}
          </nav>

          {/* Compact Child Snapshot Card in Sidebar */}
          <div className="rounded-2xl border border-[#E5DAC5] bg-white p-4 space-y-3">
            <p className="text-[11px] font-extrabold text-stone-500">خلاصه وضعیت {activeStudent.nickname}</p>
            <div className="grid grid-cols-3 gap-2 text-center">
              <div className="rounded-xl bg-[#FBF7EF] py-2 px-1">
                <Zap className="h-3.5 w-3.5 text-teal-700 mx-auto mb-0.5" />
                <p className="text-xs font-extrabold text-stone-900 tabular-nums">
                  {formatPersianDigits(activeStudent.xp)}
                </p>
                <p className="text-[10px] text-stone-500">XP</p>
              </div>
              <div className="rounded-xl bg-[#FBF7EF] py-2 px-1">
                <Coins className="h-3.5 w-3.5 text-amber-600 mx-auto mb-0.5" />
                <p className="text-xs font-extrabold text-stone-900 tabular-nums">
                  {formatPersianDigits(activeStudent.coins)}
                </p>
                <p className="text-[10px] text-stone-500">سکه</p>
              </div>
              <div className="rounded-xl bg-[#FBF7EF] py-2 px-1">
                <School className="h-3.5 w-3.5 text-indigo-700 mx-auto mb-0.5" />
                <p className="text-xs font-extrabold text-stone-900 tabular-nums">
                  {formatPersianDigits(enrollments.length)}
                </p>
                <p className="text-[10px] text-stone-500">کلاس</p>
              </div>
            </div>
            <div className="pt-2 border-t border-[#F1E8D8] flex items-center justify-between text-[11px] text-stone-600 tabular-nums">
              <span className="inline-flex items-center gap-1">
                <Clock className="h-3 w-3 text-amber-700" />
                <span>زمان امروز</span>
              </span>
              <span className="font-extrabold text-stone-900">
                {formatPersianDigits(activeStudent.minutesUsedToday)} /{' '}
                {formatPersianDigits(activeStudent.dailyLimitMinutes)} دقیقه
              </span>
            </div>
          </div>
        </aside>

        {/* Main Content Panel */}
        <div className="flex-1 min-w-0 w-full">
          {activeTab === 'overview' && (
            <ParentOverviewTab
              activeStudent={activeStudent}
              period={period}
              onChangePeriod={setPeriod}
              periodTotal={periodTotal}
              periodCorrect={periodCorrect}
              periodAccuracy={periodAccuracy}
              periodXp={periodXp}
              periodMinutes={periodMinutes}
              completedHomeworks={completedHomeworks}
              pendingHomeworks={pendingHomeworks}
              totalHomeworks={homeworks.length}
              homeworkDeliveryRate={homeworkDeliveryRate}
              avgExamPct={avgExamPct}
              examAttempts={examAttempts}
              allAttempts={allAttempts}
              homeworks={homeworks}
              weeklyDays={weeklyDays}
              maxWeeklyDayCount={maxWeeklyDayCount}
              bookAccuracyStats={bookAccuracyStats}
              screenTimePct={screenTimePct}
              screenTimeBarColor={screenTimeBarColor}
              feedbackCount={totalFeedbackCount}
              onNavigateTab={handleSelectTab}
            />
          )}

          {activeTab === 'lessons_ai' && (
            <ParentLessonsAiTab
              activeStudent={activeStudent}
              missions={world?.missions || []}
              strongTopics={strongTopics}
              weakTopics={weakTopics}
              aiReport={aiReport}
              aiMeta={aiMeta}
              aiLoading={aiLoading}
              aiError={aiError}
              onAnalyzeWithAI={handleAnalyzeWithAI}
            />
          )}

          {activeTab === 'school_teacher' && (
            <ParentSchoolTab
              activeStudent={activeStudent}
              homeworks={homeworks}
              examAttempts={examAttempts}
              announcements={announcements}
              homeworkFeedbackItems={homeworkFeedbackItems}
              examFeedbackItems={examFeedbackItems}
              missionFeedbackItems={missionFeedbackItems}
              hwTitle={hwTitle}
              hwBook={hwBook}
              hwDesc={hwDesc}
              hwDueDate={hwDueDate}
              hwMsg={hwMsg}
              onChangeHwTitle={setHwTitle}
              onChangeHwBook={setHwBook}
              onChangeHwDesc={setHwDesc}
              onChangeHwDueDate={setHwDueDate}
              onCreateHomeHomework={handleCreateHomeHomework}
            />
          )}

          {activeTab === 'controls_classes' && (
            <ParentControlsTab
              activeStudent={activeStudent}
              enrollments={enrollments}
              savingSettings={savingSettings}
              settingsMsg={settingsMsg}
              joinCode={joinCode}
              joinMsg={joinMsg}
              screenTimePct={screenTimePct}
              screenTimeBarColor={screenTimeBarColor}
              onChangeJoinCode={setJoinCode}
              onJoinClass={handleJoinClass}
              onUpdateStudentField={handleUpdateStudentField}
              onRequestConfirm={setConfirmAction}
            />
          )}

          {activeTab === 'account' && (
            <ParentAccountTab
              dbUser={dbUser}
              activeStudent={activeStudent}
              childNickname={childNickname}
              childUsername={childUsername}
              childPassword={childPassword}
              savingCreds={savingCreds}
              credMsg={credMsg}
              onChangeNickname={setChildNickname}
              onChangeUsername={setChildUsername}
              onChangePassword={setChildPassword}
              onSaveProfileAndCreds={handleSaveChildProfileAndCreds}
              onRequestConfirm={setConfirmAction}
              onRefreshProfile={() => refreshProfile()}
            />
          )}
        </div>
      </div>

      {/* Confirm Delete Profile or Unenroll Class Modal */}
      {confirmAction && (
        <div
          role="dialog"
          aria-modal="true"
          className="fixed inset-0 z-50 flex items-center justify-center bg-stone-950/60 p-4 backdrop-blur-xs"
        >
          <div className="w-full max-w-md rounded-2xl border border-[#E5DAC5] bg-white p-6 shadow-2xl space-y-4">
            <div className="flex items-start gap-3">
              <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-rose-100 text-rose-700">
                <AlertTriangle className="h-5 w-5" />
              </div>
              <div className="space-y-1">
                <h3 className="text-base font-extrabold text-stone-900">
                  {confirmAction.kind === 'delete_student'
                    ? 'تأیید حذف پروفایل دانش‌آموز'
                    : 'تأیید خروج از کلاس'}
                </h3>
                <p className="text-xs text-stone-600 leading-relaxed">
                  {confirmAction.kind === 'delete_student'
                    ? `آیا مطمئن هستید که می‌خواهید پروفایل «${confirmAction.nickname}» و تمام سوابق مأموریت‌ها و امتیازات آن را حذف کنید؟ این عملیات قابل بازگشت نیست.`
                    : `آیا می‌خواهید فرزند شما از کلاس «${confirmAction.classroomName}» خارج شود؟`}
                </p>
              </div>
            </div>
            <div className="flex items-center justify-end gap-2">
              <button
                type="button"
                disabled={confirmBusy}
                onClick={() => setConfirmAction(null)}
                className="rounded-xl border border-stone-300 px-4 py-2 text-xs font-bold text-stone-700 hover:bg-stone-50 cursor-pointer"
              >
                انصراف
              </button>
              <button
                type="button"
                disabled={confirmBusy}
                onClick={executeConfirmAction}
                className="rounded-xl bg-rose-700 hover:bg-rose-800 px-4 py-2 text-xs font-bold text-white cursor-pointer disabled:opacity-60"
              >
                {confirmBusy ? 'در حال انجام...' : 'بله، تأیید و اجرا'}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
