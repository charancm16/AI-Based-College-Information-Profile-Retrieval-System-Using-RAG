#!/usr/bin/env python3
"""
Programmatically extracts and validates the Class Working Timetable from:
  Data-Set/ECE & CSE Class Working Time Table data info.xlsx

Outputs:
  Code/src/data/timetable_cse.json
  Code/src/data/timetable_ece.json
  Code/src/data/timetable_subjects.json
  Code/scripts/timetable_validation_report.json

Usage (from repository root):
  python Code/scripts/extract_timetable.py
"""

from __future__ import annotations

import json
import re
from pathlib import Path
import openpyxl

REPO_ROOT = Path(__file__).resolve().parents[2]
XLSX_PATH = REPO_ROOT / "Data-Set" / "ECE & CSE Class Working Time Table data info.xlsx"
DATA_DIR = REPO_ROOT / "Code" / "src" / "data"
REPORT_PATH = Path(__file__).resolve().parent / "timetable_validation_report.json"

PERIODS = [
    {"id": "P1", "time": "9:00-9:55"},
    {"id": "P2", "time": "9:55-10:50"},
    {"id": "P3", "time": "11:05-12:00"},
    {"id": "P4", "time": "12:00-12:55"},
    {"id": "P5", "time": "1:40-2:35"},
    {"id": "P6", "time": "2:35-3:30"},
    {"id": "P7", "time": "3:30-4:25"},
]

BREAKS = [
    {"id": "TEA", "time": "10:50-11:05", "afterPeriod": "P2"},
    {"id": "LUNCH", "time": "12:55-1:40", "afterPeriod": "P4"},
]

# Column indices (1-based) in timetable sheets for P1..P7 (skipping TEA col 4 and LUNCH col 7)
PERIOD_COLS = [
    ("P1", 2),
    ("P2", 3),
    ("P3", 5),
    ("P4", 6),
    ("P5", 8),
    ("P6", 9),
    ("P7", 10),
]

DAYS_ORDER = ["Mon", "Tue", "Wed", "Thu", "Fri", "Sat"]


def parse_pattern(pattern_expr: object) -> tuple[int, int, int]:
    """Parse '=3*1' -> (blocks=3, block_size=1, total_periods=3)."""
    s = str(pattern_expr or "").strip()
    m = re.match(r"^=?(\d+)\s*\*\s*(\d+)$", s)
    if not m:
        # Fallback if a plain integer appears
        if s.isdigit():
            n = int(s)
            return (n, 1, n)
        return (0, 1, 0)
    blocks = int(m.group(1))
    block_size = int(m.group(2))
    return (blocks, block_size, blocks * block_size)


def parse_subject_key(wb: openpyxl.Workbook) -> list[dict]:
    ws = wb["Subject Key"]
    rows: list[dict] = []
    for r in range(2, ws.max_row + 1):
        branch = ws.cell(r, 1).value
        sem_raw = ws.cell(r, 4).value
        if not branch or sem_raw is None:
            continue
        term = str(ws.cell(r, 2).value or "").strip()
        year = str(ws.cell(r, 3).value or "").strip()
        sem = int(sem_raw)
        code = str(ws.cell(r, 5).value or "").strip()
        subject = str(ws.cell(r, 6).value or "").strip()
        category = str(ws.cell(r, 7).value or "").strip()
        faculty = str(ws.cell(r, 8).value or "").strip()
        faculty_id = str(ws.cell(r, 9).value or "").strip()
        raw_periods = ws.cell(r, 10).value
        weekly_pattern = str(ws.cell(r, 11).value or "").strip()

        blocks, block_size, periods_per_week = parse_pattern(raw_periods)

        entry: dict = {
            "branch": str(branch).strip(),
            "term": term,
            "year": f"{year} Year" if not year.endswith("Year") else year,
            "semester": sem,
            "code": code,
            "subject": subject,
            "category": category,
            "faculty": faculty,
            "facultyId": faculty_id,
            "periodsPerWeek": periods_per_week,
            "expectedBlocks": blocks,
            "expectedBlockSize": block_size,
            "weeklyPattern": weekly_pattern,
        }
        if code == "HTE11*":
            entry["needs_review"] = True
        rows.append(entry)
    return rows


