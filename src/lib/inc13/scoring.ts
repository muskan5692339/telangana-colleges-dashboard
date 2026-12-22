import { CALENDAR_WEEKS, sessionIndex } from "@/lib/inc13/calendar";
import {
  SESSION_COLUMNS,
  SESSION_COUNT,
  isZeroSession,
  weekOf,
} from "@/lib/inc13/sessions";
import type { SessionColumn } from "@/lib/inc13/sessions";
import type {
  CollegeRef,
  CollegeScore,
  LeaderboardRow,
  PerformanceStudent,
  QualityReport,
  StudentScore,
  WeeklyCollege,
  ZeroSession,
} from "@/lib/inc13/types";

function mean(values: number[]) {
  if (values.length === 0) return 0;
  return values.reduce((sum, value) => sum + value, 0) / values.length;
}

function asMark(value: number | null) {
  return value == null || !Number.isFinite(value) ? 0 : value;
}

/** Sessions with a value greater than 0. Blank (null) and 0 are not attended. */
export function attendanceScore(sessions: (number | null)[]) {
  return sessions.reduce<number>((count, value) => count + (value != null && value > 0 ? 1 : 0), 0);
}

export function attendancePoints(score: number) {
  return (score / SESSION_COUNT) * 50;
}

export function quizScore(quiz1: number | null, quiz2: number | null) {
  return (asMark(quiz1) + asMark(quiz2)) / 2;
}

export function quizPoints(score: number) {
  return score * 2;
}

export function assignmentPoints(internet: number | null, career: number | null) {
  return (asMark(internet) + asMark(career)) / 2;
}

export function totalPoints(parts: {
  attendancePoints: number;
  quizPoints: number;
  assignmentPoints: number;
}) {
  return parts.attendancePoints + parts.quizPoints + parts.assignmentPoints;
}

export function weeklyAttendancePct(sessions: (number | null)[], weekEnding: string) {
  const week = CALENDAR_WEEKS.find((item) => item.weekEnding === weekEnding);
  if (!week || week.sessions.length === 0) return 0;
  let attended = 0;
  for (const session of week.sessions) {
    const value = sessions[sessionIndex(session.column)];
    if (value != null && value > 0) attended += 1;
  }
  return (attended / week.sessions.length) * 100;
}

export function scoreStudent(student: PerformanceStudent): StudentScore | null {
  if (!student.collegeSlug) return null;
  const attended = attendanceScore(student.sessions);
  const points = attendancePoints(attended);
  const quiz = quizScore(student.quiz1, student.quiz2);
  const quizPts = quizPoints(quiz);
  const assignmentPts = assignmentPoints(student.assignmentInternet, student.assignmentCareer);
  const weeklyPct: Record<string, number> = {};
  for (const week of CALENDAR_WEEKS) weeklyPct[week.weekEnding] = weeklyAttendancePct(student.sessions, week.weekEnding);
  const assignmentsSubmitted =
    (student.assignmentInternet != null && student.assignmentInternet > 0 ? 1 : 0) +
    (student.assignmentCareer != null && student.assignmentCareer > 0 ? 1 : 0);
  return {
    email: student.email,
    name: student.name,
    collegeSlug: student.collegeSlug,
    collegeName: student.collegeName,
    attendanceScore: attended,
    attendancePoints: points,
    attendancePct: (attended / SESSION_COUNT) * 100,
    quizScore: quiz,
    quizPoints: quizPts,
    assignmentPoints: assignmentPts,
    assignmentsSubmitted,
    totalPoints: totalPoints({
      attendancePoints: points,
      quizPoints: quizPts,
      assignmentPoints: assignmentPts,
    }),
    weeklyPct,
  };
}

export function compareColleges(
  a: Pick<CollegeScore, "finalScore" | "attendancePoints" | "assignmentPoints" | "name">,
  b: Pick<CollegeScore, "finalScore" | "attendancePoints" | "assignmentPoints" | "name">,
) {
  if (b.finalScore !== a.finalScore) return b.finalScore - a.finalScore;
  if (b.attendancePoints !== a.attendancePoints) return b.attendancePoints - a.attendancePoints;
  if (b.assignmentPoints !== a.assignmentPoints) return b.assignmentPoints - a.assignmentPoints;
  return a.name.localeCompare(b.name, "en");
}

