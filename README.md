# Telangana Colleges Dashboard

Staff monitoring for She for STEM Telangana college cohorts:

- **3rd Year : Old Batch** — Inc 10 monitoring, 53 colleges / 1,784 students from `Inc10.0_Student_Facing_Monitoring.xlsx`
- **2nd Year : New Batch** — Inc 13 tablet enrollment, 56 colleges / 2,331 students from `Inc13_Student Enrollment.xlsx`

Visual language follows the existing CURIE / She for STEM product: navy `#2C4869`, green `#69AB4A`, yellow `#FFCC29`, cream page background. Fonts use the system stack, so dev and build do not depend on reaching Google Fonts.

## Where the app lives

| Place | What it is |
| --- | --- |
| GitHub `muskan5692339/telangana-colleges-dashboard`, branch `main` | Source that Vercel deploys. `package.json` sits at the repo root. |
| Vercel `telangana-colleges-dashboard` | Production site. **Settings → General → Root Directory must be empty.** |
| Laptop folder with `package.json` | Local copy for `npm run dev`. |

Vercel only builds what is on GitHub `main`. The data each cohort shows ships inside the code (`src/lib/inc10-source-overlay.json` and `src/lib/inc13-source-overlay.json`). An upload on **Upload** commits the new data to that file on GitHub, and Vercel then redeploys production on its own (see [Keeping data up to date](#keeping-data-up-to-date)).

## Keeping data up to date

Re-upload the source workbook on **Upload** whenever it changes. The upload:

1. shows the new data straight away on the server that took the upload, and
2. commits `src/lib/<batch>-source-overlay.json` to GitHub `main`, so Vercel redeploys and every visitor sees it in about 2 minutes.

Step 2 needs a GitHub token on Vercel, set once:

1. GitHub → **Settings → Developer settings → Personal access tokens → Fine-grained tokens → Generate new token**. Repository access: only `muskan5692339/telangana-colleges-dashboard`. Permissions: **Contents: Read and write**.
2. Vercel → project `telangana-colleges-dashboard` → **Settings → Environment Variables** → add `GITHUB_TOKEN` with that token for **Production**, then **Redeploy** once.

Optional: `GITHUB_REPO` (default `muskan5692339/telangana-colleges-dashboard`) and `GITHUB_BRANCH` (default `main`). Without `GITHUB_TOKEN` the upload still works but lasts only until the next deploy, and the upload message says so.

To preview a workbook from a laptop without uploading: `npx tsx scripts/bake-source.ts inc10 "<path to workbook.xlsx>"`. Add `--write` to update the overlay file in the repo.

## Publish to GitHub and Vercel

1. In Vercel, open **Settings → General → Root Directory**, clear it so the field is empty, and save. If it still says `telangana-colleges-dashboard`, the build fails with "Root Directory does not exist".
2. Save **`telangana_dashboard_53_colleges.zip`** to **Downloads**. It has `package.json` at the top level, with no nested folder.
3. Paste this block in **PowerShell**. Sign in to GitHub as **muskan5692339** if Git Credential Manager asks.

```powershell
$ErrorActionPreference = "Stop"
$zip = "$env:USERPROFILE\Downloads\telangana_dashboard_53_colleges.zip"
$repo = "C:\Users\muska\tcd-github"
if (-not (Test-Path $zip)) { throw "Save telangana_dashboard_53_colleges.zip to Downloads first." }
if (Test-Path $repo) { Remove-Item -LiteralPath $repo -Recurse -Force }
git clone https://github.com/muskan5692339/telangana-colleges-dashboard.git $repo
Set-Location $repo
Get-ChildItem -Force | Where-Object { $_.Name -ne ".git" } | Remove-Item -Recurse -Force
Expand-Archive -LiteralPath $zip -DestinationPath $repo -Force
if (-not (Test-Path "$repo\src\lib\inc10-colleges.json")) { throw "Wrong zip: 53-college files missing." }
git add -A
git commit -m "Old batch: 53 colleges from Inc10.0_Student_Facing_Monitoring.xlsx"
git push origin main
```

The same steps are in `scripts/publish-to-github.ps1`.

4. Wait for the Vercel deploy to show **Ready**, then hard-refresh (Ctrl+Shift+R) [https://telangana-colleges-dashboard.vercel.app/student-view](https://telangana-colleges-dashboard.vercel.app/student-view). The **3rd Year : Old Batch** card should say **53 colleges in this cohort**.

## Run on the laptop

In PowerShell, inside the folder that contains `package.json`:

```powershell
npm install
npm run dev
```

Leave that window open until it prints `Ready`, then open **http://127.0.0.1:43147/student-view** in Chrome on the same laptop. Use port `43147`, not 3000. `127.0.0.1` avoids a Windows problem where `localhost` goes to IPv6 and the page never loads.

- Node 22 or newer works. Node 24 is fine.
- The `allow-scripts` and `1 high severity vulnerability` lines from `npm install` are warnings. They do not stop the app.
- `localhost` always means "this computer". The Cloud Agent runs on a remote machine, so laptop Chrome cannot reach it, and the agent cannot reach the laptop.

## Sign in

Student view needs no login. Staff pages use:

- Email: `staff@vigyanshaala.com`
- Password: `Kalpana@2026`

This password always works, even when Vercel env vars `STAFF_EMAIL` / `STAFF_PASSWORD` are blank or set to something else.

## Links

- Student view (no login): [https://telangana-colleges-dashboard.vercel.app/student-view](https://telangana-colleges-dashboard.vercel.app/student-view)
- 3rd Year : Old Batch: [https://telangana-colleges-dashboard.vercel.app/student-view/3rd-year-old-batch](https://telangana-colleges-dashboard.vercel.app/student-view/3rd-year-old-batch)
- 2nd Year : New Batch: [https://telangana-colleges-dashboard.vercel.app/student-view/2nd-year-new-batch](https://telangana-colleges-dashboard.vercel.app/student-view/2nd-year-new-batch)
- Staff dashboard (login): [https://telangana-colleges-dashboard.vercel.app](https://telangana-colleges-dashboard.vercel.app)

The full per-college link list is on **Share** after sign-in.

## Navigation

1. **Cohorts** — pick 3rd Year : Old Batch or 2nd Year : New Batch.
2. **Enrollment** — for the current batch, open Student Enrollment first. Select a college to see name, dummy email, and password. Enrollment stays separate from scores.
3. **Performance** — after the program starts, open College-level Dashboard for college rankings, or Student-level Dashboards for student-wise scores. The old batch already has this performance view.
4. **Colleges** — search and choose a college. The college table opens on the next page. **College-wise selection** / **College-wise enrollment** (top right) opens the summary.
5. **Upload** — staff replace live data from the source Excel workbook.
6. **Requests** — admin approves student rename, add, and delete requests.
7. **Share** — copy responder links for each college.

## Excel upload

- **3rd Year : Old Batch** — `Inc10.0_Student_Facing_Monitoring.xlsx`, tabs `College-wise selection` and `Student Wise - Phase 2`. This is not the Overall Monitoring Mastersheet. Accelerator selection comes from the `Final Selection Status` column on `Student Wise - Phase 2`: `Accelerator Selected` is selected and a blank cell is not. Each college's count is the number of its selected students on that sheet. If the sheet has no status column, `Final Selection Variable` = 4 counts as selected.
- **2nd Year : New Batch** — `Inc13_Student Enrollment.xlsx`. Names are `NAME_STREAM`, dummy email is `[code]@sfsvigyanshaala.com`, and the password is `VS@123` for [mytribe.vigyanshaala.com](https://mytribe.vigyanshaala.com). MJPTBC Adilabad has 45 students (codes 19850–19894). Test names such as `TEST STUDENT ONE` are stripped.

Only sheets with a colored Excel tab are imported. Upload replaces one cohort and leaves the other unchanged, and it is saved to GitHub when `GITHUB_TOKEN` is set.

College staff request a student name in **capital letters** and a subject area. Admin enrolls from the backend and allots the dummy email and password. Renames and deletes stay pending until approved on **Requests**.

## Stack

Next.js 16 (App Router, Turbopack), TypeScript, Tailwind CSS, shadcn/ui, Node 22+.
