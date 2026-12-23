import React, { useEffect, useMemo, useState } from 'react';
import { motion } from 'framer-motion';
import { HTET_CREST } from '../data/campusGallery';
import subjectsMasterRaw from '../data/subjects.json';
import { downloadSemesterMarksPdf } from '../lib/marksPdfExport';
import {
  clampPercent,
  formatCgpa,
  getInitials,
  resolveBranchCode,
} from '../lib/studentDashboardData';
import type { Student } from '../types/college';
import {
  CategoryBreakdownChart,
  RadialProgressRing,
  SemesterTrendChart,
  type CategoryStatPoint,
  type SemesterTrendPoint,
} from './CommandCenterCharts';
import { CommandPaletteModal, type CommandPaletteItem } from './CommandPaletteModal';
import { ClassTimetableModule } from './ClassTimetableModule';
import { SubjectAttendanceTracker } from './SubjectAttendanceTracker';
import { SubjectDetailDrawer, type SelectedSubjectDetail } from './SubjectDetailDrawer';
import '../styles/command-center.css';

type SidebarTab = 'overview' | 'academics' | 'attendance' | 'itinerary';
type SortKey = 'code' | 'name' | 'marks';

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

interface SemesterMarkRecord {
  semester: number;
  maxMarks: number;
  subjects: { code: string; marks: number }[];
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
  students: StudentMarksRecord[];
}

const SUBJECTS_BY_KEY = new Map<string, SubjectMasterItem>(
  (subjectsMasterRaw as SubjectMasterItem[]).map((s) => [`${s.branch}:${s.code}`, s])
);

const NAV_ITEMS: { id: SidebarTab; label: string; short: string; icon: React.ReactNode }[] = [
  {
    id: 'overview',
    label: 'Overview',
    short: 'Home',
    icon: (
      <svg className="h-4 w-4" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2}>
        <path strokeLinecap="round" strokeLinejoin="round" d="M3 12l2-2m0 0l7-7 7 7M5 10v10a1 1 0 001 1h3m10-11l2 2m-2-2v10a1 1 0 01-1 1h-3m-6 0a1 1 0 001-1v-4a1 1 0 011-1h2a1 1 0 011 1v4a1 1 0 001 1m-6 0h6" />
      </svg>
    ),
  },
  {
    id: 'academics',
    label: 'Marks & PDFs',
    short: 'Marks',
    icon: (
      <svg className="h-4 w-4" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2}>
        <path strokeLinecap="round" strokeLinejoin="round" d="M9 12h6m-6 4h6m2 5H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z" />
      </svg>
    ),
  },
  {
    id: 'attendance',
    label: 'Attendance Tracker',
    short: 'Attend',
    icon: (
      <svg className="h-4 w-4" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2}>
        <path strokeLinecap="round" strokeLinejoin="round" d="M9 12l2 2 4-4m6 2a9 9 0 11-18 0 9 9 0 0118 0z" />
      </svg>
    ),
  },
  {
    id: 'itinerary',
    label: 'Class Timetable',
    short: 'Timetable',
    icon: (
      <svg className="h-4 w-4" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2}>
        <path strokeLinecap="round" strokeLinejoin="round" d="M8 7V3m8 4V3m-9 8h10M5 21h14a2 2 0 002-2V7a2 2 0 00-2-2H5a2 2 0 00-2 2v12a2 2 0 002 2z" />
      </svg>
    ),
  },
];

