import React, { useEffect, useRef, useState } from 'react';
import gsap from 'gsap';
import collegeRaw from '../data/college.json';
import { CAMPUS_GALLERY_ITEMS, CAMPUS_VIDEO } from '../data/campusGallery';
import type { CollegeData } from '../types/college';
import { PlaceholderBadge } from './PlaceholderBadge';
import { ArrowRightIcon } from './Icons';

const college = collegeRaw as CollegeData;

interface HeroSectionProps {
  reducedMotion: boolean;
  onNavigate: (targetId: string) => void;
}

/**
 * Chapter 1 — Clean White Editorial Hero:
 * - Left: clear college title, summary, primary actions, and transparent institutional info
 * - Right: crisp framed campus drone tour (desktop) or responsive campus photograph (mobile / reduced-motion)
 */
export const HeroSection: React.FC<HeroSectionProps> = ({ reducedMotion, onNavigate }) => {
  const sectionRef = useRef<HTMLElement | null>(null);
  const [useVideo, setUseVideo] = useState(false);

  const heroPhoto = CAMPUS_GALLERY_ITEMS[0];

  useEffect(() => {
    if (reducedMotion || typeof window === 'undefined') {
      setUseVideo(false);
      return;
    }
    const mq = window.matchMedia('(min-width: 768px)');
    const sync = () => setUseVideo(mq.matches);
    sync();
    mq.addEventListener('change', sync);
    return () => mq.removeEventListener('change', sync);
  }, [reducedMotion]);

  useEffect(() => {
    if (reducedMotion) return;
    const ctx = gsap.context(() => {
      gsap.from('.hero-reveal', {
        y: 16,
        opacity: 0,
        duration: 0.55,
        stagger: 0.08,
        ease: 'power2.out',
      });
    }, sectionRef);
    return () => ctx.revert();
  }, [reducedMotion]);

  return (
    <section
      id="hero"
      ref={sectionRef}
      className="border-b border-sky-200 bg-[#EFF6FF] py-12 sm:py-16 lg:py-20"
    >
      <div className="mx-auto max-w-6xl px-4 sm:px-6 lg:px-8">
        <div className="grid grid-cols-1 items-center gap-10 lg:grid-cols-12 lg:gap-12">
          {/* Left: Clear Editorial Introduction */}
          <div className="lg:col-span-7">
            <h1 className="hero-reveal font-display-hero text-center font-extrabold text-slate-900 lg:text-left">
              {college.general.collegeName.value}
            </h1>

            <p className="hero-reveal font-subhead mx-auto mt-4 max-w-2xl text-center text-slate-600 lg:mx-0 lg:text-left">
              A {college.general.campusArea.value.toLowerCase()} {college.general.campusType.value.toLowerCase()} in{' '}
              {college.contact.city.value}, {college.contact.state.value} — offering focused B.Tech
              engineering education in Computer Science and Electronics &amp; Communication across
              an 8-semester academic structure.
            </p>

            <div className="hero-reveal mt-7 flex flex-wrap items-center justify-center gap-3 lg:justify-start">
              <button
                type="button"
                onClick={() => onNavigate('curriculum')}
                className="inline-flex items-center justify-center gap-2 rounded-full bg-gradient-to-r from-sky-600 to-cyan-600 px-6 py-3 text-sm font-semibold text-white shadow-[0_10px_24px_-8px_rgba(2,132,199,0.55)] transition-all duration-200 ease-out hover:-translate-y-0.5 hover:shadow-[0_14px_28px_-8px_rgba(2,132,199,0.65)] active:scale-95"
              >
                <span>Curriculum Explorer</span>
                <ArrowRightIcon className="h-4 w-4" />
              </button>

              <button
                type="button"
                onClick={() => onNavigate('campus-gallery')}
                className="inline-flex items-center justify-center gap-2 rounded-full border border-sky-200 bg-white px-6 py-3 text-sm font-semibold text-slate-900 shadow-xs transition-all duration-200 ease-out hover:-translate-y-0.5 hover:border-sky-400 hover:bg-sky-50 hover:text-sky-700 active:scale-95"
              >
                View Campus Gallery
              </button>
            </div>

            {/* Clean 2x2 Key Institutional Disclosures */}
            <dl className="hero-reveal mt-9 grid grid-cols-1 gap-3 border-t border-slate-200 pt-6 sm:grid-cols-2">
              <div className="rounded-xl border border-sky-200 bg-white px-4 py-3">
                <dt className="font-tech-mono text-[11px] uppercase tracking-[0.08em] text-slate-500">
                  University
                </dt>
                <dd className="mt-1 text-sm font-medium text-slate-900">
                  {college.general.university.value}
                  <PlaceholderBadge show={college.general.university.isPlaceholder} />
                </dd>
              </div>
              <div className="rounded-xl border border-sky-200 bg-white px-4 py-3">
                <dt className="font-tech-mono text-[11px] uppercase tracking-[0.08em] text-slate-500">
                  Affiliation
                </dt>
                <dd className="mt-1 text-sm font-medium text-slate-900">
                  {college.general.affiliation.value}
                  <PlaceholderBadge show={college.general.affiliation.isPlaceholder} />
                </dd>
              </div>
              <div className="rounded-xl border border-sky-200 bg-white px-4 py-3">
                <dt className="font-tech-mono text-[11px] uppercase tracking-[0.08em] text-slate-500">
                  Approval
                </dt>
                <dd className="mt-1 text-sm font-medium text-slate-900">
                  {college.general.approval.value}
                  <PlaceholderBadge show={college.general.approval.isPlaceholder} />
                </dd>
              </div>
              <div className="rounded-xl border border-sky-200 bg-white px-4 py-3">
                <dt className="font-tech-mono text-[11px] uppercase tracking-[0.08em] text-slate-500">
                  Accreditation
                </dt>
                <dd className="mt-1 text-sm font-medium text-slate-900">
                  {college.general.accreditation.value}
                  <PlaceholderBadge show={college.general.accreditation.isPlaceholder} />
                </dd>
              </div>
            </dl>
          </div>

          {/* Right: Clean Uncluttered Campus Frame */}
          <div className="hero-reveal lg:col-span-5">
            <div className="overflow-hidden rounded-2xl border border-slate-200 bg-white p-2 shadow-sm">
              <div className="overflow-hidden rounded-xl bg-slate-100">
                {useVideo ? (
                  <video
                    className="aspect-[4/3] w-full object-cover"
                    autoPlay
                    muted
                    loop
                    playsInline
                    preload="metadata"
                    poster={CAMPUS_VIDEO.posterJpg}
                    aria-label={CAMPUS_VIDEO.title}
                  >
                    <source src={CAMPUS_VIDEO.webm} type="video/webm" />
                    <source src={CAMPUS_VIDEO.mp4} type="video/mp4" />
                  </video>
                ) : (
                  <picture className="block">
                    <source
                      media="(min-width: 1024px)"
                      srcSet={heroPhoto.heroWebp}
                      type="image/webp"
                    />
                    <source
                      media="(min-width: 1024px)"
                      srcSet={heroPhoto.heroJpg}
                      type="image/jpeg"
                    />
                    <source srcSet={heroPhoto.mobileWebp} type="image/webp" />
                    <img
                      src={heroPhoto.mobileJpg}
                      alt={heroPhoto.alt}
                      className="aspect-[4/3] w-full object-cover"
                    />
                  </picture>
                )}
              </div>
              <div className="flex items-center justify-between px-2 pt-2.5 pb-1 text-xs text-slate-600">
                <span className="font-medium text-slate-900">HTET Tech Valley Campus</span>
                <span className="font-tech-mono text-slate-500">
                  {college.general.campusArea.value} · {college.general.collegeCode.value}
                </span>
              </div>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
};
