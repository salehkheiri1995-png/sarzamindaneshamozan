import React from 'react';
import {
  TeacherArcadePackRow,
  getArcadeSubjectTitle,
} from '../../../shared/arcadePacks';
import { formatPersianDigits } from '../../../shared/curriculum';
import { soundEngine } from '../../../lib/sound';
import { CheckCircle2, GraduationCap } from 'lucide-react';

interface TeacherPackSelectorProps {
  customPacks?: TeacherArcadePackRow[];
  selectedPackId: number | null;
  onSelectPack: (packId: number | null) => void;
}

export function TeacherPackSelector({
  customPacks,
  selectedPackId,
  onSelectPack,
}: TeacherPackSelectorProps) {
  if (!customPacks || customPacks.length === 0) return null;

  return (
    <div className="rounded-2xl border border-[#E5DAC5] bg-[#FDFBF7] p-4 space-y-3">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <p className="text-xs font-extrabold text-stone-900 flex items-center gap-1.5">
          <GraduationCap className="h-4 w-4 text-teal-700" />
          <span>انتخاب بسته بازی (مراحل استاندارد یا طراحی معلم)</span>
        </p>
        <span className="text-[11px] font-bold text-stone-500">
          روی گزینه دلخواه بزنید و بازی را شروع کنید
        </span>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
        <button
          type="button"
          onClick={() => {
            soundEngine.playClick();
            onSelectPack(null);
          }}
          className={`rounded-xl border p-3 text-right transition-colors cursor-pointer ${
            selectedPackId === null
              ? 'border-teal-700 bg-teal-50/80 text-stone-900'
              : 'border-[#E5DAC5] bg-white text-stone-700 hover:bg-stone-50'
          }`}
        >
          <div className="flex items-center justify-between gap-2">
            <span className="text-xs font-extrabold">مراحل استاندارد بازی</span>
            {selectedPackId === null && <CheckCircle2 className="h-4 w-4 text-teal-700 shrink-0" />}
          </div>
          <p className="text-[11px] text-stone-500 mt-0.5">محتوای اصلی بازی برای پایه انتخابی</p>
        </button>

        {customPacks.map((pack) => {
          const isSelected = selectedPackId === pack.id;
          return (
            <button
              key={pack.id}
              type="button"
              onClick={() => {
                soundEngine.playClick();
                onSelectPack(pack.id);
              }}
              className={`rounded-xl border p-3 text-right transition-colors cursor-pointer ${
                isSelected
                  ? 'border-amber-500 bg-amber-50/90 text-stone-900'
                  : 'border-[#E5DAC5] bg-white text-stone-700 hover:bg-stone-50'
              }`}
            >
              <div className="flex items-center justify-between gap-2">
                <span className="text-xs font-extrabold truncate">{pack.title}</span>
                {isSelected && <CheckCircle2 className="h-4 w-4 text-amber-600 shrink-0" />}
              </div>
              <p className="text-[11px] text-stone-500 mt-0.5 truncate tabular-nums">
                طراحی {pack.teacherName || 'معلم کلاس'} · {getArcadeSubjectTitle(pack.bookId)} · پایه{' '}
                {formatPersianDigits(pack.gradeId)}
                {pack.classroomName ? ` · کلاس ${pack.classroomName}` : ''}
              </p>
            </button>
          );
        })}
      </div>
    </div>
  );
}
