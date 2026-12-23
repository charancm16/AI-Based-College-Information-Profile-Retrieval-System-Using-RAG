import { useCallback, useEffect, useRef, useState } from 'react';
import gsap from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import Lenis from 'lenis';
import type { BranchCode } from './types/college';
import { getCurrentFaculty, getCurrentStudent, getSession, logout, type AuthSession } from './lib/auth';
import { Navbar } from './components/Navbar';
import { HeroSection } from './components/HeroSection';
import { PortalAccessSection } from './components/PortalAccessSection';
import { MissionSection } from './components/MissionSection';
import { CampusGallerySection } from './components/CampusGallerySection';
import { VideoShowcaseSection } from './components/VideoShowcaseSection';
import { CurriculumExplorer } from './components/CurriculumExplorer';
import { LeadershipAndDepartmentsSection } from './components/LeadershipAndDepartmentsSection';
import { AdmissionsSection } from './components/AdmissionsSection';
import { ContactSection } from './components/ContactSection';
import { HTET_CREST } from './data/campusGallery';
import { Footer } from './components/Footer';
import { FacultyDashboard, StudentDashboard } from './components/PortalDashboards';
import { PublicAiPage } from './components/PublicAiPage';
import { ChatBoardHighlightSection } from './components/ChatBoardHighlightSection';

gsap.registerPlugin(ScrollTrigger);

type AppRoute = '/' | '/student' | '/faculty' | '/curriculum' | '/ai';

function normalizeRoute(pathname: string): AppRoute {
  if (pathname.endsWith('/student')) return '/student';
  if (pathname.endsWith('/faculty')) return '/faculty';
  if (pathname.endsWith('/curriculum')) return '/curriculum';
  if (pathname.endsWith('/ai')) return '/ai';
  return '/';
}

