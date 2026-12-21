/**
 * Expected Final Score from "Inc13_College-wise Leaderboard+Summary.xlsx",
 * sheet "College Leaderboard". The two named colleges are the published
 * check values. The full 56-college sheet was not in the repository when
 * this fixture was added, so the comparison test fills the rest from that
 * workbook when the file is present.
 */
export const LEADERBOARD_CHECKS = [
  { name: "MJPTBC Adilabad", finalScore: 94.67 },
  { name: "TSWRDCW Bhupalpally", finalScore: 11.4 },
] as const;

export const LEADERBOARD_TOLERANCE = 0.01;
