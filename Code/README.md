# High Tech Engineering and Technology (HTET) — Official Showcase

An editorial, film-trailer-inspired single-page web application built for **High Tech Engineering and Technology (HTET)** (`HTET2026`, Vijayawada, Andhra Pradesh) using Vite, React, TypeScript, Tailwind CSS, GSAP (ScrollTrigger + Flip), Lenis smooth scrolling, and Framer Motion micro-interactions.

## Project Setup

```bash
cd Code
npm install
npm run dev
```

To build for production:

```bash
npm run build
npm run preview
```

## Replacing Media Assets

All campus imagery and drone video use relative URLs pointing to `/assets/images` and `/assets/video` (automatically served during `vite dev` and copied to `dist/assets/` during `vite build` via `vite.config.ts`).

### Replacing Images (`assets/images/`)
Keep matching kebab-case filenames or update paths in `src/data/campusGallery.ts`:
- `campus-front-plaza-{1600,800}.{webp,jpg}` & `campus-front-plaza-hero.{webp,jpg}`
- `campus-west-dome-sports-{1600,800}.{webp,jpg}`
- `campus-east-clocktower-{1600,800}.{webp,jpg}`
- `campus-back-horizon-{1600,800}.{webp,jpg}`
- `htet-crest-logo-{1600,800}.{webp,jpg}`

Recommended optimization with `ffmpeg`:
```bash
ffmpeg -i source.png -vf "scale=1600:-2:flags=lanczos" -c:v libwebp -quality 82 out-1600.webp
ffmpeg -i source.png -vf "scale=800:-2:flags=lanczos" -c:v libwebp -quality 80 out-800.webp
```

### Replacing Campus Video (`assets/video/`)
- `campus-aerial-tour.mp4` (H.264, muted `-an`, `<= 1080p`, `< 8 MB`, `+faststart`)
- `campus-aerial-tour.webm` (VP9, muted `-an`)
- `campus-video-poster.jpg` (poster fallback frame)

## Editing College & Curriculum Data

- **College Information (`src/data/college.json`)**: Contains general info (Academic Year `2023–2027`), Vijayawada address, 9 leadership officers, admissions steps, and CSE/ECE department summaries. Each demo/fictional field includes `"isPlaceholder": true`.
- **Curriculum Explorer (`src/data/curriculum.json`)**: Contains all 8 semesters for CSE (`HTC01–HTC72`, 45 students) and ECE (`HTE01–HTE70`, 40 students) for the `2020–2024` batch, preserving `HTE11*` in ECE Semester 2 and `2nd Semester` normalization for CSE.
- **Subject Hover Insights (`src/data/subjectInsights.ts`)**: Optional one-sentence `"Why it matters"` copy keyed by subject code.

### Turning Off Placeholder / Demo Badges

Open `src/config/siteConfig.ts` and change:
```ts
export const SHOW_PLACEHOLDER_BADGES = false;
```
Once real university affiliation, approvals, accreditation, phone numbers, PIN code, and email addresses replace the placeholder entries in `src/data/college.json`, flipping this single constant hides every `DEMO` badge sitewide.

## Portal Access & Demo Authentication

> **SECURITY WARNING:** The Portal Access section uses front-end-only demo credentials for UI demonstration. It is **not secure** for real student or faculty data. Before publishing with real accounts, replace `src/lib/auth.ts` with a real backend implementing hashed passwords, server-side sessions, HTTPS, and rate limiting.

- **Changing Demo Credentials:** Edit `src/data/auth-demo.json` (placeholder student roll number `HTECSE001` and placeholder faculty ID `HTET-FAC-001`). Do not hard-code credentials in UI components.
- **Disabling Demo Login:** Set `export const DEMO_LOGIN = false;` in `src/config/siteConfig.ts`.
- **Faculty ID Format:** Currently validated against the placeholder pattern `HTET-FAC-XXX` in `src/lib/auth.ts`; confirm the official institutional format before production launch.

## Deployment

### Netlify
1. Set **Base directory** to `Code` (if deploying from the repository root).
2. **Build command**: `npm run build`
3. **Publish directory**: `dist`
4. Default `base: './'` in `vite.config.ts` works out of the box at `/`.

