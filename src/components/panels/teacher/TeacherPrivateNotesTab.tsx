import React, { useEffect, useMemo, useState } from 'react';
import { formatPersianDigits } from '../../../shared/curriculum';
import { apiFetch } from '../../../lib/api';
import { soundEngine } from '../../../lib/sound';
import { useToast } from '../../../context/ToastContext';
import {
  TeacherClassroomRow,
  TeacherEnrollmentRow,
  TeacherPrivateNoteRow,
  TeacherStudentStatRow,
} from './types';
import {
  AlertCircle,
  CheckCircle2,
  FileText,
  Lock,
  Pencil,
  Plus,
  Save,
  Search,
  Trash2,
  Users,
  X,
} from 'lucide-react';

interface TeacherPrivateNotesTabProps {
  classrooms: TeacherClassroomRow[];
  enrollments: TeacherEnrollmentRow[];
  studentStats: TeacherStudentStatRow[];
  notes: TeacherPrivateNoteRow[];
  initialStudentId?: number | null;
  onRefresh: () => Promise<void> | void;
}

type NoteCategory = 'observation' | 'strength' | 'weakness';

const CATEGORY_META: Record<
  NoteCategory,
  { label: string; badgeClass: string; Icon: React.ComponentType<{ className?: string }> }
> = {
  observation: {
    label: 'یادداشت کلی و برنامه آموزشی',
    badgeClass: 'border-indigo-200 bg-indigo-50/60 text-indigo-900',
    Icon: FileText,
  },
  strength: {
    label: 'نقطه قوت برجسته',
    badgeClass: 'border-emerald-200 bg-emerald-50/70 text-emerald-900',
    Icon: CheckCircle2,
  },
  weakness: {
    label: 'نقطه ضعف و نیازمند پیگیری',
    badgeClass: 'border-amber-200 bg-amber-50/70 text-amber-950',
    Icon: AlertCircle,
  },
};

function formatPersianTimestamp(value: string): string {
  const d = new Date(value);
  if (Number.isNaN(d.getTime())) return '';
  try {
    return new Intl.DateTimeFormat('fa-IR', {
      year: 'numeric',
      month: 'short',
      day: 'numeric',
      hour: '2-digit',
      minute: '2-digit',
    }).format(d);
  } catch {
    return value;
  }
}

