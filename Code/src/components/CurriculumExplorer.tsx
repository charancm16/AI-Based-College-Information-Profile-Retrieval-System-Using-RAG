import React, { useMemo, useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import curriculumRaw from '../data/curriculum.json';
import { SUBJECT_INSIGHTS } from '../data/subjectInsights';
import type { BranchCode, CurriculumData, SemesterRecord, SubjectCategory } from '../types/college';
import { SearchIcon } from './Icons';

const curriculum = curriculumRaw as CurriculumData;

interface CurriculumExplorerProps {
  activeBranch: BranchCode;
  onBranchChange: (branch: BranchCode) => void;
  reducedMotion: boolean;
}

const CATEGORY_DOTS: Record<SubjectCategory, { dot: string; text: string; pill: string }> = {
  Theory: {
    dot: 'bg-slate-700',
    text: 'text-slate-700',
    pill: 'bg-slate-100 text-slate-700',
  },
  Lab: {
    dot: 'bg-sky-500',
    text: 'text-sky-700',
    pill: 'bg-sky-50 text-sky-700',
  },
  Practical: {
    dot: 'bg-sky-500',
    text: 'text-sky-700',
    pill: 'bg-sky-50 text-sky-700',
  },
  Project: {
    dot: 'bg-sky-500',
    text: 'text-sky-700',
    pill: 'bg-sky-50 text-sky-700',
  },
  Activity: {
    dot: 'bg-sky-500',
    text: 'text-sky-700',
    pill: 'bg-sky-50 text-sky-700',
  },
  Viva: {
    dot: 'bg-sky-500',
    text: 'text-sky-700',
    pill: 'bg-sky-50 text-sky-700',
  },
  'Theory / Practical': {
    dot: 'bg-sky-500',
    text: 'text-sky-700',
    pill: 'bg-sky-50 text-sky-700',
  },
};

const ALL_CATEGORIES: Array<'All' | SubjectCategory> = [
  'All',
  'Theory',
  'Lab',
  'Practical',
  'Project',
  'Activity',
  'Viva',
  'Theory / Practical',
];

const YEARS = [
  { id: 1, label: 'Year 1', sub: 'Sem 1 & 2', semesters: [1, 2] },
  { id: 2, label: 'Year 2', sub: 'Sem 3 & 4', semesters: [3, 4] },
  { id: 3, label: 'Year 3', sub: 'Sem 5 & 6', semesters: [5, 6] },
  { id: 4, label: 'Year 4', sub: 'Sem 7 & 8', semesters: [7, 8] },
];

/**
 * Chapter 5 — Editorial Year-Split Curriculum Explorer:
 * Pure white Swiss-editorial layout showing two semesters side-by-side per academic year,
 * with underline branch tabs, hairline subject rows, inline insights, and live cross-year search.
 */
export const CurriculumExplorer: React.FC<CurriculumExplorerProps> = ({
  activeBranch,
  onBranchChange,
  reducedMotion,
}) => {
  const [selectedYear, setSelectedYear] = useState<number | 'all'>(1);
  const [searchQuery, setSearchQuery] = useState('');
  const [categoryFilter, setCategoryFilter] = useState<'All' | SubjectCategory>('All');
  const [expandedCode, setExpandedCode] = useState<string | null>(null);

  const branchInfo = curriculum.metadata.branches[activeBranch];

  const branchSemesters = useMemo(
    () => curriculum.semesters.filter((s) => s.branch === activeBranch),
    [activeBranch]
  );

  const normalizedQuery = searchQuery.trim().toLowerCase();
  const isFiltering = normalizedQuery.length > 0 || categoryFilter !== 'All';

  const visibleSemesters = useMemo(() => {
    const base =
      isFiltering || selectedYear === 'all'
        ? branchSemesters
        : branchSemesters.filter((s) => {
            const yr = YEARS.find((y) => y.id === selectedYear);
            return yr ? yr.semesters.includes(s.semester) : true;
          });

    return base
      .map((sem) => ({
        ...sem,
        subjects: sem.subjects.filter((subj) => {
          const matchesQuery =
            !normalizedQuery ||
            subj.name.toLowerCase().includes(normalizedQuery) ||
            subj.code.toLowerCase().includes(normalizedQuery);
          const matchesCategory = categoryFilter === 'All' || subj.category === categoryFilter;
          return matchesQuery && matchesCategory;
        }),
      }))
      .filter((sem) => sem.subjects.length > 0);
  }, [branchSemesters, isFiltering, selectedYear, normalizedQuery, categoryFilter]);

  return (
    <section id="curriculum" className="border-b border-sky-200 bg-[#EFF6FF] py-16 lg:py-24">
      <div className="mx-auto max-w-6xl px-4 sm:px-6 lg:px-8">
        {/* Clean Editorial Header */}
        <div className="flex flex-col justify-between gap-6 border-b border-slate-200 pb-6 lg:flex-row lg:items-end">
          <div>
            <div className="flex flex-wrap items-center gap-2">
              <span className="font-tech-mono text-xs uppercase tracking-[0.14em] text-slate-500">
                Academic Curriculum
              </span>
              <span className="rounded-full border border-slate-200 bg-white px-2.5 py-0.5 font-tech-mono text-[11px] text-slate-600">
                {curriculum.metadata.batch} Batch
              </span>
            </div>
            <h2 className="font-display-chapter mt-2 font-bold text-slate-900">
              Curriculum Explorer
            </h2>
            <p className="mt-1.5 text-sm text-slate-600">
              {branchInfo.name} · {branchInfo.studentsPerBatch} students (
              <span className="font-tech-mono">{branchInfo.rollNumberRange}</span>) ·{' '}
              <span className="font-tech-mono">{branchInfo.subjectCodeRange}</span>
            </p>
          </div>

          {/* Sleek Underline Branch Tabs */}
          <div
            role="tablist"
            aria-label="Select B.Tech branch curriculum"
            className="flex gap-6 border-b border-slate-200 lg:border-b-0"
          >
            {(['CSE', 'ECE'] as BranchCode[]).map((branch) => {
              const selected = activeBranch === branch;
              return (
                <button
                  key={branch}
                  type="button"
                  role="tab"
                  aria-selected={selected}
                  onClick={() => {
                    onBranchChange(branch);
                    setExpandedCode(null);
                  }}
                  className={`relative pb-3 text-sm font-semibold transition-colors ${
                    selected ? 'text-slate-900' : 'text-slate-400 hover:text-slate-700'
                  }`}
                >
                  <span>
                    {branch} <span className="font-normal text-xs">({branch === 'CSE' ? '45' : '40'})</span>
                  </span>
                  {selected ? (
                    <motion.span
                      layoutId="branchUnderline"
                      transition={{ type: 'spring', stiffness: 380, damping: 32 }}
                      className="absolute right-0 bottom-0 left-0 h-0.5 bg-sky-600"
                    />
                  ) : null}
                </button>
              );
            })}
          </div>
        </div>

        {/* Year Stepper + Search Bar */}
        <div className="mt-6 flex flex-col gap-4 lg:flex-row lg:items-center lg:justify-between">
          <div className="flex flex-wrap items-center gap-2" role="list" aria-label="Academic years">
            {YEARS.map((yr) => {
              const active = !isFiltering && selectedYear === yr.id;
              return (
                <button
                  key={yr.id}
                  type="button"
                  role="listitem"
                  onClick={() => {
                    setSelectedYear(yr.id);
                    if (isFiltering) {
                      setSearchQuery('');
                      setCategoryFilter('All');
                    }
                  }}
                  className={`rounded-full border px-4 py-2 text-left transition-all ${
                    active
                      ? 'border-slate-900 bg-sky-600 text-white'
                      : 'border-slate-200 bg-white text-slate-700 hover:border-slate-400'
                  }`}
                >
                  <span className="text-xs font-bold">{yr.label}</span>
                  <span
                    className={`ml-1.5 font-tech-mono text-[11px] ${
                      active ? 'text-slate-300' : 'text-slate-400'
                    }`}
                  >
                    {yr.sub}
                  </span>
                </button>
              );
            })}

            <button
              type="button"
              onClick={() => {
                setSelectedYear('all');
                if (isFiltering) {
                  setSearchQuery('');
                  setCategoryFilter('All');
                }
              }}
              className={`rounded-full border px-4 py-2 text-xs font-semibold transition-all ${
                !isFiltering && selectedYear === 'all'
                  ? 'border-slate-900 bg-sky-600 text-white'
                  : 'border-slate-200 bg-white text-slate-600 hover:border-slate-400'
              }`}
            >
              All 8 Semesters
            </button>
          </div>

          <div className="relative w-full lg:max-w-xs">
            <SearchIcon className="pointer-events-none absolute top-1/2 left-3.5 h-4 w-4 -translate-y-1/2 text-slate-400" />
            <label htmlFor="curriculum-search" className="sr-only">
              Search subjects by name or course code across all semesters
            </label>
            <input
              id="curriculum-search"
              type="search"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder={`Filter ${activeBranch} code or title...`}
              className="w-full rounded-full border border-slate-200 bg-white py-2 pl-10 pr-4 text-sm text-slate-900 placeholder-slate-400 focus:border-slate-900 focus:outline-none"
            />
          </div>
        </div>

        {/* Category Filter Strip */}
        <div className="mt-4 flex flex-wrap items-center gap-1.5">
          {ALL_CATEGORIES.map((category) => {
            const active = categoryFilter === category;
            return (
              <button
                key={category}
                type="button"
                onClick={() => setCategoryFilter(category)}
                className={`rounded-full px-3 py-1 text-xs font-medium transition-colors ${
                  active
                    ? 'bg-sky-600 text-white'
                    : 'bg-slate-50 text-slate-600 hover:bg-slate-100 hover:text-slate-900'
                }`}
              >
                {category}
              </button>
            );
          })}
        </div>

        {/* Side-by-Side 2-Semester Grid */}
        <AnimatePresence mode="wait">
          <motion.div
            key={`${activeBranch}-${isFiltering ? 'filter' : selectedYear}`}
            initial={reducedMotion ? false : { opacity: 0, y: 8 }}
            animate={{ opacity: 1, y: 0 }}
            exit={reducedMotion ? undefined : { opacity: 0, y: -4 }}
            transition={{ duration: 0.2 }}
            className="mt-8"
          >
            {visibleSemesters.length === 0 ? (
              <div className="rounded-2xl border border-slate-200 bg-white py-12 text-center">
                <p className="text-sm text-slate-500">
                  No subjects matched “{searchQuery}” under {categoryFilter}.
                </p>
                <button
                  type="button"
                  onClick={() => {
                    setSearchQuery('');
                    setCategoryFilter('All');
                  }}
                  className="mt-3 rounded-full border border-slate-200 px-4 py-1.5 text-xs font-semibold text-slate-800 hover:bg-slate-50"
                >
                  Clear Filters
                </button>
              </div>
            ) : (
              <div className="grid grid-cols-1 gap-8 lg:grid-cols-2">
                {visibleSemesters.map((sem) => (
                  <SemesterColumn
                    key={`${sem.branch}-${sem.semester}`}
                    semester={sem}
                    expandedCode={expandedCode}
                    onToggleExpand={(code) =>
                      setExpandedCode((prev) => (prev === code ? null : code))
                    }
                  />
                ))}
              </div>
            )}
          </motion.div>
        </AnimatePresence>

        {/* Clean Footer Notes */}
        {/* Developer Note: ECE 2nd Semester lists duplicate code HTE11 in the source PDF
            (Communicative English and Basic Civil & Mechanical Engineering). We keep the
            second entry marked as HTE11* verbatim without silently altering it to HTE14. */}
        <div className="mt-8 border-t border-slate-200 pt-5">
          <p className="font-tech-mono text-[11px] font-semibold uppercase tracking-[0.08em] text-slate-500">
            Data Notes ({curriculum.metadata.batch} Batch · 30 Internal + 70 External = 100 Marks / Subject)
          </p>
          <ul className="mt-2 grid grid-cols-1 gap-1.5 text-xs text-slate-500 md:grid-cols-2">
            {curriculum.metadata.dataNotes.map((note) => (
              <li key={note}>• {note}</li>
            ))}
          </ul>
        </div>
      </div>
    </section>
  );
};

interface SemesterColumnProps {
  semester: SemesterRecord;
  expandedCode: string | null;
  onToggleExpand: (code: string) => void;
}

const SemesterColumn: React.FC<SemesterColumnProps> = ({
  semester,
  expandedCode,
  onToggleExpand,
}) => {
  return (
    <article className="rounded-2xl border border-slate-200 bg-white p-6">
      <div className="flex items-baseline justify-between gap-3 border-b border-slate-200 pb-4">
        <div>
          <span className="font-tech-mono text-xs font-semibold text-slate-400">
            SEMESTER {semester.semesterLabel}
          </span>
          <h3 className="mt-0.5 text-xl font-bold text-slate-900">{semester.semesterTitle}</h3>
        </div>
        <div className="text-right">
          <span className="font-tech-mono text-xs font-semibold text-slate-700">
            {semester.subjects.length} Subjects
          </span>
          <span className="block font-tech-mono text-[11px] text-slate-400">
            {semester.internalMarks} + {semester.externalMarks} = {semester.totalMarks}
          </span>
        </div>
      </div>

      <ul className="divide-y divide-slate-100">
        {semester.subjects.map((subject, idx) => {
          const badge = CATEGORY_DOTS[subject.category];
          const insight = SUBJECT_INSIGHTS[subject.code];
          const uniqueKey = `${semester.semester}-${subject.code}-${idx}`;
          const isExpanded = expandedCode === uniqueKey;

          return (
            <li key={uniqueKey} className="py-3">
              <div className="flex items-start justify-between gap-3">
                <div className="min-w-0 flex-1">
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="font-tech-mono text-xs font-semibold text-slate-900">
                      {subject.code}
                    </span>
                    <span
                      className={`inline-flex items-center gap-1.5 rounded-full px-2 py-0.5 text-[11px] font-medium ${badge.pill}`}
                    >
                      <span className={`h-1.5 w-1.5 rounded-full ${badge.dot}`} aria-hidden="true" />
                      {subject.category}
                    </span>
                  </div>

                  <p className="mt-1 text-sm font-semibold text-slate-900">{subject.name}</p>

                  {subject.codeNote ? (
                    <p className="mt-1 font-tech-mono text-[11px] text-sky-700">
                      * {subject.codeNote}
                    </p>
                  ) : null}

                  {insight && isExpanded ? (
                    <p className="mt-1.5 text-xs leading-relaxed text-slate-600">{insight}</p>
                  ) : null}
                </div>

                {insight ? (
                  <button
                    type="button"
                    onClick={() => onToggleExpand(uniqueKey)}
                    aria-expanded={isExpanded}
                    className="shrink-0 rounded-full border border-slate-200 px-2.5 py-1 text-[11px] font-medium text-slate-600 transition-colors hover:border-slate-400 hover:text-slate-900"
                  >
                    {isExpanded ? 'Hide' : 'Why'}
                  </button>
                ) : null}
              </div>
            </li>
          );
        })}
      </ul>
    </article>
  );
};
