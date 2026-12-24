import type { WeekId } from "@/lib/inc13/sessions";

export type CalendarWeekId = string;

export type CollegeRef = {
  slug: string;
  name: string;
};

export type PerformanceStudent = {
  email: string;
  name: string;
  collegeName: string;
  collegeSlug: string | null;
  sessions: (number | null)[];
  /** Full detected session list, including weeks beyond the original workbook. */
  sessionValues?: (number | null)[];
  quiz1: number | null;
  quiz2: number | null;
  assignmentInternet: number | null;
  assignmentCareer: number | null;
  /** One value per assignment column on the snapshot, in workbook order. */
  assignmentScores?: (number | null)[];
};

export type BlankAttendanceStudent = {
  email: string;
  name: string;
  collegeName: string;
  blankSessions: string[];
};

export type DuplicateEmail = {
  email: string;
  count: number;
};

export type UnmatchedCollege = {
  collegeName: string;
  studentCount: number;
  emails: string[];
};

export type ZeroSession = {
  collegeSlug: string;
  collegeName: string;
  session: string;
  week: WeekId;
};

export type QualityReport = {
  blankAttendanceStudents: BlankAttendanceStudent[];
  duplicateEmails: DuplicateEmail[];
  unmatchedColleges: UnmatchedCollege[];
  zeroSessions: ZeroSession[];
  ignoredDateColumn: {
    header: string;
    present: boolean;
    ones: number;
  };
};

export type StudentScore = {
  email: string;
  name: string;
  collegeSlug: string;
  collegeName: string;
  attendanceScore: number;
  attendancePoints: number;
  attendancePct: number;
  quizScore: number | null;
  quizPoints: number;
  assignmentPoints: number;
  assignmentsSubmitted: number;
  totalPoints: number;
  weeklyPct: Record<CalendarWeekId, number>;
};

export type WeeklyCollege = {
  week: CalendarWeekId;
  label: string;
  attendancePct: number;
  sessions: number;
  changePp: number | null;
  zeroSessions: number;
};

export type CollegeScore = {
  slug: string;
  name: string;
  students: number;
  attendancePoints: number;
  assignmentPoints: number;
  quizPoints: number;
  finalScore: number;
  attendancePct: number;
  quizScore: number;
  assignmentsSubmitted: number;
  rank: number;
  zeroSessionCount: number;
  weekly: WeeklyCollege[];
};

export type LeaderboardRow = {
  slug: string;
  name: string;
  rank: number;
  finalScore: number;
  attendancePoints: number;
  assignmentPoints: number;
  quizPoints: number;
  students: number;
  zeroSessionCount: number;
};

export type LeaderboardSnapshot = {
  uploadId: string;
  uploadedAt: string;
  fileName: string;
  reportingWeekEnding?: string;
  colleges: LeaderboardRow[];
};

export type Inc13PerformanceCurrent = {
  uploadId: string;
  fileName: string;
  uploadedAt: string;
  reportingWeekEnding?: string;
  students: PerformanceStudent[];
  quality: QualityReport;
};

export type Inc13PerformanceStore = {
  current: Inc13PerformanceCurrent | null;
  snapshots: LeaderboardSnapshot[];
};

export type Inc13PerformanceView = {
  current: Inc13PerformanceCurrent;
  colleges: CollegeScore[];
  students: StudentScore[];
  previousRanks: Record<string, number>;
  snapshots: LeaderboardSnapshot[];
};
