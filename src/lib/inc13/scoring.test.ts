import assert from "node:assert/strict";
import test from "node:test";
import {
  assignmentPoints,
  attendancePoints,
  attendanceScore,
  compareColleges,
  previousRankMap,
  quizPoints,
  quizScore,
  scoreColleges,
  scoreStudent,
  totalPoints,
  weeklyAttendancePct,
} from "./scoring";
import { SESSION_COLUMNS, SESSION_COUNT } from "./sessions";
import type { CollegeRef, PerformanceStudent } from "./types";

function sessions(fill: number | null, overrides: Record<number, number | null> = {}) {
  return SESSION_COLUMNS.map((_, index) => (index in overrides ? overrides[index] : fill));
}

function student(partial: Partial<PerformanceStudent> & Pick<PerformanceStudent, "email" | "collegeSlug">): PerformanceStudent {
  return {
    name: partial.name ?? partial.email,
    collegeName: partial.collegeName ?? partial.collegeSlug ?? "",
    sessions: partial.sessions ?? sessions(1),
    quiz1: partial.quiz1 ?? 10,
    quiz2: partial.quiz2 ?? 10,
    assignmentInternet: partial.assignmentInternet ?? 30,
    assignmentCareer: partial.assignmentCareer ?? 30,
    ...partial,
  };
}

test("attendance points are sessions attended out of 18, scaled to 50", () => {
  assert.equal(SESSION_COUNT, 18);
  assert.equal(attendanceScore(sessions(1)), 18);
  assert.equal(attendancePoints(18), 50);
  assert.equal(attendanceScore(sessions(null)), 0);
  assert.equal(attendanceScore(sessions(0, { 0: 1, 1: null })), 1);
  assert.equal(attendancePoints(9), 25);
});

test("quiz and assignment formulas match the Excel definition", () => {
  assert.equal(quizScore(8, 6), 7);
  assert.equal(quizPoints(7), 14);
  assert.equal(assignmentPoints(20, 10), 15);
  assert.equal(quizScore(null, 8), 4);
  assert.equal(assignmentPoints(null, null), 0);
  assert.equal(
    totalPoints({ attendancePoints: 50, quizPoints: 20, assignmentPoints: 30 }),
    100,
  );
});

test("reference totals 94.67 and 11.40 follow the same formula", () => {
  const adilabad = scoreStudent(
    student({
      email: "a@example.com",
      collegeSlug: "mjptbc-adilabad",
      quiz1: 10,
      quiz2: 10,
      assignmentInternet: 24.67,
      assignmentCareer: 24.67,
    }),
  );
  const bhupalpally = scoreStudent(
    student({
      email: "b@example.com",
      collegeSlug: "tswrdcw-bhupalpally",
      sessions: sessions(0),
      quiz1: 5.7,
      quiz2: 5.7,
      assignmentInternet: 0,
      assignmentCareer: 0,
    }),
  );
  assert.ok(adilabad);
  assert.ok(bhupalpally);
  assert.equal(Math.round(adilabad.totalPoints * 100) / 100, 94.67);
  assert.equal(Math.round(bhupalpally.totalPoints * 100) / 100, 11.4);
});

test("college scores are the mean over every student in that college", () => {
  const colleges: CollegeRef[] = [
    { slug: "alpha", name: "Alpha College" },
    { slug: "beta", name: "Beta College" },
  ];
  const scored = scoreColleges(colleges, [
    student({
      email: "one@example.com",
      collegeSlug: "alpha",
      sessions: sessions(1),
      quiz1: 10,
      quiz2: 10,
      assignmentInternet: 20,
      assignmentCareer: 20,
    }),
    student({
      email: "two@example.com",
      collegeSlug: "alpha",
      sessions: sessions(0),
      quiz1: 0,
      quiz2: 0,
      assignmentInternet: 0,
      assignmentCareer: 0,
    }),
    student({
      email: "three@example.com",
      collegeSlug: "beta",
      sessions: sessions(1),
    }),
  ]);
  const alpha = scored.colleges.find((college) => college.slug === "alpha");
  assert.ok(alpha);
  assert.equal(alpha.students, 2);
  assert.equal(alpha.attendancePoints, 25);
  assert.equal(alpha.quizPoints, 10);
  assert.equal(alpha.assignmentPoints, 10);
  assert.equal(alpha.finalScore, 45);
});

test("rank ties break by attendance points, then assignment points, then name", () => {
  const ranked = [
    { name: "Zeta", finalScore: 80, attendancePoints: 40, assignmentPoints: 10 },
    { name: "Alpha", finalScore: 80, attendancePoints: 40, assignmentPoints: 10 },
    { name: "Beta", finalScore: 80, attendancePoints: 41, assignmentPoints: 5 },
    { name: "Gamma", finalScore: 80, attendancePoints: 40, assignmentPoints: 12 },
    { name: "Top", finalScore: 90, attendancePoints: 10, assignmentPoints: 1 },
  ].sort(compareColleges);
  assert.deepEqual(
    ranked.map((college) => college.name),
    ["Top", "Beta", "Gamma", "Alpha", "Zeta"],
  );
});

test("weekly attendance uses Monday, Thursday, and Saturday as one week", () => {
  assert.equal(weeklyAttendancePct(sessions(1), "2026-08-29"), 100);
  assert.ok(Math.abs(weeklyAttendancePct(sessions(0, { 1: 1 }), "2026-08-29") - 100 / 3) < 1e-9);
  const scored = scoreColleges(
    [{ slug: "alpha", name: "Alpha College" }],
    [
      student({ email: "one@example.com", collegeSlug: "alpha", sessions: sessions(1) }),
      student({
        email: "two@example.com",
        collegeSlug: "alpha",
        sessions: sessions(0, { 0: 1 }),
      }),
    ],
  );
  const opening = scored.colleges[0]?.weekly.find((week) => week.week === "2026-08-21");
  const firstWeek = scored.colleges[0]?.weekly.find((week) => week.week === "2026-08-29");
  assert.equal(opening?.attendancePct, 100);
  assert.equal(opening?.changePp, null);
  assert.equal(opening?.sessions, 1);
  assert.equal(firstWeek?.sessions, 3);
  assert.equal(firstWeek?.attendancePct, 50);
  assert.equal(firstWeek?.changePp, -50);
});

test("previous rank comes from the snapshot before the latest one", () => {
  assert.deepEqual(previousRankMap([]), {});
  assert.deepEqual(
    previousRankMap([
      {
        colleges: [
          {
            slug: "alpha",
            name: "Alpha",
            rank: 2,
            finalScore: 1,
            attendancePoints: 1,
            assignmentPoints: 1,
            quizPoints: 1,
            students: 1,
            zeroSessionCount: 0,
          },
        ],
      },
    ]),
    {},
  );
  const previous = previousRankMap([
    {
      colleges: [
        {
          slug: "alpha",
          name: "Alpha",
          rank: 4,
          finalScore: 1,
          attendancePoints: 1,
          assignmentPoints: 1,
          quizPoints: 1,
          students: 1,
          zeroSessionCount: 0,
        },
      ],
    },
    {
      colleges: [
        {
          slug: "alpha",
          name: "Alpha",
          rank: 1,
          finalScore: 2,
          attendancePoints: 1,
          assignmentPoints: 1,
          quizPoints: 1,
          students: 1,
          zeroSessionCount: 0,
        },
      ],
    },
  ]);
  assert.equal(previous.alpha, 4);
});