function zeroSessionsFor(
  college: CollegeRef,
  students: PerformanceStudent[],
): ZeroSession[] {
  const members = students.filter((student) => student.collegeSlug === college.slug);
  if (members.length === 0) return [];
  const zeros: ZeroSession[] = [];
  SESSION_COLUMNS.forEach((session, index) => {
    if (isZeroSession(members.map((student) => student.sessions[index]))) {
      zeros.push({
        collegeSlug: college.slug,
        collegeName: college.name,
        session,
        week: weekOf(session),
      });
    }
  });
  return zeros;
}

export function scoreColleges(
  colleges: CollegeRef[],
  students: PerformanceStudent[],
  quality?: QualityReport,
): { colleges: CollegeScore[]; students: StudentScore[] } {
  const scoredStudents = students
    .map(scoreStudent)
    .filter((student): student is StudentScore => student != null);

  const scoredColleges = colleges.map((college) => {
    const members = scoredStudents.filter((student) => student.collegeSlug === college.slug);
    const zeros =
      quality?.zeroSessions.filter((item) => item.collegeSlug === college.slug) ??
      zeroSessionsFor(college, students);
    const weekly: WeeklyCollege[] = CALENDAR_WEEKS.map((week, index) => {
      const attendancePct = mean(members.map((student) => student.weeklyPct[week.weekEnding] ?? 0));
      const previous =
        index === 0 ? null : mean(members.map((student) => student.weeklyPct[CALENDAR_WEEKS[index - 1].weekEnding] ?? 0));
      const columns = new Set(week.sessions.map((session) => session.column));
      return {
        week: week.weekEnding,
        label: week.label,
        attendancePct,
        sessions: week.sessions.length,
        changePp: previous == null ? null : attendancePct - previous,
        zeroSessions: zeros.filter((item) => columns.has(item.session as SessionColumn)).length,
      };
    });
    const attendancePts = mean(members.map((student) => student.attendancePoints));
    const assignmentPts = mean(members.map((student) => student.assignmentPoints));
    const quizPts = mean(members.map((student) => student.quizPoints));
    return {
      slug: college.slug,
      name: college.name,
      students: members.length,
      attendancePoints: attendancePts,
      assignmentPoints: assignmentPts,
      quizPoints: quizPts,
      finalScore: mean(members.map((student) => student.totalPoints)),
      attendancePct: mean(members.map((student) => student.attendancePct)),
      quizScore: mean(members.map((student) => student.quizScore ?? 0)),
      assignmentsSubmitted: members.reduce((sum, student) => sum + student.assignmentsSubmitted, 0),
      rank: 0,
      zeroSessionCount: zeros.length,
      weekly,
    };
  });

  scoredColleges.sort(compareColleges);
  scoredColleges.forEach((college, index) => {
    college.rank = index + 1;
  });

  return { colleges: scoredColleges, students: scoredStudents };
}

export function toLeaderboardRows(colleges: CollegeScore[]): LeaderboardRow[] {
  return colleges.map((college) => ({
    slug: college.slug,
    name: college.name,
    rank: college.rank,
    finalScore: college.finalScore,
    attendancePoints: college.attendancePoints,
    assignmentPoints: college.assignmentPoints,
    quizPoints: college.quizPoints,
    students: college.students,
    zeroSessionCount: college.zeroSessionCount,
  }));
}

export function previousRankMap(snapshots: { colleges: LeaderboardRow[] }[]) {
  const previous = snapshots.length >= 2 ? snapshots[snapshots.length - 2] : null;
  const map: Record<string, number> = {};
  if (!previous) return map;
  for (const college of previous.colleges) map[college.slug] = college.rank;
  return map;
}

export function studentsBelowHalf(students: StudentScore[], collegeSlug: string) {
  return students
    .filter((student) => student.collegeSlug === collegeSlug && student.attendancePct < 50)
    .sort((a, b) => a.attendancePct - b.attendancePct || a.name.localeCompare(b.name, "en"));
}

export function roundScore(value: number) {
  return Math.round(value * 100) / 100;
}
