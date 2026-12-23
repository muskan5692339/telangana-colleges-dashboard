import assert from "node:assert/strict";
import { describe, it } from "node:test";
import { BATCHES } from "@/lib/cohort-data";
import {
  ATTENTION_FINAL_SCORE,
  programFromInc13,
  programFromMonitoringBatch,
  subjectAreaFromName,
} from "@/lib/performance-view";
import type { Inc13PerformanceView } from "@/lib/inc13/types";

describe("performance view", () => {
  it("reads the subject area from an enrollment name", () => {
    assert.equal(subjectAreaFromName("A SADHANA_BZC"), "BZC");
    assert.equal(subjectAreaFromName("Plain Name"), "—");
  });

  it("ranks monitoring colleges and flags scores below 40", () => {
    const program = programFromMonitoringBatch({
      ...BATCHES.inc10,
      colleges: [
        { slug: "alpha", name: "Alpha College", enrolled: 2, acceleratorSelected: 0 },
        { slug: "beta", name: "Beta College", enrolled: 1, acceleratorSelected: 0 },
      ],
      students: [
        {
          ...BATCHES.inc10.students[0],
          studentCode: "1",
          name: "ONE_MPC",
          collegeSlug: "alpha",
          collegeName: "Alpha College",
          attendancePct: 80,
          quizScore: 8,
          assignmentScore: 70,
          finalScore: 72,
        },
        {
          ...BATCHES.inc10.students[0],
          studentCode: "2",
          name: "TWO_BZC",
          collegeSlug: "alpha",
          collegeName: "Alpha College",
          attendancePct: 60,
          quizScore: 6,
          assignmentScore: 50,
          finalScore: 50,
        },
        {
          ...BATCHES.inc10.students[0],
          studentCode: "3",
          name: "THREE_MSCS",
          collegeSlug: "beta",
          collegeName: "Beta College",
          attendancePct: 20,
          quizScore: 2,
          assignmentScore: 10,
          finalScore: 30,
        },
      ],
    });

    assert.equal(program.totalStudents, 3);
    assert.equal(program.totalColleges, 2);
    assert.equal(program.colleges[0]?.slug, "alpha");
    assert.equal(program.colleges[0]?.finalScore, 61);
    assert.equal(program.attention.length, 1);
    assert.equal(program.attention[0]?.slug, "beta");
    assert.ok(program.attention[0]!.finalScore < ATTENTION_FINAL_SCORE);
    assert.equal(program.studentsByCollege.alpha?.[0]?.subjectArea, "MPC");
  });

  it("builds Inc 13 college and student rows from a scored snapshot", () => {
    const view = {
      current: {
        uploadId: "u1",
        fileName: "mastersheet.xlsx",
        uploadedAt: "2026-09-01T00:00:00.000Z",
        students: [
          {
            email: "19850@sfsvigyanshaala.com",
            name: "A SADHANA",
            collegeName: "MJPTBC Adilabad",
            collegeSlug: "mjptbc-adilabad",
            sessions: [1, 1, 0, null],
            quiz1: 8,
            quiz2: 6,
            assignmentInternet: 30,
            assignmentCareer: 15,
          },
        ],
        quality: {
          blankAttendanceStudents: [],
          duplicateEmails: [],
          unmatchedColleges: [],
          zeroSessions: [],
          ignoredDateColumn: { header: "", present: false, ones: 0 },
        },
      },
      colleges: [
        {
          slug: "mjptbc-adilabad",
          name: "MJPTBC Adilabad",
          students: 1,
          attendancePoints: 20,
          assignmentPoints: 22.5,
          quizPoints: 14,
          finalScore: 56.5,
          attendancePct: 50,
          quizScore: 7,
          assignmentsSubmitted: 2,
          rank: 1,
          zeroSessionCount: 0,
          weekly: [],
        },
      ],
      students: [
        {
          email: "19850@sfsvigyanshaala.com",
          name: "A SADHANA",
          collegeSlug: "mjptbc-adilabad",
          collegeName: "MJPTBC Adilabad",
          attendanceScore: 2,
          attendancePoints: 20,
          attendancePct: 50,
          quizScore: 7,
          quizPoints: 14,
          assignmentPoints: 22.5,
          assignmentsSubmitted: 2,
          totalPoints: 56.5,
          weeklyPct: {},
        },
      ],
      previousRanks: {},
      snapshots: [],
    } satisfies Inc13PerformanceView;

    const cohort = {
      ...BATCHES.inc13,
      students: [
        {
          ...BATCHES.inc13.students[0],
          studentCode: "19850",
          name: "A SADHANA_BZC",
          email: "19850@sfsvigyanshaala.com",
          collegeSlug: "mjptbc-adilabad",
          collegeName: "MJPTBC Adilabad",
          role: "Student" as const,
        },
      ],
    };

    const program = programFromInc13(cohort, view);
    const row = program.studentsByCollege["mjptbc-adilabad"]?.[0];
    assert.equal(program.colleges[0]?.rank, 1);
    assert.equal(row?.studentId, "19850");
    assert.equal(row?.subjectArea, "BZC");
    assert.equal(row?.sessions, 2);
    assert.equal(row?.assignmentStatus, "Accepted");
    assert.equal(row?.quizPct, 70);
  });
});
