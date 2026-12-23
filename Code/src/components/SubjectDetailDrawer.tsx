import React, { useEffect } from 'react';
import facultyRaw from '../data/faculty.json';
import type { FacultyMember } from '../types/college';

export interface SelectedSubjectDetail {
  semester: number;
  code: string;
  name: string;
  category: string;
  marks: number;
  needsReview?: boolean;
  sourceCode?: string;
}

interface SubjectDetailDrawerProps {
  subject: SelectedSubjectDetail | null;
  onClose: () => void;
}

const FACULTY_BY_CODE = new Map<string, FacultyMember>();
for (const member of facultyRaw as FacultyMember[]) {
  for (const s of member.subjects) {
    FACULTY_BY_CODE.set(s.code.toUpperCase(), member);
  }
}

export const SubjectDetailDrawer: React.FC<SubjectDetailDrawerProps> = ({
  subject,
  onClose,
}) => {
  useEffect(() => {
    if (!subject) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [subject, onClose]);

  if (!subject) return null;

  const faculty = FACULTY_BY_CODE.get(subject.code.toUpperCase());
  const isPass = subject.marks >= 40;

  return (
    <div
      className="fixed inset-0 z-50 flex justify-end bg-black/55 backdrop-blur-xs"
      role="dialog"
      aria-modal="true"
      aria-label={`Subject details for ${subject.name}`}
      onClick={onClose}
    >
      <div
        className="cc-scrollbar flex h-full w-full max-w-md flex-col justify-between overflow-y-auto border-l border-[var(--cc-border)] bg-[var(--cc-surface)] p-6 shadow-2xl"
        onClick={(e) => e.stopPropagation()}
      >
        <div>
          <div className="flex items-start justify-between gap-3 border-b border-[var(--cc-border)] pb-4">
            <div>
              <div className="flex items-center gap-2">
                <span className="cc-mono rounded border border-[var(--cc-accent-border)] bg-[var(--cc-accent-soft)] px-2 py-0.5 text-xs font-semibold text-sky-700">
                  {subject.code}
                </span>
                <span className="cc-mono text-xs text-[var(--cc-text-muted)]">
                  Semester {subject.semester}
                </span>
              </div>
              <h2 className="mt-2 text-lg font-bold text-[var(--cc-text)]">{subject.name}</h2>
              <p className="mt-0.5 text-xs text-[var(--cc-text-secondary)]">{subject.category}</p>
            </div>
            <button
              type="button"
              onClick={onClose}
              aria-label="Close subject details"
              className="inline-flex h-8 w-8 items-center justify-center rounded-lg border border-[var(--cc-border)] text-[var(--cc-text-secondary)] hover:bg-[var(--cc-surface-2)] hover:text-[var(--cc-text)]"
            >
              ✕
            </button>
          </div>

          {/* Marks Breakdown */}
          <div className="mt-5 rounded-xl border border-[var(--cc-border)] bg-[var(--cc-surface-2)] p-4">
            <div className="flex items-center justify-between">
              <span className="text-xs font-medium text-[var(--cc-text-secondary)]">
                Total Marks Obtained
              </span>
              <span
                className={`cc-mono rounded-full px-2.5 py-0.5 text-[11px] font-semibold ${
                  isPass
                    ? 'border border-[var(--cc-sky-border)] bg-[var(--cc-sky-soft)] text-sky-700'
                    : 'border border-[var(--cc-crimson-border)] bg-[var(--cc-crimson-soft)] text-sky-700'
                }`}
              >
                {isPass ? 'CLEARED' : 'BELOW 40'}
              </span>
            </div>
            <p className="cc-mono mt-2 text-3xl font-bold text-[var(--cc-text)]">
              {subject.marks}{' '}
              <span className="text-base font-normal text-[var(--cc-text-muted)]">/ 100</span>
            </p>
            <div className="mt-3 h-2 w-full overflow-hidden rounded-full bg-[var(--cc-bg)]">
              <div
                className="h-full rounded-full transition-all duration-500"
                style={{
                  width: `${Math.min(100, Math.max(0, subject.marks))}%`,
                  backgroundColor: isPass ? 'var(--cc-emerald)' : 'var(--cc-crimson)',
                }}
              />
            </div>
            <p className="mt-2.5 text-[11px] text-[var(--cc-text-muted)]">
              Assessment scheme: 30 Internal + 70 External = 100 Marks (source PDF provides total only).
            </p>
          </div>

          {subject.needsReview ? (
            <div className="mt-4 rounded-xl border border-[var(--cc-sky-border)] bg-[var(--cc-sky-soft)] p-3.5 text-xs text-sky-900">
              <strong>Data Note:</strong> Source curriculum PDF listed code{' '}
              <span className="cc-mono">{subject.sourceCode}</span> twice in ECE Semester 2; mapped
              to <span className="cc-mono">{subject.code}</span> for review.
            </div>
          ) : null}

          {/* Faculty Info */}
          <div className="mt-5 rounded-xl border border-[var(--cc-border)] bg-[var(--cc-surface-2)] p-4">
            <p className="text-[11px] font-semibold uppercase tracking-[0.08em] text-[var(--cc-text-muted)]">
              Assigned Faculty
            </p>
            {faculty ? (
              <div className="mt-2.5 space-y-1.5 text-xs">
                <p className="text-sm font-semibold text-[var(--cc-text)]">{faculty.fullName}</p>
                <p className="text-[var(--cc-text-secondary)]">
                  {faculty.designation} · {faculty.qualification}
                </p>
                <p className="cc-mono text-[11px] text-[var(--cc-accent-cyan)]">{faculty.email}</p>
                <p className="cc-mono text-[11px] text-[var(--cc-text-muted)]">
                  Faculty ID: {faculty.facultyId} · {faculty.experienceLabel}
                </p>
              </div>
            ) : (
              <p className="mt-2 text-xs text-[var(--cc-text-muted)]">
                Department faculty assignment details available on request.
              </p>
            )}
          </div>
        </div>

        <button
          type="button"
          onClick={onClose}
          className="mt-6 w-full rounded-xl border border-[var(--cc-border)] bg-[var(--cc-surface-2)] py-2.5 text-xs font-semibold text-[var(--cc-text)] hover:bg-[var(--cc-surface-hover)]"
        >
          Close Drawer
        </button>
      </div>
    </div>
  );
};
