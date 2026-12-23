#!/usr/bin/env python3
"""
Programmatically extracts:
  1. Subject master from Data-Set/College Curriculum Data info.pdf -> Code/src/data/subjects.json
  2. Student marks (CSE & ECE) from Data-Set/ECE & CSE Students Marks info.pdf
     -> Code/src/data/marks-cse.json
     -> Code/src/data/marks-ece.json
  3. Validation report -> Code/scripts/validation_report.json

Usage (from repository root):
  python Code/scripts/extract_marks.py
"""

from __future__ import annotations

import json
import re
from pathlib import Path
import pypdf

REPO_ROOT = Path(__file__).resolve().parents[2]
CURRICULUM_PDF = REPO_ROOT / "Data-Set" / "College Curriculum Data info.pdf"
MARKS_PDF = REPO_ROOT / "Data-Set" / "ECE & CSE Students Marks info.pdf"

DATA_DIR = REPO_ROOT / "Code" / "src" / "data"
REPORT_PATH = Path(__file__).resolve().parent / "validation_report.json"

CATEGORIES = [
    "Theory / Practical",
    "Theory",
    "Lab",
    "Practical",
    "Project",
    "Activity",
    "Viva",
]


def parse_curriculum_pdf(pdf_path: Path) -> list[dict]:
    reader = pypdf.PdfReader(str(pdf_path))
    lines: list[str] = []
    for page in reader.pages:
        text = page.extract_text() or ""
        lines.extend(text.splitlines())

    subjects: list[dict] = []
    current_branch: str | None = None
    current_semester: int | None = None
    ece_sem2_hte11_seen = False

    for raw in lines:
        line = raw.strip()
        if not line:
            continue
        if "Part 1" in line and "CSE" in line:
            current_branch = "CSE"
            continue
        if "Part 2" in line and "ECE" in line:
            current_branch = "ECE"
            continue

        sem_match = re.match(r"^(CSE|ECE)\s+(\d+)(?:st|nd|rd|th)\s+Semester\s*\(", line)
        if sem_match:
            current_branch = sem_match.group(1)
            current_semester = int(sem_match.group(2))
            continue

        if current_branch and current_semester:
            subj_match = re.match(r"^(?:\d+\s+)?(HT[CE]\d+\*?)\s+(.+)$", line)
            if subj_match:
                code = subj_match.group(1).rstrip("*")
                rest = subj_match.group(2).strip()
                matched_cat = None
                name = None
                for cat in CATEGORIES:
                    if rest.endswith(" " + cat):
                        matched_cat = cat
                        name = rest[: -len(" " + cat)].strip()
                        break
                if not matched_cat:
                    continue

                entry: dict = {
                    "branch": current_branch,
                    "semester": current_semester,
                    "code": code,
                    "name": name,
                    "category": matched_cat,
                    "maxMarks": 100,
                }

                # Known issue: ECE Semester 2 lists HTE11 twice in the source PDF.
                # Store the second occurrence (Basic Civil & Mechanical Engineering) as HTE14 with needs_review: true.
                if current_branch == "ECE" and current_semester == 2 and code == "HTE11":
                    if not ece_sem2_hte11_seen:
                        ece_sem2_hte11_seen = True
                    else:
                        entry["code"] = "HTE14"
                        entry["sourceCode"] = "HTE11"
                        entry["needs_review"] = True

                subjects.append(entry)

    return subjects