export function App() {
  const [route, setRoute] = useState<AppRoute>(() =>
    typeof window !== 'undefined' ? normalizeRoute(window.location.pathname) : '/'
  );
  const [session, setSession] = useState<AuthSession | null>(() => getSession());
  const [curtainPhase, setCurtainPhase] = useState<'idle' | 'closing' | 'opening'>('idle');
  const [activeBranch, setActiveBranch] = useState<BranchCode>('CSE');
  const [reducedMotion, setReducedMotion] = useState(() =>
    typeof window !== 'undefined'
      ? window.matchMedia('(prefers-reduced-motion: reduce)').matches
      : false
  );

  const lenisRef = useRef<Lenis | null>(null);

  useEffect(() => {
    const mq = window.matchMedia('(prefers-reduced-motion: reduce)');
    const sync = () => setReducedMotion(mq.matches);
    sync();
    mq.addEventListener('change', sync);
    return () => mq.removeEventListener('change', sync);
  }, []);

  useEffect(() => {
    const onPopState = () => {
      setRoute(normalizeRoute(window.location.pathname));
      setSession(getSession());
    };
    window.addEventListener('popstate', onPopState);
    return () => window.removeEventListener('popstate', onPopState);
  }, []);

  // Redirect unauthenticated /student or /faculty direct visits back to Portal Access on /
  useEffect(() => {
    if (route === '/student' && !getCurrentStudent()) {
      window.history.replaceState(null, '', '/');
      setRoute('/');
      setSession(null);
      requestAnimationFrame(() => {
        document.getElementById('portal-access')?.scrollIntoView({ behavior: 'auto' });
      });
    } else if (route === '/faculty' && !getCurrentFaculty()) {
      window.history.replaceState(null, '', '/');
      setRoute('/');
      setSession(null);
      requestAnimationFrame(() => {
        document.getElementById('portal-access')?.scrollIntoView({ behavior: 'auto' });
      });
    }
  }, [route, session]);

  // Gentle Lenis smooth scrolling synchronized with GSAP ScrollTrigger on main landing route
  useEffect(() => {
    if (reducedMotion || route !== '/') {
      lenisRef.current?.destroy();
      lenisRef.current = null;
      return;
    }

    const lenis = new Lenis({
      duration: 1.0,
      smoothWheel: true,
    });
    lenisRef.current = lenis;

    lenis.on('scroll', ScrollTrigger.update);

    const tick = (time: number) => {
      lenis.raf(time * 1000);
    };
    gsap.ticker.add(tick);
    gsap.ticker.lagSmoothing(0);

    return () => {
      gsap.ticker.remove(tick);
      lenis.destroy();
      lenisRef.current = null;
    };
  }, [reducedMotion, route]);

  const navigateWithCurtain = useCallback(
    (targetRoute: AppRoute, nextSession?: AuthSession | null) => {
      if (nextSession !== undefined) {
        setSession(nextSession);
      }

      const applyRoute = () => {
        if (typeof window !== 'undefined') {
          window.history.pushState(null, '', targetRoute);
        }
        setRoute(targetRoute);
        window.scrollTo(0, 0);
      };

      if (reducedMotion) {
        applyRoute();
        return;
      }

      setCurtainPhase('closing');
      setTimeout(() => {
        applyRoute();
        setCurtainPhase('opening');
        setTimeout(() => {
          setCurtainPhase('idle');
        }, 360);
      }, 320);
    },
    [reducedMotion]
  );

  const handleAuthenticated = useCallback(
    (nextSession: AuthSession) => {
      const target: AppRoute = nextSession.role === 'student' ? '/student' : '/faculty';
      navigateWithCurtain(target, nextSession);
    },
    [navigateWithCurtain]
  );

  const handleLogout = useCallback(() => {
    logout();
    navigateWithCurtain('/', null);
  }, [navigateWithCurtain]);

  const scrollToSection = useCallback(
    (targetId: string) => {
      if (targetId === 'curriculum') {
        navigateWithCurtain('/curriculum');
        return;
      }
      if (targetId === 'ai') {
        navigateWithCurtain('/ai');
        return;
      }
      const el = document.getElementById(targetId);
      if (!el) return;
      if (lenisRef.current && !reducedMotion) {
        lenisRef.current.scrollTo(el, { offset: -72 });
      } else {
        el.scrollIntoView({ behavior: reducedMotion ? 'auto' : 'smooth' });
      }
    },
    [navigateWithCurtain, reducedMotion]
  );

  const scrollToTop = useCallback(() => {
    if (lenisRef.current && !reducedMotion) {
      lenisRef.current.scrollTo(0);
    } else {
      window.scrollTo({ top: 0, behavior: reducedMotion ? 'auto' : 'smooth' });
    }
  }, [reducedMotion]);

  const handleDepartmentJump = useCallback(
    (branch: BranchCode) => {
      setActiveBranch(branch);
      navigateWithCurtain('/curriculum');
    },
    [navigateWithCurtain]
  );

  return (
    <>
      {/* White curtain transition for /student and /faculty route changes */}
      {curtainPhase !== 'idle' ? (
        <div
          aria-hidden="true"
          className="pointer-events-none fixed inset-0 z-[130] flex flex-col justify-between"
        >
          <div
            className="h-1/2 w-full border-b border-sky-200 bg-[#EFF6FF] transition-transform duration-300 ease-in-out"
            style={{
              transform: curtainPhase === 'closing' ? 'translateY(0%)' : 'translateY(-100%)',
            }}
          />
          <div
            className="h-1/2 w-full border-t border-sky-200 bg-[#EFF6FF] transition-transform duration-300 ease-in-out"
            style={{
              transform: curtainPhase === 'closing' ? 'translateY(0%)' : 'translateY(100%)',
            }}
          />
        </div>
      ) : null}

      {route === '/student' ? (
        <StudentDashboard
          session={session}
          onLogout={handleLogout}
          onBackHome={() => navigateWithCurtain('/')}
        />
      ) : route === '/faculty' ? (
        <FacultyDashboard
          session={session}
          onLogout={handleLogout}
          onBackHome={() => navigateWithCurtain('/')}
        />
      ) : route === '/ai' ? (
        <PublicAiPage onBackHome={() => navigateWithCurtain('/')} />
      ) : route === '/curriculum' ? (
        <div className="min-h-screen bg-[#EFF6FF] text-slate-900">
          <header className="sticky top-0 z-50 border-b border-sky-200 bg-white/95 backdrop-blur-md">
            <div className="mx-auto flex max-w-6xl items-center justify-between gap-4 px-4 py-3 sm:px-6 lg:px-8">
              <div className="flex items-center gap-3">
                <button
                  type="button"
                  onClick={() => navigateWithCurtain('/')}
                  className="inline-flex items-center gap-2 rounded-lg border border-sky-200 bg-[#EFF6FF] px-3.5 py-2 text-xs font-semibold text-slate-900 transition-colors hover:bg-sky-100"
                >
                  <span aria-hidden="true">←</span>
                  <span>Back to Home</span>
                </button>
                <div className="hidden items-center gap-2.5 sm:flex">
                  <div className="h-9 w-9 shrink-0 overflow-hidden rounded-full border border-sky-200 bg-white shadow-xs">
                    <img
                      src={HTET_CREST.mobileWebp}
                      alt="HTET Crest"
                      className="h-full w-full scale-[1.52] object-cover"
                    />
                  </div>
                  <div>
                    <p className="text-xs font-extrabold tracking-tight text-slate-900">
                      HTET · Curriculum Explorer
                    </p>
                    <p className="font-tech-mono text-[10px] text-slate-500">
                      CSE &amp; ECE · 8 Semesters
                    </p>
                  </div>
                </div>
              </div>

              <button
                type="button"
                onClick={() => {
                  navigateWithCurtain('/');
                  setTimeout(() => {
                    document.getElementById('portal-access')?.scrollIntoView({ behavior: 'smooth' });
                  }, 420);
                }}
                className="rounded-lg bg-sky-600 px-4 py-2 text-xs font-semibold text-white transition-colors hover:bg-sky-700"
              >
                Portal Login
              </button>
            </div>
          </header>

          <main>
            <CurriculumExplorer
              activeBranch={activeBranch}
              onBranchChange={setActiveBranch}
              reducedMotion={reducedMotion}
            />
          </main>
        </div>
      ) : (
        <div className="min-h-screen bg-[#EFF6FF] text-slate-900">
          <a
            href="#portal-access"
            className="sr-only focus:not-sr-only focus:fixed focus:top-4 focus:left-4 focus:z-[120] focus:rounded-lg focus:bg-sky-600 focus:px-4 focus:py-2 focus:text-xs focus:font-semibold focus:text-white"
          >
            Skip to Portal Access
          </a>

          <Navbar onNavigate={scrollToSection} />

          <main>
            <HeroSection reducedMotion={reducedMotion} onNavigate={scrollToSection} />
            <PortalAccessSection
              onAuthenticated={handleAuthenticated}
              reducedMotion={reducedMotion}
            />
            <ChatBoardHighlightSection onNavigate={scrollToSection} />
            <MissionSection reducedMotion={reducedMotion} />
            <CampusGallerySection reducedMotion={reducedMotion} />
            <VideoShowcaseSection reducedMotion={reducedMotion} />
            <LeadershipAndDepartmentsSection
              onSelectBranch={handleDepartmentJump}
              reducedMotion={reducedMotion}
            />
            <AdmissionsSection reducedMotion={reducedMotion} />
            <ContactSection reducedMotion={reducedMotion} />
          </main>

          <Footer onNavigate={scrollToSection} onScrollTop={scrollToTop} />
        </div>
      )}
    </>
  );
}

export default App;
