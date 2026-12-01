import { BookId, DifficultyLevel, QuestionType, RealmId } from '../shared/curriculum';
import { TeacherArcadePackRow } from '../shared/arcadePacks';
import { StudentProfile } from '../context/AuthContext';

export interface MissionItem {
  id: number;
  gradeId: number;
  bookId: BookId;
  realmId: RealmId;
  chapterId: string;
  topicId: string;
  academicYear: string;
  difficulty: DifficultyLevel;
  learningObjective: string;
  storyIntro: string;
  hintText: string;
  questionType: QuestionType;
  promptText: string;
  imageDataUrl?: string | null;
  payload: {
    options?: string[];
    letters?: string[];
    items?: string[];
    sentence?: string;
    wrongWord?: string;
    pairs?: Array<{ left: string; right: string }>;
    sequence?: string[];
    choices?: string[];
    memoryPairs?: Array<{ a: string; b: string }>;
    buckets?: string[];
    sortItems?: Array<{ label: string; bucket: string }>;
    totalSlices?: number;
    targetSlices?: number;
    shapeLabel?: string;
  };
  correctAnswer: string;
  explanation: string;
  contentSource: string;
  reviewStatus: string;
  classroomId?: number | null;
  classroomName?: string | null;
  teacherName?: string | null;
  completed?: boolean;
}

export interface MissionAttemptItem {
  id: number;
  studentId: number;
  contentId: number | null;
  gradeId: number;
  bookId: string;
  topicId: string;
  questionType: string;
  studentAnswer?: string | null;
  correctedAnswer?: string | null;
  isCorrect: boolean;
  scoreEarned: number;
  coinsEarned: number;
  durationSeconds: number;
  teacherReviewed?: boolean;
  teacherFeedback?: string | null;
  teacherVoiceNote?: string | null;
  reviewedAt?: string | null;
  nextReviewAt: string | null;
  createdAt: string;
}

export interface HomeworkQuestion {
  promptText: string;
  options: string[];
  correctAnswer: string;
  hintText?: string;
  explanation?: string;
}

export interface HomeworkSubmissionItem {
  id: number;
  homeworkId: number;
  studentId: number;
  autoScore: number;
  teacherScore: number | null;
  teacherFeedback: string | null;
  teacherVoiceNote?: string | null;
  status: 'submitted' | 'graded' | 'needs_revision';
  answers?: Array<{
    promptText: string;
    studentAnswer: string;
    isCorrect: boolean;
  }>;
  submittedAt: string;
}

export interface HomeworkItem {
  id: number;
  classroomId: number | null;
  classroomName?: string | null;
  teacherName?: string | null;
  classroomIsActive?: boolean;
  creatorRole: string;
  gradeId: number;
  bookId: BookId;
  chapterId: string;
  topicId: string;
  title: string;
  description: string;
  dueDate: string;
  questions: HomeworkQuestion[];
  attachmentName: string | null;
  submission: HomeworkSubmissionItem | null;
}

export interface ExamQuestion {
  id: string;
  topicId: string;
  bookId: string;
  promptText: string;
  options: string[];
  correctAnswer: string;
  explanation: string;
}

export interface ExamItem {
  id: number;
  classroomId: number | null;
  classroomName?: string | null;
  teacherName?: string | null;
  classroomIsActive?: boolean;
  gradeId: number;
  bookId: BookId;
  examType: string;
  title: string;
  durationMinutes: number;
  maxScore: number;
  difficulty: string;
  questions: ExamQuestion[];
}

export interface ExamAttemptItem {
  id: number;
  examId: number;
  examTitle?: string;
  studentId: number;
  score: number;
  maxScore: number;
  correctCount: number;
  totalQuestions: number;
  durationSeconds: number;
  teacherScore?: number | null;
  teacherFeedback?: string | null;
  wrongTopics?: string[];
  strengths?: string[];
  gradedAnswers?: Array<{
    id: string;
    promptText: string;
    selected: string;
    correctAnswer: string;
    explanation: string;
    topicId: string;
    isCorrect: boolean;
  }>;
  wrongTopicsJson: string;
  strengthsJson: string;
  answersJson: string;
  completedAt: string;
}

export interface TeacherVideoItem {
  id: number;
  classroomId: number | null;
  classroomName?: string | null;
  teacherName?: string | null;
  gradeId: number;
  bookId: BookId;
  chapterId: string;
  title: string;
  description: string;
  durationLabel: string;
  videoUrl: string;
  followUpQuestion: {
    promptText: string;
    options: string[];
    correctAnswer: string;
  };
}

export interface AnnouncementItem {
  id: number;
  classroomId: number | null;
  classroomName?: string | null;
  senderName: string;
  targetAudience?: string;
  title?: string | null;
  kind: string;
  message: string;
  scheduledDate: string | null;
  createdAt: string;
}

export interface EnrollmentItem {
  enrollmentId: number;
  classroomId: number;
  classroomName: string;
  gradeId: number;
  joinCode: string;
  isActive?: boolean;
  teacherName?: string;
}

export interface StudentWorldData {
  student: StudentProfile;
  missions: MissionItem[];
  recommendedMissionId: number | null;
  attempts: MissionAttemptItem[];
  enrollments: EnrollmentItem[];
  homeworks: HomeworkItem[];
  exams: ExamItem[];
  examAttempts: ExamAttemptItem[];
  videos: TeacherVideoItem[];
  announcements: AnnouncementItem[];
  globalAnnouncements: AnnouncementItem[];
  arcadePacks?: TeacherArcadePackRow[];
  rewardedChestsToday: number;
}

export interface NotificationItem {
  id: number;
  recipientUid: string | null;
  studentId: number | null;
  role: 'student' | 'parent' | 'teacher' | 'admin';
  title: string;
  body: string;
  type: 'homework' | 'exam' | 'feedback' | 'approval' | 'announcement' | 'badge';
  isRead: boolean;
  createdAt: string;
}

export interface LeaderboardEntry {
  rank: number;
  nickname: string;
  heroClass: string;
  avatarColor: string;
  xp: number;
  isSelf: boolean;
}

export interface LeaderboardClassroom {
  classroomId: number;
  classroomName: string;
  gradeId: number;
  rankings: LeaderboardEntry[];
}

export interface AdaptivePracticeData {
  weakTopics: string[];
  missions: MissionItem[];
}

export interface StructuredAiReport {
  strengths: string[];
  needsPractice: string[];
  nextWeekPlan: string[];
}