### GitHub Pages
Set `VITE_BASE_PATH` to your repository path when building (or keep relative `'./'`):
```bash
# Example for https://<user>.github.io/htet-showcase/
VITE_BASE_PATH=/htet-showcase/ npm run build
```
Deploy the contents of `Code/dist/` to the `gh-pages` branch or GitHub Pages artifact workflow.


---

## Student Marks Module (2020–2024 Batch)

### How to Log In
- Open **Portal Access** on the landing page and select **Student Portal**.
- Enter any valid roll number (`HTECSE001`–`HTECSE045` for CSE, `HTEECE001`–`HTEECE040` for ECE) with password matching the roll number.
- The Student Dashboard dynamically loads only the authenticated student's branch JSON (`src/data/marks-cse.json` or `src/data/marks-ece.json`) and displays Semesters 1–8 subject marks, semester totals, percentages, and overall summary.

### How to Rerun Extraction & Update Data
1. Ensure Python 3 with `pypdf` is available.
2. From the repository root, run:
   ```bash
   python Code/scripts/extract_marks.py
   ```
3. This regenerates:
   - `Code/src/data/subjects.json` (subject master: CSE 72 subjects, ECE 70 subjects)
   - `Code/src/data/marks-cse.json` (45 CSE students)
   - `Code/src/data/marks-ece.json` (40 ECE students)
   - `Code/scripts/validation_report.json` (automated consistency & mismatch checks)

### Known Data Issues
- **ECE Semester 2 Duplicate Code (`HTE11` / `HTE14`)**: The source curriculum PDF assigns `HTE11` to both *Communicative English* and *Basic Civil & Mechanical Engineering*. The second subject is stored in `subjects.json` and `marks-ece.json` as `"HTE14"` with `"sourceCode": "HTE11"` and `"needs_review": true`.
- **Inconsistent `PASS` / `BACKLOG` Thresholds**: Source `PASS` and `BACKLOG (n)` labels are preserved verbatim without recalculation (e.g., `HTECSE007` Sem 1 at `48.80%` is `BACKLOG (1)` while `HTECSE034` Sem 1 at `46.80%` is `PASS`; `HTEECE007` overall `55.46%` is `BACKLOG (1)` while `HTEECE018` overall `54.50%` is `PASS`).

> **Static Hosting Security Warning**: On static deployments (such as GitHub Pages or Netlify), all bundled JSON files (`marks-cse.json`, `marks-ece.json`, `students.json`, `faculty.json`) are downloadable from the browser's network/bundle assets. Do **not** treat this static demo as secure for private student records—use a backend API with server-side authentication and authorization for production.


---

## Class Working Timetable (2020–2024 Batch, Section A)

### How to Update & Rerun Extraction
1. Edit `Data-Set/ECE & CSE Class Working Time Table data info.xlsx` (ensure `Subject Key`, `CSE/ECE Odd Term`, `CSE/ECE Even Term`, and `Faculty Load` sheets remain consistent).
2. Ensure Python 3 with `openpyxl` is available (`pip install openpyxl`).
3. From the repository root, run:
   ```bash
   python Code/scripts/extract_timetable.py
   ```
4. This regenerates:
   - `Code/src/data/timetable_cse.json` (CSE Section A, Semesters 1–8)
   - `Code/src/data/timetable_ece.json` (ECE Section A, Semesters 1–8)
   - `Code/src/data/timetable_subjects.json` (Subject Key master with Faculty IDs & weekly patterns)
   - `Code/scripts/timetable_validation_report.json` (automated period, Subject Key, and Faculty Load clash checks)

### Known Timetable Issues
- **ECE Even Term, Semester 2 (`HTE11*` / `HTE11`)**: *Basic Civil & Mechanical Engineering* is coded `HTE11*` while *Communicative English* is coded `HTE11`. Both codes are preserved verbatim, and `HTE11*` is marked `"needs_review": true`.
- **Public Static Assets**: `timetable_cse.json` and `timetable_ece.json` contain branch-level Section A schedules only (no per-student personal data).
