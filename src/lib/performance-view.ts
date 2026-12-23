import { overallStatus } from "@/lib/cohort-data";
import { attendanceScore } from "@/lib/inc13/scoring";
import { SESSION_COUNT } from "@/lib/inc13/sessions";
import type { Inc13PerformanceView, PerformanceStudent } from "@/lib/inc13/types";
import { STATUS_LABEL, type AssignmentStatus, type Batch, type Student } from "@/lib/types";

export const ATTENTION_FINAL_SCORE = 40;
const INC13_ASSIGNMENT_MAX = 30;

export type PerformanceStudentRow = {
  studentId: string;
  name: string;
  role: string;
  subjectArea: string;
  sessions: number | null;
  attendancePct: number | null;
  quizPct: number | null;
  assignmentPct: number | null;
  submitted: number;
  finalScore: number | null;
  assignmentStatus: string;
};

export type PerformanceCollegeRow = {
  slug: string;
  name: string;
  rank: number;
  students: number;
  attendancePct: number;
  finalScore: number;
  submissionsPerStudent: number;
};

export type ProgramPerformance = {
  cohortSlug: string;
  cohortLabel: string;
  sourceLabel: string;
  totalStudents: number;
  totalColleges: number;
  avgAttendance: number;
  avgSubmissions: number;
  colleges: PerformanceCollegeRow[];
  studentsByCollege: Record<string, PerformanceStudentRow[]>;
  attention: PerformanceCollegeRow[];
  weekly?: { week: string; label: string; colleges: Record<string, number> }[];
};

function mean(values: number[]) {
  if (values.length === 0) return 0;
  return values.reduce((sum, value) => sum + value, 0) / values.length;
}

export function subjectAreaFromName(name: string) {
  const match = name.trim().match(/_([A-Za-z0-9]+)$/);
  return match ? match[1].toUpperCase() : "—";
}

function submittedCount(student: Student) {
  return Object.values(student.assignments).filter(
    (status) => status != null && status !== "no_submission",
  ).length;
}

function statusLabel(status: AssignmentStatus | null) {
  return status ? STATUS_LABEL[status] : "No Submission";
}

function rankColleges(colleges: Omit<PerformanceCollegeRow, "rank">[]) {
  return [...colleges]
    .sort((left, right) => {
      if (right.finalScore !== left.finalScore) return right.finalScore - left.finalScore;
      if (right.attendancePct !== left.attendancePct) return right.attendancePct - left.attendancePct;
      return left.name.localeCompare(right.name);
    })
    .map((college, index) => ({ ...college, rank: index + 1 }));
}

function finishProgram(
  cohort: Batch,
  sourceLabel: string,
  colleges: Omit<PerformanceCollegeRow, "rank">[],
  studentsByCollege: Record<string, PerformanceStudentRow[]>,
  weekly?: ProgramPerformance["weekly"],
): ProgramPerformance {
  const ranked = rankColleges(colleges);
  const students = Object.values(studentsByCollege).flat();
  return {
    cohortSlug: cohort.slug,
    cohortLabel: cohort.label,
    sourceLabel,
    totalStudents: students.length,
    totalColleges: ranked.length,
    avgAttendance: mean(students.map((student) => student.attendancePct ?? 0)),
    avgSubmissions: mean(students.map((student) => student.submitted)),
    colleges: ranked,
    studentsByCollege,
    attention: ranked.filter((college) => college.finalScore < ATTENTION_FINAL_SCORE),
    weekly,
  };
}

export function programFromMonitoringBatch(cohort: Batch): ProgramPerformance {
  const studentsByCollege: Record<string, PerformanceStudentRow[]> = {};
  const colleges = cohort.colleges.map((college) => {
    const rows = cohort.students
      .filter((student) => student.collegeSlug === college.slug)
      .map((student) => ({
        studentId: student.studentCode,
        name: student.name,
        role: student.role,
        subjectArea: subjectAreaFromName(student.name),
        sessions: null,
        attendancePct: student.attendancePct,
        quizPct: student.quizScore == null ? null : student.quizScore * 10,
        assignmentPct: student.assignmentScore,
        submitted: submittedCount(student),
        finalScore: student.finalScore,
        assignmentStatus: statusLabel(overallStatus(student)),
      }));
    studentsByCollege[college.slug] = rows;
    return {
      slug: college.slug,
      name: college.name,
      students: rows.length,
      attendancePct: mean(rows.map((row) => row.attendancePct ?? 0)),
      finalScore: mean(rows.map((row) => row.finalScore ?? 0)),
      submissionsPerStudent: mean(rows.map((row) => row.submitted)),
    };
  });
  return finishProgram(cohort, cohort.sourceSheet, colleges, studentsByCollege);
}

function rosterIndex(cohort: Batch) {
  const byEmail = new Map<string, Student>();
  const byCode = new Map<string, Student>();
  for (const student of cohort.students) {
    byEmail.set(student.email.trim().toLowerCase(), student);
    byCode.set(student.studentCode, student);
  }
  return { byEmail, byCode };
}

function inc13Status(submitted: number) {
  if (submitted >= 2) return "Accepted";
  if (submitted === 1) return "Under Review";
  return "No Submission";
}

export function programFromInc13(
  cohort: Batch,
  view: Inc13PerformanceView,
): ProgramPerformance {
  const roster = rosterIndex(cohort);
  const rawByEmail = new Map(
    view.current.students.map((student) => [student.email.trim().toLowerCase(), student]),
  );
  const studentsByCollege: Record<string, PerformanceStudentRow[]> = {};

  for (const score of view.students) {
    const email = score.email.trim().toLowerCase();
    const enrolled = roster.byEmail.get(email);
    const raw: PerformanceStudent | undefined = rawByEmail.get(email);
    const row: PerformanceStudentRow = {
      studentId: enrolled?.studentCode ?? score.email.split("@")[0] ?? score.email,
      name: enrolled?.name ?? score.name,
      role: enrolled?.role ?? "Student",
      subjectArea: subjectAreaFromName(enrolled?.name ?? score.name),
      sessions: raw ? attendanceScore(raw.sessions) : Math.round((score.attendancePct / 100) * SESSION_COUNT),
      attendancePct: score.attendancePct,
      quizPct: score.quizScore == null ? null : score.quizScore * 10,
      assignmentPct: (score.assignmentPoints / INC13_ASSIGNMENT_MAX) * 100,
      submitted: score.assignmentsSubmitted,
      finalScore: score.totalPoints,
      assignmentStatus: inc13Status(score.assignmentsSubmitted),
    };
    studentsByCollege[score.collegeSlug] = [...(studentsByCollege[score.collegeSlug] ?? []), row];
  }

  const colleges = view.colleges.map((college) => {
    const rows = studentsByCollege[college.slug] ?? [];
    return {
      slug: college.slug,
      name: college.name,
      students: college.students,
      attendancePct: college.attendancePct,
      finalScore: college.finalScore,
      submissionsPerStudent: mean(rows.map((row) => row.submitted)),
    };
  });

  const weekly = view.colleges[0]?.weekly.map((week) => ({
    week: week.week,
    label: week.label,
    colleges: Object.fromEntries(
      view.colleges.map((college) => [
        college.slug,
        college.weekly.find((item) => item.week === week.week)?.attendancePct ?? 0,
      ]),
    ),
  }));

  return finishProgram(
    cohort,
    view.current.fileName,
    colleges,
    studentsByCollege,
    weekly,
  );
}

export function collegeStudents(program: ProgramPerformance, slug: string) {
  return program.studentsByCollege[slug] ?? [];
}
