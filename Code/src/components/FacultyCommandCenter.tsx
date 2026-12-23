import React, { useEffect, useMemo, useState } from 'react';
import { motion } from 'framer-motion';
import { HTET_CREST } from '../data/campusGallery';
import { DEMO_LOGIN, PLACEHOLDER_BADGE_LABEL, SHOW_PLACEHOLDER_BADGES } from '../config/siteConfig';
import studentsRaw from '../data/students.json';
import { getInitials } from '../lib/studentDashboardData';
import type { FacultyMember, FacultySubject, Student } from '../types/college';
import { FacultyAiChatBoard } from './FacultyAiChatBoard';
import { SubjectAttendanceTracker } from './SubjectAttendanceTracker';

type FacultyTab =
  | 'overview'
  | 'aichat'
  | 'courses'
  | 'attendance'
  | 'reports';

const DEPARTMENT_LABELS = {
  CSE: 'CSE - Computer Science and Engineering',
  ECE: 'ECE - Electronics and Communication Engineering',
} as const;

const CATEGORY_STYLES: Record<string, { badge: string; bar: string; color: string }> = {
  Theory: {
    badge: 'border-sky-200 bg-sky-100 text-slate-900',
    bar: 'bg-sky-400',
    color: '#00F5A0',
  },
  Activity: {
    badge: 'border-[#282D32]/20 bg-sky-600/10 text-slate-900',
    bar: 'bg-sky-600',
    color: '#282D32',
  },
  Viva: {
    badge: 'border-slate-200 bg-slate-100 text-slate-700',
    bar: 'bg-sky-600',
    color: '#282D32',
  },
  Lab: {
    badge: 'border-[#282D32]/20 bg-sky-600/10 text-slate-900',
    bar: 'bg-sky-600',
    color: '#282D32',
  },
  Practical: {
    badge: 'border-black/15 bg-black/10 text-slate-900',
    bar: 'bg-sky-600',
    color: '#000000',
  },
  Project: {
    badge: 'border-slate-200 bg-slate-100 text-slate-700',
    bar: 'bg-slate-400',
    color: '#64748B',
  },
  'Theory / Practical': {
    badge: 'border-sky-200 bg-sky-100 text-slate-900',
    bar: 'bg-sky-400',
    color: '#00F5A0',
  },
};

const NAV_ITEMS: { id: FacultyTab; label: string; icon: React.ReactNode }[] = [
  {
    id: 'overview',
    label: 'Overview',
    icon: (
      <svg className="h-4 w-4" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2}>
        <path strokeLinecap="round" strokeLinejoin="round" d="M3 12l2-2m0 0l7-7 7 7M5 10v10a1 1 0 001 1h3m10-11l2 2m-2-2v10a1 1 0 01-1 1h-3m-6 0a1 1 0 001-1v-4a1 1 0 011-1h2a1 1 0 011 1v4a1 1 0 001 1m-6 0h6" />
      </svg>
    ),
  },
  {
    id: 'aichat',
    label: 'AI Chat',
    icon: (
      <svg className="h-4 w-4" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2}>
        <path strokeLinecap="round" strokeLinejoin="round" d="M12 3l1.9 4.6L18.5 9.5l-4.6 1.9L12 16l-1.9-4.6L5.5 9.5l4.6-1.9L12 3z" />
      </svg>
    ),
  },
  {
    id: 'courses',
    label: 'Assigned Courses',
    icon: (
      <svg className="h-4 w-4" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2}>
        <path strokeLinecap="round" strokeLinejoin="round" d="M12 6.253v13m0-13C10.832 5.477 9.246 5 7.5 5S4.168 5.477 3 6.253v13C4.168 18.477 5.754 18 7.5 18s3.332.477 4.5 1.253m0-13C13.168 5.477 14.754 5 16.5 5c1.747 0 3.332.477 4.5 1.253v13C19.832 18.477 18.247 18 16.5 18c-1.746 0-3.332.477-4.5 1.253" />
      </svg>
    ),
  },
  {
    id: 'attendance',
    label: 'Attendance Tracker',
    icon: (
      <svg className="h-4 w-4" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2}>
        <path strokeLinecap="round" strokeLinejoin="round" d="M9 12l2 2 4-4m6 2a9 9 0 11-18 0 9 9 0 0118 0z" />
      </svg>
    ),
  },
  {
    id: 'reports',
    label: 'Reports & Export',
    icon: (
      <svg className="h-4 w-4" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2}>
        <path strokeLinecap="round" strokeLinejoin="round" d="M9 17v-2m3 2v-4m3 4v-6m2 10H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z" />
      </svg>
    ),
  },
];

