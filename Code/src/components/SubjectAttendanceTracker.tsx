import React, { useEffect, useMemo, useState } from 'react';
import type { BranchCode } from '../types/college';

interface AttendanceRecordRow {
  semester: number;
  subjectCode: string;
  subjectName: string;
  rollNumber: string;
  studentName: string;
  classesAttended: number;
  totalClasses: number;
  attendancePct: number;
}

interface SubjectSummaryRow {
  semester: number;
  subjectCode: string;
  subjectName: string;
  category: string;
  classesHeldPerStudent: number;
  totalStudents: number;
  totalAttended: number;
  totalClasses: number;
  overallAttendancePct: number;
  studentsBelow75: number;
}

interface BranchAttendancePayload {
  branch: BranchCode;
  subjects: Array<{
    branch: BranchCode;
    semester: number;
    code: string;
    subjectName: string;
    category: string;
    classesHeld: number;
  }>;
  records: AttendanceRecordRow[];
  subjectSummary: SubjectSummaryRow[];
}

interface SubjectAttendanceTrackerProps {
  branch: BranchCode;
  mode: 'faculty' | 'student';
  studentRollNumber?: string;
}

export const SubjectAttendanceTracker: React.FC<SubjectAttendanceTrackerProps> = ({
  branch,
  mode,
  studentRollNumber,
}) => {
  const [payload, setPayload] = useState<BranchAttendancePayload | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const [selectedSem, setSelectedSem] = useState<number>(mode === 'student' ? 0 : 1);
  const [selectedSubject, setSelectedSubject] = useState<string>('ALL');
  const [searchQuery, setSearchQuery] = useState('');
  const [below75Only, setBelow75Only] = useState(false);

  useEffect(() => {
    let cancelled = false;
    setLoading(true);
    setError(null);

    const loader =
      branch === 'CSE'
        ? import('../data/attendance-cse.json')
        : import('../data/attendance-ece.json');

    loader
      .then((mod) => {
        if (!cancelled) {
          setPayload(mod.default as BranchAttendancePayload);
          setLoading(false);
        }
      })
      .catch(() => {
        if (!cancelled) {
          setError('Unable to load subject attendance dataset.');
          setLoading(false);
        }
      });

    return () => {
      cancelled = true;
    };
  }, [branch]);

  // Reset subject filter when semester changes
  useEffect(() => {
    setSelectedSubject('ALL');
  }, [selectedSem, branch]);

  const scopedRecords = useMemo(() => {
    if (!payload) return [];
    let list = payload.records;
    if (mode === 'student' && studentRollNumber) {
      const target = studentRollNumber.toUpperCase();
      list = list.filter((r) => r.rollNumber.toUpperCase() === target);
    }
    return list;
  }, [payload, mode, studentRollNumber]);

  const availableSubjects = useMemo(() => {
    if (!payload) return [];
    return payload.subjects.filter((s) => selectedSem === 0 || s.semester === selectedSem);
  }, [payload, selectedSem]);

  const filteredRecords = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return scopedRecords.filter((row) => {
      if (selectedSem !== 0 && row.semester !== selectedSem) return false;
      if (selectedSubject !== 'ALL' && row.subjectCode !== selectedSubject) return false;
      if (below75Only && row.attendancePct >= 75) return false;
      if (q) {
        const hay =
          `${row.subjectCode} ${row.subjectName} ${row.rollNumber} ${row.studentName}`.toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });
  }, [scopedRecords, selectedSem, selectedSubject, below75Only, searchQuery]);

  const summaryRows = useMemo(() => {
    if (!payload) return [];
    if (mode === 'student') {
      // Per-subject summary for the logged-in student
      return scopedRecords
        .filter((r) => selectedSem === 0 || r.semester === selectedSem)
        .filter((r) => (below75Only ? r.attendancePct < 75 : true))
        .map((r) => ({
          semester: r.semester,
          subjectCode: r.subjectCode,
          subjectName: r.subjectName,
          totalAttended: r.classesAttended,
          totalClasses: r.totalClasses,
          overallAttendancePct: r.attendancePct,
          studentsBelow75: r.attendancePct < 75 ? 1 : 0,
        }));
    }

    return payload.subjectSummary.filter((s) => {
      if (selectedSem !== 0 && s.semester !== selectedSem) return false;
      if (selectedSubject !== 'ALL' && s.subjectCode !== selectedSubject) return false;
      if (below75Only && s.overallAttendancePct >= 75 && s.studentsBelow75 === 0) return false;
      return true;
    });
  }, [payload, mode, scopedRecords, selectedSem, selectedSubject, below75Only]);

  if (loading) {
    return (
      <div className="rounded-2xl border border-slate-200 bg-white p-6 text-xs font-medium text-slate-600 shadow-sm">
        Loading {branch} subject-wise attendance records...
      </div>
    );
  }

  if (error || !payload) {
    return (
      <div className="rounded-2xl border border-red-300 bg-red-50 p-6 text-xs font-semibold text-red-700">
        {error ?? 'Attendance data unavailable.'}
      </div>
    );
  }

  return (
    <div className="space-y-6">
      {/* Main Subject-Wise Attendance Table */}
      <section className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
        <div className="flex flex-wrap items-start justify-between gap-4 border-b border-slate-200 pb-4">
          <div>
            <h2 className="text-base font-bold text-slate-900">
              {branch} Subject-Wise Attendance Tracker
            </h2>
            <p className="mt-1 text-xs text-slate-600">
              {mode === 'student'
                ? `Showing ${filteredRecords.length} subject records for ${studentRollNumber}. Values below 75% are highlighted in red.`
                : `Showing ${filteredRecords.length} student-subject records across ${branch}. Values below 75% are highlighted in red.`}
            </p>
          </div>

          <button
            type="button"
            onClick={() => setBelow75Only((p) => !p)}
            className={`rounded-full border px-3.5 py-1.5 text-xs font-semibold transition-colors ${
              below75Only
                ? 'border-red-600 bg-red-600 text-white'
                : 'border-red-300 bg-red-50 text-red-700 hover:bg-red-100'
            }`}
          >
            {below75Only ? 'Showing < 75% Only' : 'Filter < 75% Shortage'}
          </button>
        </div>

        {/* Filters */}
        <div className="mt-4 flex flex-wrap items-center gap-3">
          <div className="flex flex-wrap gap-1 rounded-xl border border-slate-200 bg-slate-50 p-1">
            {mode === 'student' ? (
              <button
                type="button"
                onClick={() => setSelectedSem(0)}
                className={`rounded-lg px-2.5 py-1 text-xs font-semibold ${
                  selectedSem === 0
                    ? 'bg-sky-600 text-white'
                    : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                All Sems
              </button>
            ) : null}
            {[1, 2, 3, 4, 5, 6, 7, 8].map((sem) => (
              <button
                key={sem}
                type="button"
                onClick={() => setSelectedSem(sem)}
                className={`rounded-lg px-2.5 py-1 text-xs font-semibold ${
                  selectedSem === sem
                    ? 'bg-sky-600 text-white'
                    : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                Sem {sem}
              </button>
            ))}
          </div>

          <select
            aria-label="Filter by subject"
            value={selectedSubject}
            onChange={(e) => setSelectedSubject(e.target.value)}
            className="rounded-xl border border-slate-200 bg-white px-3 py-2 text-xs font-medium text-slate-900 focus:outline-none"
          >
            <option value="ALL">All Subjects ({availableSubjects.length})</option>
            {availableSubjects.map((s) => (
              <option key={s.code} value={s.code}>
                {s.code} — {s.subjectName}
              </option>
            ))}
          </select>

          <input
            type="search"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder={
              mode === 'student'
                ? 'Search subject code or name...'
                : 'Search roll no, student, or subject...'
            }
            className="min-w-[210px] flex-1 rounded-xl border border-slate-200 bg-white px-3.5 py-2 text-xs text-slate-900 placeholder:text-slate-400 focus:outline-none"
          />
        </div>

        {/* Exact 5-Column Attendance Table */}
        <div className="mt-4 max-h-[460px] overflow-auto rounded-xl border border-slate-200">
          <table className="w-full min-w-[680px] border-collapse text-left text-xs">
            <thead className="sticky top-0 z-10 border-b border-slate-200 bg-slate-50 text-[11px] font-bold uppercase tracking-wider text-slate-600">
              <tr>
                <th scope="col" className="px-4 py-3">Subject</th>
                <th scope="col" className="px-4 py-3">Student / Roll No</th>
                <th scope="col" className="px-4 py-3 text-right">Classes Attended</th>
                <th scope="col" className="px-4 py-3 text-right">Total Classes</th>
                <th scope="col" className="px-4 py-3 text-right">Attendance %</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-200">
              {filteredRecords.length === 0 ? (
                <tr>
                  <td colSpan={5} className="px-4 py-8 text-center text-xs text-slate-500">
                    No matching attendance records found.
                  </td>
                </tr>
              ) : (
                filteredRecords.map((row) => {
                  const isLow = row.attendancePct < 75;
                  return (
                    <tr
                      key={`${row.subjectCode}-${row.rollNumber}`}
                      className={
                        isLow
                          ? 'bg-red-500/10 hover:bg-red-500/15'
                          : 'hover:bg-slate-50/70'
                      }
                    >
                      <td className="px-4 py-2.5">
                        <span className="font-tech-mono font-bold text-slate-900">
                          {row.subjectCode}
                        </span>{' '}
                        <span className="text-slate-700">· {row.subjectName}</span>
                      </td>
                      <td className="px-4 py-2.5">
                        <span className="font-tech-mono font-semibold text-slate-900">
                          {row.rollNumber}
                        </span>{' '}
                        <span className="text-slate-600">· {row.studentName}</span>
                      </td>
                      <td className="font-tech-mono px-4 py-2.5 text-right font-semibold text-slate-900">
                        {row.classesAttended}
                      </td>
                      <td className="font-tech-mono px-4 py-2.5 text-right text-slate-600">
                        {row.totalClasses}
                      </td>
                      <td className="px-4 py-2.5 text-right">
                        <span
                          className={`font-tech-mono inline-block rounded-full px-2.5 py-0.5 text-[11px] font-bold ${
                            isLow
                              ? 'bg-red-600 text-white'
                              : 'bg-sky-50 text-sky-700'
                          }`}
                        >
                          {row.attendancePct.toFixed(2)}%
                        </span>
                      </td>
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>
      </section>

      {/* Overall Attendance Summary Per Subject */}
      <section className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
        <div className="border-b border-slate-200 pb-3">
          <h3 className="text-sm font-bold text-slate-900">
            Overall Attendance Summary by Subject ({summaryRows.length} Subjects)
          </h3>
          <p className="mt-0.5 text-xs text-slate-600">
            {mode === 'student'
              ? 'Subject-level attendance percentage summary. Subjects below 75% are highlighted in red.'
              : 'Aggregated class attendance across all students for each subject. Subjects below 75% are highlighted in red.'}
          </p>
        </div>

        <div className="mt-4 overflow-x-auto rounded-xl border border-slate-200">
          <table className="w-full min-w-[640px] border-collapse text-left text-xs">
            <thead className="border-b border-slate-200 bg-slate-50 text-[11px] font-bold uppercase tracking-wider text-slate-600">
              <tr>
                <th scope="col" className="px-4 py-3">Subject</th>
                <th scope="col" className="px-4 py-3">Sem</th>
                <th scope="col" className="px-4 py-3 text-right">Classes Attended</th>
                <th scope="col" className="px-4 py-3 text-right">Total Classes</th>
                {mode === 'faculty' ? (
                  <th scope="col" className="px-4 py-3 text-right">Students &lt; 75%</th>
                ) : null}
                <th scope="col" className="px-4 py-3 text-right">Overall Attendance %</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-200">
              {summaryRows.map((sub) => {
                const isLow = sub.overallAttendancePct < 75;
                return (
                  <tr
                    key={`sum-${sub.subjectCode}`}
                    className={isLow ? 'bg-red-500/10' : 'hover:bg-slate-50/70'}
                  >
                    <td className="px-4 py-2.5">
                      <span className="font-tech-mono font-bold text-slate-900">
                        {sub.subjectCode}
                      </span>{' '}
                      <span className="text-slate-700">· {sub.subjectName}</span>
                    </td>
                    <td className="font-tech-mono px-4 py-2.5 text-slate-600">
                      S{sub.semester}
                    </td>
                    <td className="font-tech-mono px-4 py-2.5 text-right font-semibold text-slate-900">
                      {sub.totalAttended}
                    </td>
                    <td className="font-tech-mono px-4 py-2.5 text-right text-slate-600">
                      {sub.totalClasses}
                    </td>
                    {mode === 'faculty' ? (
                      <td className="font-tech-mono px-4 py-2.5 text-right">
                        <span
                          className={
                            sub.studentsBelow75 > 0
                              ? 'font-bold text-red-600'
                              : 'text-slate-600'
                          }
                        >
                          {sub.studentsBelow75}
                        </span>
                      </td>
                    ) : null}
                    <td className="px-4 py-2.5 text-right">
                      <span
                        className={`font-tech-mono inline-block rounded-full px-2.5 py-0.5 text-[11px] font-bold ${
                          isLow ? 'bg-red-600 text-white' : 'bg-sky-50 text-sky-700'
                        }`}
                      >
                        {sub.overallAttendancePct.toFixed(2)}%
                      </span>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </section>
    </div>
  );
};
