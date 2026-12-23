import React, { useEffect, useRef, useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import gsap from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import { DEMO_LOGIN, PLACEHOLDER_BADGE_LABEL, SHOW_PLACEHOLDER_BADGES } from '../config/siteConfig';
import type { AuthSession, PortalRole } from '../lib/auth';
import { LoginCard } from './LoginCard';
import { PortalToggle } from './PortalToggle';
import { StudentLoginForm } from './StudentLoginForm';
import { FacultyLoginForm } from './FacultyLoginForm';

gsap.registerPlugin(ScrollTrigger);

interface PortalAccessSectionProps {
  onAuthenticated: (session: AuthSession) => void;
  reducedMotion: boolean;
}

/**
 * Modern White Unified Split-Gateway for HTET Portal Access:
 * - Left showcase rail: clean dot-matrix architectural surface + interactive Student/Faculty switcher
 * - Right form stage: animated crossfading LoginCard with soft-filled inputs and focus underlines
 */
export const PortalAccessSection: React.FC<PortalAccessSectionProps> = ({
  onAuthenticated,
  reducedMotion,
}) => {
  const sectionRef = useRef<HTMLElement | null>(null);
  const [activeRole, setActiveRole] = useState<PortalRole>('student');

  const [studentShakeTick, setStudentShakeTick] = useState(0);
  const [facultyShakeTick, setFacultyShakeTick] = useState(0);
  const [studentSweep, setStudentSweep] = useState(false);
  const [facultySweep, setFacultySweep] = useState(false);

  useEffect(() => {
    if (reducedMotion) return;

    const ctx = gsap.context(() => {
      gsap.from('.portal-gateway-shell', {
        y: 24,
        opacity: 0,
        filter: 'blur(6px)',
        duration: 0.65,
        ease: 'power3.out',
        clearProps: 'filter',
        scrollTrigger: {
          trigger: sectionRef.current,
          start: 'top 84%',
          once: true,
        },
      });
    }, sectionRef);

    return () => ctx.revert();
  }, [reducedMotion]);

  const showDemoBadge = DEMO_LOGIN && SHOW_PLACEHOLDER_BADGES;

  return (
    <section
      id="portal-access"
      ref={sectionRef}
      aria-labelledby="portal-access-heading"
      className="border-b border-sky-200 bg-[#EFF6FF] py-16 lg:py-24"
    >
      <div className="mx-auto max-w-6xl px-4 sm:px-6 lg:px-8">
        <div className="portal-gateway-shell overflow-hidden rounded-3xl border border-black/80 bg-white shadow-[0_24px_64px_-24px_rgba(15,23,42,0.1)]">
          <div className="grid grid-cols-1 lg:grid-cols-12">
            {/* Left Column: Architectural Role Selector */}
            <div
              className="relative flex flex-col justify-between border-b border-slate-200/80 bg-[#E0F2FE]/60 p-6 sm:p-9 lg:col-span-5 lg:border-r lg:border-b-0 lg:p-11"
              style={{
                backgroundImage: 'radial-gradient(#CBD5E1 1px, transparent 1px)',
                backgroundSize: '20px 20px',
              }}
            >
              <div>
                {showDemoBadge ? (
                  <div className="mb-3 flex flex-wrap items-center gap-2">
                    <span className="rounded-full border border-slate-300 bg-white px-2.5 py-0.5 font-tech-mono text-[10px] font-semibold uppercase tracking-[0.1em] text-slate-600">
                      {PLACEHOLDER_BADGE_LABEL}
                    </span>
                  </div>
                ) : null}

                <h2
                  id="portal-access-heading"
                  className="font-display-chapter font-extrabold text-slate-900"
                >
                  Portal Access
                </h2>
                <p className="mt-2 text-sm leading-relaxed text-slate-600">
                  Choose your role to sign in to High Tech Engineering and Technology’s student or
                  faculty workspace.
                </p>

                {/* Mobile Segmented Toggle */}
                <div className="mt-6 lg:hidden">
                  <PortalToggle
                    activeRole={activeRole}
                    onChange={setActiveRole}
                    reducedMotion={reducedMotion}
                  />
                </div>

                {/* Desktop Interactive Role Selector Cards */}
                <div
                  role="tablist"
                  aria-label="Select portal role"
                  className="mt-8 hidden space-y-3 lg:block"
                >
                  {(
                    [
                      {
                        role: 'student' as PortalRole,
                        title: 'Student Portal',
                        desc: 'B.Tech CSE (HTECSE001–045) & ECE (HTEECE001–040)',
                        accent: '#0F172A',
                      },
                      {
                        role: 'faculty' as PortalRole,
                        title: 'Faculty Portal',
                        desc: 'CSE (CSEF01–12) & ECE (ECEF01–10) teaching staff',
                        accent: '#0F766E',
                      },
                    ] as const
                  ).map((item) => {
                    const selected = activeRole === item.role;
                    return (
                      <button
                        key={item.role}
                        type="button"
                        role="tab"
                        aria-selected={selected}
                        onClick={() => setActiveRole(item.role)}
                        className={`relative w-full rounded-2xl border p-4 text-left transition-all ${
                          selected
                            ? 'border-slate-900/20 bg-white shadow-sm'
                            : 'border-slate-200/80 bg-white/60 hover:bg-white'
                        }`}
                      >
                        {selected ? (
                          <motion.span
                            layoutId={reducedMotion ? undefined : 'portalDesktopIndicator'}
                            transition={{ type: 'spring', stiffness: 380, damping: 32 }}
                            className="absolute top-3 bottom-3 left-0 w-1 rounded-r-full"
                            style={{ backgroundColor: item.accent }}
                          />
                        ) : null}
                        <div className="flex items-center justify-between gap-3 pl-2">
                          <div>
                            <div className="text-sm font-bold text-slate-900">{item.title}</div>
                            <div className="mt-0.5 text-xs text-slate-500">{item.desc}</div>
                          </div>
                          <span
                            className={`h-2.5 w-2.5 shrink-0 rounded-full transition-colors ${
                              selected ? '' : 'bg-slate-200'
                            }`}
                            style={selected ? { backgroundColor: item.accent } : undefined}
                            aria-hidden="true"
                          />
                        </div>
                      </button>
                    );
                  })}
                </div>
              </div>

              <div className="mt-8 hidden border-t border-slate-200/80 pt-5 text-xs text-slate-500 lg:block">
                <p className="font-tech-mono text-[11px] text-slate-500">
                  Protected by client-side format validation · Academic Year 2023–2027
                </p>
              </div>
            </div>

            {/* Right Column: Animated Sign-In Stage */}
            <div className="lg:col-span-7">
              <AnimatePresence mode="wait">
                {activeRole === 'student' ? (
                  <motion.div
                    key="stage-student"
                    initial={reducedMotion ? false : { opacity: 0, x: 10 }}
                    animate={{ opacity: 1, x: 0 }}
                    exit={reducedMotion ? undefined : { opacity: 0, x: -10 }}
                    transition={{ duration: 0.22 }}
                  >
                    <LoginCard
                      accentHex="#0F172A"
                      badgeText="Student Portal · B.Tech"
                      title="Student Sign In"
                      subtitle="Enter your assigned HTET roll number and password."
                      errorShakeTick={studentShakeTick}
                      successSweep={studentSweep}
                      reducedMotion={reducedMotion}
                    >
                      <StudentLoginForm
                        onSuccess={onAuthenticated}
                        onErrorShake={() => setStudentShakeTick((t) => t + 1)}
                        onSuccessSweep={() => setStudentSweep(true)}
                      />
                    </LoginCard>
                  </motion.div>
                ) : (
                  <motion.div
                    key="stage-faculty"
                    initial={reducedMotion ? false : { opacity: 0, x: 10 }}
                    animate={{ opacity: 1, x: 0 }}
                    exit={reducedMotion ? undefined : { opacity: 0, x: -10 }}
                    transition={{ duration: 0.22 }}
                  >
                    <LoginCard
                      accentHex="#0F766E"
                      badgeText="Faculty Portal · CSE / ECE"
                      title="Faculty Sign In"
                      subtitle="Enter your faculty ID, department, and password."
                      errorShakeTick={facultyShakeTick}
                      successSweep={facultySweep}
                      reducedMotion={reducedMotion}
                    >
                      <FacultyLoginForm
                        onSuccess={onAuthenticated}
                        onErrorShake={() => setFacultyShakeTick((t) => t + 1)}
                        onSuccessSweep={() => setFacultySweep(true)}
                      />
                    </LoginCard>
                  </motion.div>
                )}
              </AnimatePresence>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
};