export function TeacherPrivateNotesTab({
  classrooms,
  enrollments,
  studentStats,
  notes,
  initialStudentId,
  onRefresh,
}: TeacherPrivateNotesTabProps) {
  const { showToast } = useToast();

  // Deduplicate enrolled students across teacher's classrooms
  const uniqueStudents = useMemo(() => {
    const classNameMap = new Map(classrooms.map((c) => [c.id, c.name]));
    const map = new Map<
      number,
      {
        studentId: number;
        nickname: string;
        gradeId: number;
        classroomIds: number[];
        classroomNames: string[];
        correctRate: number;
        weakTopics: string[];
      }
    >();

    for (const en of enrollments) {
      const clsName = classNameMap.get(en.classroomId) || '';
      const existing = map.get(en.studentId);
      const stat = studentStats.find(
        (s) => s.studentId === en.studentId && s.classroomId === en.classroomId
      );
      if (!existing) {
        map.set(en.studentId, {
          studentId: en.studentId,
          nickname: en.nickname,
          gradeId: en.gradeId,
          classroomIds: [en.classroomId],
          classroomNames: clsName ? [clsName] : [],
          correctRate: stat?.correctRate ?? 0,
          weakTopics: stat?.weakTopics || [],
        });
      } else {
        if (!existing.classroomIds.includes(en.classroomId)) {
          existing.classroomIds.push(en.classroomId);
          if (clsName) existing.classroomNames.push(clsName);
        }
        if (stat?.weakTopics?.length) {
          existing.weakTopics = [...new Set([...existing.weakTopics, ...stat.weakTopics])].slice(
            0,
            4
          );
        }
      }
    }
    return [...map.values()];
  }, [classrooms, enrollments, studentStats]);

  const [classFilter, setClassFilter] = useState<number | 'all'>('all');
  const [studentSearch, setStudentSearch] = useState('');
  const [selectedStudentId, setSelectedStudentId] = useState<number | null>(
    initialStudentId ?? uniqueStudents[0]?.studentId ?? null
  );

  // Form state (supports both create & edit)
  const [editingNoteId, setEditingNoteId] = useState<number | null>(null);
  const [category, setCategory] = useState<NoteCategory>('observation');
  const [strengthsText, setStrengthsText] = useState('');
  const [weaknessesText, setWeaknessesText] = useState('');
  const [noteText, setNoteText] = useState('');
  const [saving, setSaving] = useState(false);

  // Filter within selected student's notes
  const [noteFilter, setNoteFilter] = useState<'all' | NoteCategory>('all');
  const [confirmDeleteId, setConfirmDeleteId] = useState<number | null>(null);
  const [deletingId, setDeletingId] = useState<number | null>(null);

  useEffect(() => {
    if (initialStudentId && uniqueStudents.some((s) => s.studentId === initialStudentId)) {
      setSelectedStudentId(initialStudentId);
      setEditingNoteId(null);
      setConfirmDeleteId(null);
    }
  }, [initialStudentId, uniqueStudents]);

  useEffect(() => {
    if (
      uniqueStudents.length > 0 &&
      (selectedStudentId === null || !uniqueStudents.some((s) => s.studentId === selectedStudentId))
    ) {
      setSelectedStudentId(uniqueStudents[0].studentId);
    }
  }, [uniqueStudents, selectedStudentId]);

  const filteredStudents = useMemo(() => {
    const q = studentSearch.trim().toLowerCase();
    return uniqueStudents.filter((s) => {
      if (classFilter !== 'all' && !s.classroomIds.includes(classFilter)) return false;
      if (q && !s.nickname.toLowerCase().includes(q)) return false;
      return true;
    });
  }, [uniqueStudents, classFilter, studentSearch]);

  const selectedStudent = useMemo(
    () => uniqueStudents.find((s) => s.studentId === selectedStudentId) || null,
    [uniqueStudents, selectedStudentId]
  );

  const noteCountsByStudent = useMemo(() => {
    const map = new Map<number, number>();
    for (const n of notes) {
      map.set(n.studentId, (map.get(n.studentId) || 0) + 1);
    }
    return map;
  }, [notes]);

  const selectedStudentNotes = useMemo(() => {
    if (!selectedStudent) return [];
    return notes.filter((n) => {
      if (n.studentId !== selectedStudent.studentId) return false;
      if (noteFilter !== 'all' && n.category !== noteFilter) return false;
      return true;
    });
  }, [notes, selectedStudent, noteFilter]);

  const resetForm = () => {
    setEditingNoteId(null);
    setCategory('observation');
    setStrengthsText('');
    setWeaknessesText('');
    setNoteText('');
  };

  const handleStartEdit = (note: TeacherPrivateNoteRow) => {
    soundEngine.playClick();
    setEditingNoteId(note.id);
    setCategory(note.category);
    setStrengthsText(note.strengthsText || '');
    setWeaknessesText(note.weaknessesText || '');
    setNoteText(note.noteText || '');
    setConfirmDeleteId(null);
  };

  const handleSaveNote = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedStudent) return;
    if (!strengthsText.trim() && !weaknessesText.trim() && !noteText.trim()) {
      showToast('لطفاً حداقل یکی از فیلدهای نقاط قوت، نقاط ضعف یا شرح یادداشت را تکمیل کنید.', 'error');
      return;
    }

    setSaving(true);
    try {
      if (editingNoteId !== null) {
        await apiFetch(`/api/teacher/private-notes/${editingNoteId}`, {
          method: 'PATCH',
          body: JSON.stringify({
            category,
            strengthsText: strengthsText.trim(),
            weaknessesText: weaknessesText.trim(),
            noteText: noteText.trim(),
          }),
        });
        soundEngine.playCorrect();
        showToast('یادداشت خصوصی معلم با موفقیت ویرایش شد.', 'success');
      } else {
        await apiFetch('/api/teacher/private-notes', {
          method: 'POST',
          body: JSON.stringify({
            studentId: selectedStudent.studentId,
            category,
            strengthsText: strengthsText.trim(),
            weaknessesText: weaknessesText.trim(),
            noteText: noteText.trim(),
          }),
        });
        soundEngine.playCorrect();
        showToast(`یادداشت خصوصی برای «${selectedStudent.nickname}» ثبت شد.`, 'success');
      }
      resetForm();
      await onRefresh();
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'ذخیره یادداشت خصوصی انجام نشد.', 'error');
    } finally {
      setSaving(false);
    }
  };

  const handleConfirmDelete = async (noteId: number) => {
    setDeletingId(noteId);
    try {
      await apiFetch(`/api/teacher/private-notes/${noteId}`, { method: 'DELETE' });
      soundEngine.playClick();
      if (editingNoteId === noteId) resetForm();
      setConfirmDeleteId(null);
      showToast('یادداشت خصوصی حذف شد.', 'info');
      await onRefresh();
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'حذف یادداشت ناموفق بود.', 'error');
    } finally {
      setDeletingId(null);
    }
  };

  return (
    <div className="space-y-6">
      {/* Confidentiality Notice Banner */}
      <div className="rounded-2xl border border-stone-300 bg-stone-900 text-stone-100 p-5 flex flex-wrap items-start justify-between gap-4">
        <div className="flex items-start gap-3">
          <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-amber-500/20 text-amber-300">
            <Lock className="h-5 w-5" />
          </div>
          <div className="space-y-1">
            <h3 className="text-base sm:text-lg font-extrabold text-white">
              دفترچه یادداشت‌های خصوصی معلم (محرمانه)
            </h3>
            <p className="text-xs sm:text-sm text-stone-300 leading-relaxed max-w-3xl">
              یادداشت‌های این بخش درباره نقاط قوت، نقاط ضعف و مشاهدات کلاسی کاملاً خصوصی هستند و فقط برای
              حساب خود شما نمایش داده می‌شوند؛ دانش‌آموزان، والدین و سایر معلمان به این یادداشت‌ها دسترسی ندارند.
            </p>
          </div>
        </div>
        <div className="text-xs font-bold text-amber-300 tabular-nums whitespace-nowrap">
          مجموع یادداشت‌های من: {formatPersianDigits(notes.length)} مورد
        </div>
      </div>

      {uniqueStudents.length === 0 ? (
        <div className="rounded-2xl border border-[#E5DAC5] bg-white p-10 text-center space-y-2">
          <Users className="h-10 w-10 text-teal-700 mx-auto" />
          <p className="text-base font-bold text-stone-800">
            هنوز دانش‌آموزی در کلاس‌های شما عضو نشده است.
          </p>
          <p className="text-xs sm:text-sm text-stone-500">
            پس از عضویت دانش‌آموزان در کلاس‌هایتان، می‌توانید برای هر دانش‌آموز یادداشت خصوصی ثبت کنید.
          </p>
        </div>
      ) : (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
          {/* Student Selector Column */}
          <aside className="lg:col-span-4 rounded-2xl border border-[#E5DAC5] bg-white p-4 space-y-3">
            <div className="space-y-2.5">
              <div className="flex items-center justify-between gap-2">
                <h4 className="text-sm font-extrabold text-stone-900">فهرست دانش‌آموزان</h4>
                <span className="text-xs font-bold text-stone-500 tabular-nums">
                  {formatPersianDigits(filteredStudents.length)} نفر
                </span>
              </div>

              <div className="relative">
                <Search className="h-4 w-4 text-stone-400 absolute right-3 top-1/2 -translate-y-1/2" />
                <input
                  type="text"
                  value={studentSearch}
                  onChange={(e) => setStudentSearch(e.target.value)}
                  placeholder="جستجوی نام دانش‌آموز..."
                  className="w-full rounded-xl border border-stone-300 pr-9 pl-3 py-2 text-xs"
                />
              </div>

              {classrooms.length > 1 && (
                <select
                  value={classFilter}
                  onChange={(e) =>
                    setClassFilter(e.target.value === 'all' ? 'all' : Number(e.target.value))
                  }
                  className="w-full rounded-xl border border-stone-300 bg-white px-3 py-2 text-xs font-bold"
                >
                  <option value="all">همه کلاس‌های من</option>
                  {classrooms.map((c) => (
                    <option key={c.id} value={c.id}>
                      {c.name}
                    </option>
                  ))}
                </select>
              )}
            </div>

            <div className="space-y-2 max-h-[520px] overflow-y-auto pl-0.5">
              {filteredStudents.length === 0 ? (
                <p className="text-xs text-stone-500 py-4 text-center">
                  دانش‌آموزی با این جستجو یافت نشد.
                </p>
              ) : (
                filteredStudents.map((st) => {
                  const isSelected = st.studentId === selectedStudent?.studentId;
                  const count = noteCountsByStudent.get(st.studentId) || 0;
                  return (
                    <button
                      key={st.studentId}
                      type="button"
                      onClick={() => {
                        soundEngine.playClick();
                        setSelectedStudentId(st.studentId);
                        resetForm();
                        setConfirmDeleteId(null);
                      }}
                      className={`w-full rounded-xl border p-3 text-right transition-colors cursor-pointer space-y-1 ${
                        isSelected
                          ? 'border-teal-600 bg-teal-50/60'
                          : 'border-[#EFE6D5] bg-[#FBF7EF]/60 hover:border-amber-400'
                      }`}
                    >
                      <div className="flex items-center justify-between gap-2">
                        <span className="text-sm font-extrabold text-stone-900">{st.nickname}</span>
                        <span className="text-[11px] font-bold text-teal-800 tabular-nums whitespace-nowrap">
                          {formatPersianDigits(count)} یادداشت
                        </span>
                      </div>
                      <p className="text-[11px] text-stone-500 truncate">
                        پایه {formatPersianDigits(st.gradeId)}
                        {st.classroomNames.length > 0 ? ` · ${st.classroomNames.join('، ')}` : ''}
                      </p>
                    </button>
                  );
                })
              )}
            </div>
          </aside>

          {/* Selected Student Notes Workspace */}
          <div className="lg:col-span-8 space-y-5">
            {selectedStudent && (
              <>
                {/* Create / Edit Note Form */}
                <form
                  onSubmit={handleSaveNote}
                  className="rounded-2xl border border-[#E5DAC5] bg-white p-5 sm:p-6 space-y-4"
                >
                  <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[#F1E8D8] pb-3">
                    <div>
                      <h4 className="text-base font-extrabold text-stone-900 flex items-center gap-2">
                        {editingNoteId !== null ? (
                          <Pencil className="h-4 w-4 text-amber-700" />
                        ) : (
                          <Plus className="h-4 w-4 text-teal-700" />
                        )}
                        <span>
                          {editingNoteId !== null
                            ? `ویرایش یادداشت خصوصی برای «${selectedStudent.nickname}»`
                            : `ثبت یادداشت خصوصی جدید برای «${selectedStudent.nickname}»`}
                        </span>
                      </h4>
                      <p className="text-xs text-stone-500 mt-0.5 tabular-nums">
                        دقت عملکرد در کلاس: {formatPersianDigits(selectedStudent.correctRate)}٪
                        {selectedStudent.weakTopics.length > 0 &&
                          ` · مباحث نیازمند مرور خودکار: ${selectedStudent.weakTopics.join('، ')}`}
                      </p>
                    </div>

                    {editingNoteId !== null && (
                      <button
                        type="button"
                        onClick={resetForm}
                        className="inline-flex items-center gap-1 rounded-lg border border-stone-300 px-3 py-1.5 text-xs font-bold text-stone-700 hover:bg-stone-50 cursor-pointer whitespace-nowrap"
                      >
                        <X className="h-3.5 w-3.5" />
                        <span>انصراف از ویرایش</span>
                      </button>
                    )}
                  </div>

                  {/* Category Selector */}
                  <div className="space-y-1.5">
                    <label className="block text-xs font-bold text-stone-700">دسته‌بندی یادداشت</label>
                    <div className="flex flex-wrap gap-1.5 rounded-xl bg-[#EFE6D5] p-1">
                      {(['observation', 'strength', 'weakness'] as NoteCategory[]).map((cat) => {
                        const meta = CATEGORY_META[cat];
                        const Icon = meta.Icon;
                        return (
                          <button
                            key={cat}
                            type="button"
                            onClick={() => {
                              soundEngine.playClick();
                              setCategory(cat);
                            }}
                            className={`inline-flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-bold transition-colors cursor-pointer whitespace-nowrap ${
                              category === cat
                                ? 'bg-white text-stone-950 shadow-xs'
                                : 'text-stone-700 hover:text-stone-950'
                            }`}
                          >
                            <Icon className="h-3.5 w-3.5 shrink-0" />
                            <span>{meta.label}</span>
                          </button>
                        );
                      })}
                    </div>
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
                    <div>
                      <label className="block text-xs font-bold text-emerald-900 mb-1">
                        نقاط قوت مشاهده‌شده (اختیاری)
                      </label>
                      <input
                        type="text"
                        value={strengthsText}
                        onChange={(e) => setStrengthsText(e.target.value)}
                        placeholder="مثلاً: دقت بالا در حل مسائل ضرب، مشارکت فعال در کلاس"
                        className="w-full rounded-xl border border-emerald-200 bg-emerald-50/30 px-3.5 py-2.5 text-xs sm:text-sm"
                      />
                    </div>
                    <div>
                      <label className="block text-xs font-bold text-amber-900 mb-1">
                        نقاط ضعف و موارد نیازمند تقویت (اختیاری)
                      </label>
                      <input
                        type="text"
                        value={weaknessesText}
                        onChange={(e) => setWeaknessesText(e.target.value)}
                        placeholder="مثلاً: عجله در خواندن صورت سؤال‌های کسر، نیاز به تمرین املا"
                        className="w-full rounded-xl border border-amber-200 bg-amber-50/30 px-3.5 py-2.5 text-xs sm:text-sm"
                      />
                    </div>
                  </div>

                  <div>
                    <label className="block text-xs font-bold text-stone-700 mb-1">
                      شرح کامل یادداشت خصوصی معلم
                    </label>
                    <textarea
                      rows={3}
                      value={noteText}
                      onChange={(e) => setNoteText(e.target.value)}
                      placeholder="مشاهدات کلاسی، راهکارهای تدریس برای جلسات آینده، نکات رفتاری یا انگیزشی..."
                      className="w-full rounded-xl border border-stone-300 px-3.5 py-2.5 text-sm"
                    />
                  </div>

                  <div className="flex flex-wrap items-center justify-between gap-3 pt-1">
                    <span className="inline-flex items-center gap-1.5 text-[11px] font-semibold text-stone-500">
                      <Lock className="h-3.5 w-3.5 text-stone-400 shrink-0" />
                      <span>این یادداشت هرگز در پنل والدین یا دانش‌آموز نمایش داده نمی‌شود.</span>
                    </span>
                    <button
                      type="submit"
                      disabled={saving}
                      className="inline-flex items-center gap-1.5 rounded-xl bg-teal-700 hover:bg-teal-800 disabled:opacity-60 px-5 py-2.5 text-xs sm:text-sm font-bold text-white cursor-pointer whitespace-nowrap"
                    >
                      <Save className="h-4 w-4" />
                      <span>
                        {saving
                          ? 'در حال ذخیره...'
                          : editingNoteId !== null
                            ? 'ذخیره ویرایش یادداشت'
                            : 'ذخیره یادداشت خصوصی'}
                      </span>
                    </button>
                  </div>
                </form>

                {/* Notes List for Selected Student */}
                <div className="rounded-2xl border border-[#E5DAC5] bg-white p-5 sm:p-6 space-y-4">
                  <div className="flex flex-wrap items-center justify-between gap-3">
                    <h4 className="text-sm sm:text-base font-extrabold text-stone-900">
                      سوابق یادداشت‌های خصوصی «{selectedStudent.nickname}» (
                      {formatPersianDigits(selectedStudentNotes.length)})
                    </h4>

                    <div className="flex flex-wrap items-center gap-1 rounded-xl bg-[#EFE6D5] p-1">
                      {(
                        [
                          ['all', 'همه'],
                          ['strength', 'نقاط قوت'],
                          ['weakness', 'نقاط ضعف'],
                          ['observation', 'مشاهدات'],
                        ] as const
                      ).map(([k, label]) => (
                        <button
                          key={k}
                          type="button"
                          onClick={() => {
                            soundEngine.playClick();
                            setNoteFilter(k);
                          }}
                          className={`rounded-lg px-2.5 py-1 text-xs font-bold transition-colors cursor-pointer whitespace-nowrap ${
                            noteFilter === k
                              ? 'bg-white text-stone-950 shadow-xs'
                              : 'text-stone-700 hover:text-stone-950'
                          }`}
                        >
                          {label}
                        </button>
                      ))}
                    </div>
                  </div>

                  {selectedStudentNotes.length === 0 ? (
                    <div className="rounded-xl border border-dashed border-[#E5DAC5] bg-[#FBF7EF] p-6 text-center text-xs sm:text-sm text-stone-500">
                      هنوز یادداشت خصوصی برای «{selectedStudent.nickname}» در این دسته ثبت نشده است.
                    </div>
                  ) : (
                    <div className="space-y-3">
                      {selectedStudentNotes.map((note) => {
                        const meta = CATEGORY_META[note.category] || CATEGORY_META.observation;
                        const CatIcon = meta.Icon;
                        const isConfirmingDelete = confirmDeleteId === note.id;
                        return (
                          <div
                            key={note.id}
                            className="rounded-2xl border border-[#EFE6D5] bg-[#FBF7EF] p-4 space-y-2.5"
                          >
                            <div className="flex flex-wrap items-center justify-between gap-2">
                              <div className="flex flex-wrap items-center gap-2 text-xs">
                                <span
                                  className={`inline-flex items-center gap-1 rounded-lg border px-2.5 py-1 font-extrabold ${meta.badgeClass}`}
                                >
                                  <CatIcon className="h-3.5 w-3.5 shrink-0" />
                                  <span>{meta.label}</span>
                                </span>
                                <span className="text-[11px] font-semibold text-stone-500 tabular-nums">
                                  {formatPersianTimestamp(note.updatedAt || note.createdAt)}
                                </span>
                              </div>

                              <div className="flex items-center gap-1.5">
                                <button
                                  type="button"
                                  onClick={() => handleStartEdit(note)}
                                  className="inline-flex items-center gap-1 rounded-lg border border-stone-300 bg-white hover:bg-stone-50 px-2.5 py-1 text-xs font-bold text-stone-700 cursor-pointer whitespace-nowrap"
                                >
                                  <Pencil className="h-3 w-3" />
                                  <span>ویرایش</span>
                                </button>
                                {!isConfirmingDelete ? (
                                  <button
                                    type="button"
                                    onClick={() => setConfirmDeleteId(note.id)}
                                    className="inline-flex items-center gap-1 rounded-lg border border-rose-200 bg-white hover:bg-rose-50 px-2.5 py-1 text-xs font-bold text-rose-700 cursor-pointer whitespace-nowrap"
                                  >
                                    <Trash2 className="h-3 w-3" />
                                    <span>حذف</span>
                                  </button>
                                ) : (
                                  <div className="flex items-center gap-1">
                                    <button
                                      type="button"
                                      disabled={deletingId === note.id}
                                      onClick={() => handleConfirmDelete(note.id)}
                                      className="rounded-lg bg-rose-700 hover:bg-rose-800 px-2.5 py-1 text-xs font-bold text-white cursor-pointer whitespace-nowrap"
                                    >
                                      {deletingId === note.id ? '...' : 'تأیید حذف'}
                                    </button>
                                    <button
                                      type="button"
                                      onClick={() => setConfirmDeleteId(null)}
                                      className="rounded-lg border border-stone-300 bg-white px-2 py-1 text-xs font-bold text-stone-600 cursor-pointer"
                                    >
                                      لغو
                                    </button>
                                  </div>
                                )}
                              </div>
                            </div>

                            {(note.strengthsText || note.weaknessesText) && (
                              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5 text-xs">
                                {note.strengthsText && (
                                  <div className="rounded-xl border border-emerald-200 bg-emerald-50/70 px-3 py-2">
                                    <p className="font-extrabold text-emerald-900">نقاط قوت:</p>
                                    <p className="mt-0.5 text-stone-800 leading-relaxed">
                                      {note.strengthsText}
                                    </p>
                                  </div>
                                )}
                                {note.weaknessesText && (
                                  <div className="rounded-xl border border-amber-200 bg-amber-50/70 px-3 py-2">
                                    <p className="font-extrabold text-amber-900">نقاط ضعف:</p>
                                    <p className="mt-0.5 text-stone-800 leading-relaxed">
                                      {note.weaknessesText}
                                    </p>
                                  </div>
                                )}
                              </div>
                            )}

                            {note.noteText && (
                              <p className="rounded-xl border border-[#E5DAC5] bg-white px-3.5 py-2.5 text-xs sm:text-sm text-stone-800 leading-relaxed whitespace-pre-wrap">
                                {note.noteText}
                              </p>
                            )}
                          </div>
                        );
                      })}
                    </div>
                  )}
                </div>
              </>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
