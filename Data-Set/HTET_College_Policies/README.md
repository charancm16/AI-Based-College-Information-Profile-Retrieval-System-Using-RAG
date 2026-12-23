# HTET College Policies & Regulations Knowledge Base

**Institution:** High Tech Engineering and Technology (HTET), Vijayawada, Andhra Pradesh
**College Code:** HTET2026 | **Academic Year:** 2023–2027 | **Version:** 1.0 | **Status:** DRAFT for review

## Important notice
- All numerical rules, fees, timings and thresholds are **DEMO VALUES** for the HTET demo system. They are marked `[DEMO]`.
- Items marked `[VERIFY]` are legal, regulatory or statutory requirements that must be checked against current official sources (university, AICTE, UGC, State Technical Education Board, Government of Andhra Pradesh) before use.
- HTET is fictional. Nothing here is a real JNTUK or government regulation, and no approval, recognition or accreditation is implied.
- Only the leadership and departments listed in the HTET College Information Sheet are used: 2 departments (CSE, ECE) and the 9 named officials.

## Public vs restricted content
- **Public:** Policies 01–16, 20, 21, 23–25 (student-facing content and general information).
- **Restricted (administrative):** Policies 17–19 and any approval-authority detail, to be shown only to staff accounts.

## File index
| No. | File | Category | Audience |
|---|---|---|---|
| 01 | 01_General_College_Rules.md | General rules | All |
| 02 | 02_Student_Attendance_Policy.md | Attendance | Students, Faculty, HOD |
| 03 | 03_Academic_Regulations.md | Academic rules, credits, CGPA | Students, Faculty, HOD |
| 04 | 04_Examination_Rules.md | Exams, revaluation, backlogs | Students, Faculty, Exam Cell |
| 05 | 05_Student_Leave_OD_Policy.md | Leave and On-Duty | Students, HOD |
| 06 | 06_Student_Code_of_Conduct.md | Discipline | Students, HOD, Principal |
| 07 | 07_Anti_Ragging_and_Anti_Harassment.md | Anti-ragging, harassment | All |
| 08 | 08_Dress_Code_and_Campus_Behaviour.md | Dress code | Students |
| 09 | 09_Library_Rules.md | Library | Students, Faculty |
| 10 | 10_Laboratory_Rules.md | Computer and Electronics labs | Students, Faculty, Lab staff |
| 11 | 11_Hostel_Policies.md | Hostel | Students, Admin |
| 12 | 12_Transport_Policies.md | Transport | Students, Admin |
| 13 | 13_Fees_and_Scholarship_Policies.md | Fees, scholarships | Students, Admin |
| 14 | 14_Placement_and_Internship_Policies.md | Placement, internship | Students, Placement Officer |
| 15 | 15_Sports_and_Cultural_Policies.md | Sports, cultural | Students |
| 16 | 16_Student_Welfare_Policies.md | Welfare, counselling | Students, Faculty |
| 17 | 17_Faculty_Rules_and_Responsibilities.md | Faculty rules | Faculty, HOD (restricted) |
| 18 | 18_HOD_and_Department_Policies.md | HOD rules | HOD, Principal (restricted) |
| 19 | 19_Management_and_Administration_Policies.md | Principal, Dean, Admin | Staff (restricted) |
| 20 | 20_IT_and_Digital_Security_Policies.md | IT, internet, data | All |
| 21 | 21_Project_and_Research_Guidelines.md | Projects, research | Students, Faculty |
| 22 | 22_Grievance_and_Complaint_Policies.md | Grievances | All |
| 23 | 23_Emergency_and_Safety_Policies.md | Medical, safety | All |
| 24 | 24_Certificate_and_Student_Services.md | Certificates | Students, Admin |
| 25 | 25_Graduation_and_Degree_Regulations.md | Graduation | Students, Admin |

## JSON files (for RAG ingestion)
- `JSON/htet_college_master.json`: college profile and leadership
- `JSON/htet_student_policies.json`, `htet_faculty_policies.json`, `htet_academic_rules.json`, `htet_examination_rules.json`, `htet_placement_rules.json`: category-specific Q&A pairs
- `JSON/htet_master_policy_index.json`: index of every policy ID, title, file, audience and keywords

## Policy ID scheme
`HTET-<CATEGORY>-<NNN>`, for example `HTET-ATT-001`. Category codes are listed in the master index.

## Next steps
1. Verify all `[VERIFY]` items.
2. Replace `[DEMO]` values with official HTET values once approved.
3. Convert the Markdown files to PDF (the spec's target format) and upload with the JSON files to the Gemini RAG store.