def parse_timetable_sheet(
    ws: openpyxl.worksheet.worksheet.Worksheet,
    branch: str,
    term_label: str,
    subject_index: dict[tuple[str, int, str], dict],
) -> tuple[dict[str, dict], list[dict]]:
    semesters: dict[str, dict] = {}
    parse_issues: list[dict] = []

    r = 1
    while r <= ws.max_row:
        val = ws.cell(r, 1).value
        if isinstance(val, str) and "Semester" in val and "|" in val:
            # e.g. "1st Year  |  Semester 1  |  CSE  |  45 students, Section A"
            parts = [p.strip() for p in val.split("|")]
            year_label = parts[0]
            sem_m = re.search(r"Semester\s+(\d+)", parts[1])
            sem_num = int(sem_m.group(1)) if sem_m else 0

            # Header row is r + 1, day rows are r + 2 .. r + 7
            days_dict: dict[str, list[dict]] = {}
            for d_idx in range(6):
                dr = r + 2 + d_idx
                day_name = str(ws.cell(dr, 1).value or "").strip()
                if not day_name:
                    continue
                day_entries: list[dict] = []
                p_idx = 0
                while p_idx < len(PERIOD_COLS):
                    p_id, col = PERIOD_COLS[p_idx]
                    cell_val = ws.cell(dr, col).value
                    raw_str = str(cell_val).strip() if cell_val is not None else ""

                    if not raw_str:
                        parse_issues.append(
                            {
                                "branch": branch,
                                "semester": sem_num,
                                "day": day_name,
                                "period": p_id,
                                "issue": "Unexpected empty period cell not preceded by a 2-period block",
                            }
                        )
                        day_entries.append(
                            {
                                "period": p_id,
                                "code": None,
                                "subject": None,
                                "faculty": None,
                                "type": "free",
                                "span": 1,
                            }
                        )
                        p_idx += 1
                        continue

                    if raw_str.lower() == "free":
                        day_entries.append(
                            {
                                "period": p_id,
                                "code": None,
                                "subject": None,
                                "faculty": None,
                                "type": "free",
                                "span": 1,
                            }
                        )
                        p_idx += 1
                        continue

                    lines = [ln.strip() for ln in raw_str.splitlines() if ln.strip()]
                    code = lines[0] if len(lines) >= 1 else ""
                    subj_name = lines[1] if len(lines) >= 2 else ""
                    fac_name = lines[2] if len(lines) >= 3 else ""

                    meta = subject_index.get((branch, sem_num, code))
                    category = meta["category"] if meta else "Theory"

                    # Check if next period in the same day is empty (merged 2-period lab/practical/project)
                    span = 1
                    if p_idx + 1 < len(PERIOD_COLS):
                        next_p_id, next_col = PERIOD_COLS[p_idx + 1]
                        # Ensure we don't span across TEA (P2->P3) or LUNCH (P4->P5)
                        same_session = not (p_id == "P2" or p_id == "P4")
                        next_val = ws.cell(dr, next_col).value
                        if same_session and (next_val is None or str(next_val).strip() == ""):
                            span = 2

                    entry: dict = {
                        "period": p_id,
                        "code": code,
                        "subject": subj_name,
                        "faculty": fac_name,
                        "type": category,
                        "span": span,
                    }
                    if code == "HTE11*" or (meta and meta.get("needs_review")):
                        entry["needs_review"] = True

                    day_entries.append(entry)
                    p_idx += span

                days_dict[day_name] = day_entries

            semesters[str(sem_num)] = {
                "year": year_label,
                "term": term_label,
                "periods": PERIODS,
                "breaks": BREAKS,
                "days": days_dict,
            }
            r += 8
        else:
            r += 1

    return semesters, parse_issues