export const FacultyCommandCenter: React.FC<{
  faculty: FacultyMember;
  onLogout: () => void;
}> = ({ faculty, onLogout }) => {
  const [sidebarCollapsed, setSidebarCollapsed] = useState(false);
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [activeTab, setActiveTab] = useState<FacultyTab>('overview');

  const [courseSearch, setCourseSearch] = useState('');
  const [categoryFilter, setCategoryFilter] = useState<string>('All');
  const [drawerSubject, setDrawerSubject] = useState<FacultySubject | null>(null);
  const [toastMsg, setToastMsg] = useState<string | null>(null);
  const [avatarFailed, setAvatarFailed] = useState(false);
  const [darkMode, setDarkMode] = useState<boolean>(() => {
    if (typeof window === 'undefined') return false;
    return window.localStorage.getItem('htet_faculty_dark_mode') === 'true';
  });

  const initials = getInitials(faculty.fullName);
  const avatarSrc = !avatarFailed ? faculty.avatar : undefined;

  useEffect(() => {
    setAvatarFailed(false);
  }, [faculty.facultyId]);

  useEffect(() => {
    if (typeof window !== 'undefined') {
      window.localStorage.setItem('htet_faculty_dark_mode', String(darkMode));
    }
  }, [darkMode]);
  const showDemo = DEMO_LOGIN && SHOW_PLACEHOLDER_BADGES;

  const uniqueSemesters = useMemo(
    () => Array.from(new Set(faculty.subjects.map((s) => s.semester))).sort((a, b) => a - b),
    [faculty.subjects]
  );

  const categoryCounts = useMemo(() => {
    const map = new Map<string, number>();
    for (const s of faculty.subjects) {
      map.set(s.category, (map.get(s.category) ?? 0) + 1);
    }
    return Array.from(map.entries());
  }, [faculty.subjects]);

  const totalClassesHeld = useMemo(
    () => faculty.subjects.reduce((sum, s) => sum + s.classesHeld, 0),
    [faculty.subjects]
  );

  const filteredSubjects = useMemo(() => {
    const q = courseSearch.trim().toLowerCase();
    return faculty.subjects.filter((s) => {
      const catOk = categoryFilter === 'All' || s.category === categoryFilter;
      const qOk =
        !q ||
        s.code.toLowerCase().includes(q) ||
        s.subjectName.toLowerCase().includes(q) ||
        `sem ${s.semester}`.includes(q);
      return catOk && qOk;
    });
  }, [faculty.subjects, categoryFilter, courseSearch]);

  const departmentStudents = useMemo(
    () =>
      (studentsRaw as Student[]).filter((st) =>
        st.userId.toUpperCase().startsWith(faculty.department === 'ECE' ? 'HTEECE' : 'HTECSE')
      ),
    [faculty.department]
  );

  const eligibleCount = useMemo(
    () => departmentStudents.filter((s) => s.attendanceStatus === 'ELIGIBLE').length,
    [departmentStudents]
  );

  const semBars = useMemo(() => {
    const bySem = new Map<number, number>();
    for (const s of faculty.subjects) {
      bySem.set(s.semester, (bySem.get(s.semester) ?? 0) + s.classesHeld);
    }
    return [1, 2, 3, 4, 5, 6, 7, 8].map((sem) => ({
      sem,
      classes: bySem.get(sem) ?? 0,
    }));
  }, [faculty.subjects]);

  const showToast = (msg: string) => {
    setToastMsg(msg);
    window.setTimeout(() => setToastMsg(null), 2200);
  };

  const copyText = async (value: string, label: string) => {
    try {
      await navigator.clipboard.writeText(value);
      showToast(`${label} copied to clipboard`);
    } catch {
      showToast(`${label}: ${value}`);
    }
  };

  const exportCsv = () => {
    const header = 'Semester,Code,Subject Name,Category,Classes Held\n';
    const rows = faculty.subjects
      .map(
        (s) =>
          `${s.semester},"${s.code}","${s.subjectName.replace(/"/g, '""')}","${s.category}",${s.classesHeld}`
      )
      .join('\n');
    const blob = new Blob([header + rows], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `${faculty.facultyId}_Assigned_Subjects.csv`;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    window.setTimeout(() => URL.revokeObjectURL(url), 1000);
    showToast('Exported CSV successfully');
  };

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'k') {
        e.preventDefault();
        setActiveTab('courses');
        window.setTimeout(() => document.getElementById('fac-course-search')?.focus(), 50);
      } else if (e.key === 'Escape') {
        setDrawerSubject(null);
        setMobileMenuOpen(false);
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, []);

  const totalSubj = Math.max(1, faculty.subjects.length);
  const donutSegments = useMemo(() => {
    let acc = 0;
    return categoryCounts.map(([cat, count]) => {
      const pct = (count / totalSubj) * 100;
      const start = acc;
      acc += pct;
      return {
        category: cat,
        count,
        pct,
        start,
        color: CATEGORY_STYLES[cat]?.color ?? '#0284C7',
      };
    });
  }, [categoryCounts, totalSubj]);

  const cardCls = 'rounded-2xl border border-slate-200 bg-white shadow-sm';
  const subCardCls = 'rounded-xl border border-slate-200 bg-white';

  return (
    <div
      data-faculty-theme={darkMode ? 'dark' : 'light'}
      className="faculty-dashboard-root flex min-h-screen bg-[#EFF6FF] text-slate-900 transition-colors duration-200"
    >
      {/* Desktop Collapsible Left Sidebar */}
      <aside
        aria-label="Faculty portal navigation"
        className={`sticky top-0 hidden h-screen shrink-0 flex-col justify-between border-r border-slate-200 bg-white transition-all duration-200 lg:flex ${
          sidebarCollapsed ? 'w-[72px]' : 'w-[264px]'
        }`}
      >
        <div>
          <div
            className={`flex items-center border-b border-slate-200 ${
              sidebarCollapsed ? 'h-14 justify-center px-2' : 'h-14 justify-between px-3.5'
            }`}
          >
            {!sidebarCollapsed ? (
              <>
                <div className="flex min-w-0 items-center gap-2.5">
                  <div className="flex h-9 w-9 shrink-0 items-center justify-center overflow-hidden rounded-xl border border-sky-200 bg-white shadow-xs">
                    <img
                      src={HTET_CREST.mobileWebp}
                      alt="HTET Crest"
                      className="h-full w-full scale-[1.48] object-cover"
                    />
                  </div>
                  <div className="min-w-0">
                    <p className="truncate text-xs font-extrabold tracking-tight text-slate-900">
                      HTET Portal
                    </p>
                    <p className="font-tech-mono text-[10px] font-semibold text-slate-900/65">
                      CODE HTET2026
                    </p>
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() => setSidebarCollapsed(true)}
                  aria-label="Collapse sidebar"
                  className="inline-flex h-7 w-7 shrink-0 items-center justify-center rounded-lg border border-slate-200 bg-white text-slate-900/65 transition-colors hover:bg-sky-50 hover:text-slate-900"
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
                className="inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-xl border border-slate-200 bg-white text-slate-900/65 transition-colors hover:bg-sky-50 hover:text-slate-900"
              >
                <svg className="h-4 w-4" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2.2}>
                  <path strokeLinecap="round" strokeLinejoin="round" d="M9 5l7 7-7 7" />
                </svg>
              </button>
            )}
          </div>

          <div className={sidebarCollapsed ? 'px-2 pt-4' : 'px-3 pt-4'}>
            {!sidebarCollapsed ? (
              <p className="mb-2 px-2 text-[10px] font-bold uppercase tracking-[0.12em] text-slate-900/65">
                Faculty Workspace
              </p>
            ) : null}

            <nav className="space-y-1.5">
              {NAV_ITEMS.map((item) => {
                const active = activeTab === item.id;
                const badgeText =
                  item.id === 'aichat'
                    ? 'AI'
                    : item.id === 'courses'
                      ? String(faculty.subjects.length)
                      : null;

                if (sidebarCollapsed) {
                  return (
                    <button
                      key={item.id}
                      type="button"
                      title={item.label}
                      aria-label={item.label}
                      onClick={() => setActiveTab(item.id)}
                      className={`mx-auto flex h-10 w-10 items-center justify-center rounded-xl transition-all duration-150 ${
                        active
                          ? 'bg-sky-600 text-white shadow-sm'
                          : 'text-slate-900/65 hover:bg-sky-50 hover:text-slate-900'
                      }`}
                    >
                      {item.icon}
                    </button>
                  );
                }

                return (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => setActiveTab(item.id)}
                    className={`group relative flex w-full items-center justify-between gap-2.5 rounded-xl px-2.5 py-2 text-left text-xs font-semibold transition-all duration-150 ${
                      active
                        ? 'text-slate-900'
                        : 'text-slate-900/65 hover:bg-slate-50 hover:text-slate-900'
                    }`}
                  >
                    {active ? (
                      <motion.span
                        layoutId="facultySidebarActivePill"
                        transition={{ type: 'spring', stiffness: 420, damping: 32 }}
                        className="absolute inset-0 rounded-xl border border-slate-200 bg-white"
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
                            : 'bg-white text-slate-900/65 group-hover:bg-sky-50 group-hover:text-slate-900'
                        }`}
                      >
                        {item.icon}
                      </span>
                      <span className="truncate">{item.label}</span>
                    </div>

                    {badgeText ? (
                      <span
                        className={`font-tech-mono relative z-10 shrink-0 rounded-full px-2 py-0.5 text-[10px] font-bold ${
                          item.id === 'aichat'
                            ? 'bg-sky-600 text-white'
                            : 'bg-sky-50 text-slate-900'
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

        {/* Pinned Faculty Badge & Logout */}
        <div className="border-t border-slate-200 p-3">
          {!sidebarCollapsed ? (
            <div className="mb-2.5 flex items-center gap-2.5 rounded-xl border border-slate-200 bg-white p-2.5">
              {avatarSrc ? (
                <img
                  src={avatarSrc}
                  alt={faculty.fullName}
                  onError={() => setAvatarFailed(true)}
                  className="h-11 w-11 shrink-0 rounded-xl border border-slate-200 object-cover object-top shadow-2xs"
                />
              ) : (
                <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-black text-xs font-bold text-white shadow-2xs">
                  {initials}
                </span>
              )}
              <div className="min-w-0 flex-1">
                <p className="truncate text-xs font-bold text-slate-900">{faculty.fullName}</p>
                <p className="font-tech-mono text-[10px] text-slate-900/65">
                  {faculty.facultyId} · {faculty.department}
                </p>
              </div>
            </div>
          ) : avatarSrc ? (
            <img
              src={avatarSrc}
              alt={faculty.fullName}
              title={`${faculty.fullName} (${faculty.facultyId})`}
              onError={() => setAvatarFailed(true)}
              className="mx-auto mb-2.5 h-10 w-10 rounded-xl border border-slate-200 object-cover object-top shadow-2xs"
            />
          ) : (
            <div
              title={`${faculty.fullName} (${faculty.facultyId})`}
              className="mx-auto mb-2.5 flex h-10 w-10 items-center justify-center rounded-xl bg-black text-xs font-bold text-white shadow-2xs"
            >
              {initials}
            </div>
          )}
          <button
            type="button"
            onClick={onLogout}
            title={sidebarCollapsed ? 'Logout' : undefined}
            aria-label="Logout"
            className={`flex items-center justify-center gap-2 rounded-xl border border-slate-200 bg-white text-xs font-semibold text-slate-900 transition-colors hover:bg-sky-400 hover:text-slate-900 hover:text-white ${
              sidebarCollapsed ? 'mx-auto h-10 w-10' : 'w-full py-2'
            }`}
          >
            <svg className="h-4 w-4 shrink-0" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2}>
              <path strokeLinecap="round" strokeLinejoin="round" d="M17 16l4-4m0 0l-4-4m4 4H7m6 4v1a3 3 0 01-3 3H6a3 3 0 01-3-3V7a3 3 0 013-3h4a3 3 0 013 3v1" />
            </svg>
            {!sidebarCollapsed ? <span>Logout</span> : null}
          </button>
        </div>
      </aside>

      {/* Mobile Drawer */}
      {mobileMenuOpen ? (
        <div
          className="fixed inset-0 z-50 flex bg-black/40 backdrop-blur-xs lg:hidden"
          onClick={() => setMobileMenuOpen(false)}
        >
          <div
            className="flex h-full w-64 flex-col justify-between border-r border-slate-200 bg-white p-4"
            onClick={(e) => e.stopPropagation()}
          >
            <div>
              <div className="flex items-center justify-between pb-4">
                <span className="text-sm font-bold text-slate-900">HTET Faculty Portal</span>
                <button type="button" onClick={() => setMobileMenuOpen(false)}>
                  ✕
                </button>
              </div>
              <nav className="space-y-1">
                {NAV_ITEMS.map((item) => (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => {
                      setActiveTab(item.id);
                      setMobileMenuOpen(false);
                    }}
                    className={`flex w-full items-center gap-2.5 rounded-xl px-3 py-2.5 text-left text-xs font-semibold ${
                      activeTab === item.id
                        ? 'bg-sky-50 text-sky-800'
                        : 'text-slate-600'
                    }`}
                  >
                    {item.icon}
                    <span>{item.label}</span>
                  </button>
                ))}
              </nav>
            </div>
            <button
              type="button"
              onClick={onLogout}
              className="w-full rounded-xl border border-slate-200 bg-slate-50 py-2.5 text-xs font-semibold text-slate-900"
            >
              Logout
            </button>
          </div>
        </div>
      ) : null}

      {/* Main Content Area */}
      <div className="flex min-w-0 flex-1 flex-col">
        {/* Top Header Bar */}
        <header className="sticky top-0 z-30 flex h-14 items-center justify-between gap-3 border-b border-slate-200 bg-white/95 px-4 backdrop-blur-md sm:px-6">
          <div className="flex items-center gap-3 min-w-0">
            <button
              type="button"
              onClick={() => setMobileMenuOpen(true)}
              aria-label="Open menu"
              className="inline-flex h-8 w-8 items-center justify-center rounded-lg border border-slate-200 text-slate-900 lg:hidden"
            >
              ☰
            </button>
            <div className="min-w-0">
              <p className="truncate text-xs font-bold text-slate-900 sm:text-sm">
                Welcome, {faculty.fullName}
              </p>
              <p className="font-tech-mono hidden text-[10px] text-slate-900/65 sm:block">
                Academic Year 2023–2027 · {faculty.department} Department
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => setDarkMode((prev) => !prev)}
              aria-label={darkMode ? 'Switch to light mode' : 'Switch to dark mode'}
              className="inline-flex items-center gap-1.5 rounded-full border border-sky-200 bg-sky-50/70 px-3 py-1.5 text-xs font-semibold text-slate-800 transition-colors hover:border-sky-300 hover:bg-sky-100"
            >
              {darkMode ? (
                <svg className="h-3.5 w-3.5 text-sky-400" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2}>
                  <circle cx="12" cy="12" r="5" />
                  <path strokeLinecap="round" d="M12 1v2M12 21v2M4.22 4.22l1.42 1.42M18.36 18.36l1.42 1.42M1 12h2M21 12h2M4.22 19.78l1.42-1.42M18.36 5.64l1.42-1.42" />
                </svg>
              ) : (
                <svg className="h-3.5 w-3.5 text-sky-600" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2}>
                  <path strokeLinecap="round" strokeLinejoin="round" d="M21 12.79A9 9 0 1111.21 3 7 7 0 0021 12.79z" />
                </svg>
              )}
              <span>{darkMode ? 'Light' : 'Dark'}</span>
            </button>

            {showDemo ? (
              <span className="font-tech-mono rounded-full border border-sky-200 bg-sky-100 px-2.5 py-0.5 text-[10px] font-semibold text-slate-900">
                {PLACEHOLDER_BADGE_LABEL}
              </span>
            ) : null}
          </div>
        </header>

        <main
          className={
            activeTab === 'aichat'
              ? 'flex flex-1 flex-col'
              : 'mx-auto w-full max-w-7xl space-y-6 p-4 sm:p-6'
          }
        >
          {activeTab === 'aichat' ? (
            <FacultyAiChatBoard
              faculty={faculty}
              deptStudents={departmentStudents}
              totalClassesHeld={totalClassesHeld}
              uniqueSemesters={uniqueSemesters}
              onToast={showToast}
            />
          ) : null}

          {/* Executive Faculty Identity Card (shown on Overview & non-AI tabs) */}
          {activeTab !== 'aichat' ? (
            <section aria-labelledby="fac-hero-name">
              <div className={`relative w-full overflow-hidden ${cardCls}`}>
                <div className="bg-gradient-to-br from-white via-[#F0F9FF] to-[#E0F2FE]/60 p-5 sm:p-6">
                  <div className="flex flex-wrap items-start justify-between gap-4">
                    <div className="flex items-center gap-5">
                      {avatarSrc ? (
                        <img
                          src={avatarSrc}
                          alt={`${faculty.fullName} (${faculty.facultyId})`}
                          onError={() => setAvatarFailed(true)}
                          className="h-24 w-24 shrink-0 rounded-3xl border-2 border-sky-200 bg-white object-cover object-top shadow-md ring-4 ring-sky-100/70 sm:h-28 sm:w-28"
                        />
                      ) : (
                        <div className="flex h-24 w-24 shrink-0 items-center justify-center rounded-3xl bg-sky-500 text-2xl font-extrabold text-white shadow-md ring-4 ring-sky-100/70 sm:h-28 sm:w-28">
                          {initials}
                        </div>
                      )}
                      <div className="min-w-0">
                        <div className="flex flex-wrap items-center gap-2">
                          <span className="font-tech-mono rounded-full border border-sky-200 bg-sky-100 px-2.5 py-0.5 text-[11px] font-bold text-sky-800">
                            {faculty.facultyId}
                          </span>
                          <span className="rounded-full border border-sky-200 bg-white px-2.5 py-0.5 text-[11px] font-semibold text-sky-700">
                            {faculty.designation}
                          </span>
                        </div>
                        <h1 id="fac-hero-name" className="mt-2 text-xl font-extrabold tracking-tight text-slate-900 sm:text-2xl">
                          {faculty.fullName}
                        </h1>
                        <p className="mt-0.5 text-xs font-medium text-slate-600 sm:text-sm">
                          {DEPARTMENT_LABELS[faculty.department]}
                        </p>
                      </div>
                    </div>

                    <div className="flex flex-wrap items-center gap-2">
                      <button
                        type="button"
                        onClick={() => window.print()}
                        className="rounded-xl border border-sky-200 bg-white px-3 py-1.5 text-xs font-semibold text-slate-800 transition-colors hover:bg-sky-50"
                      >
                        Print
                      </button>
                      <button
                        type="button"
                        onClick={exportCsv}
                        className="rounded-xl bg-sky-500 px-3.5 py-1.5 text-xs font-semibold text-white shadow-xs transition-colors hover:bg-sky-600"
                      >
                        Export CSV
                      </button>
                    </div>
                  </div>

                  {/* Clean Inline Contact Pills (No mid-word wrapping) */}
                  <div className="mt-5 flex flex-wrap items-center gap-2.5">
                    <button
                      type="button"
                      onClick={() => copyText(faculty.email, 'Email')}
                      title={`Copy ${faculty.email}`}
                      className="inline-flex max-w-full items-center gap-2 rounded-xl border border-sky-200 bg-white/90 px-3 py-1.5 text-xs text-slate-800 transition-colors hover:border-sky-400 hover:bg-white"
                    >
                      <span className="font-semibold text-sky-600">Email:</span>
                      <span className="font-tech-mono truncate">{faculty.email}</span>
                      <span className="rounded bg-sky-50 px-1.5 py-0.5 text-[10px] font-semibold text-sky-700">
                        Copy
                      </span>
                    </button>
                    <button
                      type="button"
                      onClick={() => copyText(faculty.phone, 'Phone')}
                      className="inline-flex items-center gap-2 rounded-xl border border-sky-200 bg-white/90 px-3 py-1.5 text-xs text-slate-800 transition-colors hover:border-sky-400 hover:bg-white"
                    >
                      <span className="font-semibold text-sky-600">Phone:</span>
                      <span className="font-tech-mono">{faculty.phone}</span>
                      <span className="rounded bg-sky-50 px-1.5 py-0.5 text-[10px] font-semibold text-sky-700">
                        Copy
                      </span>
                    </button>
                  </div>
                </div>

                {/* 4-Column Compact Metric Strip */}
                <dl className="grid grid-cols-2 divide-y divide-sky-100 border-t border-sky-100 bg-white sm:grid-cols-4 sm:divide-x sm:divide-y-0">
                  <div className="p-4">
                    <dt className="text-[10px] font-bold uppercase tracking-wider text-slate-500">Qualification</dt>
                    <dd className="mt-1 text-xs font-bold text-slate-900 sm:text-sm">{faculty.qualification}</dd>
                  </div>
                  <div className="p-4">
                    <dt className="text-[10px] font-bold uppercase tracking-wider text-slate-500">Experience</dt>
                    <dd className="mt-1 text-xs font-bold text-slate-900 sm:text-sm">{faculty.experienceLabel}</dd>
                  </div>
                  <div className="p-4">
                    <dt className="text-[10px] font-bold uppercase tracking-wider text-slate-500">Login Role</dt>
                    <dd className="mt-1 text-xs font-bold capitalize text-slate-900 sm:text-sm">{faculty.role}</dd>
                  </div>
                  <div className="p-4">
                    <dt className="text-[10px] font-bold uppercase tracking-wider text-slate-500">Semesters</dt>
                    <dd className="mt-1.5 flex flex-wrap gap-1">
                      {uniqueSemesters.map((s, idx) => {
                        const isLatest = idx === uniqueSemesters.length - 1;
                        return (
                          <button
                            key={s}
                            type="button"
                            onClick={() => {
                              setCourseSearch(`sem ${s}`);
                              setActiveTab('courses');
                            }}
                            title={`Filter Semester ${s} courses`}
                            className={`font-tech-mono rounded-md border px-1.5 py-0.5 text-[10px] font-bold transition-colors ${
                              isLatest
                                ? 'border-sky-500 bg-sky-500 text-white hover:bg-sky-600'
                                : 'border-sky-200 bg-sky-50 text-sky-800 hover:border-sky-400 hover:bg-sky-100'
                            }`}
                          >
                            S{s}
                          </button>
                        );
                      })}
                    </dd>
                  </div>
                </dl>
              </div>
            </section>
          ) : null}

          {/* Overview Bento Analytics & Quick Course Preview */}
          {activeTab === 'overview' && (
            <section className="grid grid-cols-1 items-stretch gap-5 lg:grid-cols-12">
              <div className={`flex flex-col justify-between p-5 sm:p-6 lg:col-span-7 ${cardCls}`}>
                <div className="flex flex-wrap items-center justify-between gap-2 border-b border-sky-100 pb-3.5">
                  <div>
                    <h2 className="text-sm font-bold text-slate-900">Classes Held by Semester</h2>
                    <p className="text-[11px] text-slate-500">Teaching hours curve across S1–S8</p>
                  </div>
                  <span className="font-tech-mono rounded-full border border-sky-200 bg-sky-50 px-2.5 py-0.5 text-[11px] font-semibold text-sky-800">
                    {totalClassesHeld} hrs total
                  </span>
                </div>

                {/* SVG Area Trend Chart */}
                {(() => {
                  const maxVal = Math.max(40, ...semBars.map((b) => b.classes));
                  const w = 560;
                  const h = 112;
                  const padX = 28;
                  const padY = 14;
                  const usableW = w - padX * 2;
                  const usableH = h - padY * 2;
                  const pts = semBars.map((b, i) => {
                    const x = padX + (i / Math.max(1, semBars.length - 1)) * usableW;
                    const y = padY + usableH - (b.classes / maxVal) * usableH;
                    return { x, y, ...b };
                  });
                  const linePath = pts.map((p, i) => `${i === 0 ? 'M' : 'L'} ${p.x} ${p.y}`).join(' ');
                  const areaPath = `${linePath} L ${pts[pts.length - 1].x} ${h - padY} L ${pts[0].x} ${h - padY} Z`;

                  return (
                    <div className="mt-4">
                      <svg viewBox={`0 0 ${w} ${h}`} className="h-32 w-full overflow-visible">
                        <defs>
                          <linearGradient id="facSemAreaGrad" x1="0" y1="0" x2="0" y2="1">
                            <stop offset="0%" stopColor="#38BDF8" stopOpacity="0.32" />
                            <stop offset="100%" stopColor="#38BDF8" stopOpacity="0.02" />
                          </linearGradient>
                        </defs>
                        {[0.25, 0.62, 1].map((t) => {
                          const gy = padY + usableH * t;
                          return (
                            <line
                              key={t}
                              x1={padX}
                              y1={gy}
                              x2={w - padX}
                              y2={gy}
                              stroke="#E0F2FE"
                              strokeDasharray={t < 1 ? '4 4' : undefined}
                            />
                          );
                        })}
                        <path d={areaPath} fill="url(#facSemAreaGrad)" />
                        <path
                          d={linePath}
                          fill="none"
                          stroke="#0284C7"
                          strokeWidth="2.5"
                          strokeLinecap="round"
                          strokeLinejoin="round"
                        />
                        {pts.map((p) => (
                          <g key={p.sem}>
                            <circle
                              cx={p.x}
                              cy={p.y}
                              r={p.classes > 0 ? 4.5 : 3}
                              fill={p.classes > 0 ? '#FFFFFF' : '#E0F2FE'}
                              stroke="#0284C7"
                              strokeWidth={p.classes > 0 ? 2.5 : 1.5}
                            />
                            {p.classes > 0 ? (
                              <text
                                x={p.x}
                                y={p.y - 9}
                                textAnchor="middle"
                                className="fill-sky-800 text-[10px] font-bold"
                                style={{ fontFamily: 'JetBrains Mono, monospace' }}
                              >
                                {p.classes}
                              </text>
                            ) : null}
                          </g>
                        ))}
                      </svg>

                      <div className="mt-1 grid grid-cols-8 gap-1 text-center">
                        {semBars.map((b) => (
                          <span
                            key={b.sem}
                            className={`font-tech-mono rounded-md py-0.5 text-[11px] font-semibold ${
                              b.classes > 0 ? 'bg-sky-50 text-sky-800' : 'text-slate-400'
                            }`}
                          >
                            S{b.sem}
                          </span>
                        ))}
                      </div>
                    </div>
                  );
                })()}

                {/* Clean Editorial Course List */}
                <div className="mt-5 border-t border-sky-100 pt-4">
                  <div className="mb-2.5 flex items-center justify-between">
                    <h3 className="text-[11px] font-bold uppercase tracking-wider text-slate-500">
                      Recent Assigned Courses
                    </h3>
                    <button
                      type="button"
                      onClick={() => setActiveTab('courses')}
                      className="text-xs font-bold text-sky-700 hover:underline"
                    >
                      View all {faculty.subjects.length} →
                    </button>
                  </div>
                  <div className="divide-y divide-sky-100 rounded-xl border border-sky-100 bg-sky-50/25">
                    {faculty.subjects.slice(0, 4).map((s) => (
                      <button
                        key={`${s.semester}-${s.code}`}
                        type="button"
                        onClick={() => setDrawerSubject(s)}
                        className="flex w-full items-center justify-between gap-3 px-3.5 py-2.5 text-left transition-colors hover:bg-sky-50"
                      >
                        <div className="flex min-w-0 items-center gap-3">
                          <span className="font-tech-mono shrink-0 rounded-lg bg-sky-100 px-2 py-0.5 text-[10px] font-bold text-sky-800">
                            S{s.semester} · {s.code}
                          </span>
                          <span className="truncate text-xs font-semibold text-slate-900">
                            {s.subjectName}
                          </span>
                        </div>
                        <div className="flex shrink-0 items-center gap-2">
                          <span className="hidden rounded-full border border-sky-200 bg-white px-2 py-0.5 text-[10px] font-semibold text-slate-600 sm:inline">
                            {s.category}
                          </span>
                          <span className="font-tech-mono text-xs font-bold text-sky-700">
                            {s.classesHeld}h
                          </span>
                        </div>
                      </button>
                    ))}
                  </div>
                </div>
              </div>

              <div className={`flex flex-col justify-between p-5 sm:p-6 lg:col-span-5 ${cardCls}`}>
                <div className="border-b border-sky-100 pb-3.5">
                  <h2 className="text-sm font-bold text-slate-900">
                    Subject Distribution by Category
                  </h2>
                  <p className="text-[11px] text-slate-500">
                    Breakdown of {faculty.subjects.length} assigned subjects
                  </p>
                </div>

                <div className="mt-5 flex flex-col items-center gap-5 sm:flex-row">
                  <div className="relative h-32 w-32 shrink-0">
                    <svg viewBox="0 0 36 36" className="h-full w-full -rotate-90">
                      <circle cx="18" cy="18" r="15.915" fill="none" stroke="#E0F2FE" strokeWidth="3.6" />
                      {donutSegments.map((seg) => (
                        <circle
                          key={seg.category}
                          cx="18"
                          cy="18"
                          r="15.915"
                          fill="none"
                          stroke={seg.color}
                          strokeWidth="3.6"
                          strokeDasharray={`${seg.pct} ${100 - seg.pct}`}
                          strokeDashoffset={-seg.start}
                        />
                      ))}
                    </svg>
                    <div className="absolute inset-0 flex flex-col items-center justify-center text-center">
                      <span className="font-tech-mono text-xl font-extrabold text-slate-900">
                        {faculty.subjects.length}
                      </span>
                      <span className="text-[10px] font-semibold uppercase tracking-wider text-slate-500">
                        Subjects
                      </span>
                    </div>
                  </div>

                  <ul className="w-full flex-1 space-y-2 text-xs">
                    {donutSegments.map((seg) => (
                      <li
                        key={seg.category}
                        className="flex items-center justify-between rounded-xl border border-sky-100 bg-sky-50/40 px-3 py-2"
                      >
                        <span className="flex items-center gap-2 font-medium text-slate-900">
                          <span
                            className="h-2.5 w-2.5 shrink-0 rounded-full"
                            style={{ backgroundColor: seg.color }}
                          />
                          <span>{seg.category}</span>
                        </span>
                        <div className="flex items-center gap-2">
                          <span className="font-tech-mono text-[11px] text-slate-500">
                            {Math.round(seg.pct)}%
                          </span>
                          <span className="font-tech-mono rounded-md bg-white px-2 py-0.5 text-xs font-bold text-slate-900 shadow-2xs">
                            {seg.count}
                          </span>
                        </div>
                      </li>
                    ))}
                  </ul>
                </div>

                {/* Department Cohort Quick Tile */}
                <div className="mt-5 rounded-xl border border-sky-200 bg-sky-50/60 p-4">
                  <div className="flex items-center justify-between">
                    <div>
                      <p className="text-[10px] font-bold uppercase tracking-wider text-sky-800">
                        {faculty.department} Cohort Attendance
                      </p>
                      <p className="mt-0.5 text-xs font-semibold text-slate-800">
                        {eligibleCount} / {departmentStudents.length} students eligible (&ge;75%)
                      </p>
                    </div>
                    <button
                      type="button"
                      onClick={() => setActiveTab('attendance')}
                      className="rounded-lg bg-white px-2.5 py-1 text-[11px] font-bold text-sky-700 shadow-2xs hover:bg-sky-500 hover:text-white"
                    >
                      Inspect
                    </button>
                  </div>
                </div>
              </div>
            </section>
          )}

          {/* Course Allocation / Assigned Subjects (Assigned Courses tab) */}
          {activeTab === 'courses' && (
            <section className={`overflow-hidden p-5 ${cardCls}`}>
              <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-200 pb-4">
                <div>
                  <h2 className="text-base font-bold text-slate-900">
                    Assigned Subjects ({filteredSubjects.length})
                  </h2>
                  <p className="text-xs text-slate-900/65">
                    Interactive course load across {faculty.department} semesters
                  </p>
                </div>

                <div className="flex flex-wrap items-center gap-2">
                  <input
                    id="fac-course-search"
                    type="search"
                    value={courseSearch}
                    onChange={(e) => setCourseSearch(e.target.value)}
                    placeholder="Search code or subject..."
                    className="h-8 w-44 rounded-lg border border-slate-200 bg-white px-3 text-xs text-slate-900 placeholder-slate-400 focus:border-sky-400 focus:bg-white focus:outline-none"
                  />
                </div>
              </div>

              {/* Category Filter Pills */}
              <div className="mt-3 flex flex-wrap gap-1.5">
                {['All', ...categoryCounts.map(([c]) => c)].map((cat) => (
                  <button
                    key={cat}
                    type="button"
                    onClick={() => setCategoryFilter(cat)}
                    className={`rounded-full border px-3 py-1 text-[11px] font-semibold transition-colors ${
                      categoryFilter === cat
                        ? 'border-sky-400 bg-sky-600 text-white'
                        : 'border-slate-200 bg-white text-slate-900/65 hover:bg-sky-50 hover:text-slate-900'
                    }`}
                  >
                    {cat}
                  </button>
                ))}
              </div>

              <div className="mt-4 grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-3">
                {filteredSubjects.map((s) => {
                  const style = CATEGORY_STYLES[s.category] ?? CATEGORY_STYLES.Theory;
                  return (
                    <div key={`${s.semester}-${s.code}`} className={`p-4 ${subCardCls}`}>
                      <div className="flex items-center justify-between">
                        <span className="font-tech-mono text-xs font-bold text-slate-900">
                          {s.code} · Sem {s.semester}
                        </span>
                        <span
                          className={`rounded-full border px-2 py-0.5 text-[10px] font-semibold ${style.badge}`}
                        >
                          {s.category}
                        </span>
                      </div>
                      <p className="mt-2 text-sm font-semibold text-slate-900">{s.subjectName}</p>
                      <div className="mt-3 flex items-center justify-between text-xs">
                        <span className="text-slate-900/65">{s.classesHeld} classes held</span>
                        <button
                          type="button"
                          onClick={() => setDrawerSubject(s)}
                          className="font-semibold text-slate-900 hover:text-slate-900 hover:underline"
                        >
                          View Details →
                        </button>
                      </div>
                    </div>
                  );
                })}
              </div>
            </section>
          )}

          {/* Department Attendance Tracker */}
          {activeTab === 'attendance' && (
            <div className="space-y-6">
              <section className={`p-5 ${cardCls}`}>
                <h2 className="text-base font-bold text-slate-900">
                  {faculty.department} Department Student Overview ({departmentStudents.length}{' '}
                  Students)
                </h2>
                <p className="mt-1 text-xs text-slate-900/65">
                  Eligible Attendance (&ge;75%): {eligibleCount} / {departmentStudents.length}{' '}
                  students
                </p>
                <div className="mt-4 grid grid-cols-1 gap-3 sm:grid-cols-3">
                  <div className={`p-4 ${subCardCls}`}>
                    <p className="text-[11px] uppercase text-slate-900/65">Total Students</p>
                    <p className="font-tech-mono mt-1 text-2xl font-bold text-slate-900">
                      {departmentStudents.length}
                    </p>
                  </div>
                  <div className={`p-4 ${subCardCls}`}>
                    <p className="text-[11px] uppercase text-slate-900/65">Attendance Eligible</p>
                    <p className="font-tech-mono mt-1 text-2xl font-bold text-slate-900">
                      {eligibleCount}
                    </p>
                  </div>
                  <div className={`p-4 ${subCardCls}`}>
                    <p className="text-[11px] uppercase text-slate-900/65">Shortage (&lt;75%)</p>
                    <p className="font-tech-mono mt-1 text-2xl font-bold text-slate-900">
                      {departmentStudents.length - eligibleCount}
                    </p>
                  </div>
                </div>
              </section>

              <SubjectAttendanceTracker branch={faculty.department} mode="faculty" />
            </div>
          )}

          {activeTab === 'reports' && (
            <section className={`p-5 ${cardCls}`}>
              <h2 className="text-base font-bold text-slate-900">Reports &amp; Export</h2>
              <p className="mt-1 text-xs text-slate-900/65">
                Print your official faculty profile or export your assigned subjects as CSV.
              </p>
              <div className="mt-4 flex flex-wrap gap-3">
                <button
                  type="button"
                  onClick={() => window.print()}
                  className="rounded-xl border border-slate-200 bg-white px-4 py-2 text-xs font-semibold text-slate-900 transition-colors hover:bg-sky-50"
                >
                  Print Faculty Profile
                </button>
                <button
                  type="button"
                  onClick={exportCsv}
                  className="rounded-xl bg-sky-600 px-4 py-2 text-xs font-semibold text-white transition-colors hover:bg-sky-400 hover:text-slate-900"
                >
                  Download Assigned Subjects CSV
                </button>
              </div>
            </section>
          )}
        </main>
      </div>

      {/* Subject Detail Slide-Over Drawer */}
      {drawerSubject ? (
        <div
          className="fixed inset-0 z-50 flex justify-end bg-black/40 backdrop-blur-xs"
          onClick={() => setDrawerSubject(null)}
        >
          <div
            className="flex h-full w-full max-w-md flex-col justify-between border-l border-slate-200 bg-white p-6 text-slate-900 shadow-2xl"
            onClick={(e) => e.stopPropagation()}
          >
            <div>
              <div className="flex items-start justify-between border-b border-slate-200 pb-4">
                <div>
                  <span className="font-tech-mono text-xs font-bold text-slate-900">
                    {drawerSubject.code} · Semester {drawerSubject.semester}
                  </span>
                  <h3 className="mt-1 text-lg font-bold text-slate-900">
                    {drawerSubject.subjectName}
                  </h3>
                </div>
                <button type="button" onClick={() => setDrawerSubject(null)}>
                  ✕
                </button>
              </div>

              <div className="mt-5 space-y-4 text-xs">
                <div className={`p-4 ${subCardCls}`}>
                  <p className="text-slate-900/65">Classes Held Progress (Target 40)</p>
                  <p className="font-tech-mono mt-1 text-2xl font-bold text-slate-900">
                    {drawerSubject.classesHeld} / 40
                  </p>
                  <div className="mt-2 h-2 w-full overflow-hidden rounded-full bg-sky-50">
                    <div
                      className="h-full rounded-full bg-sky-400"
                      style={{
                        width: `${Math.min(100, Math.round((drawerSubject.classesHeld / 40) * 100))}%`,
                      }}
                    />
                  </div>
                </div>

                <div className={`p-4 ${subCardCls}`}>
                  <p className="font-semibold text-slate-900">
                    Category: {drawerSubject.category}
                  </p>
                  <p className="mt-1 text-slate-600">
                    Assessment: 30 Internal + 70 External = 100 Marks
                  </p>
                </div>
              </div>
            </div>

            <button
              type="button"
              onClick={() => setDrawerSubject(null)}
              className="w-full rounded-xl bg-sky-600 py-2.5 text-xs font-semibold text-white hover:bg-sky-700"
            >
              Close Drawer
            </button>
          </div>
        </div>
      ) : null}

      {/* Toast Notification */}
      {toastMsg ? (
        <div
          role="status"
          className="fixed right-5 bottom-5 z-50 rounded-xl border border-sky-200 bg-sky-50 px-4 py-2.5 text-xs font-semibold text-sky-800 shadow-lg"
        >
          ✓ {toastMsg}
        </div>
      ) : null}
    </div>
  );
};
