import { REALMS } from '../../../shared/curriculum';

export type ParentTab =
  | 'overview'
  | 'lessons_ai'
  | 'school_teacher'
  | 'controls_classes'
  | 'account';

export type ReportPeriod = 'daily' | 'weekly' | 'monthly';

export interface WeeklyDayPoint {
  key: string;
  label: string;
  total: number;
  correct: number;
}

export interface BookAccuracyStat {
  realm: (typeof REALMS)[number];
  total: number;
  correct: number;
  accuracy: number;
}

export type ParentConfirmAction =
  | { kind: 'delete_student'; studentId: number; nickname: string }
  | { kind: 'unenroll_class'; studentId: number; enrollmentId: number; classroomName: string }
  | null;