def parse_faculty_load_sheet(
    ws: openpyxl.worksheet.worksheet.Worksheet,
) -> dict[str, dict[tuple[str, str], list[tuple[str, str]]]]:
    """
    Returns {
      'Odd Term': { ('Mon', 'P1'): [(faculty_id, 'S7 HTC61'), ...], ... },
      'Even Term': { ... }
    }
    """
    result: dict[str, dict[tuple[str, str], list[tuple[str, str]]]] = {
        "Odd Term": {},
        "Even Term": {},
    }
    current_term: str | None = None
    col_map: dict[int, tuple[str, str]] = {}

    for r in range(1, ws.max_row + 1):
        c1 = ws.cell(r, 1).value
        c1_str = str(c1).strip() if c1 is not None else ""
        if c1_str.startswith("ODD TERM"):
            current_term = "Odd Term"
            col_map = {}
            continue
        if c1_str.startswith("EVEN TERM"):
            current_term = "Even Term"
            col_map = {}
            continue
        if c1_str == "Faculty" and current_term:
            # Row r has day names (Mon, Tue, ...), Row r+1 has P1..P7
            cur_day = None
            for col in range(2, ws.max_column + 1):
                d_val = ws.cell(r, col).value
                if d_val is not None and str(d_val).strip() in DAYS_ORDER:
                    cur_day = str(d_val).strip()
                p_val = ws.cell(r + 1, col).value
                if cur_day and p_val is not None:
                    col_map[col] = (cur_day, str(p_val).strip())
            continue

        if current_term and c1_str and re.match(r"^(CSEF|ECEF)\d+", c1_str):
            fac_id = c1_str.split()[0]
            for col, (day, p_id) in col_map.items():
                val = ws.cell(r, col).value
                if val is not None and str(val).strip():
                    result[current_term].setdefault((day, p_id), []).append(
                        (fac_id, str(val).strip())
                    )
    return result


