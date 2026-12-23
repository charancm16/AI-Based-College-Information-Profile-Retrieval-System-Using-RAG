import React, { useEffect, useMemo, useState } from 'react';
import subjectsMasterRaw from '../data/subjects.json';
import { downloadSemesterMarksPdf } from '../lib/marksPdfExport';

interface SubjectMasterItem {
  branch: 'CSE' | 'ECE';
  semester: number;
  code: string;
  name: string;
  category: string;
  maxMarks: number;
  sourceCode?: string;
  needs_review?: boolean;
}

interface SubjectMark {
  code: string;
  marks: number;
}

interface SemesterMarkRecord {
  semester: number;
  maxMarks: number;
  subjects: SubjectMark[];
  semesterTotal: number;
  semesterPercentage: number;
  result: string;
}

interface StudentMarksRecord {
  rollNumber: string;
  studentName: string;
  branch: 'CSE' | 'ECE';
  overall: {
    cgpa: number;
    marksObtained: number;
    maxMarks: number;
    overallPercentage: number;
    grade: string;
    backlogs: number;
    finalResult: string;
  };
  semesters: SemesterMarkRecord[];
}

interface BranchMarksPayload {
  branch: 'CSE' | 'ECE';
  batch: string;
  maxMarks: number;
  students: StudentMarksRecord[];
}

interface StudentMarksModuleProps {
  rollNumber: string;
  branch: 'CSE' | 'ECE';
}

const SUBJECTS_BY_KEY = new Map<string, SubjectMasterItem>(
  (subjectsMasterRaw as SubjectMasterItem[]).map((s) => [`${s.branch}:${s.code}`, s])
);

