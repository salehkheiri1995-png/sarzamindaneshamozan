import React from 'react';
import { Clock, KeyRound, ShieldCheck, Trash2 } from 'lucide-react';
import { DbUser, StudentProfile } from '../../../context/AuthContext';
import { ChangePasswordCard } from '../ChangePasswordCard';
import { ParentConfirmAction } from './types';

interface ParentAccountTabProps {
  dbUser: DbUser | null;
  activeStudent: StudentProfile;
  childNickname: string;
  childUsername: string;
  childPassword: string;
  savingCreds: boolean;
  credMsg: string | null;
  onChangeNickname: (v: string) => void;
  onChangeUsername: (v: string) => void;
  onChangePassword: (v: string) => void;
  onSaveProfileAndCreds: (e: React.FormEvent) => void;
  onRequestConfirm: (action: ParentConfirmAction) => void;
  onRefreshProfile: () => void;
}

export function ParentAccountTab({
  dbUser,
  activeStudent,
  childNickname,
  childUsername,
  childPassword,
  savingCreds,
  credMsg,
  onChangeNickname,
  onChangeUsername,
  onChangePassword,
  onSaveProfileAndCreds,
  onRequestConfirm,
  onRefreshProfile,
}: ParentAccountTabProps) {
  const isApproved = dbUser ? dbUser.role === 'admin' || dbUser.teacherApproved : false;

  return (
    <div className="space-y-6">
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        {/* Child Profile & Login Credentials */}
        <form
          onSubmit={onSaveProfileAndCreds}
          className="lg:col-span-6 rounded-2xl border border-[#E5DAC5] bg-white p-6 space-y-5"
        >
          <div>
            <h3 className="text-base sm:text-lg font-extrabold text-stone-900 flex items-center gap-2">
              <KeyRound className="h-5 w-5 text-amber-700 shrink-0" />
              <span>مشخصات و اطلاعات ورود فرزند ({activeStudent.nickname})</span>
            </h3>
            <p className="text-xs text-stone-500 mt-0.5">
              با تنظیم نام کاربری و رمز عبور، فرزندتان می‌تواند از درگاه «ورود دانش‌آموز» مستقیم وارد دنیای بازی خود شود.
            </p>
          </div>

          <div className="space-y-3.5">
            <div>
              <label className="block text-xs font-bold text-stone-700 mb-1">
                نام نمایشی / لقب قهرمان
              </label>
              <input
                type="text"
                value={childNickname}
                onChange={(e) => onChangeNickname(e.target.value)}
                className="w-full rounded-xl border border-stone-300 px-3.5 py-2.5 text-sm font-bold focus:border-teal-700 focus:outline-none"
                required
              />
            </div>

            <div>
              <label className="block text-xs font-bold text-stone-700 mb-1">
                نام کاربری دانش‌آموز (انگلیسی)
              </label>
              <input
                type="text"
                dir="ltr"
                value={childUsername}
                onChange={(e) => onChangeUsername(e.target.value)}
                placeholder="مثلاً: aria_hero"
                className="w-full rounded-xl border border-stone-300 px-3.5 py-2.5 text-sm font-mono text-left focus:border-teal-700 focus:outline-none"
              />
            </div>

            <div>
              <label className="block text-xs font-bold text-stone-700 mb-1">
                {activeStudent.hasPassword
                  ? 'تغییر رمز عبور دانش‌آموز (خالی = بدون تغییر)'
                  : 'تعیین رمز عبور دانش‌آموز (حداقل ۴ کاراکتر)'}
              </label>
              <input
                type="password"
                dir="ltr"
                value={childPassword}
                onChange={(e) => onChangePassword(e.target.value)}
                placeholder="••••"
                className="w-full rounded-xl border border-stone-300 px-3.5 py-2.5 text-sm font-mono text-left focus:border-teal-700 focus:outline-none"
              />
            </div>
          </div>

          {credMsg && <p className="text-xs font-bold text-emerald-700">{credMsg}</p>}

          <div className="flex flex-wrap items-center gap-2.5 pt-1">
            <button
              type="submit"
              disabled={savingCreds}
              className="flex-1 rounded-xl bg-teal-700 hover:bg-teal-800 disabled:opacity-60 py-2.5 px-4 text-sm font-bold text-white cursor-pointer whitespace-nowrap transition-colors"
            >
              {savingCreds ? 'در حال ذخیره...' : 'ذخیره مشخصات و رمز فرزند'}
            </button>
            <button
              type="button"
              onClick={() =>
                onRequestConfirm({
                  kind: 'delete_student',
                  studentId: activeStudent.id,
                  nickname: activeStudent.nickname,
                })
              }
              className="inline-flex items-center gap-1.5 rounded-xl border border-rose-300 px-3.5 py-2.5 text-xs font-bold text-rose-700 hover:bg-rose-50 cursor-pointer whitespace-nowrap shrink-0 transition-colors"
            >
              <Trash2 className="h-4 w-4" />
              <span>حذف پروفایل</span>
            </button>
          </div>
        </form>

        {/* Parent Account Status & Password */}
        <div className="lg:col-span-6 space-y-5">
          {dbUser && (
            <div
              className={`rounded-2xl border px-4 py-3.5 text-xs sm:text-sm font-bold flex items-center gap-2.5 ${
                isApproved
                  ? 'border-emerald-200 bg-emerald-50 text-emerald-950'
                  : 'border-amber-200 bg-amber-50 text-amber-950'
              }`}
            >
              {isApproved ? (
                <ShieldCheck className="h-5 w-5 text-emerald-700 shrink-0" />
              ) : (
                <Clock className="h-5 w-5 text-amber-700 shrink-0" />
              )}
              <span className="leading-relaxed">
                {isApproved
                  ? 'وضعیت حساب والدین: تأییدشده توسط مدیر سامانه'
                  : 'وضعیت حساب والدین: در انتظار تأیید مدیر سامانه (امکانات مدیریت فرزند هم‌اکنون فعال است)'}
              </span>
            </div>
          )}

          <ChangePasswordCard
            hasPassword={dbUser?.hasPassword}
            onChanged={onRefreshProfile}
          />
        </div>
      </div>
    </div>
  );
}