def validate_timetables(
    subject_rows: list[dict],
    cse_data: dict,
    ece_data: dict,
    wb: openpyxl.Workbook,
    parse_issues: list[dict],
) -> dict:
    mismatches: list[dict] = list(parse_issues)
    faculty_clashes: list[dict] = []
    needs_review_items: list[dict] = [s for s in subject_rows if s.get("needs_review")]

    subject_index = {(s["branch"], s["semester"], s["code"]): s for s in subject_rows}
    subjects_by_sem: dict[tuple[str, int], list[dict]] = {}
    for s in subject_rows:
        subjects_by_sem.setdefault((s["branch"], s["semester"]), []).append(s)

    for branch_code, bdata in [("CSE", cse_data), ("ECE", ece_data)]:
        sems = bdata["semesters"]
        if sorted(int(k) for k in sems.keys()) != [1, 2, 3, 4, 5, 6, 7, 8]:
            mismatches.append(
                {"branch": branch_code, "issue": f"Missing semesters: {list(sems.keys())}"}
            )

        for sem_key, sem_obj in sems.items():
            sem_num = int(sem_key)
            days = sem_obj["days"]
            if list(days.keys()) != DAYS_ORDER:
                mismatches.append(
                    {
                        "branch": branch_code,
                        "semester": sem_num,
                        "issue": f"Expected Mon-Sat, found {list(days.keys())}",
                    }
                )

            # Track periods & blocks per subject code
            subj_periods_count: dict[str, int] = {}
            subj_days_blocks: dict[str, list[tuple[str, int]]] = {}

            for day_name, entries in days.items():
                total_span = sum(e["span"] for e in entries)
                if total_span != 7:
                    mismatches.append(
                        {
                            "branch": branch_code,
                            "semester": sem_num,
                            "day": day_name,
                            "issue": f"Expected 7 class periods, found span sum {total_span}",
                        }
                    )

                seen_periods: set[str] = set()
                for e in entries:
                    p_num = int(e["period"][1:])
                    for offset in range(e["span"]):
                        slot_id = f"P{p_num + offset}"
                        if slot_id in seen_periods:
                            mismatches.append(
                                {
                                    "branch": branch_code,
                                    "semester": sem_num,
                                    "day": day_name,
                                    "period": slot_id,
                                    "issue": "Two subjects occupy the same period",
                                }
                            )
                        seen_periods.add(slot_id)

                    if e["type"] == "free" or not e["code"]:
                        continue

                    code = e["code"]
                    meta = subject_index.get((branch_code, sem_num, code))
                    if not meta:
                        mismatches.append(
                            {
                                "branch": branch_code,
                                "semester": sem_num,
                                "day": day_name,
                                "period": e["period"],
                                "issue": f"Code {code} missing from Subject Key",
                            }
                        )
                        continue

                    if e["subject"] != meta["subject"] or e["faculty"] != meta["faculty"] or e["type"] != meta["category"]:
                        mismatches.append(
                            {
                                "branch": branch_code,
                                "semester": sem_num,
                                "day": day_name,
                                "period": e["period"],
                                "issue": f"Cell mismatch for {code} vs Subject Key",
                            }
                        )

                    subj_periods_count[code] = subj_periods_count.get(code, 0) + e["span"]
                    subj_days_blocks.setdefault(code, []).append((day_name, e["span"]))

            # Verify expected subjects and periods/week
            expected_subjs = subjects_by_sem.get((branch_code, sem_num), [])
            for meta in expected_subjs:
                code = meta["code"]
                actual_periods = subj_periods_count.get(code, 0)
                if actual_periods != meta["periodsPerWeek"]:
                    mismatches.append(
                        {
                            "branch": branch_code,
                            "semester": sem_num,
                            "code": code,
                            "issue": f"Expected {meta['periodsPerWeek']} periods/week, found {actual_periods}",
                        }
                    )
                blocks = subj_days_blocks.get(code, [])
                block_days = [d for d, _ in blocks]
                if len(block_days) != len(set(block_days)):
                    mismatches.append(
                        {
                            "branch": branch_code,
                            "semester": sem_num,
                            "code": code,
                            "issue": f"Multiple blocks on same day: {block_days}",
                        }
                    )

        # Faculty consistency across Odd Term and Even Term + cross-check with Faculty Load sheet
        fl_sheet_name = f"{branch_code} Faculty Load"
        fl_data = parse_faculty_load_sheet(wb[fl_sheet_name])

        for term_name, term_sems in [("Odd Term", [1, 3, 5, 7]), ("Even Term", [2, 4, 6, 8])]:
            # Build faculty -> (day, period) -> list of (sem, code) from timetable grids
            grid_fac_slots: dict[tuple[str, str, str], list[str]] = {}
            for s_num in term_sems:
                sem_obj = sems[str(s_num)]
                for day_name, entries in sem_obj["days"].items():
                    for e in entries:
                        if not e["code"]:
                            continue
                        meta = subject_index.get((branch_code, s_num, e["code"]))
                        fac_id = meta["facultyId"] if meta else e["faculty"]
                        p_num = int(e["period"][1:])
                        for offset in range(e["span"]):
                            slot_p = f"P{p_num + offset}"
                            key = (fac_id, day_name, slot_p)
                            grid_fac_slots.setdefault(key, []).append(f"S{s_num} {e['code']}")

            for (fac_id, day_name, slot_p), classes in grid_fac_slots.items():
                if len(classes) > 1:
                    faculty_clashes.append(
                        {
                            "branch": branch_code,
                            "term": term_name,
                            "facultyId": fac_id,
                            "day": day_name,
                            "period": slot_p,
                            "classes": classes,
                        }
                    )

            # Cross-check against Faculty Load sheet
            fl_term = fl_data.get(term_name, {})
            fl_slots: dict[tuple[str, str, str], list[str]] = {}
            for (day_name, slot_p), entries in fl_term.items():
                for fac_id, cls_label in entries:
                    fl_slots.setdefault((fac_id, day_name, slot_p), []).append(cls_label)

            if grid_fac_slots != fl_slots:
                only_grid = set(grid_fac_slots.keys()) - set(fl_slots.keys())
                only_fl = set(fl_slots.keys()) - set(grid_fac_slots.keys())
                for k in sorted(only_grid | only_fl):
                    mismatches.append(
                        {
                            "branch": branch_code,
                            "term": term_name,
                            "facultyId": k[0],
                            "day": k[1],
                            "period": k[2],
                            "issue": f"Faculty Load mismatch: grid={grid_fac_slots.get(k)} vs load={fl_slots.get(k)}",
                        }
                    )

    return {
        "cseSemesters": len(cse_data["semesters"]),
        "eceSemesters": len(ece_data["semesters"]),
        "totalSubjectsInKey": len(subject_rows),
        "mismatchesCount": len(mismatches),
        "mismatches": mismatches,
        "facultyClashesCount": len(faculty_clashes),
        "facultyClashes": faculty_clashes,
        "needsReviewCount": len(needs_review_items),
        "needsReviewItems": needs_review_items,
    }