def parse_marks_pdf(pdf_path: Path, subject_master: list[dict]) -> dict[str, dict]:
    reader = pypdf.PdfReader(str(pdf_path))
    lines: list[str] = []
    for page in reader.pages:
        text = page.extract_text() or ""
        lines.extend(text.splitlines())

    # Index expected subject count & codes per (branch, semester)
    sem_subjects: dict[tuple[str, int], list[dict]] = {}
    for s in subject_master:
        sem_subjects.setdefault((s["branch"], s["semester"]), []).append(s)

    branches: dict[str, dict] = {
        "CSE": {"branch": "CSE", "maxMarks": 7200, "students": {}},
        "ECE": {"branch": "ECE", "maxMarks": 7000, "students": {}},
    }

    mode: str | None = None  # "overall" or "semester"
    current_branch: str | None = None
    current_semester: int | None = None

    overall_re = re.compile(
        r"^(HTE(?:CSE|ECE)\d{3})\s+(.+?)\s+(\d+\.\d+)\s+(\d+)\s+(\d+)\s+(\d+\.\d+)%\s+([A-F]\+?)\s+(\d+)\s+(PASS|BACKLOG\s*\(\d+\))$"
    )
    sem_header_re = re.compile(r"^(CSE|ECE)\s*-\s*Semester\s+(\d+)\s+\(")
    sem_row_re = re.compile(
        r"^(HTE(?:CSE|ECE)\d{3})\s+(.+?)\s+((?:\d+\s+)+)(\d+)\s+(\d+\.\d+)%\s+(PASS|BACKLOG\s*\(\d+\))$"
    )

    for raw in lines:
        line = raw.strip()
        if not line:
            continue

        if "Computer Science Engineering (CSE) - Overall Result" in line:
            mode = "overall"
            current_branch = "CSE"
            current_semester = None
            continue
        if "Electronics and Communication Engineering (ECE) - Overall Result" in line:
            mode = "overall"
            current_branch = "ECE"
            current_semester = None
            continue

        sh = sem_header_re.match(line)
        if sh:
            mode = "semester"
            current_branch = sh.group(1)
            current_semester = int(sh.group(2))
            continue

        if mode == "overall" and current_branch:
            m = overall_re.match(line)
            if m:
                roll = m.group(1)
                branches[current_branch]["students"][roll] = {
                    "rollNumber": roll,
                    "studentName": m.group(2).strip(),
                    "branch": current_branch,
                    "overall": {
                        "cgpa": float(m.group(3)),
                        "marksObtained": int(m.group(4)),
                        "maxMarks": int(m.group(5)),
                        "overallPercentage": float(m.group(6)),
                        "grade": m.group(7),
                        "backlogs": int(m.group(8)),
                        "finalResult": m.group(9),
                    },
                    "semesters": [],
                }
            continue

        if mode == "semester" and current_branch and current_semester is not None:
            m = sem_row_re.match(line)
            if m:
                roll = m.group(1)
                marks_list = [int(x) for x in m.group(3).strip().split()]
                sem_total = int(m.group(4))
                sem_pct = float(m.group(5))
                sem_result = m.group(6)

                expected_subjs = sem_subjects.get((current_branch, current_semester), [])
                subject_records = []
                for idx, val in enumerate(marks_list):
                    code = expected_subjs[idx]["code"] if idx < len(expected_subjs) else f"UNKNOWN_{idx+1}"
                    subject_records.append({"code": code, "marks": val})

                student_rec = branches[current_branch]["students"].get(roll)
                if student_rec is None:
                    raise ValueError(f"Found semester row for {roll} before overall summary")

                student_rec["semesters"].append(
                    {
                        "semester": current_semester,
                        "maxMarks": len(expected_subjs) * 100,
                        "subjects": subject_records,
                        "semesterTotal": sem_total,
                        "semesterPercentage": sem_pct,
                        "result": sem_result,
                    }
                )

    return branches


