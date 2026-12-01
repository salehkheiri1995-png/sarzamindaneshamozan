import React, { useState, useEffect, useCallback, useMemo } from 'react';
import { AnimatePresence, motion } from 'motion/react';
import { DbUser, useAuth } from '../../context/AuthContext';
import { useToast } from '../../context/ToastContext';
import { StructuredAiReport } from '../../types/game';
import {
  BookId,
  DIFFICULTY_LABELS,
  DifficultyLevel,
  GRADES,
  REALMS,
  QUESTION_TYPE_LABELS,
  formatPersianDigits,
} from '../../shared/curriculum';
import { apiFetch } from '../../lib/api';
import { soundEngine } from '../../lib/sound';
import { SkeletonLoader } from '../common/SkeletonLoader';
import { ManualQuestionBuilder } from './ManualQuestionBuilder';
import { ChangePasswordCard } from './ChangePasswordCard';
import { TeacherExamBuilder } from './teacher/TeacherExamBuilder';
import { TeacherHomeworkTab } from './teacher/TeacherHomeworkTab';
import { TeacherMissionReviewTab } from './teacher/TeacherMissionReviewTab';
import { TeacherPrivateNotesTab } from './teacher/TeacherPrivateNotesTab';
import { TeacherMediaAndNoticesTab } from './teacher/TeacherMediaAndNoticesTab';
import { TeacherArcadeBuilderTab } from './teacher/TeacherArcadeBuilderTab';
import {
  TeacherClassroomRow,
  TeacherDashboardData,
  TeacherDeleteTarget,
  TeacherQuestionRow,
} from './teacher/types';
import {
  GraduationCap,
  Plus,
  Sparkles,
  CheckCircle2,
  Video,
  Download,
  Clock,
  Image as ImageIcon,
  Power,
  Pencil,
  Trash2,
  AlertTriangle,
  Megaphone,
  Lock,
  XCircle,
  Copy,
  BarChart3,
  AlertCircle,
  RefreshCw,
  X,
  Search,
  Users,
  UserMinus,
  Flame,
  KeyRound,
  ChevronDown,
  ChevronUp,
  UserCheck,
  LayoutDashboard,
  ClipboardCheck,
  BookOpenCheck,
  FileSpreadsheet,
  HelpCircle,
  Settings,
  ArrowLeft,
  Gamepad2,
} from 'lucide-react';

interface TeacherPanelProps {
  dbUser: DbUser;
  onUserRefreshed: () => void;
}

type TeacherTab =
  | 'classes'
  | 'students'
  | 'private_notes'
  | 'questions'
  | 'homework'
  | 'exams'
  | 'arcade_builder'
  | 'media'
  | 'mission_review'
  | 'account';

const QUESTION_PAGE_SIZE = 10;