def main() -> None:
    wb = openpyxl.load_workbook(XLSX_PATH, data_only=False)
    subject_rows = parse_subject_key(wb)
    subject_index = {(s["branch"], s["semester"], s["code"]): s for s in subject_rows}

    all_issues: list[dict] = []

    cse_odd, iss1 = parse_timetable_sheet(wb["CSE Odd Term"], "CSE", "Odd Term", subject_index)
    cse_even, iss2 = parse_timetable_sheet(wb["CSE Even Term"], "CSE", "Even Term", subject_index)
    ece_odd, iss3 = parse_timetable_sheet(wb["ECE Odd Term"], "ECE", "Odd Term", subject_index)
    ece_even, iss4 = parse_timetable_sheet(wb["ECE Even Term"], "ECE", "Even Term", subject_index)
    all_issues.extend(iss1 + iss2 + iss3 + iss4)

    cse_sems = {str(k): v for k, v in sorted({**cse_odd, **cse_even}.items(), key=lambda x: int(x[0]))}
    ece_sems = {str(k): v for k, v in sorted({**ece_odd, **ece_even}.items(), key=lambda x: int(x[0]))}

    cse_data = {"branch": "CSE", "section": "A", "semesters": cse_sems}
    ece_data = {"branch": "ECE", "section": "A", "semesters": ece_sems}

    report = validate_timetables(subject_rows, cse_data, ece_data, wb, all_issues)

    DATA_DIR.mkdir(parents=True, exist_ok=True)
    with open(DATA_DIR / "timetable_cse.json", "w", encoding="utf-8") as f:
        json.dump(cse_data, f, indent=2, ensure_ascii=False)
    with open(DATA_DIR / "timetable_ece.json", "w", encoding="utf-8") as f:
        json.dump(ece_data, f, indent=2, ensure_ascii=False)
    with open(DATA_DIR / "timetable_subjects.json", "w", encoding="utf-8") as f:
        json.dump(subject_rows, f, indent=2, ensure_ascii=False)
    with open(REPORT_PATH, "w", encoding="utf-8") as f:
        json.dump(report, f, indent=2, ensure_ascii=False)

    print("=== TIMETABLE VALIDATION REPORT ===")
    print(f"Subject Key rows: {report['totalSubjectsInKey']}")
    print(f"CSE Semesters: {report['cseSemesters']} | ECE Semesters: {report['eceSemesters']}")
    print(f"Mismatches: {report['mismatchesCount']}")
    for mm in report["mismatches"]:
        print("  MISMATCH:", mm)
    print(f"Faculty Clashes: {report['facultyClashesCount']}")
    for fc in report["facultyClashes"]:
        print("  CLASH:", fc)
    print(f"Needs Review: {report['needsReviewCount']}")
    for nr in report["needsReviewItems"]:
        print("  NEEDS_REVIEW:", nr)


if __name__ == "__main__":
    main()
