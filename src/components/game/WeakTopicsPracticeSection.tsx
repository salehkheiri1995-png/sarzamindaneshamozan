import React, { useMemo, useState } from 'react';
import { MissionItem, StudentWorldData } from '../../types/game';
import {
  DIFFICULTY_LABELS,
  QUESTION_TYPE_LABELS,
  REALMS,
  formatPersianDigits,
} from '../../shared/curriculum';
import { soundEngine } from '../../lib/sound';
import {
  AlertCircle,
  BookOpen,
  CheckCircle2,
  Compass,
  Play,
  Target,
  TrendingUp,
} from 'lucide-react';

interface WeakTopicsPracticeSectionProps {
  worldData: StudentWorldData;
  onSelectMission: (mission: MissionItem) => void;
}

interface TopicAnalysis {
  key: string;
  bookId: string;
  bookTitle: string;
  realmName: string;
  accentHex: string;
  topicId: string;
  totalAttempts: number;
  correctAttempts: number;
  wrongAttempts: number;
  recentWrongCount: number;
  accuracyPct: number;
  needsReviewDue: boolean;
  priorityScore: number;
  matchingMissions: MissionItem[];
}

export function WeakTopicsPracticeSection({
  worldData,
  onSelectMission,
}: WeakTopicsPracticeSectionProps) {
  const [selectedTopicKey, setSelectedTopicKey] = useState<string>('all');

  const analysis = useMemo(() => {
    const attempts = [...(worldData.attempts || [])].sort((a, b) => {
      const ta = new Date(a.createdAt).getTime();
      const tb = new Date(b.createdAt).getTime();
      return (Number.isNaN(tb) ? 0 : tb) - (Number.isNaN(ta) ? 0 : ta);
    });

    const recentSlice = attempts.slice(0, 40);
    const nowMs = Date.now();
    const topicMap = new Map<
      string,
      {
        bookId: string;
        topicId: string;
        total: number;
        correct: number;
        wrong: number;
        recentWrong: number;
        latestIsWrong: boolean;
        needsReviewDue: boolean;
      }
    >();

    recentSlice.forEach((att, idx) => {
      const key = `${att.bookId}::${att.topicId}`;
      const existing = topicMap.get(key);
      const isRecent = idx < 15;
      const reviewMs = att.nextReviewAt ? new Date(att.nextReviewAt).getTime() : NaN;
      const reviewDue = !Number.isNaN(reviewMs) && reviewMs <= nowMs;

      if (!existing) {
        topicMap.set(key, {
          bookId: att.bookId,
          topicId: att.topicId,
          total: 1,
          correct: att.isCorrect ? 1 : 0,
          wrong: att.isCorrect ? 0 : 1,
          recentWrong: !att.isCorrect && isRecent ? 1 : 0,
          latestIsWrong: !att.isCorrect,
          needsReviewDue: reviewDue || !att.isCorrect,
        });
      } else {
        existing.total += 1;
        if (att.isCorrect) existing.correct += 1;
        else existing.wrong += 1;
        if (!att.isCorrect && isRecent) existing.recentWrong += 1;
        if (reviewDue) existing.needsReviewDue = true;
      }
    });

    const weakTopics: TopicAnalysis[] = [];
    const masteredTopics: TopicAnalysis[] = [];

    for (const [key, stats] of topicMap.entries()) {
      const realm = REALMS.find((r) => r.bookId === stats.bookId) || REALMS[0];
      const accuracyPct = Math.round((stats.correct / Math.max(1, stats.total)) * 100);

      // Matching missions: exact (bookId + topicId) uncompleted first, then exact completed, then same book uncompleted
      const exactUncompleted = worldData.missions.filter(
        (m) => m.bookId === stats.bookId && m.topicId === stats.topicId && !m.completed
      );
      const exactCompleted = worldData.missions.filter(
        (m) => m.bookId === stats.bookId && m.topicId === stats.topicId && m.completed
      );
      const sameBookFallback = worldData.missions.filter(
        (m) => m.bookId === stats.bookId && m.topicId !== stats.topicId && !m.completed
      );

      const matchingMissions = [
        ...exactUncompleted,
        ...exactCompleted,
        ...sameBookFallback.slice(0, 2),
      ].slice(0, 4);

      const priorityScore =
        stats.recentWrong * 3 +
        stats.wrong * 2 +
        (stats.latestIsWrong ? 3 : 0) +
        (stats.needsReviewDue ? 2 : 0) +
        (100 - accuracyPct) / 25;

      const entry: TopicAnalysis = {
        key,
        bookId: stats.bookId,
        bookTitle: realm.bookTitle,
        realmName: realm.name,
        accentHex: realm.accentHex,
        topicId: stats.topicId,
        totalAttempts: stats.total,
        correctAttempts: stats.correct,
        wrongAttempts: stats.wrong,
        recentWrongCount: stats.recentWrong,
        accuracyPct,
        needsReviewDue: stats.needsReviewDue,
        priorityScore,
        matchingMissions,
      };

      const needsMorePractice =
        stats.wrong > 0 && (accuracyPct < 80 || stats.latestIsWrong || stats.needsReviewDue);

      if (needsMorePractice) {
        weakTopics.push(entry);
      } else {
        masteredTopics.push(entry);
      }
    }

    weakTopics.sort((a, b) => b.priorityScore - a.priorityScore);
    masteredTopics.sort((a, b) => b.accuracyPct - a.accuracyPct);

    const recentTotal = recentSlice.length;
    const recentCorrect = recentSlice.filter((a) => a.isCorrect).length;
    const recentAccuracyPct =
      recentTotal > 0 ? Math.round((recentCorrect / recentTotal) * 100) : 0;

    // Fallback starter missions if the student hasn't made mistakes yet or hasn't attempted missions
    const starterMissions = worldData.missions.filter((m) => !m.completed).slice(0, 3);

    return {
      recentTotal,
      recentCorrect,
      recentAccuracyPct,
      weakTopics: weakTopics.slice(0, 6),
      masteredTopics: masteredTopics.slice(0, 4),
      starterMissions,
    };
  }, [worldData.attempts, worldData.missions]);

  const activeTopicKey =
    selectedTopicKey !== 'all' && analysis.weakTopics.some((t) => t.key === selectedTopicKey)
      ? selectedTopicKey
      : 'all';

  const recommendedList = useMemo(() => {
    if (analysis.weakTopics.length === 0) return [];
    const targetTopics =
      activeTopicKey === 'all'
        ? analysis.weakTopics
        : analysis.weakTopics.filter((t) => t.key === activeTopicKey);

    const seenMissionIds = new Set<number>();
    const out: Array<{ mission: MissionItem; topic: TopicAnalysis }> = [];

    for (const topic of targetTopics) {
      for (const mission of topic.matchingMissions) {
        if (seenMissionIds.has(mission.id)) continue;
        seenMissionIds.add(mission.id);
        out.push({ mission, topic });
        if (out.length >= 6) return out;
      }
    }
    return out;
  }, [analysis.weakTopics, activeTopicKey]);

  return (
    <section className="rounded-3xl border border-[#E5DAC5] bg-white p-5 sm:p-6 space-y-5">
      {/* Header & Recent Performance Summary */}
      <div className="flex flex-wrap items-start justify-between gap-4">
        <div className="flex items-start gap-3">
          <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl bg-amber-100 text-amber-800 border border-amber-200">
            <Target className="h-5 w-5" />
          </div>
          <div className="space-y-1">
            <h3 className="text-base sm:text-lg font-extrabold text-stone-900">
              تحلیل مأموریت‌های اخیر و تمرین مباحث نیازمند تقویت
            </h3>
            <p className="text-xs sm:text-sm text-stone-600">
              {analysis.recentTotal > 0 ? (
                <>
                  بر اساس تحلیل{' '}
                  <span className="font-bold text-stone-900 tabular-nums">
                    {formatPersianDigits(analysis.recentTotal)}
                  </span>{' '}
                  تلاش اخیر تو با دقت{' '}
                  <span className="font-bold text-teal-800 tabular-nums">
                    {formatPersianDigits(analysis.recentAccuracyPct)}٪
                  </span>
                  {analysis.weakTopics.length > 0
                    ? `، ${formatPersianDigits(analysis.weakTopics.length)} مبحث برای تمرین بیشتر شناسایی شد.`
                    : '، در همه مباحث عملکرد خیلی خوبی داشتی!'}
                </>
              ) : (
                'با انجام اولین مأموریت‌ها، مباحث نیازمند تمرین بیشتر به‌طور خودکار اینجا تحلیل و پیشنهاد می‌شوند.'
              )}
            </p>
          </div>
        </div>

        {recommendedList.length > 0 && (
          <button
            type="button"
            onClick={() => {
              soundEngine.playClick();
              onSelectMission(recommendedList[0].mission);
            }}
            className="inline-flex items-center gap-1.5 rounded-2xl bg-teal-700 hover:bg-teal-800 px-4 py-2.5 text-xs sm:text-sm font-extrabold text-white cursor-pointer whitespace-nowrap shrink-0"
          >
            <Play className="h-4 w-4" />
            <span>شروع تمرین اولویت‌دار</span>
          </button>
        )}
      </div>

      {/* Case 1: No Attempts Yet */}
      {analysis.recentTotal === 0 && (
        <div className="rounded-2xl border border-[#EFE6D5] bg-[#FBF7EF] p-4 space-y-3">
          <div className="flex items-center gap-2 text-xs sm:text-sm font-bold text-stone-800">
            <Compass className="h-4 w-4 text-teal-700 shrink-0" />
            <span>برای شروع تحلیل پیشرفتت، یکی از این مأموریت‌های پایه را امتحان کن:</span>
          </div>
          {analysis.starterMissions.length > 0 && (
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
              {analysis.starterMissions.map((m) => {
                const realm = REALMS.find((r) => r.bookId === m.bookId) || REALMS[0];
                return (
                  <button
                    key={m.id}
                    type="button"
                    onClick={() => {
                      soundEngine.playClick();
                      onSelectMission(m);
                    }}
                    className="rounded-xl border border-[#E5DAC5] bg-white hover:border-amber-500 p-3.5 text-right transition-colors cursor-pointer space-y-1.5"
                  >
                    <p className="text-[11px] font-bold text-teal-800">
                      {realm.bookTitle} · {m.chapterId}
                    </p>
                    <p className="text-xs font-extrabold text-stone-900 line-clamp-1">{m.topicId}</p>
                    <p className="text-[11px] text-stone-500 line-clamp-1">{m.promptText}</p>
                  </button>
                );
              })}
            </div>
          )}
        </div>
      )}

      {/* Case 2: Attempts Exist & All Topics Are Strong */}
      {analysis.recentTotal > 0 && analysis.weakTopics.length === 0 && (
        <div className="rounded-2xl border border-emerald-200 bg-emerald-50/70 p-4 space-y-3">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <p className="text-xs sm:text-sm font-extrabold text-emerald-950 inline-flex items-center gap-2">
              <CheckCircle2 className="h-4 w-4 text-emerald-700 shrink-0" />
              <span>آفرین قهرمان! در مأموریت‌های اخیر خطای تکرارشونده‌ای ثبت نشده است.</span>
            </p>
            {analysis.masteredTopics.length > 0 && (
              <span className="text-xs font-bold text-emerald-800 tabular-nums">
                مباحث مسلط: {analysis.masteredTopics.map((t) => t.topicId).join(' · ')}
              </span>
            )}
          </div>
          {analysis.starterMissions.length > 0 && (
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
              {analysis.starterMissions.map((m) => {
                const realm = REALMS.find((r) => r.bookId === m.bookId) || REALMS[0];
                return (
                  <button
                    key={m.id}
                    type="button"
                    onClick={() => {
                      soundEngine.playClick();
                      onSelectMission(m);
                    }}
                    className="rounded-xl border border-emerald-200 bg-white hover:border-teal-500 p-3.5 text-right transition-colors cursor-pointer space-y-1"
                  >
                    <p className="text-[11px] font-bold text-teal-800">
                      {realm.bookTitle} · مأموریت جدید
                    </p>
                    <p className="text-xs font-extrabold text-stone-900 line-clamp-1">{m.topicId}</p>
                    <p className="text-[11px] text-stone-500 line-clamp-1">{m.promptText}</p>
                  </button>
                );
              })}
            </div>
          )}
        </div>
      )}

      {/* Case 3: Weak Topics Identified from worldData.attempts */}
      {analysis.weakTopics.length > 0 && (
        <div className="space-y-4">
          {/* Interactive Weak Topic Selector Cards */}
          <div className="space-y-2">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <p className="text-xs font-extrabold text-stone-700 flex items-center gap-1.5">
                <AlertCircle className="h-4 w-4 text-amber-700 shrink-0" />
                <span>مباحث نیازمند تمرین بیشتر (برای فیلتر کردن مأموریت‌ها کلیک کن):</span>
              </p>
              {activeTopicKey !== 'all' && (
                <button
                  type="button"
                  onClick={() => {
                    soundEngine.playClick();
                    setSelectedTopicKey('all');
                  }}
                  className="text-xs font-bold text-teal-800 hover:underline cursor-pointer"
                >
                  نمایش همه مباحث ({formatPersianDigits(analysis.weakTopics.length)})
                </button>
              )}
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
              {analysis.weakTopics.map((topic) => {
                const isSelected = activeTopicKey === topic.key;
                return (
                  <button
                    key={topic.key}
                    type="button"
                    onClick={() => {
                      soundEngine.playClick();
                      setSelectedTopicKey(isSelected ? 'all' : topic.key);
                    }}
                    className={`rounded-2xl border p-3.5 text-right transition-colors cursor-pointer space-y-2 ${
                      isSelected
                        ? 'border-amber-600 bg-amber-50/70'
                        : 'border-[#EFE6D5] bg-[#FBF7EF] hover:border-amber-400'
                    }`}
                  >
                    <div className="flex items-center justify-between gap-2">
                      <span className="text-xs font-bold" style={{ color: topic.accentHex }}>
                        {topic.bookTitle}
                      </span>
                      <span className="text-[11px] font-extrabold text-rose-700 tabular-nums">
                        دقت {formatPersianDigits(topic.accuracyPct)}٪
                      </span>
                    </div>

                    <p className="text-sm font-extrabold text-stone-900 line-clamp-1">
                      {topic.topicId}
                    </p>

                    <div className="h-1.5 w-full rounded-full bg-[#E5DAC5] overflow-hidden">
                      <div
                        className="h-full rounded-full bg-amber-600 transition-all duration-300"
                        style={{ width: `${Math.max(8, topic.accuracyPct)}%` }}
                      />
                    </div>

                    <div className="flex items-center justify-between gap-2 text-[11px] font-semibold text-stone-600 tabular-nums">
                      <span>
                        {formatPersianDigits(topic.wrongAttempts)} خطا از{' '}
                        {formatPersianDigits(topic.totalAttempts)} تلاش
                      </span>
                      <span className="text-teal-800 font-bold">
                        {formatPersianDigits(topic.matchingMissions.length)} مأموریت مرتبط
                      </span>
                    </div>
                  </button>
                );
              })}
            </div>
          </div>

          {/* Matching Recommended Missions Grid */}
          {recommendedList.length > 0 && (
            <div className="space-y-2.5 pt-2 border-t border-[#F1E8D8]">
              <p className="text-xs font-extrabold text-stone-700 flex items-center gap-1.5">
                <BookOpen className="h-4 w-4 text-teal-700 shrink-0" />
                <span>مأموریت‌های پیشنهادی مرتبط برای تقویت و مرور:</span>
              </p>

              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3.5">
                {recommendedList.map(({ mission, topic }) => (
                  <div
                    key={`rec_${mission.id}`}
                    className="rounded-2xl border border-[#E5DAC5] bg-[#FBF7EF]/70 p-4 flex flex-col justify-between gap-3"
                  >
                    <div className="space-y-1.5">
                      <div className="flex items-center justify-between gap-2 text-[11px] font-bold">
                        <span style={{ color: topic.accentHex }}>
                          {topic.bookTitle} · {mission.chapterId}
                        </span>
                        <span className="text-stone-500">
                          {DIFFICULTY_LABELS[mission.difficulty]}
                        </span>
                      </div>
                      <h4 className="text-sm font-extrabold text-stone-900 line-clamp-1">
                        {mission.topicId}
                      </h4>
                      <p className="text-xs text-stone-700 line-clamp-2 leading-relaxed">
                        {mission.promptText}
                      </p>
                      <div className="flex flex-wrap items-center gap-1.5 text-[11px] font-semibold text-amber-900 pt-0.5 tabular-nums">
                        <TrendingUp className="h-3.5 w-3.5 text-amber-700 shrink-0" />
                        <span>
                          {mission.topicId === topic.topicId
                            ? `تمرین مستقیم روی ${topic.topicId}`
                            : `تقویت درس ${topic.bookTitle}`}
                        </span>
                        <span aria-hidden="true">·</span>
                        <span>{QUESTION_TYPE_LABELS[mission.questionType]}</span>
                      </div>
                    </div>

                    <button
                      type="button"
                      onClick={() => {
                        soundEngine.playClick();
                        onSelectMission(mission);
                      }}
                      className="w-full inline-flex items-center justify-center gap-1.5 rounded-xl bg-amber-600 hover:bg-amber-700 px-3.5 py-2 text-xs font-extrabold text-white cursor-pointer whitespace-nowrap"
                    >
                      <Play className="h-3.5 w-3.5" />
                      <span>{mission.completed ? 'مرور مجدد مأموریت' : 'شروع تمرین'}</span>
                    </button>
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>
      )}
    </section>
  );
}
