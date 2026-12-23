import React, { useEffect, useState } from 'react';
import { HTET_CREST } from '../data/campusGallery';
import { ArrowRightIcon, CloseIcon, MenuIcon } from './Icons';

interface NavbarProps {
  onNavigate: (targetId: string) => void;
}

const NAV_LINKS = [
  { id: 'portal-access', label: 'Portals' },
  { id: 'mission', label: 'About' },
  { id: 'campus-gallery', label: 'Campus' },
  { id: 'curriculum', label: 'Curriculum' },
  { id: 'leadership', label: 'Leadership' },
  { id: 'admissions', label: 'Admissions' },
  { id: 'contact', label: 'Contact' },
];

export const Navbar: React.FC<NavbarProps> = ({ onNavigate }) => {
  const [scrolled, setScrolled] = useState(false);
  const [mobileOpen, setMobileOpen] = useState(false);

  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 12);
    onScroll();
    window.addEventListener('scroll', onScroll, { passive: true });
    return () => window.removeEventListener('scroll', onScroll);
  }, []);

  const handleLinkClick = (id: string) => {
    setMobileOpen(false);
    onNavigate(id);
  };

  return (
    <header
      className={`sticky top-0 z-50 border-b border-sky-200 bg-white/95 text-slate-900 backdrop-blur-md transition-shadow duration-200 ${
        scrolled ? 'shadow-[0_4px_20px_-8px_rgba(40,45,50,0.08)]' : ''
      }`}
    >
      <nav
        aria-label="Primary navigation"
        className="mx-auto flex max-w-7xl items-center justify-between gap-4 px-4 py-3 sm:px-6 lg:px-8"
      >
        {/* Left: Clean Compact Brand Lockup */}
        <button
          type="button"
          onClick={() => handleLinkClick('hero')}
          className="flex shrink-0 items-center gap-3 text-left"
        >
          <div className="h-11 w-11 shrink-0 overflow-hidden rounded-full border border-sky-200 bg-white shadow-xs ring-2 ring-sky-50">
            <img
              src={HTET_CREST.mobileWebp}
              alt="HTET Crest"
              className="h-full w-full scale-[1.52] object-cover"
            />
          </div>
          <div>
            <span className="block text-sm font-extrabold tracking-tight text-slate-900 sm:text-base">
              HTET
              <span className="hidden font-semibold text-slate-600 xl:inline">
                {' '}
                · High Tech Engineering &amp; Technology
              </span>
            </span>
            <span className="block font-tech-mono text-[11px] text-slate-500">
              Vijayawada · HTET2026
            </span>
          </div>
        </button>

        {/* Center: Modern Pill Navigation Bar */}
        <ul className="hidden items-center gap-1 rounded-full border border-sky-200 bg-[#EFF6FF] p-1 lg:flex">
          {NAV_LINKS.map((link) => (
            <li key={link.id}>
              <button
                type="button"
                onClick={() => handleLinkClick(link.id)}
                className="whitespace-nowrap rounded-full px-3.5 py-1.5 text-xs font-semibold text-slate-900/80 transition-all hover:bg-sky-400 hover:text-slate-900 hover:shadow-2xs"
              >
                {link.label}
              </button>
            </li>
          ))}
        </ul>

        {/* Right: Primary Action, Ai Button & Mobile Menu Button */}
        <div className="flex shrink-0 items-center gap-2.5">
          <button
            type="button"
            onClick={() => handleLinkClick('contact')}
            className="hidden whitespace-nowrap rounded-full bg-sky-600 px-4 py-2 text-xs font-semibold text-white shadow-sm transition-colors hover:bg-sky-400 hover:text-slate-900 sm:inline-flex sm:items-center sm:gap-1.5"
          >
            <span>Apply Now</span>
            <ArrowRightIcon className="h-3.5 w-3.5" />
          </button>

          <button
            type="button"
            onClick={() => handleLinkClick('ai')}
            aria-label="Open HTET AI Assistant"
            title="HTET AI Assistant"
            className="group relative hidden items-center justify-center gap-1.5 whitespace-nowrap rounded-full border border-sky-300/80 bg-gradient-to-br from-white via-[#EFF6FF] to-cyan-50 px-3.5 py-2 text-xs font-bold text-sky-700 shadow-xs transition-all duration-200 ease-out hover:-translate-y-0.5 hover:border-sky-400 hover:text-sky-800 hover:shadow-[0_6px_18px_-4px_rgba(14,165,233,0.45)] active:scale-95 sm:inline-flex"
          >
            <svg
              className="h-3.5 w-3.5 transition-transform duration-300 ease-out group-hover:rotate-12 group-hover:scale-110"
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              strokeWidth={2}
            >
              <path
                strokeLinecap="round"
                strokeLinejoin="round"
                d="M9.813 15.904L9 18.75l-.813-2.846a4.5 4.5 0 00-3.09-3.09L2.25 12l2.846-.813a4.5 4.5 0 003.09-3.09L9 5.25l.813 2.846a4.5 4.5 0 003.09 3.09L15.75 12l-2.846.813a4.5 4.5 0 00-3.09 3.09z"
              />
            </svg>
            <span>AI</span>
            <span
              aria-hidden="true"
              className="absolute -top-0.5 -right-0.5 h-2 w-2 rounded-full bg-cyan-400 ring-2 ring-white"
            />
          </button>

          <button
            type="button"
            aria-label={mobileOpen ? 'Close navigation menu' : 'Open navigation menu'}
            aria-expanded={mobileOpen}
            onClick={() => setMobileOpen((prev) => !prev)}
            className="inline-flex h-10 w-10 items-center justify-center rounded-xl border border-slate-200 bg-white text-slate-900 lg:hidden"
          >
            {mobileOpen ? <CloseIcon /> : <MenuIcon />}
          </button>
        </div>
      </nav>

      {mobileOpen ? (
        <div className="border-t border-sky-200 bg-white px-4 py-4 lg:hidden">
          <ul className="flex flex-col gap-1.5">
            {NAV_LINKS.map((link) => (
              <li key={link.id}>
                <button
                  type="button"
                  onClick={() => handleLinkClick(link.id)}
                  className="w-full rounded-xl px-3.5 py-2.5 text-left text-sm font-medium text-slate-900 hover:bg-sky-100"
                >
                  {link.label}
                </button>
              </li>
            ))}
            <li className="grid grid-cols-2 gap-2 pt-2">
              <button
                type="button"
                onClick={() => handleLinkClick('contact')}
                className="inline-flex w-full items-center justify-center rounded-xl bg-sky-600 px-4 py-2.5 text-center text-sm font-semibold text-white hover:bg-sky-400 hover:text-slate-900"
              >
                Apply Now
              </button>
              <button
                type="button"
                onClick={() => handleLinkClick('ai')}
                aria-label="Open HTET AI Assistant"
                className="inline-flex w-full items-center justify-center gap-1.5 rounded-xl border border-sky-300/80 bg-gradient-to-br from-white to-cyan-50 px-4 py-2.5 text-sm font-bold text-sky-700 shadow-2xs transition-all duration-200 hover:border-sky-400 hover:bg-sky-100 active:scale-95"
              >
                <svg className="h-4 w-4" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2}>
                  <path
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    d="M9.813 15.904L9 18.75l-.813-2.846a4.5 4.5 0 00-3.09-3.09L2.25 12l2.846-.813a4.5 4.5 0 003.09-3.09L9 5.25l.813 2.846a4.5 4.5 0 003.09 3.09L15.75 12l-2.846.813a4.5 4.5 0 00-3.09 3.09z"
                  />
                </svg>
                <span>AI</span>
              </button>
            </li>
          </ul>
        </div>
      ) : null}
    </header>
  );
};
