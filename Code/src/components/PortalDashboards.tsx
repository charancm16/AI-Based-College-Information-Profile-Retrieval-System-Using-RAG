import React from 'react';
import { HTET_CREST } from '../data/campusGallery';
import { DEMO_LOGIN, PLACEHOLDER_BADGE_LABEL, SHOW_PLACEHOLDER_BADGES } from '../config/siteConfig';
import { getFacultyById, getStudentById, type AuthSession } from '../lib/auth';
import '../styles/student-dashboard.css';
import { StudentCommandCenter } from './StudentCommandCenter';
import { FacultyCommandCenter } from './FacultyCommandCenter';
import { ArrowLeftIcon } from './Icons';

interface DashboardProps {
  session: AuthSession | null;
  onLogout: () => void;
  onBackHome: () => void;
}

const WhitePortalHeader: React.FC<{
  roleLabel: string;
  accentHex: string;
  onLogout: () => void;
  hasSession: boolean;
  onBackHome: () => void;
}> = ({ roleLabel, accentHex, onLogout, hasSession, onBackHome }) => {
  const showDemo = DEMO_LOGIN && SHOW_PLACEHOLDER_BADGES;

  return (
    <header className="border-b border-slate-200 bg-white">
      <div className="mx-auto flex max-w-6xl items-center justify-between px-4 py-4 sm:px-6 lg:px-8">
        <div className="flex items-center gap-3.5">
          <img
            src={HTET_CREST.mobileWebp}
            alt="HTET Crest"
            className="h-10 w-10 rounded-full border border-slate-200 bg-white object-contain p-0.5"
          />
          <div>
            <div className="flex items-center gap-2">
              <span className="text-sm font-bold text-slate-900 sm:text-base">
                High Tech Engineering &amp; Technology
              </span>
              {showDemo ? (
                <span className="rounded border border-slate-300 bg-slate-50 px-1.5 py-0.5 font-tech-mono text-[10px] uppercase tracking-[0.08em] text-slate-600">
                  {PLACEHOLDER_BADGE_LABEL}
                </span>
              ) : null}
            </div>
            <p
              className="font-tech-mono text-[11px] uppercase tracking-[0.12em]"
              style={{ color: accentHex }}
            >
              {roleLabel} · Code HTET2026
            </p>
          </div>
        </div>

        {hasSession ? (
          <button
            type="button"
            onClick={onLogout}
            className="min-h-[44px] rounded-lg border border-slate-300 bg-white px-4 py-2 font-tech-mono text-xs font-semibold uppercase tracking-[0.1em] text-slate-900 transition-colors hover:bg-sky-600 hover:text-white"
          >
            Logout
          </button>
        ) : (
          <button
            type="button"
            onClick={onBackHome}
            className="inline-flex min-h-[44px] items-center gap-2 rounded-lg border border-slate-300 bg-white px-4 py-2 font-tech-mono text-xs font-semibold uppercase tracking-[0.1em] text-slate-900 hover:bg-slate-50"
          >
            <ArrowLeftIcon />
            <span>Back to Portal</span>
          </button>
        )}
      </div>
    </header>
  );
};

export const StudentDashboard: React.FC<DashboardProps> = ({
  session,
  onLogout,
  onBackHome,
}) => {
  const student = session && session.role === 'student' ? getStudentById(session.identifier) : null;

  if (!student) {
    return (
      <div className="sd-page">
        <WhitePortalHeader
          roleLabel="Student Portal"
          accentHex="#0284C7"
          onLogout={onLogout}
          hasSession={false}
          onBackHome={onBackHome}
        />
        <main className="sd-container">
          <div className="sd-card" style={{ textAlign: 'center' }}>
            <h1 className="sd-profile-name">Student Session Required</h1>
            <p className="sd-profile-branch">
              Please sign in through the Student Portal on the main page to view your dashboard.
            </p>
            <button
              type="button"
              onClick={onBackHome}
              className="mt-6 min-h-[44px] self-center rounded-xl bg-sky-600 px-5 py-2.5 text-xs font-semibold uppercase tracking-[0.1em] text-white shadow-sm transition-all hover:bg-sky-700"
            >
              Go to Portal Access
            </button>
          </div>
        </main>
      </div>
    );
  }

  return <StudentCommandCenter student={student} onLogout={onLogout} />;
};

export const FacultyDashboard: React.FC<DashboardProps> = ({
  session,
  onLogout,
  onBackHome,
}) => {
  const faculty =
    session && session.role === 'faculty' ? getFacultyById(session.identifier) : null;

  if (!faculty) {
    return (
      <div className="min-h-screen bg-slate-50/70 text-slate-900">
        <WhitePortalHeader
          roleLabel="Faculty Portal"
          accentHex="#0F766E"
          onLogout={onLogout}
          hasSession={false}
          onBackHome={onBackHome}
        />
        <main className="mx-auto max-w-6xl px-4 py-10 sm:px-6 lg:px-8">
          <div className="rounded-2xl border border-slate-200 bg-white p-8 text-center shadow-sm">
            <h1 className="text-2xl font-bold text-slate-900">Faculty Session Required</h1>
            <p className="mt-2 text-sm text-slate-600">
              Please sign in through the Faculty Portal on the main page to view this dashboard.
            </p>
            <button
              type="button"
              onClick={onBackHome}
              className="mt-6 min-h-[44px] rounded-lg bg-sky-700 px-5 py-2.5 text-xs font-semibold uppercase tracking-[0.1em] text-white"
            >
              Go to Portal Access
            </button>
          </div>
        </main>
      </div>
    );
  }

  return <FacultyCommandCenter faculty={faculty} onLogout={onLogout} />;
};