export const StudentCommandCenter: React.FC<{
  student: Student;
  onLogout: () => void;
}> = ({ student, onLogout }) => {
  const [sidebarCollapsed, setSidebarCollapsed] = useState(false);
  const [activeTab, setActiveTab] = useState<SidebarTab>('overview');
  const [paletteOpen, setPaletteOpen] = useState(false);

  const [marksRecord, setMarksRecord] = useState<StudentMarksRecord | null>(null);
  const [marksLoading, setMarksLoading] = useState(true);
  const [marksError, setMarksError] = useState<string | null>(null);

  const [selectedSemester, setSelectedSemester] = useState<number>(1);
  const [subjectSearch, setSubjectSearch] = useState('');
  const [categoryFilter, setCategoryFilter] = useState<string>('All');
  const [sortKey, setSortKey] = useState<SortKey>('code');
  const [sortAsc, setSortAsc] = useState(true);
  const [drawerSubject, setDrawerSubject] = useState<SelectedSubjectDetail | null>(null);
  const [darkMode, setDarkMode] = useState<boolean>(() => {
    if (typeof window === 'undefined') return false;
    return window.localStorage.getItem('htet_student_dark_mode') === 'true';
  });

  useEffect(() => {
    if (typeof window !== 'undefined') {
      window.localStorage.setItem('htet_student_dark_mode', String(darkMode));
    }
  }, [darkMode]);

  const branch = resolveBranchCode(student);
  const defaultTimetableSemester =
    student.year >= 1 && student.semester >= 1 && student.semester <= 2
      ? (student.year - 1) * 2 + student.semester
      : Math.min(8, Math.max(1, student.semester));
  const initials = getInitials(student.fullName);

  // Global Cmd+K / Ctrl+K shortcut for Command Palette
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'k') {
        e.preventDefault();
        setPaletteOpen((prev) => !prev);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, []);

  // Load only the authenticated student's branch marks JSON
  useEffect(() => {
    let cancelled = false;
    setMarksLoading(true);
    setMarksError(null);

    const load = async () => {
      try {
        const mod =
          branch === 'ECE'
            ? await import('../data/marks-ece.json')
            : await import('../data/marks-cse.json');
        const payload = (mod.default ?? mod) as BranchMarksPayload;
        const normalizedRoll = student.userId.trim().toUpperCase();
        const found = payload.students.find(
          (s) => s.rollNumber.trim().toUpperCase() === normalizedRoll
        );
        if (!cancelled) {
          if (!found) {
            setMarksError(`No marks record found for ${normalizedRoll}.`);
          } else {
            setMarksRecord(found);
            if (found.semesters.length > 0) {
              setSelectedSemester(found.semesters[0].semester);
            }
          }
          setMarksLoading(false);
        }
      } catch {
        if (!cancelled) {
          setMarksError('Failed to load semester marks.');
          setMarksLoading(false);
        }
      }
    };

    void load();
    return () => {
      cancelled = true;
    };
  }, [student.userId, branch]);

  const activeSemester = useMemo(() => {
    if (!marksRecord) return null;
    return (
      marksRecord.semesters.find((s) => s.semester === selectedSemester) ??
      marksRecord.semesters[0] ??
      null
    );
  }, [marksRecord, selectedSemester]);

  const trendPoints: SemesterTrendPoint[] = useMemo(() => {
    if (!marksRecord) return [];
    return marksRecord.semesters.map((s) => ({
      semester: s.semester,
      percentage: s.semesterPercentage,
      total: s.semesterTotal,
      maxMarks: s.maxMarks,
      result: s.result,
    }));
  }, [marksRecord]);

  const categoryStats: CategoryStatPoint[] = useMemo(() => {
    if (!marksRecord) return [];
    const buckets = new Map<string, { sum: number; count: number }>();
    for (const sem of marksRecord.semesters) {
      for (const item of sem.subjects) {
        const meta = SUBJECTS_BY_KEY.get(`${branch}:${item.code}`);
        const cat = meta?.category ?? 'Other';
        const cur = buckets.get(cat) ?? { sum: 0, count: 0 };
        cur.sum += item.marks;
        cur.count += 1;
        buckets.set(cat, cur);
      }
    }
    return Array.from(buckets.entries()).map(([category, v]) => ({
      category,
      average: v.count > 0 ? v.sum / v.count : 0,
      count: v.count,
    }));
  }, [marksRecord, branch]);

  const activeRows = useMemo(() => {
    if (!activeSemester) return [];
    const q = subjectSearch.trim().toLowerCase();
    const enriched = activeSemester.subjects.map((item) => {
      const meta = SUBJECTS_BY_KEY.get(`${branch}:${item.code}`);
      return {
        semester: activeSemester.semester,
        code: item.code,
        name: meta?.name ?? item.code,
        category: meta?.category ?? '—',
        marks: item.marks,
        needsReview: meta?.needs_review,
        sourceCode: meta?.sourceCode,
      };
    });

    const filtered = enriched.filter((r) => {
      const matchesCat = categoryFilter === 'All' || r.category === categoryFilter;
      const matchesSearch =
        !q || r.code.toLowerCase().includes(q) || r.name.toLowerCase().includes(q);
      return matchesCat && matchesSearch;
    });

    return filtered.sort((a, b) => {
      const dir = sortAsc ? 1 : -1;
      if (sortKey === 'marks') return (a.marks - b.marks) * dir;
      if (sortKey === 'name') return a.name.localeCompare(b.name) * dir;
      return a.code.localeCompare(b.code) * dir;
    });
  }, [activeSemester, branch, categoryFilter, subjectSearch, sortKey, sortAsc]);

  const availableCategories = useMemo(() => {
    if (!activeSemester) return ['All'];
    const set = new Set<string>(['All']);
    for (const item of activeSemester.subjects) {
      const meta = SUBJECTS_BY_KEY.get(`${branch}:${item.code}`);
      if (meta?.category) set.add(meta.category);
    }
    return Array.from(set);
  }, [activeSemester, branch]);

  const handleSort = (key: SortKey) => {
    if (sortKey === key) {
      setSortAsc((prev) => !prev);
    } else {
      setSortKey(key);
      setSortAsc(key !== 'marks');
    }
  };

  const handleDownloadPdf = (semOverride?: SemesterMarkRecord) => {
    const targetSem = semOverride ?? activeSemester;
    if (!marksRecord || !targetSem || targetSem.subjects.length === 0) return;
    downloadSemesterMarksPdf({
      studentName: marksRecord.studentName,
      rollNumber: marksRecord.rollNumber,
      branch: marksRecord.branch,
      semester: targetSem.semester,
      semesterTotal: targetSem.semesterTotal,
      maxMarks: targetSem.maxMarks,
      semesterPercentage: targetSem.semesterPercentage,
      result: targetSem.result,
      overallCgpa: marksRecord.overall.cgpa,
      overallPercentage: marksRecord.overall.overallPercentage,
      overallGrade: marksRecord.overall.grade,
      subjects: targetSem.subjects.map((item) => {
        const meta = SUBJECTS_BY_KEY.get(`${marksRecord.branch}:${item.code}`);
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

  const handleExportCsv = () => {
    if (!activeSemester || activeRows.length === 0) return;
    const header = 'Semester,Code,Subject Name,Category,Marks,Max Marks\n';
    const body = activeRows
      .map(
        (r) =>
          `${r.semester},"${r.code}","${r.name.replace(/"/g, '""')}","${r.category}",${r.marks},100`
      )
      .join('\n');
    const blob = new Blob([header + body], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `${student.userId}_Semester_${activeSemester.semester}_Marks.csv`;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    window.setTimeout(() => URL.revokeObjectURL(url), 1000);
  };

  const commandItems: CommandPaletteItem[] = useMemo(() => {
    const base: CommandPaletteItem[] = [
      ...NAV_ITEMS.map((nav) => ({
        id: `nav-${nav.id}`,
        label: `Go to ${nav.label}`,
        hint: 'Workspace view',
        group: 'Navigation' as const,
        onSelect: () => setActiveTab(nav.id),
      })),
      {
        id: 'act-pdf',
        label: `Download Semester ${activeSemester?.semester ?? 1} PDF`,
        hint: 'Export marks statement',
        group: 'Actions',
        onSelect: () => handleDownloadPdf(),
      },
      {
        id: 'act-csv',
        label: `Export Semester ${activeSemester?.semester ?? 1} CSV`,
        hint: 'Download spreadsheet',
        group: 'Actions',
        onSelect: () => handleExportCsv(),
      },
    ];

    if (marksRecord) {
      for (const sem of marksRecord.semesters) {
        base.push({
          id: `sem-${sem.semester}`,
          label: `Open Semester ${sem.semester}`,
          hint: `${sem.semesterPercentage.toFixed(2)}% · ${sem.result}`,
          group: 'Semesters',
          onSelect: () => {
            setSelectedSemester(sem.semester);
            setActiveTab('academics');
          },
        });
      }
      if (activeSemester) {
        for (const item of activeSemester.subjects) {
          const meta = SUBJECTS_BY_KEY.get(`${branch}:${item.code}`);
          base.push({
            id: `subj-${item.code}`,
            label: `${item.code} — ${meta?.name ?? item.code}`,
            hint: `${item.marks} / 100`,
            group: 'Subjects',
            onSelect: () =>
              setDrawerSubject({
                semester: activeSemester.semester,
                code: item.code,
                name: meta?.name ?? item.code,
                category: meta?.category ?? '—',
                marks: item.marks,
                needsReview: meta?.needs_review,
                sourceCode: meta?.sourceCode,
              }),
          });
        }
      }
    }
    return base;
  }, [activeSemester, marksRecord, branch]);

  const isPass = student.finalResult === 'PASS';
  const isEligible = student.attendanceStatus === 'ELIGIBLE';

  return (
    <div
      data-student-theme={darkMode ? 'dark' : 'light'}
      className="cc-root student-dashboard-root flex min-h-screen transition-colors duration-200"
    >
      {/* Persistent Collapsible Left Sidebar (Desktop) */}
      <aside
        aria-label="Student portal navigation"
        className={`sticky top-0 hidden h-screen shrink-0 flex-col justify-between border-r border-[var(--cc-border)] bg-gradient-to-b from-white via-slate-50/70 to-sky-50/35 transition-all duration-200 lg:flex ${
          sidebarCollapsed ? 'w-[76px]' : 'w-[268px]'
        }`}
      >
        <div className="flex flex-col overflow-hidden">
          {/* Brand Header */}
          <div
            className={`flex h-14 items-center border-b border-[var(--cc-border)] ${
              sidebarCollapsed ? 'justify-center px-2' : 'justify-between px-3.5'
            }`}
          >
            {!sidebarCollapsed ? (
              <>
                <div className="flex min-w-0 items-center gap-2.5">
                  <div className="flex h-9 w-9 shrink-0 items-center justify-center overflow-hidden rounded-xl border border-sky-200/80 bg-white shadow-xs">
                    <img
                      src={HTET_CREST.mobileWebp}
                      alt="HTET Crest"
                      className="h-full w-full scale-[1.48] object-cover"
                    />
                  </div>
                  <div className="min-w-0">
                    <p className="truncate text-xs font-extrabold tracking-tight text-zinc-900">
                      HTET Portal
                    </p>
                    <p className="cc-mono text-[10px] font-medium text-sky-600">CODE HTET2026</p>
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() => setSidebarCollapsed(true)}
                  aria-label="Collapse sidebar"
                  className="inline-flex h-7 w-7 shrink-0 items-center justify-center rounded-lg border border-[var(--cc-border)] bg-white text-zinc-500 shadow-2xs transition-colors hover:border-sky-200 hover:text-sky-700"
                >
                  <svg className="h-3.5 w-3.5" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2.2}>
                    <path strokeLinecap="round" strokeLinejoin="round" d="M15 19l-7-7 7-7" />
                  </svg>
                </button>
              </>
            ) : (
              <button
                type="button"
                onClick={() => setSidebarCollapsed(false)}
                aria-label="Expand sidebar"
                title="Expand sidebar"
                className="inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-xl border border-zinc-200 bg-white text-zinc-600 shadow-2xs transition-colors hover:border-sky-200 hover:bg-sky-50 hover:text-sky-700"
              >
                <svg className="h-4 w-4" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2.2}>
                  <path strokeLinecap="round" strokeLinejoin="round" d="M9 5l7 7-7 7" />
                </svg>
              </button>
            )}
          </div>

          {/* Student Mini Identity Card */}
          {!sidebarCollapsed ? (
            <div className="mx-3 mt-3 rounded-xl border border-sky-100 bg-white/90 p-3 shadow-2xs">
              <div className="flex items-center gap-2.5">
                <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-gradient-to-br from-sky-600 to-sky-600 text-xs font-bold text-white shadow-xs">
                  {initials}
                </span>
                <div className="min-w-0 flex-1">
                  <p className="truncate text-xs font-bold text-zinc-900">{student.fullName}</p>
                  <p className="cc-mono truncate text-[10px] font-medium text-zinc-500">
                    {student.userId} · {branch}
                  </p>
                </div>
              </div>
            </div>
          ) : null}

          {/* Navigation Group */}
          <div className="px-3 pt-4">
            {!sidebarCollapsed ? (
              <p className="mb-2 px-2 text-[10px] font-bold uppercase tracking-[0.12em] text-zinc-400">
                Workspace
              </p>
            ) : null}

            <nav className="space-y-1.5">
              {NAV_ITEMS.map((item) => {
                const active = activeTab === item.id;
                const badgeText =
                  item.id === 'academics'
                    ? `${formatCgpa(student.cgpa)}`
                    : item.id === 'attendance'
                      ? `${Math.round(student.overallAttendance)}%`
                      : null;

                return (
                  <button
                    key={item.id}
                    type="button"
                    title={sidebarCollapsed ? item.label : undefined}
                    onClick={() => setActiveTab(item.id)}
                    className={`group relative flex w-full items-center justify-between gap-2.5 rounded-xl px-2.5 py-2.5 text-left text-xs font-semibold transition-all duration-150 ${
                      active
                        ? 'text-sky-950'
                        : 'text-zinc-600 hover:bg-white/80 hover:text-zinc-900'
                    }`}
                  >
                    {active ? (
                      <motion.span
                        layoutId="sidebarActivePill"
                        transition={{ type: 'spring', stiffness: 420, damping: 32 }}
                        className="absolute inset-0 rounded-xl border border-sky-200/90 bg-white shadow-[0_4px_14px_-4px_rgba(79,70,229,0.2)]"
                      />
                    ) : null}
                    {active ? (
                      <span
                        aria-hidden="true"
                        className="absolute top-2 bottom-2 left-0 z-10 w-1 rounded-r-full bg-sky-600"
                      />
                    ) : null}

                    <div className="relative z-10 flex min-w-0 items-center gap-2.5">
                      <span
                        className={`flex h-7 w-7 shrink-0 items-center justify-center rounded-lg transition-colors ${
                          active
                            ? 'bg-sky-600 text-white shadow-xs'
                            : 'bg-zinc-100 text-zinc-500 group-hover:bg-sky-50 group-hover:text-sky-600'
                        }`}
                      >
                        {item.icon}
                      </span>
                      {!sidebarCollapsed ? (
                        <span className="truncate">{item.label}</span>
                      ) : null}
                    </div>

                    {!sidebarCollapsed && badgeText ? (
                      <span
                        className={`cc-mono relative z-10 shrink-0 rounded-full px-2 py-0.5 text-[10px] font-bold ${
                          item.id === 'attendance'
                            ? isEligible
                              ? 'bg-sky-50 text-sky-700'
                              : 'bg-sky-50 text-sky-600'
                            : 'bg-sky-50 text-sky-700'
                        }`}
                      >
                        {badgeText}
                      </span>
                    ) : null}
                  </button>
                );
              })}
            </nav>
          </div>
        </div>

        {/* Bottom Logout */}
        <div className="border-t border-[var(--cc-border)] p-3">
          {!sidebarCollapsed ? (
            <button
              type="button"
              onClick={onLogout}
              className="flex w-full items-center justify-center gap-2 rounded-xl border border-[var(--cc-border)] bg-[var(--cc-surface)] py-2 text-xs font-semibold text-[var(--cc-text)] transition-colors hover:bg-[var(--cc-surface-hover)]"
            >
              <svg className="h-4 w-4 shrink-0" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2}>
                <path strokeLinecap="round" strokeLinejoin="round" d="M17 16l4-4m0 0l-4-4m4 4H7m6 4v1a3 3 0 01-3 3H6a3 3 0 01-3-3V7a3 3 0 013-3h4a3 3 0 013 3v1" />
              </svg>
              <span>Logout</span>
            </button>
          ) : (
            <button
              type="button"
              onClick={onLogout}
              title="Logout"
              aria-label="Logout"
              className="mx-auto flex h-9 w-9 items-center justify-center rounded-xl border border-[var(--cc-border)] bg-[var(--cc-surface)] text-[var(--cc-text)] hover:bg-[var(--cc-surface-hover)]"
            >
              <svg className="h-4 w-4" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2}>
                <path strokeLinecap="round" strokeLinejoin="round" d="M17 16l4-4m0 0l-4-4m4 4H7m6 4v1a3 3 0 01-3 3H6a3 3 0 01-3-3V7a3 3 0 013-3h4a3 3 0 013 3v1" />
              </svg>
            </button>
          )}
        </div>
      </aside>

      {/* Main Content Shell */}
      <div className="flex min-w-0 flex-1 flex-col pb-16 lg:pb-0">
        {/* Sticky Glass Top Header */}
        <header className="cc-glass-header sticky top-0 z-30 flex h-14 items-center justify-between gap-3 px-4 sm:px-6">
          <div className="flex items-center gap-3 min-w-0">
            <span className="truncate text-xs font-semibold text-[var(--cc-text-secondary)] sm:text-sm">
              High Tech Engineering &amp; Technology
            </span>
            <span className="cc-mono hidden rounded border border-[var(--cc-border)] bg-[var(--cc-surface-2)] px-2 py-0.5 text-[10px] text-[var(--cc-text-muted)] sm:inline-block">
              {student.userId}
            </span>
          </div>

          <div className="flex items-center gap-2">
            {/* Dark / Light Mode Toggle */}
            <button
              type="button"
              onClick={() => setDarkMode((prev) => !prev)}
              aria-label={darkMode ? 'Switch to light mode' : 'Switch to dark mode'}
              className="inline-flex h-8 items-center gap-1.5 rounded-full border border-[var(--cc-border)] bg-[var(--cc-surface-2)] px-3 text-xs font-semibold text-[var(--cc-text)] transition-colors hover:border-[var(--cc-border-strong)]"
            >
              {darkMode ? (
                <svg className="h-3.5 w-3.5 text-white" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2}>
                  <circle cx="12" cy="12" r="5" />
                  <path strokeLinecap="round" d="M12 1v2M12 21v2M4.22 4.22l1.42 1.42M18.36 18.36l1.42 1.42M1 12h2M21 12h2M4.22 19.78l1.42-1.42M18.36 5.64l1.42-1.42" />
                </svg>
              ) : (
                <svg className="h-3.5 w-3.5 text-[#9D174D]" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2}>
                  <path strokeLinecap="round" strokeLinejoin="round" d="M21 12.79A9 9 0 1111.21 3 7 7 0 0021 12.79z" />
                </svg>
              )}
              <span>{darkMode ? 'Light' : 'Dark'}</span>
            </button>
          </div>
        </header>

        {/* Main Command Center Workspace */}
        <main className="mx-auto w-full max-w-7xl space-y-5 p-4 sm:p-6">
          {/* Student Identity Strip (Always visible at top) */}
          <section className="cc-card p-5" aria-labelledby="cc-profile-name">
            <div className="flex flex-wrap items-start justify-between gap-4 border-b border-[var(--cc-border)] pb-4">
              <div className="flex items-center gap-3.5">
                <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-xl border border-[var(--cc-accent-border)] bg-[var(--cc-accent-soft)] text-base font-bold text-sky-700">
                  {initials}
                </div>
                <div>
                  <div className="flex flex-wrap items-center gap-2">
                    <h1 id="cc-profile-name" className="text-xl font-bold text-[var(--cc-text)]">
                      {student.fullName}
                    </h1>
                    <span className="cc-mono rounded border border-[var(--cc-border)] bg-[var(--cc-surface-2)] px-2 py-0.5 text-[11px] font-semibold text-[var(--cc-text-secondary)]">
                      {student.userId}
                    </span>
                  </div>
                  <p className="mt-0.5 text-xs text-[var(--cc-text-secondary)]">
                    {student.branch} · Year {student.year} / Semester {student.semester}
                  </p>
                </div>
              </div>

              <div className="flex flex-wrap items-center gap-2 text-xs">
                <span className="cc-mono rounded-lg border border-[var(--cc-border)] bg-[var(--cc-surface-2)] px-3 py-1.5 text-[var(--cc-text-secondary)]">
                  {student.email}
                </span>
                <span className="cc-mono rounded-lg border border-[var(--cc-border)] bg-[var(--cc-surface-2)] px-3 py-1.5 text-[var(--cc-text-secondary)]">
                  {student.phone}
                </span>
              </div>
            </div>

            {/* 4 Key KPIs */}
            <div className="mt-4 grid grid-cols-2 gap-3 lg:grid-cols-4">
              <div className="rounded-xl border border-[var(--cc-border)] bg-[var(--cc-surface-2)] p-3.5">
                <p className="text-[11px] font-medium uppercase tracking-[0.06em] text-[var(--cc-text-muted)]">
                  CGPA &amp; Grade
                </p>
                <p className="cc-mono mt-1 text-2xl font-bold text-[var(--cc-text)]">
                  {formatCgpa(student.cgpa)}{' '}
                  <span className="text-sm font-semibold text-[var(--cc-accent-cyan)]">
                    ({student.grade})
                  </span>
                </p>
              </div>
              <div className="rounded-xl border border-[var(--cc-border)] bg-[var(--cc-surface-2)] p-3.5">
                <p className="text-[11px] font-medium uppercase tracking-[0.06em] text-[var(--cc-text-muted)]">
                  Marks Obtained
                </p>
                <p className="cc-mono mt-1 text-xl font-bold text-[var(--cc-text)]">
                  {student.marksObtained}{' '}
                  <span className="text-xs font-normal text-[var(--cc-text-muted)]">
                    / {student.totalMarks}
                  </span>
                </p>
              </div>
              <div className="rounded-xl border border-[var(--cc-border)] bg-[var(--cc-surface-2)] p-3.5">
                <p className="text-[11px] font-medium uppercase tracking-[0.06em] text-[var(--cc-text-muted)]">
                  Final Result
                </p>
                <p
                  className={`cc-mono mt-1 text-xl font-bold ${
                    isPass ? 'text-sky-700' : 'text-sky-600'
                  }`}
                >
                  {student.finalResult}
                </p>
              </div>
              <div className="rounded-xl border border-[var(--cc-border)] bg-[var(--cc-surface-2)] p-3.5">
                <p className="text-[11px] font-medium uppercase tracking-[0.06em] text-[var(--cc-text-muted)]">
                  Attendance Status
                </p>
                <p
                  className={`cc-mono mt-1 text-xl font-bold ${
                    isEligible ? 'text-sky-700' : 'text-sky-600'
                  }`}
                >
                  {student.attendanceStatus}
                </p>
              </div>
            </div>
          </section>

          {/* Overview / Attendance Radial Rings & Recovery Calculator */}
          {(activeTab === 'overview' || activeTab === 'attendance') && (
            <div className="grid grid-cols-1 gap-5 lg:grid-cols-2">
              {/* Academic Radial & Breakdown */}
              <section className="cc-card p-5" aria-label="Academic summary">
                <div className="flex items-center justify-between border-b border-[var(--cc-border)] pb-3">
                  <h2 className="text-sm font-semibold text-[var(--cc-text)]">
                    Academic Overview (8 Semesters)
                  </h2>
                  <span
                    className={`cc-mono rounded-full px-2.5 py-0.5 text-[11px] font-semibold ${
                      isPass
                        ? 'border border-[var(--cc-sky-border)] bg-[var(--cc-sky-soft)] text-sky-700'
                        : 'border border-[var(--cc-crimson-border)] bg-[var(--cc-crimson-soft)] text-sky-700'
                    }`}
                  >
                    {student.finalResult}
                  </span>
                </div>

                <div className="mt-4 flex flex-wrap items-center justify-between gap-4">
                  <RadialProgressRing
                    percent={student.overallPercentage}
                    accentColor="var(--cc-accent)"
                    label="Overall Percentage"
                    sublabel={`${student.marksObtained} / ${student.totalMarks} marks`}
                  />
                  <div className="grid grid-cols-2 gap-3 text-xs">
                    <div className="rounded-lg border border-[var(--cc-border)] bg-[var(--cc-surface-2)] px-3 py-2">
                      <span className="text-[10px] uppercase text-[var(--cc-text-muted)]">
                        Backlogs
                      </span>
                      <p className="cc-mono mt-0.5 text-base font-bold text-[var(--cc-text)]">
                        {student.backlogSubjects}
                      </p>
                    </div>
                    <div className="rounded-lg border border-[var(--cc-border)] bg-[var(--cc-surface-2)] px-3 py-2">
                      <span className="text-[10px] uppercase text-[var(--cc-text-muted)]">
                        Grade
                      </span>
                      <p className="cc-mono mt-0.5 text-base font-bold text-[var(--cc-text)]">
                        {student.grade}
                      </p>
                    </div>
                  </div>
                </div>
              </section>

              {/* Attendance Radial & Smart Recovery Calculator */}
              <section className="cc-card p-5" aria-label="Attendance summary and recovery">
                <div className="flex items-center justify-between border-b border-[var(--cc-border)] pb-3">
                  <h2 className="text-sm font-semibold text-[var(--cc-text)]">
                    Attendance Tracker (8 Semesters)
                  </h2>
                  <span
                    className={`cc-mono rounded-full px-2.5 py-0.5 text-[11px] font-semibold ${
                      isEligible
                        ? 'border border-[var(--cc-sky-border)] bg-[var(--cc-sky-soft)] text-sky-700'
                        : 'border border-[var(--cc-crimson-border)] bg-[var(--cc-crimson-soft)] text-sky-700'
                    }`}
                  >
                    {student.attendanceStatus}
                  </span>
                </div>

                <div className="mt-4 flex flex-wrap items-center justify-between gap-4">
                  <RadialProgressRing
                    percent={student.overallAttendance}
                    threshold={75}
                    accentColor={isEligible ? 'var(--cc-emerald)' : 'var(--cc-crimson)'}
                    label="Overall Attendance"
                    sublabel={`${student.classesAttended} / ${student.totalClasses} classes`}
                  />
                  <div className="grid grid-cols-2 gap-3 text-xs">
                    <div className="rounded-lg border border-[var(--cc-border)] bg-[var(--cc-surface-2)] px-3 py-2">
                      <span className="text-[10px] uppercase text-[var(--cc-text-muted)]">
                        Record %
                      </span>
                      <p className="cc-mono mt-0.5 text-base font-bold text-[var(--cc-text)]">
                        {clampPercent(student.recordAttendance)}%
                      </p>
                    </div>
                    <div className="rounded-lg border border-[var(--cc-border)] bg-[var(--cc-surface-2)] px-3 py-2">
                      <span className="text-[10px] uppercase text-[var(--cc-text-muted)]">
                        Below 75%
                      </span>
                      <p
                        className={`cc-mono mt-0.5 text-base font-bold ${
                          student.subjectsBelow75 > 0 ? 'text-sky-700' : 'text-sky-700'
                        }`}
                      >
                        {student.subjectsBelow75}
                      </p>
                    </div>
                  </div>
                </div>
              </section>
            </div>
          )}

          {/* Subject-Wise Attendance Tracker (Attendance tab) */}
          {activeTab === 'attendance' && (
            <SubjectAttendanceTracker
              branch={branch}
              mode="student"
              studentRollNumber={student.userId}
            />
          )}

          {/* Charts Row (Overview & Academics) */}
          {(activeTab === 'overview' || activeTab === 'academics') && (
            <div className="grid grid-cols-1 gap-5 lg:grid-cols-12">
              <section className="cc-card p-5 lg:col-span-8">
                <SemesterTrendChart points={trendPoints} />
              </section>
              <section className="cc-card p-5 lg:col-span-4">
                <CategoryBreakdownChart stats={categoryStats} />
              </section>
            </div>
          )}

          {/* Upgraded Semester-Wise Marks & PDFs Explorer */}
          {(activeTab === 'overview' || activeTab === 'academics') && (
            <section className="cc-card p-5" aria-labelledby="cc-marks-heading">
              <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[var(--cc-border)] pb-4">
                <div>
                  <p className="text-[11px] font-medium uppercase tracking-[0.08em] text-[var(--cc-text-muted)]">
                    2020–2024 Batch · {branch} Marks Explorer
                  </p>
                  <h2 id="cc-marks-heading" className="text-base font-bold text-[var(--cc-text)]">
                    Semester-Wise Subject Marks
                  </h2>
                </div>

                <div className="flex flex-wrap items-center gap-2">
                  <button
                    type="button"
                    onClick={handleExportCsv}
                    disabled={!activeSemester || activeRows.length === 0}
                    className="h-8 rounded-lg border border-[var(--cc-border)] bg-[var(--cc-surface-2)] px-3 text-xs font-medium text-[var(--cc-text)] hover:bg-[var(--cc-surface-hover)] disabled:opacity-50"
                  >
                    Export CSV
                  </button>
                  <button
                    type="button"
                    onClick={() => handleDownloadPdf()}
                    disabled={!activeSemester || activeSemester.subjects.length === 0}
                    className="h-8 rounded-lg bg-sky-600 px-3.5 text-xs font-semibold text-white hover:bg-sky-500 disabled:opacity-50"
                  >
                    Download Sem {activeSemester?.semester ?? ''} PDF
                  </button>
                </div>
              </div>

              {marksLoading ? (
                <p className="py-8 text-center text-xs text-[var(--cc-text-muted)]">
                  Loading semester marks...
                </p>
              ) : marksError || !marksRecord || !activeSemester ? (
                <p className="py-8 text-center text-xs text-sky-400">
                  {marksError ?? 'No marks data available.'}
                </p>
              ) : (
                <>
                  {/* Semester Pill Tabs + Search + Category Filter */}
                  <div className="mt-4 flex flex-wrap items-center justify-between gap-3">
                    <div
                      role="tablist"
                      aria-label="Select semester"
                      className="flex flex-wrap gap-1 rounded-xl border border-[var(--cc-border)] bg-[var(--cc-surface-2)] p-1"
                    >
                      {marksRecord.semesters.map((sem) => {
                        const selected = sem.semester === activeSemester.semester;
                        return (
                          <button
                            key={sem.semester}
                            type="button"
                            role="tab"
                            aria-selected={selected}
                            onClick={() => setSelectedSemester(sem.semester)}
                            className={`cc-mono rounded-lg px-2.5 py-1.5 text-xs font-semibold transition-colors ${
                              selected
                                ? 'bg-sky-600 text-white'
                                : 'text-[var(--cc-text-secondary)] hover:text-[var(--cc-text)]'
                            }`}
                          >
                            Sem {sem.semester}
                          </button>
                        );
                      })}
                    </div>

                    <div className="flex flex-wrap items-center gap-2">
                      <input
                        type="search"
                        value={subjectSearch}
                        onChange={(e) => setSubjectSearch(e.target.value)}
                        placeholder="Filter code or name..."
                        aria-label="Filter subjects"
                        className="h-8 w-44 rounded-lg border border-[var(--cc-border)] bg-[var(--cc-surface-2)] px-3 text-xs text-[var(--cc-text)] placeholder-[var(--cc-text-muted)] focus:border-[var(--cc-accent)] focus:outline-none"
                      />
                      <select
                        value={categoryFilter}
                        onChange={(e) => setCategoryFilter(e.target.value)}
                        aria-label="Filter by category"
                        className="h-8 rounded-lg border border-[var(--cc-border)] bg-[var(--cc-surface-2)] px-2.5 text-xs text-[var(--cc-text)] focus:border-[var(--cc-accent)] focus:outline-none"
                      >
                        {availableCategories.map((c) => (
                          <option key={c} value={c}>
                            {c}
                          </option>
                        ))}
                      </select>
                    </div>
                  </div>

                  {/* Semester KPIs */}
                  <div className="mt-4 grid grid-cols-1 gap-3 sm:grid-cols-3">
                    <div className="rounded-xl border border-[var(--cc-border)] bg-[var(--cc-surface-2)] px-4 py-3">
                      <span className="text-[11px] uppercase text-[var(--cc-text-muted)]">
                        Semester {activeSemester.semester} Total
                      </span>
                      <p className="cc-mono mt-1 text-lg font-bold text-[var(--cc-text)]">
                        {activeSemester.semesterTotal} / {activeSemester.maxMarks}
                      </p>
                    </div>
                    <div className="rounded-xl border border-[var(--cc-border)] bg-[var(--cc-surface-2)] px-4 py-3">
                      <span className="text-[11px] uppercase text-[var(--cc-text-muted)]">
                        Semester %
                      </span>
                      <p className="cc-mono mt-1 text-lg font-bold text-[var(--cc-text)]">
                        {activeSemester.semesterPercentage.toFixed(2)}%
                      </p>
                    </div>
                    <div className="rounded-xl border border-[var(--cc-border)] bg-[var(--cc-surface-2)] px-4 py-3">
                      <span className="text-[11px] uppercase text-[var(--cc-text-muted)]">
                        Semester Result
                      </span>
                      <p
                        className={`cc-mono mt-1 text-lg font-bold ${
                          activeSemester.result === 'PASS' ? 'text-sky-700' : 'text-sky-600'
                        }`}
                      >
                        {activeSemester.result}
                      </p>
                    </div>
                  </div>

                  {/* Sortable Subject Marks Table */}
                  <div className="cc-scrollbar mt-4 overflow-x-auto rounded-xl border border-[var(--cc-border)]">
                    <table className="w-full min-w-[580px] border-collapse text-left text-xs">
                      <thead>
                        <tr className="border-b border-[var(--cc-border)] bg-[var(--cc-surface-2)] text-[11px] uppercase tracking-[0.06em] text-[var(--cc-text-muted)]">
                          <th scope="col" className="px-4 py-3">
                            <button
                              type="button"
                              onClick={() => handleSort('code')}
                              className="font-semibold hover:text-[var(--cc-text)]"
                            >
                              Code {sortKey === 'code' ? (sortAsc ? '↑' : '↓') : ''}
                            </button>
                          </th>
                          <th scope="col" className="px-4 py-3">
                            <button
                              type="button"
                              onClick={() => handleSort('name')}
                              className="font-semibold hover:text-[var(--cc-text)]"
                            >
                              Subject Name {sortKey === 'name' ? (sortAsc ? '↑' : '↓') : ''}
                            </button>
                          </th>
                          <th scope="col" className="px-4 py-3">
                            Category
                          </th>
                          <th scope="col" className="px-4 py-3 text-right">
                            <button
                              type="button"
                              onClick={() => handleSort('marks')}
                              className="font-semibold hover:text-[var(--cc-text)]"
                            >
                              Marks / 100 {sortKey === 'marks' ? (sortAsc ? '↑' : '↓') : ''}
                            </button>
                          </th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-[var(--cc-border)]">
                        {activeRows.length === 0 ? (
                          <tr>
                            <td
                              colSpan={4}
                              className="px-4 py-8 text-center text-xs text-[var(--cc-text-muted)]"
                            >
                              No subjects match your filter.
                            </td>
                          </tr>
                        ) : (
                          activeRows.map((row) => (
                            <tr
                              key={`${row.semester}-${row.code}`}
                              onClick={() => setDrawerSubject(row)}
                              className="cursor-pointer transition-colors hover:bg-[var(--cc-surface-2)]"
                            >
                              <td className="px-4 py-3">
                                <span className="cc-mono rounded border border-[var(--cc-accent-border)] bg-[var(--cc-accent-soft)] px-2 py-0.5 font-semibold text-sky-700">
                                  {row.code}
                                </span>
                              </td>
                              <td className="px-4 py-3 font-medium text-[var(--cc-text)]">
                                <span>{row.name}</span>
                                {row.needsReview ? (
                                  <span className="ml-2 rounded border border-[var(--cc-sky-border)] bg-[var(--cc-sky-soft)] px-1.5 py-0.5 text-[10px] text-sky-800">
                                    Review ({row.sourceCode})
                                  </span>
                                ) : null}
                              </td>
                              <td className="px-4 py-3 text-[var(--cc-text-secondary)]">
                                {row.category}
                              </td>
                              <td className="px-4 py-3">
                                <div className="flex items-center justify-end gap-3">
                                  <div className="hidden h-1.5 w-20 overflow-hidden rounded-full bg-[var(--cc-surface-2)] sm:block">
                                    <div
                                      className="h-full rounded-full"
                                      style={{
                                        width: `${clampPercent(row.marks)}%`,
                                        backgroundColor:
                                          row.marks >= 40 ? 'var(--cc-emerald)' : 'var(--cc-crimson)',
                                      }}
                                    />
                                  </div>
                                  <span className="cc-mono font-bold text-[var(--cc-text)]">
                                    {row.marks} / 100
                                  </span>
                                </div>
                              </td>
                            </tr>
                          ))
                        )}
                      </tbody>
                    </table>
                  </div>
                </>
              )}
            </section>
          )}

          {/* Class Working Timetable (Timetable tab only) */}
          {activeTab === 'itinerary' && (
            <ClassTimetableModule
              branch={branch}
              defaultSemester={defaultTimetableSemester}
            />
          )}
        </main>
      </div>

      {/* Mobile Bottom Nav */}
      <nav
        aria-label="Mobile student navigation"
        className="cc-glass-header fixed inset-x-0 bottom-0 z-30 flex items-center justify-around border-t border-[var(--cc-border)] py-2 pb-[max(0.5rem,env(safe-area-inset-bottom))] lg:hidden"
      >
        {NAV_ITEMS.map((item) => {
          const active = activeTab === item.id;
          return (
            <button
              key={item.id}
              type="button"
              data-active={active}
              onClick={() => setActiveTab(item.id)}
              className={`rounded-lg px-3 py-1.5 text-[11px] font-semibold transition-colors ${
                active ? 'bg-[var(--cc-accent-soft)] text-sky-700' : 'text-[var(--cc-text-muted)]'
              }`}
            >
              {item.short}
            </button>
          );
        })}
      </nav>

      {/* Command Palette (Cmd+K / Ctrl+K) */}
      <CommandPaletteModal
        open={paletteOpen}
        onClose={() => setPaletteOpen(false)}
        items={commandItems}
      />

      {/* Slide-Over Subject Detail Drawer */}
      <SubjectDetailDrawer
        subject={drawerSubject}
        onClose={() => setDrawerSubject(null)}
      />
    </div>
  );
};
