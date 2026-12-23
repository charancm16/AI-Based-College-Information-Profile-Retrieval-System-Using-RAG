#!/usr/bin/env python3
"""
Programmatically extracts subject-wise attendance for all 85 students (CSE & ECE)
from Data-Set/ECE & CSE Students Attendance info.pdf into:
  - Code/src/data/attendance-cse.json
  - Code/src/data/attendance-ece.json

Usage:
  python Code/scripts/extract_attendance.py
"""

from __future__ import annotations

import json
import re
from pathlib import Path
import pypdf

REPO_ROOT = Path(__file__).resolve().parents[2]
PDF_PATH = REPO_ROOT / "Data-Set" / "ECE & CSE Students Attendance info.pdf"
OUT_DIR = REPO_ROOT / "Code" / "src" / "data"

SUBJ_HEADER_RE = re.compile(r"^(CSE|ECE)\s*-\s*Semester\s+(\d+)\s+\((\d+)\s+subjects\)$")
SUBJ_ROW_RE = re.compile(
    r"^(HT[CE]\d{2}\*?)\s+(.+?)\s+(Theory\s*/\s*Practical|Theory|Lab|Practical|Project|Activity|Viva)\s+(\d+)$"
)
STUD_ROW_RE = re.compile(r"^(HTE(?:CSE|ECE)\d{3})\s+(.+?)\s+((?:\d+\.\d{2}\s+)+)(ELIGIBLE|SHORTAGE)$")


def parse_pdf() -> dict[str, dict]:
    reader = pypdf.PdfReader(str(PDF_PATH))
    pages_text = [page.extract_text() or "" for page in reader.pages]

    branches: dict[str, dict] = {
        "CSE": {"branch": "CSE", "subjects": [], "records": [], "subjectSummary": []},
        "ECE": {"branch": "ECE", "subjects": [], "records": [], "subjectSummary": []},
    }

    current_branch: str | None = None
    current_sem: int | None = None
    current_sem_codes: list[str] = []
    subj_meta_by_key: dict[tuple[str, str], dict] = {}

    for text in pages_text:
        for raw_line in text.splitlines():
            line = " ".join(raw_line.split())
            if not line:
                continue

            m_sem = SUBJ_HEADER_RE.match(line)
            if m_sem:
                current_branch = m_sem.group(1)
                current_sem = int(m_sem.group(2))
                current_sem_codes = []
                continue

            if current_branch and current_sem:
                m_subj = SUBJ_ROW_RE.match(line)
                if m_subj:
                    code = m_subj.group(1)
                    name = m_subj.group(2)
                    category = m_subj.group(3)
                    classes_held = int(m_subj.group(4))
                    current_sem_codes.append(code)
                    subj_obj = {
                        "branch": current_branch,
                        "semester": current_sem,
                        "code": code,
                        "subjectName": name,
                        "category": category,
                        "classesHeld": classes_held,
                    }
                    branches[current_branch]["subjects"].append(subj_obj)
                    subj_meta_by_key[(current_branch, code)] = subj_obj
                    continue

                m_stud = STUD_ROW_RE.match(line)
                if m_stud and current_sem_codes:
                    roll = m_stud.group(1)
                    student_name = m_stud.group(2)
                    nums = [float(x) for x in m_stud.group(3).split()]
                    # Last number is Sem %, preceding len(current_sem_codes) are subject %s
                    pcts = nums[: len(current_sem_codes)]
                    if len(pcts) != len(current_sem_codes):
                        raise ValueError(
                            f"Column count mismatch for {roll} Sem {current_sem}: "
                            f"got {len(pcts)} expected {len(current_sem_codes)}"
                        )
                    for code, pct in zip(current_sem_codes, pcts):
                        meta = subj_meta_by_key[(current_branch, code)]
                        total_classes = meta["classesHeld"]
                        attended = round((pct / 100.0) * total_classes)
                        branches[current_branch]["records"].append({
                            "semester": current_sem,
                            "subjectCode": code,
                            "subjectName": meta["subjectName"],
                            "rollNumber": roll,
                            "studentName": student_name,
                            "classesAttended": attended,
                            "totalClasses": total_classes,
                            "attendancePct": round(pct, 2),
                        })

    # Compute overall summary per subject
    for br, payload in branches.items():
        by_code: dict[str, list[dict]] = {}
        for rec in payload["records"]:
            by_code.setdefault(rec["subjectCode"], []).append(rec)

        summaries = []
        for subj in payload["subjects"]:
            recs = by_code.get(subj["code"], [])
            tot_attended = sum(r["classesAttended"] for r in recs)
            tot_classes = sum(r["totalClasses"] for r in recs)
            overall_pct = round((tot_attended / tot_classes) * 100, 2) if tot_classes else 0.0
            below75 = sum(1 for r in recs if r["attendancePct"] < 75.0)
            summaries.append({
                "semester": subj["semester"],
                "subjectCode": subj["code"],
                "subjectName": subj["subjectName"],
                "category": subj["category"],
                "classesHeldPerStudent": subj["classesHeld"],
                "totalStudents": len(recs),
                "totalAttended": tot_attended,
                "totalClasses": tot_classes,
                "overallAttendancePct": overall_pct,
                "studentsBelow75": below75,
            })
        payload["subjectSummary"] = summaries

    return branches


def main() -> None:
    branches = parse_pdf()
    OUT_DIR.mkdir(parents=True, exist_ok=True)
    for br, filename in [("CSE", "attendance-cse.json"), ("ECE", "attendance-ece.json")]:
        out_path = OUT_DIR / filename
        out_path.write_text(json.dumps(branches[br], indent=2), encoding="utf-8")
        print(
            f"WROTE {out_path.name}: "
            f"subjects={len(branches[br]['subjects'])}, "
            f"records={len(branches[br]['records'])}, "
            f"summaries={len(branches[br]['subjectSummary'])}"
        )


if __name__ == "__main__":
    main()