def validate_data(subject_master: list[dict], branches: dict[str, dict]) -> dict:
    sem_subjects: dict[tuple[str, int], list[dict]] = {}
    for s in subject_master:
        sem_subjects.setdefault((s["branch"], s["semester"]), []).append(s)

    mismatches: list[dict] = []
    inconsistent_results: list[dict] = []

    expected_counts = {"CSE": 45, "ECE": 40}

    for branch_code, bdata in branches.items():
        students = list(bdata["students"].values())
        rolls = [s["rollNumber"] for s in students]
        if len(rolls) != len(set(rolls)):
            mismatches.append({"branch": branch_code, "issue": "Duplicate roll numbers detected"})
        if len(rolls) != expected_counts[branch_code]:
            mismatches.append(
                {
                    "branch": branch_code,
                    "issue": f"Expected {expected_counts[branch_code]} students, found {len(rolls)}",
                }
            )

        # Collect semester pass/backlog percentages to detect inconsistent thresholds
        sem_pass_min: dict[int, tuple[float, str]] = {}
        sem_backlog_max: dict[int, tuple[float, str]] = {}

        for st in students:
            roll = st["rollNumber"]
            sems = st["semesters"]
            if len(sems) != 8:
                mismatches.append(
                    {"rollNumber": roll, "issue": f"Expected 8 semesters, found {len(sems)}"}
                )

            sem_total_sum = 0
            for sem in sems:
                sem_num = sem["semester"]
                expected_subj_count = len(sem_subjects.get((branch_code, sem_num), []))
                if len(sem["subjects"]) != expected_subj_count:
                    mismatches.append(
                        {
                            "rollNumber": roll,
                            "semester": sem_num,
                            "issue": f"Expected {expected_subj_count} subjects, found {len(sem['subjects'])}",
                        }
                    )

                subj_sum = sum(item["marks"] for item in sem["subjects"])
                if subj_sum != sem["semesterTotal"]:
                    mismatches.append(
                        {
                            "rollNumber": roll,
                            "semester": sem_num,
                            "issue": f"Subject sum {subj_sum} != semesterTotal {sem['semesterTotal']}",
                        }
                    )

                calc_sem_pct = round((sem["semesterTotal"] / sem["maxMarks"]) * 100, 2)
                if calc_sem_pct != sem["semesterPercentage"]:
                    mismatches.append(
                        {
                            "rollNumber": roll,
                            "semester": sem_num,
                            "issue": f"Calculated sem % {calc_sem_pct} != source {sem['semesterPercentage']}",
                        }
                    )

                sem_total_sum += sem["semesterTotal"]

                pct = sem["semesterPercentage"]
                if sem["result"] == "PASS":
                    if sem_num not in sem_pass_min or pct < sem_pass_min[sem_num][0]:
                        sem_pass_min[sem_num] = (pct, roll)
                else:
                    if sem_num not in sem_backlog_max or pct > sem_backlog_max[sem_num][0]:
                        sem_backlog_max[sem_num] = (pct, roll)

            ov = st["overall"]
            if sem_total_sum != ov["marksObtained"]:
                mismatches.append(
                    {
                        "rollNumber": roll,
                        "issue": f"Sum of semester totals {sem_total_sum} != overall marksObtained {ov['marksObtained']}",
                    }
                )

            calc_ov_pct = round((ov["marksObtained"] / bdata["maxMarks"]) * 100, 2)
            if calc_ov_pct != ov["overallPercentage"]:
                mismatches.append(
                    {
                        "rollNumber": roll,
                        "issue": f"Calculated overall % {calc_ov_pct} != source {ov['overallPercentage']}",
                    }
                )

        # Check semester-level percentage inversions between PASS and BACKLOG
        for st in students:
            for sem in st["semesters"]:
                sem_num = sem["semester"]
                pct = sem["semesterPercentage"]
                if sem["result"] != "PASS" and sem_num in sem_pass_min and pct >= sem_pass_min[sem_num][0]:
                    inconsistent_results.append(
                        {
                            "scope": "semester",
                            "branch": branch_code,
                            "semester": sem_num,
                            "rollNumber": st["rollNumber"],
                            "percentage": pct,
                            "result": sem["result"],
                            "comparedToRoll": sem_pass_min[sem_num][1],
                            "comparedToPercentage": sem_pass_min[sem_num][0],
                            "comparedToResult": "PASS",
                        }
                    )

        # Check overall-level percentage inversions between PASS and BACKLOG
        pass_overall = [s for s in students if s["overall"]["finalResult"] == "PASS"]
        backlog_overall = [s for s in students if s["overall"]["finalResult"] != "PASS"]
        if pass_overall:
            min_pass = min(pass_overall, key=lambda x: x["overall"]["overallPercentage"])
            for b in backlog_overall:
                if b["overall"]["overallPercentage"] >= min_pass["overall"]["overallPercentage"]:
                    inconsistent_results.append(
                        {
                            "scope": "overall",
                            "branch": branch_code,
                            "rollNumber": b["rollNumber"],
                            "percentage": b["overall"]["overallPercentage"],
                            "result": b["overall"]["finalResult"],
                            "comparedToRoll": min_pass["rollNumber"],
                            "comparedToPercentage": min_pass["overall"]["overallPercentage"],
                            "comparedToResult": "PASS",
                        }
                    )

    needs_review_items = [s for s in subject_master if s.get("needs_review")]

    return {
        "cseStudentsCount": len(branches["CSE"]["students"]),
        "eceStudentsCount": len(branches["ECE"]["students"]),
        "cseSubjectsCount": sum(1 for s in subject_master if s["branch"] == "CSE"),
        "eceSubjectsCount": sum(1 for s in subject_master if s["branch"] == "ECE"),
        "mismatchesCount": len(mismatches),
        "mismatches": mismatches,
        "needsReviewSubjects": needs_review_items,
        "inconsistentPassBacklogCount": len(inconsistent_results),
        "inconsistentPassBacklogCases": inconsistent_results,
    }


def main() -> None:
    subject_master = parse_curriculum_pdf(CURRICULUM_PDF)
    branches = parse_marks_pdf(MARKS_PDF, subject_master)
    report = validate_data(subject_master, branches)

    DATA_DIR.mkdir(parents=True, exist_ok=True)
    with open(DATA_DIR / "subjects.json", "w", encoding="utf-8") as f:
        json.dump(subject_master, f, indent=2, ensure_ascii=False)

    for branch_code, out_name in [("CSE", "marks-cse.json"), ("ECE", "marks-ece.json")]:
        payload = {
            "branch": branch_code,
            "batch": "2020-2024",
            "maxMarks": branches[branch_code]["maxMarks"],
            "students": list(branches[branch_code]["students"].values()),
        }
        with open(DATA_DIR / out_name, "w", encoding="utf-8") as f:
            json.dump(payload, f, indent=2, ensure_ascii=False)

    with open(REPORT_PATH, "w", encoding="utf-8") as f:
        json.dump(report, f, indent=2, ensure_ascii=False)

    print("=== VALIDATION REPORT ===")
    print(f"CSE Students: {report['cseStudentsCount']} | CSE Subjects: {report['cseSubjectsCount']}")
    print(f"ECE Students: {report['eceStudentsCount']} | ECE Subjects: {report['eceSubjectsCount']}")
    print(f"Mismatches: {report['mismatchesCount']}")
    for mm in report["mismatches"]:
        print("  MISMATCH:", mm)
    print(f"Needs Review Subjects: {len(report['needsReviewSubjects'])}")
    for nr in report["needsReviewSubjects"]:
        print("  NEEDS_REVIEW:", nr)
    print(f"Inconsistent PASS/BACKLOG cases: {report['inconsistentPassBacklogCount']}")
    for inc in report["inconsistentPassBacklogCases"]:
        print("  INCONSISTENT:", inc)


if __name__ == "__main__":
    main()