export const StudentMarksModule: React.FC<StudentMarksModuleProps> = ({
  rollNumber,
  branch,
}) => {
  const [record, setRecord] = useState<StudentMarksRecord | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [selectedSemester, setSelectedSemester] = useState<number>(1);

  useEffect(() => {
    let cancelled = false;
    setLoading(true);
    setError(null);
    setRecord(null);

    // Load only the authenticated student's branch JSON file, and retain only their own record.
    const loadBranchMarks = async () => {
      try {
        const mod =
          branch === 'ECE'
            ? await import('../data/marks-ece.json')
            : await import('../data/marks-cse.json');
        const payload = (mod.default ?? mod) as BranchMarksPayload;
        const normalizedRoll = rollNumber.trim().toUpperCase();
        const found = payload.students.find(
          (s) => s.rollNumber.trim().toUpperCase() === normalizedRoll
        );

        if (!cancelled) {
          if (!found) {
            setError(`No marks record found for ${normalizedRoll}.`);
          } else {
            setRecord(found);
            if (found.semesters.length > 0) {
              setSelectedSemester(found.semesters[0].semester);
            }
          }
          setLoading(false);
        }
      } catch {
        if (!cancelled) {
          setError('Unable to load marks data. Please try again.');
          setLoading(false);
        }
      }
    };

    void loadBranchMarks();
    return () => {
      cancelled = true;
    };
  }, [rollNumber, branch]);

  const activeSemester = useMemo(() => {
    if (!record) return null;
    return record.semesters.find((s) => s.semester === selectedSemester) ?? record.semesters[0] ?? null;
  }, [record, selectedSemester]);

  if (loading) {
    return (
      <section className="sd-card sd-animate-card" aria-busy="true" aria-label="Loading student marks">
        <p className="sd-eyebrow">Semester Marks</p>
        <h2 className="sd-card-title">Loading marks statement...</h2>
      </section>
    );
  }

  if (error || !record) {
    return (
      <section className="sd-card" role="alert">
        <p className="sd-eyebrow sd-eyebrow--danger">Marks Unavailable</p>
        <h2 className="sd-card-title">{error ?? 'Marks record not found.'}</h2>
      </section>
    );
  }

  const isOverallPass = record.overall.finalResult === 'PASS';
  const isSemPass = activeSemester?.result === 'PASS';

  const handleDownloadPdf = () => {
    if (!activeSemester || activeSemester.subjects.length === 0) return;
    downloadSemesterMarksPdf({
      studentName: record.studentName,
      rollNumber: record.rollNumber,
      branch: record.branch,
      semester: activeSemester.semester,
      semesterTotal: activeSemester.semesterTotal,
      maxMarks: activeSemester.maxMarks,
      semesterPercentage: activeSemester.semesterPercentage,
      result: activeSemester.result,
      overallCgpa: record.overall.cgpa,
      overallPercentage: record.overall.overallPercentage,
      overallGrade: record.overall.grade,
      subjects: activeSemester.subjects.map((item) => {
        const meta = SUBJECTS_BY_KEY.get(`${record.branch}:${item.code}`);
        return {
          code: item.code,
          name: meta?.name ?? item.code,
          category: meta?.category ?? '—',
          marks: item.marks,
          needsReview: meta?.needs_review,
        };
      }),
    });
  };

  return (
    <section
      aria-labelledby="student-marks-heading"
      className="sd-card sd-card--academic sd-animate-card sd-animate-card--delay-2"
    >
      <div className="sd-card-header">
        <div className="sd-card-title-group">
          <span className="sd-icon-badge" aria-hidden="true">
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2}>
              <path strokeLinecap="round" strokeLinejoin="round" d="M9 12h6m-6 4h6m2 5H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z" />
            </svg>
          </span>
          <div>
            <p className="sd-eyebrow">2020–2024 Batch · {record.branch} Marks Statement</p>
            <h2 id="student-marks-heading" className="sd-card-title">
              Semester-Wise Subject Marks
            </h2>
          </div>
        </div>
        <div className="sd-header-actions">
          <span className={`sd-badge ${isOverallPass ? 'sd-badge--success' : 'sd-badge--danger'}`}>
            {record.overall.finalResult}
          </span>
          <button
            type="button"
            onClick={handleDownloadPdf}
            disabled={!activeSemester || activeSemester.subjects.length === 0}
            aria-label={`Download Semester ${activeSemester?.semester ?? ''} marks as PDF`}
            className="sd-pdf-btn"
          >
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2} aria-hidden="true">
              <path strokeLinecap="round" strokeLinejoin="round" d="M12 3v12m0 0l-4-4m4 4l4-4M4 17v2a2 2 0 002 2h12a2 2 0 002-2v-2" />
            </svg>
            <span>Download Sem {activeSemester?.semester ?? ''} PDF</span>
          </button>
        </div>
      </div>

      {/* Semester Selector (Semesters 1–8 available for this student) */}
      <div
        role="tablist"
        aria-label="Select semester"
        className="sd-sem-tabs"
      >
        {record.semesters.map((sem) => {
          const isSelected = activeSemester?.semester === sem.semester;
          return (
            <button
              key={sem.semester}
              type="button"
              role="tab"
              aria-selected={isSelected}
              onClick={() => setSelectedSemester(sem.semester)}
              className="sd-sem-tab"
            >
              <span>Sem {sem.semester}</span>
            </button>
          );
        })}
      </div>

      {!activeSemester || activeSemester.subjects.length === 0 ? (
        <p className="mt-5 text-sm text-slate-500">No subject marks available for this semester.</p>
      ) : (
        <>
          {/* Semester Summary Row */}
          <dl className="sd-sem-summary">
            <div className="sd-stat-tile sd-stat-tile--primary">
              <dt className="sd-tile-label">Semester {activeSemester.semester} Total</dt>
              <dd className="sd-stat-value sd-stat-value--md">
                {activeSemester.semesterTotal} / {activeSemester.maxMarks}
              </dd>
            </div>
            <div className="sd-stat-tile">
              <dt className="sd-tile-label">Semester Percentage</dt>
              <dd className="sd-stat-value sd-stat-value--md">
                {activeSemester.semesterPercentage.toFixed(2)}%
              </dd>
            </div>
            <div className={`sd-stat-tile ${isSemPass ? 'sd-stat-tile--success' : 'sd-stat-tile--danger'}`}>
              <dt className="sd-tile-label">Semester Result</dt>
              <dd
                className={`sd-stat-value sd-stat-value--md ${
                  isSemPass ? 'sd-stat-value--success' : 'sd-stat-value--danger'
                }`}
              >
                {activeSemester.result}
              </dd>
            </div>
          </dl>

          {/* Subject Marks Table */}
          <div className="sd-table-wrap">
            <table className="sd-marks-table">
              <caption className="sr-only">
                {record.studentName} ({record.rollNumber}) Semester {activeSemester.semester} Marks
              </caption>
              <thead>
                <tr>
                  <th scope="col">Code</th>
                  <th scope="col">Subject Name</th>
                  <th scope="col">Category</th>
                  <th scope="col" className="text-right">
                    Marks / 100
                  </th>
                </tr>
              </thead>
              <tbody>
                {activeSemester.subjects.map((item) => {
                  const meta = SUBJECTS_BY_KEY.get(`${record.branch}:${item.code}`);
                  return (
                    <tr key={`${activeSemester.semester}-${item.code}`}>
                      <td>
                        <span className="sd-code-pill">{item.code}</span>
                      </td>
                      <td>
                        <span>{meta?.name ?? item.code}</span>
                        {meta?.needs_review ? (
                          <span
                            className="sd-review-pill"
                            title={`Source PDF listed code ${meta.sourceCode ?? 'HTE11'}; mapped to ${item.code} for review`}
                          >
                            Needs Review ({meta.sourceCode})
                          </span>
                        ) : null}
                      </td>
                      <td>
                        <span className="sd-cat-pill">{meta?.category ?? '—'}</span>
                      </td>
                      <td className="sd-num">{item.marks} / 100</td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </>
      )}
    </section>
  );
};