export function TeacherPanel({ dbUser, onUserRefreshed }: TeacherPanelProps) {
  const { globalAnnouncements: authGlobalAnnouncements } = useAuth();
  const { showToast } = useToast();

  const [tab, setTab] = useState<TeacherTab>('classes');
  const [questionSubMode, setQuestionSubMode] = useState<'bank' | 'manual' | 'ai'>('bank');
  const [privateNoteStudentId, setPrivateNoteStudentId] = useState<number | null>(null);
  const [showGlobalNotices, setShowGlobalNotices] = useState(false);

  const [data, setData] = useState<TeacherDashboardData | null>(null);
  const [loading, setLoading] = useState(true);
  const [statusMsg, setStatusMsg] = useState<string | null>(null);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  // Teacher registration / profile form
  const [teacherName, setTeacherName] = useState(dbUser.displayName || '');
  const [schoolName, setSchoolName] = useState(dbUser.schoolName || '');
  const [applying, setApplying] = useState(false);
  const [savingProfile, setSavingProfile] = useState(false);

  // Classroom Management
  const [showCreateClassModal, setShowCreateClassModal] = useState(false);
  const [className, setClassName] = useState('');
  const [classGrade, setClassGrade] = useState(4);
  const [creatingClass, setCreatingClass] = useState(false);
  const [expandedClassMembers, setExpandedClassMembers] = useState<Record<number, boolean>>({});
  const [editingClassroom, setEditingClassroom] = useState<TeacherClassroomRow | null>(null);
  const [editClassName, setEditClassName] = useState('');
  const [editClassGrade, setEditClassGrade] = useState(4);
  const [savingClassEdit, setSavingClassEdit] = useState(false);
  const [sendingShowcaseClassId, setSendingShowcaseClassId] = useState<number | null>(null);

  // Student Progress Dashboard Filters
  const [studentClassFilter, setStudentClassFilter] = useState<number | 'all'>('all');
  const [studentSearch, setStudentSearch] = useState('');
  const [studentSort, setStudentSort] = useState<'xp' | 'correctRate' | 'homeworks' | 'streak'>('xp');

  // AI Question Assistant
  const [qClassId, setQClassId] = useState<number | ''>('');
  const [qGrade, setQGrade] = useState(4);
  const [qBook, setQBook] = useState<BookId>('math');
  const [qChapter, setQChapter] = useState('فصل ۲');
  const [qTopic, setQTopic] = useState('ضرب و تقسیم');
  const [qDifficulty, setQDifficulty] = useState<DifficultyLevel>('medium');
  const [qType, setQType] = useState<'mcq' | 'true_false' | 'fill_blank' | 'pattern_puzzle'>('mcq');
  const [aiGenerating, setAiGenerating] = useState(false);

  // Question Bank Search, Filters & Student Response Expansion
  const [qSearch, setQSearch] = useState('');
  const [qStatusFilter, setQStatusFilter] = useState<'all' | 'pending_review' | 'approved' | 'rejected'>('all');
  const [qGradeFilter, setQGradeFilter] = useState<number | 'all'>('all');
  const [qBookFilter, setQBookFilter] = useState<string>('all');
  const [qVisibleCount, setQVisibleCount] = useState(QUESTION_PAGE_SIZE);
  const [expandedResponseQIds, setExpandedResponseQIds] = useState<Record<number, boolean>>({});

  // Edit Question modal
  const [editingQuestion, setEditingQuestion] = useState<TeacherQuestionRow | null>(null);
  const [editQClassId, setEditQClassId] = useState<number | ''>('');
  const [editQGrade, setEditQGrade] = useState(4);
  const [editQBook, setEditQBook] = useState<BookId>('math');
  const [editQDifficulty, setEditQDifficulty] = useState<DifficultyLevel>('medium');
  const [editPrompt, setEditPrompt] = useState('');
  const [editAnswer, setEditAnswer] = useState('');
  const [editTopic, setEditTopic] = useState('');
  const [editChapter, setEditChapter] = useState('');
  const [editHint, setEditHint] = useState('');
  const [editExplanation, setEditExplanation] = useState('');
  const [editOptions, setEditOptions] = useState<string[]>([]);
  const [savingEdit, setSavingEdit] = useState(false);

  // Unified Confirm Modal (deletions + code regeneration)
  const [confirmAction, setConfirmAction] = useState<
    | TeacherDeleteTarget
    | { kind: 'regen_code'; id: number; label: string }
    | null
  >(null);
  const [confirmBusy, setConfirmBusy] = useState(false);

  // Per-student Structured AI Report Modal
  const [aiModalStudent, setAiModalStudent] = useState<{ studentId: number; nickname: string } | null>(null);
  const [aiReport, setAiReport] = useState<StructuredAiReport | null>(null);
  const [aiCached, setAiCached] = useState(false);
  const [aiLoading, setAiLoading] = useState(false);
  const [aiError, setAiError] = useState<string | null>(null);

  const isApprovedTeacher =
    dbUser.role === 'admin' || (dbUser.role === 'teacher' && dbUser.teacherApproved);

  const loadDashboard = useCallback(async () => {
    setLoading(true);
    try {
      const res = await apiFetch<TeacherDashboardData>('/api/teacher/dashboard');
      setData(res);
      if (res.classrooms.length > 0) {
        setQClassId((prev) => (prev === '' ? res.classrooms[0].id : prev));
        setQGrade((prev) => prev || res.classrooms[0].gradeId);
      }
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : 'خطا در بارگذاری پنل معلم.');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadDashboard();
  }, [loadDashboard]);

  useEffect(() => {
    setTeacherName(dbUser.displayName || '');
    setSchoolName(dbUser.schoolName || '');
  }, [dbUser.displayName, dbUser.schoolName]);

  const globalNotices = data?.globalAnnouncements || authGlobalAnnouncements || [];

  const handleApplyTeacher = async (e: React.FormEvent) => {
    e.preventDefault();
    setApplying(true);
    setErrorMsg(null);
    try {
      await apiFetch('/api/teacher/apply', {
        method: 'POST',
        body: JSON.stringify({
          displayName: teacherName,
          schoolName,
          teachingGrades: [1, 2, 3, 4, 5, 6],
          teachingSubjects: ['math', 'persian', 'science', 'social', 'quran_hedyeh'],
        }),
      });
      soundEngine.playCorrect();
      setStatusMsg('درخواست حساب معلم شما ثبت شد. پس از تأیید مدیر سامانه، تمام امکانات معلم فعال می‌شود.');
      onUserRefreshed();
      await loadDashboard();
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : 'ثبت درخواست ناموفق بود.');
    } finally {
      setApplying(false);
    }
  };

  // LOCKED UNAPPROVED TEACHER VIEW
  if (!isApprovedTeacher) {
    return (
      <div className="mx-auto max-w-2xl space-y-5">
        {globalNotices.length > 0 && (
          <div className="rounded-2xl border border-indigo-200 bg-indigo-50/75 p-4 space-y-2">
            <p className="text-xs font-extrabold text-indigo-900 flex items-center gap-1.5">
              <Megaphone className="h-4 w-4" />
              <span>اطلاعیه‌های سراسری مدیریت سامانه</span>
            </p>
            <div className="divide-y divide-indigo-100 rounded-xl border border-indigo-100 bg-white">
              {globalNotices.slice(0, 3).map((a) => (
                <div key={a.id} className="px-3.5 py-2.5 text-xs text-stone-800">
                  {a.title && <span className="font-extrabold text-indigo-900 ml-1.5">{a.title}:</span>}
                  <span>{a.message}</span>
                </div>
              ))}
            </div>
          </div>
        )}

        <div className="rounded-2xl border border-[#E5DAC5] bg-white p-7 space-y-6">
          <div className="flex items-start gap-3">
            <GraduationCap className="h-8 w-8 text-teal-700 shrink-0" />
            <div>
              <h2 className="text-2xl font-extrabold text-stone-900">پروفایل و وضعیت تأیید حساب معلم</h2>
              <p className="mt-1 text-sm text-stone-600">
                تا زمان تأیید حساب توسط مدیر کل، فقط مشاهده پروفایل و ویرایش مشخصات فعال است.
              </p>
            </div>
          </div>

          <div className="rounded-xl border border-amber-300 bg-amber-50 p-4 text-sm font-bold text-amber-950 flex items-start gap-2.5">
            <Lock className="h-5 w-5 text-amber-700 shrink-0 mt-0.5" />
            <div className="space-y-1">
              <p>در انتظار تأیید مدیر سامانه</p>
              <p className="text-xs font-medium text-amber-900 leading-relaxed">
                امکان ساخت کلاس، تعریف تکلیف، برگزاری آزمون و طراحی سؤال پس از تأیید حساب شما در «پنل مدیریت مرکزی» به‌صورت خودکار باز می‌شود.
              </p>
            </div>
          </div>

          <form onSubmit={handleApplyTeacher} className="space-y-4">
            <div>
              <label className="block text-xs font-bold text-stone-700 mb-1">نام و نام خانوادگی معلم</label>
              <input
                type="text"
                value={teacherName}
                onChange={(e) => setTeacherName(e.target.value)}
                className="w-full rounded-xl border border-stone-300 px-4 py-2.5 text-sm"
                required
              />
            </div>
            <div>
              <label className="block text-xs font-bold text-stone-700 mb-1">نام مدرسه (اختیاری)</label>
              <input
                type="text"
                value={schoolName}
                onChange={(e) => setSchoolName(e.target.value)}
                placeholder="مثلاً: دبستان دانش‌پژوهان"
                className="w-full rounded-xl border border-stone-300 px-4 py-2.5 text-sm"
              />
            </div>
            {statusMsg && <p className="text-sm font-bold text-emerald-800">{statusMsg}</p>}
            {errorMsg && <p className="text-sm font-bold text-rose-700">{errorMsg}</p>}
            <button
              type="submit"
              disabled={applying}
              className="rounded-xl bg-teal-700 hover:bg-teal-800 px-6 py-2.5 text-sm font-bold text-white cursor-pointer"
            >
              {applying ? 'در حال ثبت...' : 'بروزرسانی مشخصات و ارسال درخواست تأیید'}
            </button>
          </form>

          <div className="pt-4 border-t border-[#F1E8D8]">
            <ChangePasswordCard hasPassword={dbUser.hasPassword} onChanged={onUserRefreshed} />
          </div>
        </div>
      </div>
    );
  }

  // Computed summary metrics
  const activeClassCount = (data?.classrooms || []).filter((c) => c.isActive).length;
  const totalUniqueStudents = new Set((data?.enrollments || []).map((e) => e.studentId)).size;
  const pendingSubmissionsCount = (data?.submissions || []).filter((s) => s.status === 'submitted').length;
  const reviewQueueCount = (data?.questions || []).filter((q) => q.reviewStatus !== 'approved').length;
  const unreviewedMissionCount = (data?.questionResponses || []).filter(
    (r) =>
      !r.teacherReviewed &&
      (!r.isCorrect ||
        ['fill_blank', 'word_builder', 'spelling_fix'].includes(r.questionType || ''))
  ).length;
  const privateNotesCount = (data?.privateNotes || []).length;
  const mediaTotalCount = (data?.videos.length || 0) + (data?.announcements.length || 0);

  // Filtered & sorted student stats
  const filteredStudentStats = useMemo(() => {
    const raw = data?.classStudentStats || [];
    const term = studentSearch.trim().toLowerCase();
    const filtered = raw.filter((st) => {
      if (studentClassFilter !== 'all' && st.classroomId !== studentClassFilter) return false;
      if (term && !st.nickname.toLowerCase().includes(term)) return false;
      return true;
    });
    return [...filtered].sort((a, b) => {
      if (studentSort === 'correctRate') return b.correctRate - a.correctRate;
      if (studentSort === 'homeworks') return b.submittedHomeworksCount - a.submittedHomeworksCount;
      if (studentSort === 'streak') return (b.currentStreak || 0) - (a.currentStreak || 0);
      return b.xp - a.xp;
    });
  }, [data?.classStudentStats, studentClassFilter, studentSearch, studentSort]);

  // Filtered teacher question bank
  const filteredQuestions = useMemo(() => {
    const raw = data?.questions || [];
    const term = qSearch.trim().toLowerCase();
    return raw.filter((q) => {
      if (qStatusFilter !== 'all' && q.reviewStatus !== qStatusFilter) return false;
      if (qGradeFilter !== 'all' && q.gradeId !== qGradeFilter) return false;
      if (qBookFilter !== 'all' && q.bookId !== qBookFilter) return false;
      if (
        term &&
        !q.promptText.toLowerCase().includes(term) &&
        !q.topicId.toLowerCase().includes(term) &&
        !q.chapterId.toLowerCase().includes(term)
      ) {
        return false;
      }
      return true;
    });
  }, [data?.questions, qSearch, qStatusFilter, qGradeFilter, qBookFilter]);

  const handleSaveProfile = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!teacherName.trim()) return;
    setSavingProfile(true);
    try {
      await apiFetch('/api/teacher/profile', {
        method: 'PATCH',
        body: JSON.stringify({
          displayName: teacherName.trim(),
          schoolName: schoolName.trim(),
        }),
      });
      soundEngine.playCorrect();
      showToast('مشخصات پروفایل معلم با موفقیت ذخیره شد.', 'success');
      onUserRefreshed();
      await loadDashboard();
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'ذخیره پروفایل ناموفق بود.', 'error');
    } finally {
      setSavingProfile(false);
    }
  };

  const handleCreateClassroom = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!className.trim()) return;
    setCreatingClass(true);
    setErrorMsg(null);
    setStatusMsg(null);
    try {
      const res = await apiFetch<{ classroom: { name: string; joinCode: string } }>(
        '/api/teacher/classrooms',
        {
          method: 'POST',
          body: JSON.stringify({ name: className.trim(), gradeId: classGrade }),
        }
      );
      soundEngine.playVictory();
      setClassName('');
      setShowCreateClassModal(false);
      const msg = `کلاس «${res.classroom.name}» ساخته شد! کد عضویت دانش‌آموزان: ${res.classroom.joinCode}`;
      setStatusMsg(msg);
      showToast(msg, 'success');
      await loadDashboard();
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'ساخت کلاس ناموفق بود.';
      setErrorMsg(msg);
      showToast(msg, 'error');
    } finally {
      setCreatingClass(false);
    }
  };

  const openEditClassroom = (cls: TeacherClassroomRow) => {
    setEditingClassroom(cls);
    setEditClassName(cls.name);
    setEditClassGrade(cls.gradeId);
  };

  const handleSaveClassroomEdit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!editingClassroom || !editClassName.trim()) return;
    setSavingClassEdit(true);
    try {
      await apiFetch(`/api/teacher/classrooms/${editingClassroom.id}`, {
        method: 'PATCH',
        body: JSON.stringify({
          name: editClassName.trim(),
          gradeId: editClassGrade,
        }),
      });
      soundEngine.playCorrect();
      setEditingClassroom(null);
      showToast('مشخصات کلاس بروزرسانی شد.', 'success');
      await loadDashboard();
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'ویرایش کلاس ناموفق بود.', 'error');
    } finally {
      setSavingClassEdit(false);
    }
  };

  const handleCopyJoinCode = async (joinCode: string) => {
    try {
      await navigator.clipboard.writeText(joinCode);
      soundEngine.playClick();
      showToast('کد کلاس کپی شد!', 'success');
    } catch {
      showToast(`کد عضویت کلاس: ${joinCode}`, 'info');
    }
  };

  const handleOpenStudentAiReport = async (
    student: { studentId: number; nickname: string },
    forceRefresh = false
  ) => {
    setAiModalStudent(student);
    setAiLoading(true);
    setAiError(null);
    if (!forceRefresh) {
      setAiReport(null);
    }
    try {
      const res = await apiFetch<{
        report: StructuredAiReport;
        cached: boolean;
      }>(`/api/students/${student.studentId}/ai-report`, {
        method: 'POST',
        body: JSON.stringify({ forceRefresh }),
      });
      setAiReport(res.report);
      setAiCached(res.cached);
      soundEngine.playCorrect();
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'دریافت تحلیل هوشمند پیشرفت ناموفق بود.';
      setAiError(msg);
      showToast(msg, 'error');
    } finally {
      setAiLoading(false);
    }
  };

  const handleToggleClassroomStatus = async (id: number, nextActive: boolean) => {
    setErrorMsg(null);
    setStatusMsg(null);
    try {
      await apiFetch(`/api/teacher/classrooms/${id}/status`, {
        method: 'PATCH',
        body: JSON.stringify({ isActive: nextActive }),
      });
      soundEngine.playClick();
      const msg = nextActive
        ? 'کلاس فعال شد و دانش‌آموزان می‌توانند با کد عضویت وارد شوند.'
        : 'کلاس بسته شد؛ عضویت دانش‌آموز جدید متوقف گردید و در پنل دانش‌آموز/والدین «بسته‌شده» نمایش داده می‌شود.';
      setStatusMsg(msg);
      showToast(nextActive ? 'کلاس فعال شد.' : 'کلاس بسته شد.', 'info');
      loadDashboard();
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'تغییر وضعیت کلاس ناموفق بود.';
      setErrorMsg(msg);
      showToast(msg, 'error');
    }
  };

  const handleSendShowcaseToClass = async (cls: TeacherClassroomRow) => {
    setSendingShowcaseClassId(cls.id);
    setErrorMsg(null);
    setStatusMsg(null);
    try {
      const res = await apiFetch<{
        classroomName: string;
        added: {
          missions: number;
          videos: number;
          exams: number;
          homeworks: number;
          announcements: number;
          total: number;
        };
      }>(`/api/teacher/classrooms/${cls.id}/send-showcase`, {
        method: 'POST',
      });
      if (res.added.total > 0) {
        soundEngine.playVictory();
        const msg = `بسته آماده (${formatPersianDigits(res.added.missions)} بازی/سؤال، ${formatPersianDigits(res.added.videos)} فیلم، ${formatPersianDigits(res.added.exams)} آزمون، ${formatPersianDigits(res.added.homeworks)} تکلیف و ${formatPersianDigits(res.added.announcements)} اطلاعیه) با نام شما به کلاس «${res.classroomName}» ارسال شد!`;
        setStatusMsg(msg);
        showToast(msg, 'success');
      } else {
        soundEngine.playClick();
        const msg = `تمام موارد بسته آماده قبلاً به کلاس «${res.classroomName}» ارسال شده‌اند.`;
        setStatusMsg(msg);
        showToast(msg, 'info');
      }
      await loadDashboard();
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'ارسال بسته آماده به کلاس ناموفق بود.';
      setErrorMsg(msg);
      showToast(msg, 'error');
    } finally {
      setSendingShowcaseClassId(null);
    }
  };

  const handleAiGenerateQuestion = async (e: React.FormEvent) => {
    e.preventDefault();
    setAiGenerating(true);
    setErrorMsg(null);
    setStatusMsg(null);
    try {
      const targetClassId = qClassId ? Number(qClassId) : null;
      await apiFetch('/api/ai/generate-question', {
        method: 'POST',
        body: JSON.stringify({
          classroomId: targetClassId,
          gradeId: qGrade,
          bookId: qBook,
          chapterId: qChapter,
          topicId: qTopic,
          difficulty: qDifficulty,
          questionType: qType,
        }),
      });
      soundEngine.playCorrect();
      const msg = targetClassId
        ? 'سؤال هوشمند تولید شد و بلافاصله برای دانش‌آموزان کلاس منتشر گردید!'
        : 'سؤال پیشنهادی هوش مصنوعی تولید شد و با وضعیت «در صف بررسی مدیر» ثبت گردید.';
      setStatusMsg(msg);
      showToast(
        targetClassId ? 'سؤال هوشمند در کلاس منتشر شد.' : 'پیش‌نویس سؤال هوشمند با موفقیت ثبت شد.',
        'success'
      );
      setQuestionSubMode('bank');
      await loadDashboard();
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'تولید سؤال هوشمند با خطا مواجه شد.';
      setErrorMsg(msg);
      showToast(msg, 'error');
    } finally {
      setAiGenerating(false);
    }
  };

  const openEditQuestion = (q: TeacherQuestionRow) => {
    setEditingQuestion(q);
    setEditQClassId(q.classroomId ?? '');
    setEditQGrade(q.gradeId);
    setEditQBook(q.bookId);
    setEditQDifficulty(q.difficulty || 'medium');
    setEditPrompt(q.promptText);
    setEditAnswer(q.correctAnswer);
    setEditTopic(q.topicId);
    setEditChapter(q.chapterId);
    setEditHint(q.hintText || '');
    setEditExplanation(q.explanation || '');

    const rawOpts = Array.isArray(q.payload?.options)
      ? (q.payload?.options as string[])
      : Array.isArray(q.payload?.choices)
        ? (q.payload?.choices as string[])
        : [];
    setEditOptions(rawOpts.map(String));
  };

  const handleSaveEditedQuestion = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!editingQuestion || !editPrompt.trim() || !editAnswer.trim()) return;
    setSavingEdit(true);
    setErrorMsg(null);
    try {
      const nextPayload = { ...(editingQuestion.payload || {}) };
      const cleanedOpts = editOptions.map((o) => o.trim()).filter(Boolean);
      if (cleanedOpts.length >= 2) {
        if (editingQuestion.questionType === 'fill_blank') {
          nextPayload.choices = cleanedOpts;
        } else {
          nextPayload.options = cleanedOpts;
        }
      }

      const targetClassId = editQClassId ? Number(editQClassId) : null;
      await apiFetch(`/api/teacher/questions/${editingQuestion.id}`, {
        method: 'PATCH',
        body: JSON.stringify({
          classroomId: targetClassId,
          gradeId: editQGrade,
          bookId: editQBook,
          difficulty: editQDifficulty,
          promptText: editPrompt.trim(),
          correctAnswer: editAnswer.trim(),
          topicId: editTopic.trim(),
          chapterId: editChapter.trim(),
          hintText: editHint.trim(),
          explanation: editExplanation.trim(),
          payload: cleanedOpts.length >= 2 ? nextPayload : undefined,
        }),
      });
      soundEngine.playCorrect();
      setEditingQuestion(null);
      const msg = targetClassId
        ? 'سؤال ویرایش و در کلاس به‌روزرسانی شد.'
        : 'سؤال ویرایش شد و دوباره برای بررسی و تأیید مدیر کل ارسال گردید.';
      setStatusMsg(msg);
      showToast(msg, 'success');
      loadDashboard();
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'ویرایش سؤال ناموفق بود.';
      setErrorMsg(msg);
      showToast(msg, 'error');
    } finally {
      setSavingEdit(false);
    }
  };

  const handleExecuteConfirm = async () => {
    if (!confirmAction) return;
    setConfirmBusy(true);
    setErrorMsg(null);
    try {
      if (confirmAction.kind === 'question') {
        await apiFetch(`/api/teacher/questions/${confirmAction.id}`, { method: 'DELETE' });
        showToast('سؤال از بانک سؤالات شما حذف شد.', 'info');
      } else if (confirmAction.kind === 'video') {
        await apiFetch(`/api/teacher/videos/${confirmAction.id}`, { method: 'DELETE' });
        showToast('فیلم آموزشی حذف شد.', 'info');
      } else if (confirmAction.kind === 'homework') {
        await apiFetch(`/api/teacher/homeworks/${confirmAction.id}`, { method: 'DELETE' });
        showToast('تکلیف با موفقیت حذف شد.', 'info');
      } else if (confirmAction.kind === 'exam') {
        await apiFetch(`/api/teacher/exams/${confirmAction.id}`, { method: 'DELETE' });
        showToast('آزمون حذف شد.', 'info');
      } else if (confirmAction.kind === 'announcement') {
        await apiFetch(`/api/teacher/announcements/${confirmAction.id}`, { method: 'DELETE' });
        showToast('اطلاعیه کلاسی حذف شد.', 'info');
      } else if (confirmAction.kind === 'member') {
        await apiFetch(
          `/api/teacher/classrooms/${confirmAction.classroomId}/members/${confirmAction.studentId}`,
          { method: 'DELETE' }
        );
        showToast('دانش‌آموز از کلاس خارج شد.', 'info');
      } else if (confirmAction.kind === 'regen_code') {
        const res = await apiFetch<{ classroom: TeacherClassroomRow }>(
          `/api/teacher/classrooms/${confirmAction.id}`,
          {
            method: 'PATCH',
            body: JSON.stringify({ regenerateJoinCode: true }),
          }
        );
        showToast(`کد عضویت جدید کلاس: ${res.classroom.joinCode}`, 'success');
      }
      soundEngine.playClick();
      setConfirmAction(null);
      await loadDashboard();
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'انجام عملیات با خطا مواجه شد.';
      setErrorMsg(msg);
      showToast(msg, 'error');
    } finally {
      setConfirmBusy(false);
    }
  };

  const exportCsvReport = () => {
    if (!data) return;
    const stats = filteredStudentStats.length > 0 ? filteredStudentStats : data.classStudentStats || [];
    const headers = [
      'نام دانش‌آموز',
      'پایه',
      'استریک (روز)',
      'مأموریت حل‌شده',
      'درصد دقت',
      'تکالیف تحویلی',
      'میانگین آزمون (٪)',
      'امتیاز XP',
      'سکه',
    ];
    const rows =
      stats.length > 0
        ? stats.map((s) => [
            s.nickname,
            String(s.gradeId),
            String(s.currentStreak || 1),
            String(s.solvedMissionsCount),
            String(s.correctRate),
            `${s.submittedHomeworksCount}/${s.totalClassHomeworks}`,
            s.avgExamScorePct !== null ? String(s.avgExamScorePct) : '—',
            String(s.xp),
            String(s.coins),
          ])
        : data.enrollments.map((e) => [
            e.nickname,
            String(e.gradeId),
            String(e.currentStreak || 1),
            '0',
            '0',
            '0',
            '—',
            String(e.xp),
            String(e.coins),
          ]);
    const csv = '\uFEFF' + [headers, ...rows].map((r) => r.join(',')).join('\n');
    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = 'classroom-report.csv';
    a.click();
    URL.revokeObjectURL(url);
    showToast('فایل گزارش CSV کلاس آماده و دانلود شد.', 'success');
  };

  const getConfirmTitle = () => {
    if (!confirmAction) return '';
    switch (confirmAction.kind) {
      case 'question':
        return 'تأیید حذف سؤال';
      case 'video':
        return 'تأیید حذف فیلم آموزشی';
      case 'homework':
        return 'تأیید حذف تکلیف';
      case 'exam':
        return 'تأیید حذف آزمون';
      case 'announcement':
        return 'تأیید حذف اطلاعیه کلاسی';
      case 'member':
        return 'تأیید خروج دانش‌آموز از کلاس';
      case 'regen_code':
        return 'تأیید ساخت کد عضویت جدید';
    }
  };

  const getConfirmBody = () => {
    if (!confirmAction) return '';
    if (confirmAction.kind === 'regen_code') {
      return `با صدور کد عضویت جدید برای «${confirmAction.label}»، کد قبلی برای دانش‌آموزان جدید غیرفعال می‌شود. آیا ادامه می‌دهید؟`;
    }
    if (confirmAction.kind === 'member') {
      return `آیا مطمئن هستید که می‌خواهید دانش‌آموز «${confirmAction.label}» را از این کلاس خارج کنید؟ دانش‌آموز و والدین اعلان دریافت می‌کنند.`;
    }
    return `آیا مطمئن هستید که می‌خواهید «${confirmAction.label}» را حذف کنید؟ این عملیات قابل بازگشت نیست.`;
  };

  const navGroups: Array<{
    groupLabel: string;
    items: Array<{
      id: TeacherTab;
      label: string;
      count?: number;
      urgent?: boolean;
      Icon: React.ComponentType<{ className?: string }>;
    }>;
  }> = [
    {
      groupLabel: 'کلاس و دانش‌آموز',
      items: [
        { id: 'classes', label: 'نمای کلی و کلاس‌ها', count: data?.classrooms.length || 0, Icon: LayoutDashboard },
        { id: 'students', label: 'پایش دانش‌آموزان', count: totalUniqueStudents, Icon: Users },
        { id: 'private_notes', label: 'یادداشت‌های خصوصی', count: privateNotesCount, Icon: Lock },
      ],
    },
    {
      groupLabel: 'آموزش و ارزیابی',
      items: [
        { id: 'questions', label: 'سؤالات و بازی‌ها', count: data?.questions.length || 0, Icon: HelpCircle },
        {
          id: 'homework',
          label: 'تکالیف و تصحیح',
          count: pendingSubmissionsCount,
          urgent: pendingSubmissionsCount > 0,
          Icon: BookOpenCheck,
        },
        { id: 'exams', label: 'آزمون‌ساز', count: data?.exams.length || 0, Icon: FileSpreadsheet },
        { id: 'arcade_builder', label: 'طراحی بازی‌ها', count: data?.arcadePacks?.length || 0, Icon: Gamepad2 },
        { id: 'media', label: 'فیلم و اطلاعیه‌ها', count: mediaTotalCount, Icon: Video },
      ],
    },
    {
      groupLabel: 'بازبینی و تنظیمات',
      items: [
        {
          id: 'mission_review',
          label: 'بازبینی پاسخ‌ها',
          count: unreviewedMissionCount,
          urgent: unreviewedMissionCount > 0,
          Icon: ClipboardCheck,
        },
        { id: 'account', label: 'حساب و امنیت', Icon: Settings },
      ],
    },
  ];

  const allNavItems = navGroups.flatMap((g) => g.items);

  const tabHeaderMeta: Record<TeacherTab, { title: string; subtitle: string }> = {
    classes: {
      title: 'نمای کلی و مدیریت کلاس‌ها',
      subtitle: 'کدهای عضویت، بسته آماده دروس و کارهای فوری امروز خود را در یک نگاه ببینید.',
    },
    students: {
      title: 'پایش پیشرفت دانش‌آموزان',
      subtitle: 'جستجو، مقایسه نمرات آزمون و دقت مأموریت‌ها، تحلیل هوشمند و ثبت یادداشت خصوصی.',
    },
    private_notes: {
      title: 'یادداشت‌های محرمانه معلم',
      subtitle: 'ثبت مشاهدات، نقاط قوت و ضعف هر دانش‌آموز (غیرقابل مشاهده برای دانش‌آموز و والدین).',
    },
    questions: {
      title: 'بانک سؤال و بازی‌های آموزشی',
      subtitle: 'سؤال‌های طراحی‌شده را مدیریت کنید یا به‌صورت دستی و هوشمند مأموریت جدید بسازید.',
    },
    homework: {
      title: 'تکالیف، کارنامه و تصحیح',
      subtitle: 'تکلیف جدید بسازید، با هوش مصنوعی از عکس برگه‌سؤال تکلیف استخراج کنید و نمره دهید.',
    },
    exams: {
      title: 'آزمون‌ساز اختصاصی کلاس',
      subtitle: 'طراحی آزمون‌های زمان‌دار با انتخاب مستقیم سؤال از بانک برنامه درسی یا تألیف دستی.',
    },
    arcade_builder: {
      title: 'طراحی محتوای بازی‌های آموزشی',
      subtitle: 'متن گوی‌ها، واژه‌های روی تسمه، دروازه‌های موشک، کارت‌های حافظه و وزنه‌های ترازو را خودتان بسازید.',
    },
    media: {
      title: 'فیلم‌های آموزشی و اطلاعیه‌ها',
      subtitle: 'انتشار ویدیوی درسی با پرسش سنجش پس از تماشا و ارسال برنامه تقویمی برای کلاس.',
    },
    mission_review: {
      title: 'بازبینی پاسخ‌های تشریحی و خطاها',
      subtitle: 'بررسی پاسخ‌های ثبت‌شده دانش‌آموزان در بازی‌ها و ثبت بازخورد متنی یا صوتی.',
    },
    account: {
      title: 'مشخصات معلم و امنیت حساب',
      subtitle: 'ویرایش نام، مدرسه و تنظیم رمز عبور ورود مستقیم به پنل.',
    },
  };

  const activeHeader = tabHeaderMeta[tab];

  const switchTab = (nextTab: TeacherTab) => {
    soundEngine.playClick();
    setTab(nextTab);
  };

  const quickActionItems = !loading && data
    ? [
        ...(data.classrooms.length === 0
          ? [
              {
                id: 'no_class',
                text: 'هنوز کلاسی نساخته‌اید. اولین کلاس خود را ایجاد کنید تا کد عضویت دریافت کنید.',
                actionLabel: 'ساخت اولین کلاس',
                onClick: () => setShowCreateClassModal(true),
              },
            ]
          : []),
        ...(pendingSubmissionsCount > 0
          ? [
              {
                id: 'pending_hw',
                text: `${formatPersianDigits(pendingSubmissionsCount)} تکلیف ارسالی منتظر تصحیح و نمره معلم است.`,
                actionLabel: 'رفتن به تصحیح تکالیف',
                onClick: () => switchTab('homework'),
              },
            ]
          : []),
        ...(unreviewedMissionCount > 0
          ? [
              {
                id: 'unreviewed_mission',
                text: `${formatPersianDigits(unreviewedMissionCount)} پاسخ تشریحی یا خطای دانش‌آموزان در بازی‌ها منتظر بازبینی شماست.`,
                actionLabel: 'بازبینی پاسخ‌ها',
                onClick: () => switchTab('mission_review'),
              },
            ]
          : []),
        ...(reviewQueueCount > 0
          ? [
              {
                id: 'review_q',
                text: `${formatPersianDigits(reviewQueueCount)} سؤال عمومی در صف بررسی یا نیازمند اصلاح قرار دارد.`,
                actionLabel: 'مشاهده در بانک سؤال',
                onClick: () => {
                  setQuestionSubMode('bank');
                  switchTab('questions');
                },
              },
            ]
          : []),
      ]
    : [];

  return (
    <div className="space-y-4">
      {/* Slim Collapsible Global Admin Notice Strip */}
      {globalNotices.length > 0 && (
        <div className="rounded-xl border border-indigo-200 bg-indigo-50/75 px-4 py-2.5">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="flex items-center gap-2 text-xs font-extrabold text-indigo-950 min-w-0">
              <Megaphone className="h-4 w-4 text-indigo-700 shrink-0" />
              <span className="truncate">
                اطلاعیه مدیریت ({formatPersianDigits(globalNotices.length)}):{' '}
                <span className="font-semibold text-indigo-900">
                  {globalNotices[0].title || globalNotices[0].message}
                </span>
              </span>
            </div>
            <button
              type="button"
              onClick={() => setShowGlobalNotices((v) => !v)}
              className="inline-flex items-center gap-1 text-xs font-bold text-indigo-800 hover:underline cursor-pointer whitespace-nowrap shrink-0"
            >
              <span>{showGlobalNotices ? 'بستن' : 'مشاهده همه'}</span>
              {showGlobalNotices ? (
                <ChevronUp className="h-3.5 w-3.5" />
              ) : (
                <ChevronDown className="h-3.5 w-3.5" />
              )}
            </button>
          </div>
          {showGlobalNotices && (
            <div className="mt-2.5 pt-2.5 border-t border-indigo-200/70 grid grid-cols-1 md:grid-cols-2 gap-2">
              {globalNotices.slice(0, 4).map((a) => (
                <div key={a.id} className="rounded-lg border border-indigo-100 bg-white px-3 py-2 text-xs">
                  <div className="flex items-center justify-between gap-2 font-bold text-indigo-900">
                    <span>{a.title || `پیام از ${a.senderName}`}</span>
                    {a.scheduledDate && <span className="text-stone-500 tabular-nums">{a.scheduledDate}</span>}
                  </div>
                  <p className="mt-1 text-stone-700 leading-relaxed">{a.message}</p>
                </div>
              ))}
            </div>
          )}
        </div>
      )}

      {/* Mobile Compact Navigation Strip */}
      <nav
        aria-label="بخش‌های پنل معلم"
        className="lg:hidden flex items-center gap-1.5 overflow-x-auto rounded-2xl border border-[#E5DAC5] bg-white p-1.5"
      >
        {allNavItems.map(({ id, label, count, urgent, Icon }) => {
          const isActive = tab === id;
          return (
            <button
              key={id}
              type="button"
              onClick={() => switchTab(id)}
              className={`inline-flex items-center gap-1.5 rounded-xl px-3 py-2 text-xs font-bold transition-colors cursor-pointer whitespace-nowrap shrink-0 ${
                isActive
                  ? 'bg-teal-700 text-white'
                  : 'text-stone-700 hover:bg-[#FBF7EF]'
              }`}
            >
              <Icon className="h-3.5 w-3.5 shrink-0" />
              <span>{label}</span>
              {typeof count === 'number' && count > 0 && (
                <span
                  className={`tabular-nums text-[11px] font-extrabold ${
                    isActive
                      ? 'text-teal-100'
                      : urgent
                        ? 'text-amber-700'
                        : 'text-stone-500'
                  }`}
                >
                  ({formatPersianDigits(count)})
                </span>
              )}
            </button>
          );
        })}
      </nav>

      {/* Main 2-Zone SaaS Workspace: Sticky RTL Sidebar + Focused Content Area */}
      <div className="lg:flex lg:items-start lg:gap-6">
        {/* Desktop RTL Sidebar */}
        <aside className="hidden lg:block w-64 shrink-0 sticky top-20 rounded-2xl border border-[#E5DAC5] bg-white p-4 space-y-5">
          {/* Teacher Identity */}
          <div className="pb-4 border-b border-[#EFE6D5] space-y-1">
            <div className="flex items-center gap-2">
              <GraduationCap className="h-5 w-5 text-teal-700 shrink-0" />
              <p className="text-sm font-extrabold text-stone-900 truncate">
                {dbUser.displayName || 'معلم محترم'}
              </p>
            </div>
            <p className="text-xs text-stone-500 truncate">
              {dbUser.schoolName || 'پنل آموزشی معلمان'} · تأییدشده
            </p>
          </div>

          {/* Grouped Navigation */}
          <nav aria-label="منوی اصلی پنل معلم" className="space-y-4">
            {navGroups.map((group) => (
              <div key={group.groupLabel} className="space-y-1">
                <p className="px-2.5 text-[11px] font-bold text-stone-400">
                  {group.groupLabel}
                </p>
                <div className="space-y-0.5">
                  {group.items.map(({ id, label, count, urgent, Icon }) => {
                    const isActive = tab === id;
                    return (
                      <button
                        key={id}
                        type="button"
                        onClick={() => switchTab(id)}
                        className={`w-full flex items-center justify-between gap-2 rounded-xl px-3 py-2.5 text-xs font-bold transition-colors cursor-pointer whitespace-nowrap ${
                          isActive
                            ? 'bg-teal-700 text-white'
                            : 'text-stone-700 hover:bg-[#FBF7EF] hover:text-stone-950'
                        }`}
                      >
                        <span className="inline-flex items-center gap-2 min-w-0">
                          <Icon className="h-4 w-4 shrink-0" />
                          <span className="truncate">{label}</span>
                        </span>
                        {typeof count === 'number' && count > 0 && (
                          <span
                            className={`text-[11px] font-extrabold tabular-nums shrink-0 ${
                              isActive
                                ? 'text-teal-100'
                                : urgent
                                  ? 'text-amber-700'
                                  : 'text-stone-400'
                            }`}
                          >
                            {formatPersianDigits(count)}
                          </span>
                        )}
                      </button>
                    );
                  })}
                </div>
              </div>
            ))}
          </nav>
        </aside>

        {/* Main Workspace Content */}
        <section className="flex-1 min-w-0 space-y-5">
          {/* Contextual Workspace Top Bar */}
          <div className="flex flex-wrap items-center justify-between gap-4 pb-3 border-b border-[#E5DAC5]">
            <div className="min-w-0 space-y-0.5">
              <h2 className="text-xl sm:text-2xl font-extrabold text-stone-900">
                {activeHeader.title}
              </h2>
              <p className="text-xs sm:text-sm text-stone-600">{activeHeader.subtitle}</p>
            </div>

            {/* Single Contextual Primary Action per Workspace */}
            <div className="flex items-center gap-2 shrink-0">
              {tab === 'classes' && (
                <button
                  type="button"
                  onClick={() => {
                    soundEngine.playClick();
                    setShowCreateClassModal(true);
                  }}
                  className="inline-flex items-center gap-1.5 rounded-xl bg-teal-700 hover:bg-teal-800 px-4 py-2.5 text-xs sm:text-sm font-bold text-white cursor-pointer whitespace-nowrap shrink-0"
                >
                  <Plus className="h-4 w-4" />
                  <span>ساخت کلاس جدید</span>
                </button>
              )}
              {tab === 'students' && (
                <button
                  type="button"
                  onClick={exportCsvReport}
                  className="inline-flex items-center gap-1.5 rounded-xl border border-stone-300 bg-white hover:bg-stone-50 px-4 py-2 text-xs sm:text-sm font-bold text-stone-800 cursor-pointer whitespace-nowrap shrink-0"
                >
                  <Download className="h-4 w-4 text-teal-700" />
                  <span>خروجی Excel / CSV</span>
                </button>
              )}
              {tab === 'questions' && questionSubMode === 'bank' && (
                <button
                  type="button"
                  onClick={() => {
                    soundEngine.playClick();
                    setQuestionSubMode('manual');
                  }}
                  className="inline-flex items-center gap-1.5 rounded-xl bg-teal-700 hover:bg-teal-800 px-4 py-2.5 text-xs sm:text-sm font-bold text-white cursor-pointer whitespace-nowrap shrink-0"
                >
                  <Plus className="h-4 w-4" />
                  <span>طراحی سؤال جدید</span>
                </button>
              )}
            </div>
          </div>

          {statusMsg && (
            <div className="rounded-xl border border-emerald-300 bg-emerald-50 px-4 py-3 text-sm font-bold text-emerald-950 flex items-center justify-between gap-2">
              <span>{statusMsg}</span>
              <button
                type="button"
                onClick={() => setStatusMsg(null)}
                className="text-emerald-800 hover:text-emerald-950 cursor-pointer"
                aria-label="بستن پیام"
              >
                <X className="h-4 w-4" />
              </button>
            </div>
          )}
          {errorMsg && (
            <div className="rounded-xl border border-rose-300 bg-rose-50 px-4 py-3 text-sm font-bold text-rose-900 flex items-center justify-between gap-2">
              <span>{errorMsg}</span>
              <button
                type="button"
                onClick={() => setErrorMsg(null)}
                className="text-rose-800 hover:text-rose-950 cursor-pointer"
                aria-label="بستن خطا"
              >
                <X className="h-4 w-4" />
              </button>
            </div>
          )}

          {loading ? (
            <SkeletonLoader variant="panel" />
          ) : (
            <AnimatePresence mode="wait">
              <motion.div
                key={tab}
                initial={{ opacity: 0, y: 6 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -4 }}
                transition={{ duration: 0.16 }}
              >
                {/* 1. OVERVIEW & CLASSROOMS */}
                {tab === 'classes' && (
                  <div className="space-y-6">
                    {/* Single Flat 4-Metric Summary Strip */}
                    {data && (
                      <div className="grid grid-cols-2 lg:grid-cols-4 rounded-2xl border border-[#E5DAC5] bg-white divide-y lg:divide-y-0 lg:divide-x lg:divide-x-reverse divide-[#EFE6D5] overflow-hidden">
                        <button
                          type="button"
                          onClick={() => setShowCreateClassModal(true)}
                          className="p-4 text-right hover:bg-[#FBF7EF]/70 transition-colors cursor-pointer"
                        >
                          <p className="text-xs font-semibold text-stone-500">کلاس‌های فعال</p>
                          <p className="mt-1 text-xl sm:text-2xl font-extrabold text-teal-800 tabular-nums">
                            {formatPersianDigits(activeClassCount)} از {formatPersianDigits(data.classrooms.length)}
                          </p>
                        </button>

                        <button
                          type="button"
                          onClick={() => switchTab('students')}
                          className="p-4 text-right hover:bg-[#FBF7EF]/70 transition-colors cursor-pointer"
                        >
                          <p className="text-xs font-semibold text-stone-500">دانش‌آموزان عضو</p>
                          <p className="mt-1 text-xl sm:text-2xl font-extrabold text-stone-900 tabular-nums">
                            {formatPersianDigits(totalUniqueStudents)} نفر
                          </p>
                        </button>

                        <button
                          type="button"
                          onClick={() => switchTab('homework')}
                          className="p-4 text-right hover:bg-[#FBF7EF]/70 transition-colors cursor-pointer"
                        >
                          <p className="text-xs font-semibold text-stone-500">تکالیف منتظر نمره</p>
                          <p
                            className={`mt-1 text-xl sm:text-2xl font-extrabold tabular-nums ${
                              pendingSubmissionsCount > 0 ? 'text-amber-700' : 'text-emerald-700'
                            }`}
                          >
                            {formatPersianDigits(pendingSubmissionsCount)} مورد
                          </p>
                        </button>

                        <button
                          type="button"
                          onClick={() => switchTab('mission_review')}
                          className="p-4 text-right hover:bg-[#FBF7EF]/70 transition-colors cursor-pointer"
                        >
                          <p className="text-xs font-semibold text-stone-500">پاسخ‌های نیازمند بازبینی</p>
                          <p
                            className={`mt-1 text-xl sm:text-2xl font-extrabold tabular-nums ${
                              unreviewedMissionCount > 0 ? 'text-amber-700' : 'text-emerald-700'
                            }`}
                          >
                            {formatPersianDigits(unreviewedMissionCount)} پاسخ
                          </p>
                        </button>
                      </div>
                    )}

                    {/* Actionable Task Checklist */}
                    {quickActionItems.length > 0 && (
                      <div className="rounded-2xl border border-[#E5DAC5] bg-white p-5 space-y-3">
                        <h3 className="text-sm font-extrabold text-stone-900">
                          کارهای فوری پیشنهادی
                        </h3>
                        <div className="divide-y divide-[#F1E8D8]">
                          {quickActionItems.map((item) => (
                            <div
                              key={item.id}
                              className="py-2.5 first:pt-0 last:pb-0 flex flex-wrap items-center justify-between gap-3"
                            >
                              <span className="text-xs sm:text-sm text-stone-700">{item.text}</span>
                              <button
                                type="button"
                                onClick={item.onClick}
                                className="inline-flex items-center gap-1 text-xs font-extrabold text-teal-700 hover:text-teal-900 cursor-pointer whitespace-nowrap shrink-0"
                              >
                                <span>{item.actionLabel}</span>
                                <ArrowLeft className="h-3.5 w-3.5" />
                              </button>
                            </div>
                          ))}
                        </div>
                      </div>
                    )}

                    {/* My Classrooms List */}
                    <div className="rounded-2xl border border-[#E5DAC5] bg-white p-6 space-y-4">
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <h3 className="text-base font-extrabold text-stone-900">
                          کلاس‌های من ({formatPersianDigits(data?.classrooms.length || 0)})
                        </h3>
                        <span className="text-xs text-stone-500">
                          کد عضویت هر کلاس را برای ورود دانش‌آموزان یا والدین به آن‌ها بدهید
                        </span>
                      </div>

                      {(data?.classrooms || []).length === 0 ? (
                        <div className="py-10 text-center space-y-3">
                          <p className="text-sm font-bold text-stone-800">
                            هنوز کلاسی ایجاد نکرده‌اید
                          </p>
                          <p className="text-xs text-stone-500">
                            با ساخت کلاس، یک کد عضویت اختصاصی دریافت می‌کنید و می‌توانید درس، فیلم، تکلیف و آزمون بفرستید.
                          </p>
                          <button
                            type="button"
                            onClick={() => setShowCreateClassModal(true)}
                            className="inline-flex items-center gap-1.5 rounded-xl bg-teal-700 hover:bg-teal-800 px-5 py-2.5 text-xs font-bold text-white cursor-pointer"
                          >
                            <Plus className="h-4 w-4" />
                            <span>ساخت اولین کلاس</span>
                          </button>
                        </div>
                      ) : (
                        <div className="divide-y divide-[#F1E8D8]">
                          {data!.classrooms.map((cls) => {
                            const members = data!.enrollments.filter((e) => e.classroomId === cls.id);
                            const isExpanded = Boolean(expandedClassMembers[cls.id]);
                            return (
                              <div key={cls.id} className="py-4 first:pt-0 last:pb-0 space-y-3">
                                <div className="flex flex-wrap items-center justify-between gap-3">
                                  <div className="space-y-1 min-w-0">
                                    <div className="flex flex-wrap items-center gap-2">
                                      <h4 className="text-base font-extrabold text-stone-900">
                                        {cls.name}
                                      </h4>
                                      <span className="text-xs text-stone-500">
                                        پایه {formatPersianDigits(cls.gradeId)}
                                      </span>
                                      <span aria-hidden="true" className="text-stone-300">
                                        ·
                                      </span>
                                      <span
                                        className={`text-xs font-extrabold ${
                                          cls.isActive ? 'text-emerald-700' : 'text-rose-700'
                                        }`}
                                      >
                                        {cls.isActive ? 'فعال' : 'بسته‌شده'}
                                      </span>
                                    </div>
                                    <p className="text-xs text-stone-500 tabular-nums">
                                      {formatPersianDigits(members.length)} دانش‌آموز عضو
                                      {members.length > 0 &&
                                        ` · ${members.slice(0, 4).map((m) => m.nickname).join('، ')}${
                                          members.length > 4 ? ' ...' : ''
                                        }`}
                                    </p>
                                  </div>

                                  <div className="flex flex-wrap items-center gap-1.5">
                                    <span className="rounded-lg bg-stone-900 px-3 py-1.5 text-xs font-mono font-bold text-amber-300 tabular-nums">
                                      {cls.joinCode}
                                    </span>
                                    <button
                                      type="button"
                                      onClick={() => handleCopyJoinCode(cls.joinCode)}
                                      className="inline-flex items-center gap-1 rounded-lg border border-stone-300 bg-white hover:bg-stone-50 px-2.5 py-1.5 text-xs font-bold text-stone-800 cursor-pointer whitespace-nowrap shrink-0"
                                    >
                                      <Copy className="h-3.5 w-3.5 text-teal-700" />
                                      <span>کپی کد</span>
                                    </button>
                                    <button
                                      type="button"
                                      onClick={() =>
                                        setConfirmAction({
                                          kind: 'regen_code',
                                          id: cls.id,
                                          label: cls.name,
                                        })
                                      }
                                      title="ساخت کد عضویت جدید"
                                      className="inline-flex items-center gap-1 rounded-lg border border-stone-300 bg-white hover:bg-stone-50 px-2.5 py-1.5 text-xs font-bold text-stone-700 cursor-pointer whitespace-nowrap shrink-0"
                                    >
                                      <KeyRound className="h-3.5 w-3.5 text-amber-700" />
                                      <span>کد جدید</span>
                                    </button>
                                    <button
                                      type="button"
                                      onClick={() => openEditClassroom(cls)}
                                      className="inline-flex items-center gap-1 rounded-lg border border-stone-300 bg-white hover:bg-stone-50 px-2.5 py-1.5 text-xs font-bold text-stone-800 cursor-pointer whitespace-nowrap shrink-0"
                                    >
                                      <Pencil className="h-3.5 w-3.5" />
                                      <span>ویرایش</span>
                                    </button>
                                    <button
                                      type="button"
                                      onClick={() => handleToggleClassroomStatus(cls.id, !cls.isActive)}
                                      className={`inline-flex items-center gap-1 rounded-lg px-2.5 py-1.5 text-xs font-bold cursor-pointer whitespace-nowrap shrink-0 ${
                                        cls.isActive
                                          ? 'border border-rose-300 bg-white text-rose-700 hover:bg-rose-50'
                                          : 'bg-emerald-700 text-white hover:bg-emerald-800'
                                      }`}
                                    >
                                      <Power className="h-3.5 w-3.5" />
                                      <span>{cls.isActive ? 'بستن کلاس' : 'بازگشایی'}</span>
                                    </button>
                                  </div>
                                </div>

                                <div className="flex flex-wrap items-center justify-between gap-2 pt-1">
                                  <button
                                    type="button"
                                    disabled={sendingShowcaseClassId === cls.id}
                                    onClick={() => handleSendShowcaseToClass(cls)}
                                    className="inline-flex items-center gap-1.5 rounded-lg border border-teal-300 bg-teal-50/70 hover:bg-teal-100 disabled:opacity-60 px-3 py-1.5 text-xs font-bold text-teal-900 cursor-pointer whitespace-nowrap shrink-0"
                                  >
                                    <Sparkles className="h-3.5 w-3.5 text-teal-700" />
                                    <span>
                                      {sendingShowcaseClassId === cls.id
                                        ? 'در حال ارسال...'
                                        : cls.gradeId === 4
                                          ? 'ارسال بسته نمونه پایه چهارم به کلاس'
                                          : 'ارسال بسته تمرینی به کلاس'}
                                    </span>
                                  </button>

                                  {members.length > 0 && (
                                    <button
                                      type="button"
                                      onClick={() =>
                                        setExpandedClassMembers((prev) => ({
                                          ...prev,
                                          [cls.id]: !isExpanded,
                                        }))
                                      }
                                      className="inline-flex items-center gap-1 text-xs font-bold text-teal-700 hover:underline cursor-pointer whitespace-nowrap shrink-0"
                                    >
                                      <Users className="h-3.5 w-3.5" />
                                      <span>
                                        {isExpanded
                                          ? 'بستن فهرست اعضا'
                                          : `مدیریت اعضا (${formatPersianDigits(members.length)})`}
                                      </span>
                                      {isExpanded ? (
                                        <ChevronUp className="h-3.5 w-3.5" />
                                      ) : (
                                        <ChevronDown className="h-3.5 w-3.5" />
                                      )}
                                    </button>
                                  )}
                                </div>

                                {isExpanded && members.length > 0 && (
                                  <div className="rounded-xl bg-[#FBF7EF] border border-[#EFE6D5] p-3 divide-y divide-[#EFE6D5]">
                                    {members.map((m) => (
                                      <div
                                        key={m.studentId}
                                        className="py-2 first:pt-0 last:pb-0 flex flex-wrap items-center justify-between gap-2 text-xs"
                                      >
                                        <div className="flex flex-wrap items-center gap-2">
                                          <span className="font-extrabold text-stone-900">
                                            {m.nickname}
                                          </span>
                                          <span className="text-stone-500 tabular-nums">
                                            · {formatPersianDigits(m.xp)} XP
                                          </span>
                                          <span className="text-amber-700 font-bold inline-flex items-center gap-0.5 tabular-nums">
                                            · <Flame className="h-3 w-3" />{' '}
                                            {formatPersianDigits(m.currentStreak || 1)} روز
                                          </span>
                                        </div>
                                        <div className="flex items-center gap-3">
                                          <button
                                            type="button"
                                            onClick={() =>
                                              handleOpenStudentAiReport({
                                                studentId: m.studentId,
                                                nickname: m.nickname,
                                              })
                                            }
                                            className="text-indigo-700 font-bold hover:underline cursor-pointer whitespace-nowrap"
                                          >
                                            گزارش AI
                                          </button>
                                          <button
                                            type="button"
                                            onClick={() => {
                                              setPrivateNoteStudentId(m.studentId);
                                              switchTab('private_notes');
                                            }}
                                            className="text-teal-700 font-bold hover:underline cursor-pointer whitespace-nowrap"
                                          >
                                            یادداشت خصوصی
                                          </button>
                                          <button
                                            type="button"
                                            onClick={() =>
                                              setConfirmAction({
                                                kind: 'member',
                                                classroomId: cls.id,
                                                studentId: m.studentId,
                                                label: m.nickname,
                                              })
                                            }
                                            className="inline-flex items-center gap-1 rounded-lg border border-rose-200 bg-white px-2 py-1 text-[11px] font-bold text-rose-700 hover:bg-rose-50 cursor-pointer whitespace-nowrap"
                                          >
                                            <UserMinus className="h-3 w-3" />
                                            <span>حذف از کلاس</span>
                                          </button>
                                        </div>
                                      </div>
                                    ))}
                                  </div>
                                )}
                              </div>
                            );
                          })}
                        </div>
                      )}
                    </div>

                    {/* Live Per-Class Performance Overview */}
                    {(data?.classKpis || []).length > 0 && (
                      <div className="rounded-2xl border border-[#E5DAC5] bg-white p-6 space-y-4">
                        <div className="flex flex-wrap items-center justify-between gap-2">
                          <h3 className="text-base font-extrabold text-stone-900 flex items-center gap-2">
                            <BarChart3 className="h-5 w-5 text-teal-700" />
                            <span>خلاصه عملکرد کلاس‌ها</span>
                          </h3>
                          <span className="text-xs text-stone-500">
                            با کلیک روی هر کلاس، فهرست دانش‌آموزان همان کلاس باز می‌شود
                          </span>
                        </div>
                        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
                          {data!.classKpis!.map((kpi) => (
                            <button
                              key={kpi.classroomId}
                              type="button"
                              onClick={() => {
                                setStudentClassFilter(kpi.classroomId);
                                switchTab('students');
                              }}
                              className="rounded-xl border border-[#EFE6D5] bg-[#FBF7EF] hover:border-teal-500 p-4 space-y-3 text-right transition-colors cursor-pointer"
                            >
                              <div className="flex items-center justify-between gap-2">
                                <h4 className="text-sm font-extrabold text-stone-900 truncate">
                                  {kpi.classroomName}
                                </h4>
                                <span className="text-xs font-bold text-stone-600 tabular-nums whitespace-nowrap shrink-0">
                                  {formatPersianDigits(kpi.memberCount)} دانش‌آموز
                                </span>
                              </div>
                              <div className="grid grid-cols-3 gap-2 text-center border-t border-[#E5DAC5] pt-3 tabular-nums">
                                <div>
                                  <p className="text-[11px] text-stone-500">میانگین آزمون</p>
                                  <p className="mt-0.5 text-sm font-extrabold text-teal-800">
                                    {kpi.avgExamScorePct !== null
                                      ? `${formatPersianDigits(kpi.avgExamScorePct)}٪`
                                      : '—'}
                                  </p>
                                </div>
                                <div>
                                  <p className="text-[11px] text-stone-500">تحویل تکالیف</p>
                                  <p className="mt-0.5 text-sm font-extrabold text-emerald-700">
                                    {kpi.homeworkDeliveryPct !== null
                                      ? `${formatPersianDigits(kpi.homeworkDeliveryPct)}٪`
                                      : '—'}
                                  </p>
                                </div>
                                <div>
                                  <p className="text-[11px] text-stone-500">نیازمند توجه</p>
                                  <p
                                    className={`mt-0.5 text-sm font-extrabold ${
                                      kpi.needsAttentionCount > 0 ? 'text-amber-700' : 'text-stone-700'
                                    }`}
                                  >
                                    {formatPersianDigits(kpi.needsAttentionCount)} نفر
                                  </p>
                                </div>
                              </div>
                            </button>
                          ))}
                        </div>
                      </div>
                    )}
                  </div>
                )}

                {/* 2. STUDENT PROGRESS & ANALYTICS */}
                {tab === 'students' && (
                  <div className="rounded-2xl border border-[#E5DAC5] bg-white p-6 space-y-4">
                    <div className="flex flex-wrap items-center justify-between gap-3">
                      <p className="text-xs font-bold text-stone-600 tabular-nums">
                        نمایش {formatPersianDigits(filteredStudentStats.length)} دانش‌آموز
                      </p>
                      <div className="flex flex-wrap items-center gap-2">
                        <div className="relative">
                          <Search className="h-4 w-4 text-stone-400 absolute right-3 top-1/2 -translate-y-1/2" />
                          <input
                            type="text"
                            value={studentSearch}
                            onChange={(e) => setStudentSearch(e.target.value)}
                            placeholder="جستجوی نام دانش‌آموز..."
                            className="rounded-xl border border-stone-300 pr-9 pl-3 py-2 text-xs w-48"
                          />
                        </div>
                        <select
                          value={studentClassFilter}
                          onChange={(e) =>
                            setStudentClassFilter(
                              e.target.value === 'all' ? 'all' : Number(e.target.value)
                            )
                          }
                          className="rounded-xl border border-stone-300 bg-white px-3 py-2 text-xs font-bold"
                        >
                          <option value="all">همه کلاس‌ها</option>
                          {(data?.classrooms || []).map((c) => (
                            <option key={c.id} value={c.id}>
                              {c.name}
                            </option>
                          ))}
                        </select>
                        <select
                          value={studentSort}
                          onChange={(e) =>
                            setStudentSort(
                              e.target.value as 'xp' | 'correctRate' | 'homeworks' | 'streak'
                            )
                          }
                          className="rounded-xl border border-stone-300 bg-white px-3 py-2 text-xs font-bold"
                        >
                          <option value="xp">مرتب‌سازی: بیشترین XP</option>
                          <option value="correctRate">بیشترین دقت</option>
                          <option value="homeworks">تحویل تکالیف</option>
                          <option value="streak">استریک فعال</option>
                        </select>
                      </div>
                    </div>

                    {filteredStudentStats.length === 0 ? (
                      <div className="py-10 text-center space-y-2">
                        <p className="text-sm font-bold text-stone-700">
                          {(data?.classStudentStats || []).length === 0
                            ? 'هنوز دانش‌آموزی در کلاس‌های شما عضو نشده است'
                            : 'دانش‌آموزی با این فیلتر جستجو یافت نشد'}
                        </p>
                        <p className="text-xs text-stone-500">
                          {(data?.classStudentStats || []).length === 0
                            ? 'کد عضویت کلاس را در اختیار دانش‌آموزان یا والدین قرار دهید تا گزارش پیشرفت آن‌ها اینجا ظاهر شود.'
                            : 'فیلتر کلاس یا عبارت جستجو را تغییر دهید.'}
                        </p>
                      </div>
                    ) : (
                      <>
                        {/* Mobile Cards */}
                        <div className="grid grid-cols-1 gap-3 md:hidden">
                          {filteredStudentStats.map((st) => {
                            const cls = data!.classrooms.find((c) => c.id === st.classroomId);
                            return (
                              <div
                                key={`m_${st.classroomId}_${st.studentId}`}
                                className="rounded-xl border border-[#EFE6D5] bg-[#FBF7EF] p-4 space-y-3 text-xs"
                              >
                                <div className="flex items-center justify-between gap-2">
                                  <div>
                                    <p className="text-sm font-extrabold text-stone-900">
                                      {st.nickname}
                                    </p>
                                    <p className="text-stone-500 tabular-nums">
                                      {cls?.name || `پایه ${formatPersianDigits(st.gradeId)}`} ·{' '}
                                      {formatPersianDigits(st.xp)} XP
                                    </p>
                                  </div>
                                  <span className="inline-flex items-center gap-1 font-bold text-amber-700 tabular-nums">
                                    <Flame className="h-3.5 w-3.5" />
                                    {formatPersianDigits(st.currentStreak || 1)} روز
                                  </span>
                                </div>
                                <div className="grid grid-cols-3 gap-2 text-center border-y border-[#E5DAC5] py-2 tabular-nums">
                                  <div>
                                    <p className="text-[10px] text-stone-500">دقت</p>
                                    <p className="font-extrabold text-teal-800">
                                      {formatPersianDigits(st.correctRate)}٪
                                    </p>
                                  </div>
                                  <div>
                                    <p className="text-[10px] text-stone-500">تکالیف</p>
                                    <p className="font-extrabold text-amber-800">
                                      {formatPersianDigits(st.submittedHomeworksCount)}/
                                      {formatPersianDigits(st.totalClassHomeworks)}
                                    </p>
                                  </div>
                                  <div>
                                    <p className="text-[10px] text-stone-500">آزمون</p>
                                    <p className="font-extrabold text-emerald-700">
                                      {st.avgExamScorePct !== null
                                        ? `${formatPersianDigits(st.avgExamScorePct)}٪`
                                        : '—'}
                                    </p>
                                  </div>
                                </div>
                                {st.weakTopics.length > 0 && (
                                  <p className="text-rose-700 font-semibold">
                                    مباحث نیازمند تمرین: {st.weakTopics.join('، ')}
                                  </p>
                                )}
                                <div className="flex flex-wrap items-center gap-2">
                                  <button
                                    type="button"
                                    onClick={() =>
                                      handleOpenStudentAiReport({
                                        studentId: st.studentId,
                                        nickname: st.nickname,
                                      })
                                    }
                                    className="flex-1 inline-flex items-center justify-center gap-1.5 rounded-lg border border-indigo-200 bg-indigo-50 hover:bg-indigo-100 py-2 px-2.5 text-xs font-bold text-indigo-800 cursor-pointer whitespace-nowrap"
                                  >
                                    <Sparkles className="h-3.5 w-3.5" />
                                    <span>تحلیل هوشمند</span>
                                  </button>
                                  <button
                                    type="button"
                                    onClick={() => {
                                      setPrivateNoteStudentId(st.studentId);
                                      switchTab('private_notes');
                                    }}
                                    className="inline-flex items-center justify-center gap-1 rounded-lg border border-stone-300 bg-white hover:bg-stone-50 py-2 px-2.5 text-xs font-bold text-stone-800 cursor-pointer whitespace-nowrap"
                                  >
                                    <Lock className="h-3.5 w-3.5 text-teal-700" />
                                    <span>یادداشت خصوصی</span>
                                  </button>
                                </div>
                              </div>
                            );
                          })}
                        </div>

                        {/* Desktop High-Density Table */}
                        <div className="hidden md:block overflow-x-auto max-h-[540px] overflow-y-auto">
                          <table className="w-full text-right text-xs sm:text-sm">
                            <thead className="sticky top-0 bg-white z-10">
                              <tr className="border-b border-[#EFE6D5] text-xs text-stone-500">
                                <th className="py-2.5 font-bold">دانش‌آموز</th>
                                <th className="py-2.5 font-bold">کلاس</th>
                                <th className="py-2.5 font-bold">استریک</th>
                                <th className="py-2.5 font-bold">مأموریت و دقت</th>
                                <th className="py-2.5 font-bold">تحویل تکلیف</th>
                                <th className="py-2.5 font-bold">میانگین آزمون</th>
                                <th className="py-2.5 font-bold">مباحث ضعیف</th>
                                <th className="py-2.5 font-bold">اقدامات</th>
                              </tr>
                            </thead>
                            <tbody className="divide-y divide-[#F5EFE2]">
                              {filteredStudentStats.map((st) => {
                                const cls = data!.classrooms.find((c) => c.id === st.classroomId);
                                return (
                                  <tr
                                    key={`${st.classroomId}_${st.studentId}`}
                                    className="hover:bg-[#FBF7EF]/60"
                                  >
                                    <td className="py-3 font-extrabold text-stone-900">
                                      <div>{st.nickname}</div>
                                      <div className="text-[11px] font-semibold text-stone-500 tabular-nums">
                                        {formatPersianDigits(st.xp)} XP · امروز{' '}
                                        {formatPersianDigits(st.minutesUsedToday || 0)} دقیقه
                                      </div>
                                    </td>
                                    <td className="py-3 text-xs text-stone-600">
                                      {cls?.name || `پایه ${formatPersianDigits(st.gradeId)}`}
                                    </td>
                                    <td className="py-3 font-bold text-amber-700 tabular-nums">
                                      <span className="inline-flex items-center gap-1">
                                        <Flame className="h-3.5 w-3.5" />
                                        {formatPersianDigits(st.currentStreak || 1)} روز
                                      </span>
                                    </td>
                                    <td className="py-3 font-bold text-teal-800 tabular-nums">
                                      {formatPersianDigits(st.solvedMissionsCount)} درست (
                                      {formatPersianDigits(st.correctRate)}٪)
                                    </td>
                                    <td className="py-3 font-bold text-amber-800 tabular-nums">
                                      {formatPersianDigits(st.submittedHomeworksCount)} از{' '}
                                      {formatPersianDigits(st.totalClassHomeworks)}
                                    </td>
                                    <td className="py-3 font-bold text-emerald-700 tabular-nums">
                                      {st.avgExamScorePct !== null
                                        ? `${formatPersianDigits(st.avgExamScorePct)}٪ (${formatPersianDigits(st.examCount)})`
                                        : 'آزمونی نداده'}
                                    </td>
                                    <td className="py-3 text-xs text-rose-700 max-w-[180px]">
                                      {st.weakTopics.length > 0
                                        ? st.weakTopics.join('، ')
                                        : 'نقطه ضعف ثبت نشده'}
                                    </td>
                                    <td className="py-3">
                                      <div className="flex items-center gap-1.5">
                                        <button
                                          type="button"
                                          onClick={() =>
                                            handleOpenStudentAiReport({
                                              studentId: st.studentId,
                                              nickname: st.nickname,
                                            })
                                          }
                                          className="inline-flex items-center gap-1 rounded-lg border border-indigo-200 bg-indigo-50 hover:bg-indigo-100 px-2.5 py-1.5 text-xs font-bold text-indigo-800 cursor-pointer whitespace-nowrap shrink-0"
                                        >
                                          <Sparkles className="h-3.5 w-3.5" />
                                          <span>گزارش AI</span>
                                        </button>
                                        <button
                                          type="button"
                                          onClick={() => {
                                            setPrivateNoteStudentId(st.studentId);
                                            switchTab('private_notes');
                                          }}
                                          className="inline-flex items-center gap-1 rounded-lg border border-stone-300 bg-white hover:bg-stone-50 px-2.5 py-1.5 text-xs font-bold text-stone-800 cursor-pointer whitespace-nowrap shrink-0"
                                        >
                                          <Lock className="h-3.5 w-3.5 text-teal-700" />
                                          <span>یادداشت</span>
                                        </button>
                                      </div>
                                    </td>
                                  </tr>
                                );
                              })}
                            </tbody>
                          </table>
                        </div>
                      </>
                    )}
                  </div>
                )}

                {/* 3. PRIVATE TEACHER NOTES */}
                {tab === 'private_notes' && (
                  <TeacherPrivateNotesTab
                    classrooms={data?.classrooms || []}
                    enrollments={data?.enrollments || []}
                    studentStats={data?.classStudentStats || []}
                    notes={data?.privateNotes || []}
                    initialStudentId={privateNoteStudentId}
                    onRefresh={loadDashboard}
                  />
                )}

                {/* 4. QUESTION BANK, MANUAL BUILDER & AI ASSISTANT (Sub-mode Switcher) */}
                {tab === 'questions' && (
                  <div className="space-y-5">
                    {/* Sub-mode Segmented Switcher */}
                    <div className="inline-flex flex-wrap items-center gap-1 rounded-xl border border-[#E5DAC5] bg-white p-1">
                      <button
                        type="button"
                        onClick={() => {
                          soundEngine.playClick();
                          setQuestionSubMode('bank');
                        }}
                        className={`inline-flex items-center gap-2 rounded-lg px-4 py-2 text-xs font-bold transition-colors cursor-pointer whitespace-nowrap shrink-0 tabular-nums ${
                          questionSubMode === 'bank'
                            ? 'bg-teal-700 text-white'
                            : 'text-stone-700 hover:bg-[#FBF7EF]'
                        }`}
                      >
                        <span>بانک سؤالات من ({formatPersianDigits(data?.questions.length || 0)})</span>
                      </button>
                      <button
                        type="button"
                        onClick={() => {
                          soundEngine.playClick();
                          setQuestionSubMode('manual');
                        }}
                        className={`inline-flex items-center gap-1.5 rounded-lg px-4 py-2 text-xs font-bold transition-colors cursor-pointer whitespace-nowrap shrink-0 ${
                          questionSubMode === 'manual'
                            ? 'bg-teal-700 text-white'
                            : 'text-stone-700 hover:bg-[#FBF7EF]'
                        }`}
                      >
                        <Plus className="h-3.5 w-3.5" />
                        <span>طراحی دستی سؤال و بازی</span>
                      </button>
                      <button
                        type="button"
                        onClick={() => {
                          soundEngine.playClick();
                          setQuestionSubMode('ai');
                        }}
                        className={`inline-flex items-center gap-1.5 rounded-lg px-4 py-2 text-xs font-bold transition-colors cursor-pointer whitespace-nowrap shrink-0 ${
                          questionSubMode === 'ai'
                            ? 'bg-teal-700 text-white'
                            : 'text-stone-700 hover:bg-[#FBF7EF]'
                        }`}
                      >
                        <Sparkles className="h-3.5 w-3.5" />
                        <span>تولید سؤال با هوش مصنوعی</span>
                      </button>
                    </div>

                    {questionSubMode === 'manual' && (
                      <ManualQuestionBuilder
                        isAdmin={dbUser.role === 'admin'}
                        classrooms={data?.classrooms || []}
                        onCreated={(msg) => {
                          setErrorMsg(null);
                          setStatusMsg(msg);
                          showToast(msg, 'success');
                          setQuestionSubMode('bank');
                          loadDashboard();
                        }}
                        onError={(err) => {
                          setStatusMsg(null);
                          setErrorMsg(err);
                          showToast(err, 'error');
                        }}
                      />
                    )}

                    {questionSubMode === 'ai' && (
                      <form
                        onSubmit={handleAiGenerateQuestion}
                        className="rounded-2xl border border-[#E5DAC5] bg-white p-6 space-y-4"
                      >
                        <div className="flex flex-wrap items-center justify-between gap-2">
                          <div className="flex items-center gap-2">
                            <Sparkles className="h-5 w-5 text-indigo-600" />
                            <h3 className="text-base font-extrabold text-stone-900">
                              دستیار هوش مصنوعی طراحی سؤال
                            </h3>
                          </div>
                          <span className="text-xs text-stone-500">
                            {qClassId
                              ? 'انتشار مستقیم برای دانش‌آموزان کلاس منتخب'
                              : 'سؤال عمومی در صف تأیید مدیر ثبت می‌شود'}
                          </span>
                        </div>
                        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-6 gap-3">
                          {(data?.classrooms || []).length > 0 && (
                            <select
                              value={qClassId}
                              onChange={(e) => {
                                const nextId = e.target.value ? Number(e.target.value) : '';
                                setQClassId(nextId);
                                if (nextId !== '') {
                                  const cls = data?.classrooms.find((c) => c.id === nextId);
                                  if (cls) setQGrade(cls.gradeId);
                                }
                              }}
                              className="rounded-xl border border-teal-300 bg-teal-50/40 px-3 py-2.5 text-sm font-bold"
                            >
                              <option value="">عمومی پایه (صف تأیید)</option>
                              {(data?.classrooms || []).map((c) => (
                                <option key={c.id} value={c.id}>
                                  کلاس {c.name}
                                </option>
                              ))}
                            </select>
                          )}
                          <select
                            value={qGrade}
                            disabled={qClassId !== ''}
                            onChange={(e) => setQGrade(Number(e.target.value))}
                            className="rounded-xl border border-stone-300 bg-white px-3 py-2.5 text-sm font-bold disabled:bg-stone-100"
                          >
                            {GRADES.map((g) => (
                              <option key={g.id} value={g.id}>
                                {g.title}
                              </option>
                            ))}
                          </select>
                          <select
                            value={qBook}
                            onChange={(e) => setQBook(e.target.value as BookId)}
                            className="rounded-xl border border-stone-300 bg-white px-3 py-2.5 text-sm font-bold"
                          >
                            {REALMS.map((r) => (
                              <option key={r.bookId} value={r.bookId}>
                                {r.bookTitle}
                              </option>
                            ))}
                          </select>
                          <input
                            type="text"
                            value={qTopic}
                            onChange={(e) => setQTopic(e.target.value)}
                            placeholder="نام مبحث درس"
                            className="rounded-xl border border-stone-300 px-3 py-2.5 text-sm"
                          />
                          <select
                            value={qType}
                            onChange={(e) =>
                              setQType(
                                e.target.value as 'mcq' | 'true_false' | 'fill_blank' | 'pattern_puzzle'
                              )
                            }
                            className="rounded-xl border border-stone-300 bg-white px-3 py-2.5 text-sm font-bold"
                          >
                            <option value="mcq">چهارگزینه‌ای</option>
                            <option value="true_false">درست و نادرست</option>
                            <option value="fill_blank">جای خالی</option>
                            <option value="pattern_puzzle">الگوی عددی</option>
                          </select>
                          <select
                            value={qDifficulty}
                            onChange={(e) => setQDifficulty(e.target.value as DifficultyLevel)}
                            className="rounded-xl border border-stone-300 bg-white px-3 py-2.5 text-sm font-bold"
                          >
                            {(['easy', 'medium', 'hard', 'challenge'] as DifficultyLevel[]).map((d) => (
                              <option key={d} value={d}>
                                سطح: {DIFFICULTY_LABELS[d]}
                              </option>
                            ))}
                          </select>
                        </div>
                        <div className="flex flex-wrap items-center justify-between gap-3">
                          <input
                            type="text"
                            value={qChapter}
                            onChange={(e) => setQChapter(e.target.value)}
                            placeholder="نام فصل کتاب"
                            className="rounded-xl border border-stone-300 px-3 py-2 text-sm w-56"
                          />
                          <button
                            type="submit"
                            disabled={aiGenerating}
                            className="inline-flex items-center gap-2 rounded-xl bg-teal-700 hover:bg-teal-800 disabled:opacity-60 px-5 py-2.5 text-sm font-bold text-white cursor-pointer whitespace-nowrap"
                          >
                            <Sparkles className="h-4 w-4" />
                            <span>
                              {aiGenerating ? 'در حال طراحی سؤال...' : 'تولید پیش‌نویس سؤال هوشمند'}
                            </span>
                          </button>
                        </div>
                      </form>
                    )}

                    {questionSubMode === 'bank' && (
                      <div className="rounded-2xl border border-[#E5DAC5] bg-white p-6 space-y-4">
                        <div className="flex flex-wrap items-center justify-between gap-3">
                          <h3 className="text-base font-extrabold text-stone-900 tabular-nums">
                            فهرست سؤالات و بازی‌ها ({formatPersianDigits(filteredQuestions.length)})
                          </h3>
                          <div className="flex flex-wrap items-center gap-2">
                            <div className="relative">
                              <Search className="h-4 w-4 text-stone-400 absolute right-3 top-1/2 -translate-y-1/2" />
                              <input
                                type="text"
                                value={qSearch}
                                onChange={(e) => {
                                  setQSearch(e.target.value);
                                  setQVisibleCount(QUESTION_PAGE_SIZE);
                                }}
                                placeholder="جستجو در سؤال یا مبحث..."
                                className="rounded-xl border border-stone-300 pr-9 pl-3 py-1.5 text-xs w-48"
                              />
                            </div>
                            <select
                              value={qStatusFilter}
                              onChange={(e) => {
                                setQStatusFilter(
                                  e.target.value as 'all' | 'pending_review' | 'approved' | 'rejected'
                                );
                                setQVisibleCount(QUESTION_PAGE_SIZE);
                              }}
                              className="rounded-xl border border-stone-300 bg-white px-3 py-1.5 text-xs font-bold"
                            >
                              <option value="all">همه وضعیت‌ها</option>
                              <option value="pending_review">در صف بررسی مدیر</option>
                              <option value="approved">تأیید و منتشرشده</option>
                              <option value="rejected">ردشده (نیازمند اصلاح)</option>
                            </select>
                            <select
                              value={qGradeFilter}
                              onChange={(e) => {
                                setQGradeFilter(
                                  e.target.value === 'all' ? 'all' : Number(e.target.value)
                                );
                                setQVisibleCount(QUESTION_PAGE_SIZE);
                              }}
                              className="rounded-xl border border-stone-300 bg-white px-3 py-1.5 text-xs font-bold"
                            >
                              <option value="all">همه پایه‌ها</option>
                              {GRADES.map((g) => (
                                <option key={g.id} value={g.id}>
                                  {g.shortTitle}
                                </option>
                              ))}
                            </select>
                            <select
                              value={qBookFilter}
                              onChange={(e) => {
                                setQBookFilter(e.target.value);
                                setQVisibleCount(QUESTION_PAGE_SIZE);
                              }}
                              className="rounded-xl border border-stone-300 bg-white px-3 py-1.5 text-xs font-bold"
                            >
                              <option value="all">همه کتاب‌ها</option>
                              {REALMS.map((r) => (
                                <option key={r.bookId} value={r.bookId}>
                                  {r.bookTitle}
                                </option>
                              ))}
                            </select>
                          </div>
                        </div>

                        {filteredQuestions.length === 0 ? (
                          <div className="py-10 text-center space-y-3">
                            <p className="text-sm font-bold text-stone-700">
                              {(data?.questions || []).length === 0
                                ? 'هنوز سؤالی طراحی نکرده‌اید'
                                : 'سؤالی با این فیلتر یافت نشد'}
                            </p>
                            {(data?.questions || []).length === 0 && (
                              <div className="flex flex-wrap items-center justify-center gap-2">
                                <button
                                  type="button"
                                  onClick={() => setQuestionSubMode('manual')}
                                  className="inline-flex items-center gap-1.5 rounded-xl bg-teal-700 hover:bg-teal-800 px-4 py-2 text-xs font-bold text-white cursor-pointer"
                                >
                                  <Plus className="h-3.5 w-3.5" />
                                  <span>طراحی دستی اولین سؤال</span>
                                </button>
                                <button
                                  type="button"
                                  onClick={() => setQuestionSubMode('ai')}
                                  className="inline-flex items-center gap-1.5 rounded-xl border border-stone-300 bg-white hover:bg-stone-50 px-4 py-2 text-xs font-bold text-stone-800 cursor-pointer"
                                >
                                  <Sparkles className="h-3.5 w-3.5 text-indigo-700" />
                                  <span>تولید با هوش مصنوعی</span>
                                </button>
                              </div>
                            )}
                          </div>
                        ) : (
                          <>
                            <div className="divide-y divide-[#F1E8D8]">
                              {filteredQuestions.slice(0, qVisibleCount).map((q) => {
                                const realm = REALMS.find((r) => r.bookId === q.bookId);
                                const responses = (data?.questionResponses || []).filter(
                                  (r) => r.contentId === q.id
                                );
                                const isRespOpen = Boolean(expandedResponseQIds[q.id]);
                                const canDeleteQ =
                                  q.reviewStatus !== 'approved' ||
                                  q.classroomId !== null ||
                                  dbUser.role === 'admin';
                                return (
                                  <div key={q.id} className="py-4 first:pt-0 last:pb-0 space-y-3">
                                    <div className="flex flex-wrap items-start justify-between gap-3">
                                      <div className="flex items-start gap-3 max-w-2xl">
                                        {q.imageDataUrl && (
                                          <img
                                            src={q.imageDataUrl}
                                            alt="تصویر سؤال"
                                            referrerPolicy="no-referrer"
                                            className="h-14 w-14 rounded-xl border border-stone-200 object-cover shrink-0"
                                          />
                                        )}
                                        <div className="space-y-1">
                                          <p className="text-xs font-semibold text-stone-500 flex flex-wrap items-center gap-1.5 tabular-nums">
                                            <span>پایه {formatPersianDigits(q.gradeId)}</span>
                                            <span aria-hidden="true">·</span>
                                            <span>{realm?.bookTitle || q.bookId}</span>
                                            {q.classroomName && (
                                              <>
                                                <span aria-hidden="true">·</span>
                                                <span className="font-bold text-teal-800">
                                                  کلاس {q.classroomName}
                                                </span>
                                              </>
                                            )}
                                            <span aria-hidden="true">·</span>
                                            <span>{q.topicId}</span>
                                            <span aria-hidden="true">·</span>
                                            <span>
                                              {DIFFICULTY_LABELS[q.difficulty] || q.difficulty}
                                            </span>
                                            <span aria-hidden="true">·</span>
                                            <span>
                                              {QUESTION_TYPE_LABELS[
                                                q.questionType as keyof typeof QUESTION_TYPE_LABELS
                                              ] || q.questionType}
                                            </span>
                                            <span aria-hidden="true">·</span>
                                            <span>
                                              {q.contentSource === 'ai_generated' ? 'AI' : 'تألیف معلم'}
                                            </span>
                                            {q.imageDataUrl && (
                                              <span className="inline-flex items-center gap-0.5 text-teal-700 font-bold">
                                                · <ImageIcon className="h-3 w-3" /> تصویردار
                                              </span>
                                            )}
                                          </p>
                                          <p className="text-sm font-bold text-stone-900">{q.promptText}</p>
                                          <p className="text-xs text-emerald-800 font-semibold">
                                            پاسخ صحیح: {q.correctAnswer}
                                          </p>
                                          {q.reviewStatus === 'rejected' && q.rejectionReason && (
                                            <div className="mt-1 rounded-lg border border-rose-200 bg-rose-50 px-3 py-1.5 text-xs font-semibold text-rose-800">
                                              علت رد توسط مدیر کل: {q.rejectionReason}
                                            </div>
                                          )}
                                        </div>
                                      </div>

                                      <div className="flex flex-wrap items-center gap-2">
                                        {q.reviewStatus === 'approved' ? (
                                          <span className="inline-flex items-center gap-1 text-xs font-extrabold text-emerald-700 whitespace-nowrap">
                                            <CheckCircle2 className="h-4 w-4" />
                                            {q.classroomId
                                              ? 'منتشرشده در کلاس'
                                              : 'تأیید و منتشرشده'}
                                          </span>
                                        ) : (
                                          <span
                                            className={`inline-flex items-center gap-1 text-xs font-extrabold whitespace-nowrap ${
                                              q.reviewStatus === 'rejected'
                                                ? 'text-rose-700'
                                                : 'text-amber-800'
                                            }`}
                                          >
                                            {q.reviewStatus === 'rejected' ? (
                                              <>
                                                <XCircle className="h-4 w-4" />
                                                ردشده (قابل اصلاح)
                                              </>
                                            ) : (
                                              <>
                                                <Clock className="h-4 w-4" />
                                                در صف بررسی مدیر
                                              </>
                                            )}
                                          </span>
                                        )}

                                        <button
                                          type="button"
                                          onClick={() =>
                                            setExpandedResponseQIds((prev) => ({
                                              ...prev,
                                              [q.id]: !isRespOpen,
                                            }))
                                          }
                                          className="inline-flex items-center gap-1 rounded-lg border border-indigo-200 bg-indigo-50 px-2.5 py-1.5 text-xs font-bold text-indigo-800 hover:bg-indigo-100 cursor-pointer whitespace-nowrap tabular-nums"
                                        >
                                          <Users className="h-3.5 w-3.5" />
                                          <span>پاسخ‌ها ({formatPersianDigits(responses.length)})</span>
                                          {isRespOpen ? (
                                            <ChevronUp className="h-3.5 w-3.5" />
                                          ) : (
                                            <ChevronDown className="h-3.5 w-3.5" />
                                          )}
                                        </button>

                                        <button
                                          type="button"
                                          onClick={() => openEditQuestion(q)}
                                          className="inline-flex items-center gap-1 rounded-lg border border-stone-300 px-2.5 py-1.5 text-xs font-bold text-stone-800 hover:bg-stone-50 cursor-pointer whitespace-nowrap"
                                        >
                                          <Pencil className="h-3.5 w-3.5" />
                                          <span>
                                            {q.reviewStatus === 'approved' ? 'ویرایش' : 'ویرایش و ارسال مجدد'}
                                          </span>
                                        </button>

                                        {canDeleteQ && (
                                          <button
                                            type="button"
                                            onClick={() =>
                                              setConfirmAction({
                                                kind: 'question',
                                                id: q.id,
                                                label: q.promptText.slice(0, 60),
                                              })
                                            }
                                            className="inline-flex items-center gap-1 rounded-lg border border-rose-300 px-2.5 py-1.5 text-xs font-bold text-rose-700 hover:bg-rose-50 cursor-pointer whitespace-nowrap"
                                          >
                                            <Trash2 className="h-3.5 w-3.5" />
                                            <span>حذف</span>
                                          </button>
                                        )}
                                      </div>
                                    </div>

                                    {isRespOpen && (
                                      <div className="rounded-xl border border-[#EFE6D5] bg-[#FBF7EF] p-3.5 space-y-2 text-xs">
                                        <div className="flex flex-wrap items-center justify-between gap-2 pb-1">
                                          <span className="font-bold text-stone-600">
                                            پاسخ‌های ثبت‌شده دانش‌آموزان
                                          </span>
                                          <button
                                            type="button"
                                            onClick={() => switchTab('mission_review')}
                                            className="font-bold text-teal-700 hover:underline cursor-pointer"
                                          >
                                            بازبینی و اصلاح پاسخ‌ها در بخش بازبینی
                                          </button>
                                        </div>
                                        {responses.length === 0 ? (
                                          <p className="text-stone-500">
                                            هنوز هیچ دانش‌آموزی به این سؤال پاسخ نداده است.
                                          </p>
                                        ) : (
                                          <div className="divide-y divide-stone-200 rounded-lg border border-stone-200 bg-white">
                                            {responses.map((r) => (
                                              <div
                                                key={r.id}
                                                className="flex flex-wrap items-center justify-between gap-2 px-3 py-2"
                                              >
                                                <div className="space-y-0.5">
                                                  <p className="font-extrabold text-stone-900">
                                                    {r.studentName}
                                                    <span className="mr-2 font-normal text-stone-500 tabular-nums">
                                                      ({new Date(r.createdAt).toLocaleDateString('fa-IR')})
                                                    </span>
                                                  </p>
                                                  <p className="text-stone-700">
                                                    پاسخ داده‌شده:{' '}
                                                    <span className="font-bold text-stone-900">
                                                      {r.studentAnswer || 'ثبت‌نشده'}
                                                    </span>
                                                  </p>
                                                  {r.correctedAnswer && (
                                                    <p className="text-indigo-800 font-semibold">
                                                      پاسخ اصلاح‌شده: {r.correctedAnswer}
                                                    </p>
                                                  )}
                                                  {r.teacherFeedback && (
                                                    <p className="text-teal-800 font-semibold">
                                                      بازخورد معلم: {r.teacherFeedback}
                                                    </p>
                                                  )}
                                                </div>
                                                <span
                                                  className={`inline-flex items-center gap-1 font-extrabold shrink-0 ${
                                                    r.isCorrect ? 'text-emerald-700' : 'text-rose-700'
                                                  }`}
                                                >
                                                  {r.isCorrect ? (
                                                    <>
                                                      <CheckCircle2 className="h-3.5 w-3.5" />
                                                      درست{r.teacherReviewed ? ' (بازبینی‌شده)' : ''}
                                                    </>
                                                  ) : (
                                                    <>
                                                      <XCircle className="h-3.5 w-3.5" />
                                                      نادرست{r.teacherReviewed ? ' (بازبینی‌شده)' : ''}
                                                    </>
                                                  )}
                                                </span>
                                              </div>
                                            ))}
                                          </div>
                                        )}
                                      </div>
                                    )}
                                  </div>
                                );
                              })}
                            </div>

                            {filteredQuestions.length > qVisibleCount && (
                              <div className="pt-2 text-center">
                                <button
                                  type="button"
                                  onClick={() => setQVisibleCount((c) => c + QUESTION_PAGE_SIZE)}
                                  className="rounded-xl border border-stone-300 bg-[#FBF7EF] hover:bg-[#EFE6D5] px-5 py-2 text-xs font-bold text-stone-800 cursor-pointer"
                                >
                                  نمایش بیشتر ({formatPersianDigits(filteredQuestions.length - qVisibleCount)}{' '}
                                  سؤال باقی‌مانده)
                                </button>
                              </div>
                            )}
                          </>
                        )}
                      </div>
                    )}
                  </div>
                )}

                {/* 5. HOMEWORK & GRADING */}
                {tab === 'homework' && (
                  <TeacherHomeworkTab
                    classrooms={data?.classrooms || []}
                    enrollments={data?.enrollments || []}
                    homeworks={data?.homeworks || []}
                    submissions={data?.submissions || []}
                    exams={data?.exams || []}
                    examAttempts={data?.examAttempts || []}
                    onRefresh={loadDashboard}
                    onRequestDelete={(target) => setConfirmAction(target)}
                  />
                )}

                {/* 6. CUSTOM EXAM BUILDER */}
                {tab === 'exams' && (
                  <TeacherExamBuilder
                    classrooms={data?.classrooms || []}
                    exams={data?.exams || []}
                    onRefresh={loadDashboard}
                    onRequestDelete={(target) => setConfirmAction(target)}
                  />
                )}

                {/* 6.5 TEACHER ARCADE PACK BUILDER */}
                {tab === 'arcade_builder' && (
                  <TeacherArcadeBuilderTab
                    classrooms={data?.classrooms || []}
                    arcadePacks={data?.arcadePacks || []}
                    onRefresh={loadDashboard}
                  />
                )}

                {/* 7. VIDEOS & CLASSROOM ANNOUNCEMENTS */}
                {tab === 'media' && (
                  <TeacherMediaAndNoticesTab
                    classrooms={data?.classrooms || []}
                    videos={data?.videos || []}
                    announcements={data?.announcements || []}
                    onRefresh={loadDashboard}
                    onRequestDelete={(target) => setConfirmAction(target)}
                  />
                )}

                {/* 8. MISSION DESCRIPTIVE ANSWERS & ERROR REVIEW */}
                {tab === 'mission_review' && (
                  <TeacherMissionReviewTab
                    classrooms={data?.classrooms || []}
                    responses={data?.questionResponses || []}
                    onRefresh={loadDashboard}
                    onEditSourceQuestion={(contentId) => {
                      const targetQ = (data?.questions || []).find((q) => q.id === contentId);
                      if (targetQ) openEditQuestion(targetQ);
                    }}
                  />
                )}

                {/* 9. PROFILE & ACCOUNT SECURITY */}
                {tab === 'account' && (
                  <div className="grid grid-cols-1 lg:grid-cols-2 gap-6 items-start">
                    <form
                      onSubmit={handleSaveProfile}
                      className="rounded-2xl border border-[#E5DAC5] bg-white p-6 space-y-4"
                    >
                      <div className="flex items-start justify-between gap-2">
                        <div className="flex items-center gap-2">
                          <UserCheck className="h-5 w-5 text-teal-700" />
                          <h3 className="text-base font-extrabold text-stone-900">مشخصات پروفایل معلم</h3>
                        </div>
                        <span className="inline-flex items-center gap-1 text-xs font-bold text-emerald-700">
                          <CheckCircle2 className="h-4 w-4" />
                          حساب تأییدشده
                        </span>
                      </div>
                      <div>
                        <label className="block text-xs font-bold text-stone-700 mb-1">
                          نام و نام خانوادگی معلم
                        </label>
                        <input
                          type="text"
                          value={teacherName}
                          onChange={(e) => setTeacherName(e.target.value)}
                          className="w-full rounded-xl border border-stone-300 px-3.5 py-2.5 text-sm"
                          required
                        />
                      </div>
                      <div>
                        <label className="block text-xs font-bold text-stone-700 mb-1">
                          نام مدرسه یا آموزشگاه
                        </label>
                        <input
                          type="text"
                          value={schoolName}
                          onChange={(e) => setSchoolName(e.target.value)}
                          placeholder="مثلاً: دبستان دانش‌پژوهان"
                          className="w-full rounded-xl border border-stone-300 px-3.5 py-2.5 text-sm"
                        />
                      </div>
                      <button
                        type="submit"
                        disabled={savingProfile}
                        className="rounded-xl bg-teal-700 hover:bg-teal-800 disabled:opacity-60 px-5 py-2.5 text-sm font-bold text-white cursor-pointer"
                      >
                        {savingProfile ? 'در حال ذخیره...' : 'ذخیره تغییرات پروفایل'}
                      </button>
                    </form>

                    <ChangePasswordCard hasPassword={dbUser.hasPassword} onChanged={onUserRefreshed} />
                  </div>
                )}
              </motion.div>
            </AnimatePresence>
          )}
        </section>
      </div>

      {/* CREATE CLASSROOM MODAL */}
      {showCreateClassModal && (
        <div
          role="dialog"
          aria-modal="true"
          className="fixed inset-0 z-50 flex items-center justify-center bg-stone-950/60 p-4 backdrop-blur-xs"
        >
          <form
            onSubmit={handleCreateClassroom}
            className="w-full max-w-md rounded-2xl border border-[#E5DAC5] bg-white p-6 shadow-2xl space-y-4"
          >
            <div className="flex items-center justify-between gap-2">
              <h3 className="text-base font-extrabold text-stone-900 flex items-center gap-2">
                <Plus className="h-5 w-5 text-teal-700" />
                <span>ساخت کلاس جدید</span>
              </h3>
              <button
                type="button"
                onClick={() => setShowCreateClassModal(false)}
                aria-label="بستن"
                className="rounded-lg p-1 text-stone-500 hover:bg-stone-100 cursor-pointer"
              >
                <X className="h-4 w-4" />
              </button>
            </div>
            <div>
              <label className="block text-xs font-bold text-stone-700 mb-1">نام کلاس</label>
              <input
                type="text"
                value={className}
                onChange={(e) => setClassName(e.target.value)}
                placeholder="مثلاً: کلاس چهارم الف - دبستان البرز"
                className="w-full rounded-xl border border-stone-300 px-3.5 py-2.5 text-sm"
                required
                autoFocus
              />
            </div>
            <div>
              <label className="block text-xs font-bold text-stone-700 mb-1">پایه تحصیلی کلاس</label>
              <select
                value={classGrade}
                onChange={(e) => setClassGrade(Number(e.target.value))}
                className="w-full rounded-xl border border-stone-300 bg-white px-3.5 py-2.5 text-sm font-bold"
              >
                {GRADES.map((g) => (
                  <option key={g.id} value={g.id}>
                    {g.title}
                  </option>
                ))}
              </select>
            </div>
            <div className="flex items-center justify-end gap-2 pt-2">
              <button
                type="button"
                disabled={creatingClass}
                onClick={() => setShowCreateClassModal(false)}
                className="rounded-xl border border-stone-300 px-4 py-2 text-xs font-bold text-stone-700 hover:bg-stone-50 cursor-pointer"
              >
                انصراف
              </button>
              <button
                type="submit"
                disabled={creatingClass}
                className="rounded-xl bg-teal-700 hover:bg-teal-800 px-5 py-2 text-xs font-bold text-white cursor-pointer disabled:opacity-60"
              >
                {creatingClass ? 'در حال ایجاد...' : 'ایجاد کلاس و تولید کد عضویت'}
              </button>
            </div>
          </form>
        </div>
      )}

      {/* EDIT CLASSROOM MODAL */}
      {editingClassroom && (
        <div
          role="dialog"
          aria-modal="true"
          className="fixed inset-0 z-50 flex items-center justify-center bg-stone-950/60 p-4 backdrop-blur-xs"
        >
          <form
            onSubmit={handleSaveClassroomEdit}
            className="w-full max-w-md rounded-2xl border border-[#E5DAC5] bg-white p-6 shadow-2xl space-y-4"
          >
            <h3 className="text-base font-extrabold text-stone-900">ویرایش مشخصات کلاس</h3>
            <div>
              <label className="block text-xs font-bold text-stone-700 mb-1">نام کلاس</label>
              <input
                type="text"
                value={editClassName}
                onChange={(e) => setEditClassName(e.target.value)}
                className="w-full rounded-xl border border-stone-300 px-3.5 py-2.5 text-sm"
                required
              />
            </div>
            <div>
              <label className="block text-xs font-bold text-stone-700 mb-1">پایه تحصیلی</label>
              <select
                value={editClassGrade}
                onChange={(e) => setEditClassGrade(Number(e.target.value))}
                className="w-full rounded-xl border border-stone-300 bg-white px-3.5 py-2.5 text-sm font-bold"
              >
                {GRADES.map((g) => (
                  <option key={g.id} value={g.id}>
                    {g.title}
                  </option>
                ))}
              </select>
            </div>
            <div className="flex items-center justify-end gap-2 pt-2">
              <button
                type="button"
                disabled={savingClassEdit}
                onClick={() => setEditingClassroom(null)}
                className="rounded-xl border border-stone-300 px-4 py-2 text-xs font-bold text-stone-700 hover:bg-stone-50 cursor-pointer"
              >
                انصراف
              </button>
              <button
                type="submit"
                disabled={savingClassEdit}
                className="rounded-xl bg-teal-700 hover:bg-teal-800 px-5 py-2 text-xs font-bold text-white cursor-pointer disabled:opacity-60"
              >
                {savingClassEdit ? 'در حال ذخیره...' : 'ذخیره تغییرات'}
              </button>
            </div>
          </form>
        </div>
      )}

      {/* EDIT QUESTION MODAL */}
      {editingQuestion && (
        <div
          role="dialog"
          aria-modal="true"
          className="fixed inset-0 z-50 flex items-center justify-center bg-stone-950/60 p-4 backdrop-blur-xs"
        >
          <form
            onSubmit={handleSaveEditedQuestion}
            className="w-full max-w-lg rounded-2xl border border-[#E5DAC5] bg-white p-6 shadow-2xl space-y-4 max-h-[90vh] overflow-y-auto"
          >
            <h3 className="text-base font-extrabold text-stone-900">
              {editQClassId !== ''
                ? 'ویرایش سؤال اختصاصی کلاس'
                : 'ویرایش سؤال و ارسال مجدد برای بررسی مدیر'}
            </h3>
            {editingQuestion.rejectionReason && (
              <div className="rounded-xl border border-rose-200 bg-rose-50 px-3.5 py-2.5 text-xs font-semibold text-rose-800">
                دلیل رد قبلی: {editingQuestion.rejectionReason}
              </div>
            )}
            {(data?.classrooms || []).length > 0 && (
              <div>
                <label className="block text-xs font-bold text-stone-700 mb-1">مخاطب / کلاس هدف</label>
                <select
                  value={editQClassId}
                  onChange={(e) => {
                    const nextId = e.target.value ? Number(e.target.value) : '';
                    setEditQClassId(nextId);
                    if (nextId !== '') {
                      const cls = data?.classrooms.find((c) => c.id === nextId);
                      if (cls) setEditQGrade(cls.gradeId);
                    }
                  }}
                  className="w-full rounded-xl border border-teal-300 bg-teal-50/40 px-3 py-2 text-xs font-bold"
                >
                  <option value="">عمومی پایه (نیازمند تأیید مدیر)</option>
                  {(data?.classrooms || []).map((c) => (
                    <option key={c.id} value={c.id}>
                      کلاس {c.name} (انتشار مستقیم)
                    </option>
                  ))}
                </select>
              </div>
            )}
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
              <div>
                <label className="block text-xs font-bold text-stone-700 mb-1">پایه</label>
                <select
                  value={editQGrade}
                  disabled={editQClassId !== ''}
                  onChange={(e) => setEditQGrade(Number(e.target.value))}
                  className="w-full rounded-xl border border-stone-300 bg-white px-3 py-2 text-xs font-bold disabled:bg-stone-100"
                >
                  {GRADES.map((g) => (
                    <option key={g.id} value={g.id}>
                      {g.shortTitle}
                    </option>
                  ))}
                </select>
              </div>
              <div>
                <label className="block text-xs font-bold text-stone-700 mb-1">کتاب</label>
                <select
                  value={editQBook}
                  onChange={(e) => setEditQBook(e.target.value as BookId)}
                  className="w-full rounded-xl border border-stone-300 bg-white px-3 py-2 text-xs font-bold"
                >
                  {REALMS.map((r) => (
                    <option key={r.bookId} value={r.bookId}>
                      {r.bookTitle}
                    </option>
                  ))}
                </select>
              </div>
              <div>
                <label className="block text-xs font-bold text-stone-700 mb-1">سطح دشواری</label>
                <select
                  value={editQDifficulty}
                  onChange={(e) => setEditQDifficulty(e.target.value as DifficultyLevel)}
                  className="w-full rounded-xl border border-stone-300 bg-white px-3 py-2 text-xs font-bold"
                >
                  {(['easy', 'medium', 'hard', 'challenge'] as DifficultyLevel[]).map((d) => (
                    <option key={d} value={d}>
                      {DIFFICULTY_LABELS[d]}
                    </option>
                  ))}
                </select>
              </div>
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div>
                <label className="block text-xs font-bold text-stone-700 mb-1">فصل</label>
                <input
                  type="text"
                  value={editChapter}
                  onChange={(e) => setEditChapter(e.target.value)}
                  className="w-full rounded-xl border border-stone-300 px-3 py-2 text-sm"
                />
              </div>
              <div>
                <label className="block text-xs font-bold text-stone-700 mb-1">مبحث</label>
                <input
                  type="text"
                  value={editTopic}
                  onChange={(e) => setEditTopic(e.target.value)}
                  className="w-full rounded-xl border border-stone-300 px-3 py-2 text-sm"
                />
              </div>
            </div>
            <div>
              <label className="block text-xs font-bold text-stone-700 mb-1">صورت سؤال</label>
              <textarea
                rows={3}
                value={editPrompt}
                onChange={(e) => setEditPrompt(e.target.value)}
                className="w-full rounded-xl border border-stone-300 px-3 py-2 text-sm"
                required
              />
            </div>
            {editOptions.length >= 2 && (
              <div className="space-y-2">
                <label className="block text-xs font-bold text-stone-700">گزینه‌های سؤال</label>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                  {editOptions.map((opt, idx) => (
                    <input
                      key={idx}
                      type="text"
                      value={opt}
                      onChange={(e) => {
                        const nextVal = e.target.value;
                        setEditOptions((prev) => prev.map((o, j) => (j === idx ? nextVal : o)));
                        if (editAnswer === opt) setEditAnswer(nextVal);
                      }}
                      placeholder={`گزینه ${formatPersianDigits(idx + 1)}`}
                      className="rounded-xl border border-stone-300 px-3 py-2 text-xs"
                    />
                  ))}
                </div>
              </div>
            )}
            <div>
              <label className="block text-xs font-bold text-stone-700 mb-1">پاسخ صحیح</label>
              <input
                type="text"
                value={editAnswer}
                onChange={(e) => setEditAnswer(e.target.value)}
                className="w-full rounded-xl border border-stone-300 px-3 py-2 text-sm"
                required
              />
            </div>
            <div>
              <label className="block text-xs font-bold text-stone-700 mb-1">راهنما</label>
              <input
                type="text"
                value={editHint}
                onChange={(e) => setEditHint(e.target.value)}
                className="w-full rounded-xl border border-stone-300 px-3 py-2 text-sm"
              />
            </div>
            <div>
              <label className="block text-xs font-bold text-stone-700 mb-1">توضیح آموزشی</label>
              <input
                type="text"
                value={editExplanation}
                onChange={(e) => setEditExplanation(e.target.value)}
                className="w-full rounded-xl border border-stone-300 px-3 py-2 text-sm"
              />
            </div>
            <div className="flex items-center justify-end gap-2 pt-2">
              <button
                type="button"
                disabled={savingEdit}
                onClick={() => setEditingQuestion(null)}
                className="rounded-xl border border-stone-300 px-4 py-2 text-xs font-bold text-stone-700 hover:bg-stone-50 cursor-pointer"
              >
                انصراف
              </button>
              <button
                type="submit"
                disabled={savingEdit}
                className="rounded-xl bg-teal-700 hover:bg-teal-800 px-5 py-2 text-xs font-bold text-white cursor-pointer disabled:opacity-60"
              >
                {savingEdit
                  ? 'در حال ذخیره...'
                  : editQClassId !== ''
                    ? 'ذخیره تغییرات در کلاس'
                    : 'ذخیره و ارسال به صف بررسی'}
              </button>
            </div>
          </form>
        </div>
      )}

      {/* PER-STUDENT AI PROGRESS REPORT MODAL */}
      {aiModalStudent && (
        <div
          role="dialog"
          aria-modal="true"
          className="fixed inset-0 z-50 flex items-center justify-center bg-stone-950/60 p-4 backdrop-blur-xs"
        >
          <div className="w-full max-w-2xl rounded-2xl border border-[#E5DAC5] bg-white p-6 shadow-2xl space-y-4 max-h-[90vh] overflow-y-auto">
            <div className="flex items-start justify-between gap-3">
              <div>
                <h3 className="text-lg font-extrabold text-stone-900 flex items-center gap-2">
                  <Sparkles className="h-5 w-5 text-indigo-700" />
                  <span>گزارش هوشمند پیشرفت «{aiModalStudent.nickname}»</span>
                </h3>
                <p className="text-xs text-stone-500 mt-0.5">
                  تحلیل اختصاصی معلم هوشمند بر اساس عملکرد ثبت‌شده در کلاس و آزمون‌ها
                </p>
              </div>
              <div className="flex items-center gap-2">
                {aiReport && !aiLoading && (
                  <button
                    type="button"
                    onClick={() => handleOpenStudentAiReport(aiModalStudent, true)}
                    className="inline-flex items-center gap-1 rounded-xl border border-indigo-200 bg-indigo-50 hover:bg-indigo-100 px-3 py-1.5 text-xs font-bold text-indigo-800 cursor-pointer whitespace-nowrap"
                  >
                    <RefreshCw className="h-3.5 w-3.5" />
                    <span>بروزرسانی</span>
                  </button>
                )}
                <button
                  type="button"
                  onClick={() => setAiModalStudent(null)}
                  aria-label="بستن"
                  className="rounded-xl p-1.5 text-stone-500 hover:bg-stone-100 cursor-pointer"
                >
                  <X className="h-5 w-5" />
                </button>
              </div>
            </div>

            {aiLoading && <SkeletonLoader variant="compact" />}
            {aiError && <p className="text-sm font-bold text-rose-700">{aiError}</p>}

            {aiReport && !aiLoading && (
              <div className="space-y-3">
                {aiCached && (
                  <p className="text-[11px] font-semibold text-stone-500">
                    بارگذاری‌شده از کش ۲۴ ساعته تحلیل هوشمند
                  </p>
                )}
                <div className="grid grid-cols-1 gap-3">
                  <div className="rounded-xl border border-emerald-200 bg-emerald-50/70 p-4 space-y-1.5">
                    <h4 className="text-sm font-extrabold text-emerald-950 flex items-center gap-1.5">
                      <CheckCircle2 className="h-4 w-4 text-emerald-700" />
                      <span>نقاط قوت</span>
                    </h4>
                    <ul className="space-y-1 text-xs text-emerald-950 list-disc list-inside leading-relaxed">
                      {aiReport.strengths.map((item, idx) => (
                        <li key={idx}>{item}</li>
                      ))}
                    </ul>
                  </div>

                  <div className="rounded-xl border border-amber-200 bg-amber-50/70 p-4 space-y-1.5">
                    <h4 className="text-sm font-extrabold text-amber-950 flex items-center gap-1.5">
                      <AlertCircle className="h-4 w-4 text-amber-700" />
                      <span>مباحث نیازمند تمرین بیشتر</span>
                    </h4>
                    <ul className="space-y-1 text-xs text-amber-950 list-disc list-inside leading-relaxed">
                      {aiReport.needsPractice.map((item, idx) => (
                        <li key={idx}>{item}</li>
                      ))}
                    </ul>
                  </div>

                  <div className="rounded-xl border border-indigo-200 bg-indigo-50/70 p-4 space-y-1.5">
                    <h4 className="text-sm font-extrabold text-indigo-950 flex items-center gap-1.5">
                      <Sparkles className="h-4 w-4 text-indigo-700" />
                      <span>برنامه پیشنهادی هفته آینده</span>
                    </h4>
                    <ul className="space-y-1 text-xs text-indigo-950 list-disc list-inside leading-relaxed">
                      {aiReport.nextWeekPlan.map((item, idx) => (
                        <li key={idx}>{item}</li>
                      ))}
                    </ul>
                  </div>
                </div>
              </div>
            )}
          </div>
        </div>
      )}

      {/* UNIFIED CONFIRMATION MODAL */}
      {confirmAction && (
        <div
          role="dialog"
          aria-modal="true"
          className="fixed inset-0 z-50 flex items-center justify-center bg-stone-950/60 p-4 backdrop-blur-xs"
        >
          <div className="w-full max-w-md rounded-2xl border border-[#E5DAC5] bg-white p-6 shadow-2xl space-y-4">
            <div className="flex items-start gap-3">
              <div
                className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-xl ${
                  confirmAction.kind === 'regen_code'
                    ? 'bg-amber-100 text-amber-700'
                    : 'bg-rose-100 text-rose-700'
                }`}
              >
                <AlertTriangle className="h-5 w-5" />
              </div>
              <div className="space-y-1">
                <h3 className="text-base font-extrabold text-stone-900">{getConfirmTitle()}</h3>
                <p className="text-xs text-stone-600 leading-relaxed">{getConfirmBody()}</p>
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
                onClick={handleExecuteConfirm}
                className={`rounded-xl px-4 py-2 text-xs font-bold text-white cursor-pointer disabled:opacity-60 ${
                  confirmAction.kind === 'regen_code'
                    ? 'bg-amber-600 hover:bg-amber-700'
                    : 'bg-rose-700 hover:bg-rose-800'
                }`}
              >
                {confirmBusy
                  ? 'در حال انجام...'
                  : confirmAction.kind === 'regen_code'
                    ? 'بله، کد جدید بساز'
                    : 'بله، انجام شود'}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
