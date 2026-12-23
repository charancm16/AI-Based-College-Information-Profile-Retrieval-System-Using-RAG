import React, { useEffect, useRef, useState } from 'react';
import gsap from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import collegeRaw from '../data/college.json';
import type { BranchCode, CollegeData } from '../types/college';
import { ArrowRightIcon } from './Icons';

gsap.registerPlugin(ScrollTrigger);

const college = collegeRaw as CollegeData;

interface LeadershipAndDepartmentsSectionProps {
  onSelectBranch: (branch: BranchCode) => void;
  reducedMotion: boolean;
}

/**
 * Chapter 6 — Leadership & Academic Departments:
 * Clean white cards for all 9 officers and the 2 B.Tech engineering departments.
 */
export const LeadershipAndDepartmentsSection: React.FC<LeadershipAndDepartmentsSectionProps> = ({
  onSelectBranch,
  reducedMotion,
}) => {
  const sectionRef = useRef<HTMLElement | null>(null);
  const sliderRef = useRef<HTMLDivElement | null>(null);
  const deptSliderRef = useRef<HTMLDivElement | null>(null);
  const [activeIndex, setActiveIndex] = useState(0);
  const [activeDeptIndex, setActiveDeptIndex] = useState(0);

  useEffect(() => {
    if (reducedMotion) return;

    const ctx = gsap.context(() => {
      gsap.from('.cast-row', {
        y: 16,
        opacity: 0,
        duration: 0.45,
        stagger: 0.05,
        ease: 'power2.out',
        clearProps: 'transform,opacity',
        scrollTrigger: {
          trigger: '.cast-grid',
          start: 'top 86%',
          once: true,
        },
      });
    }, sectionRef);

    return () => ctx.revert();
  }, [reducedMotion]);

  const handleSliderScroll = () => {
    const el = sliderRef.current;
    if (!el) return;
    const cardWidth = el.firstElementChild
      ? (el.firstElementChild as HTMLElement).offsetWidth + 16
      : 280;
    const idx = Math.round(el.scrollLeft / cardWidth);
    setActiveIndex(Math.max(0, Math.min(college.leadership.length - 1, idx)));
  };

  const scrollLeadershipBy = (direction: -1 | 1) => {
    const el = sliderRef.current;
    if (!el) return;
    const cardWidth = el.firstElementChild
      ? (el.firstElementChild as HTMLElement).offsetWidth + 16
      : 280;
    el.scrollBy({
      left: direction * cardWidth,
      behavior: reducedMotion ? 'auto' : 'smooth',
    });
  };

  const handleDeptSliderScroll = () => {
    const el = deptSliderRef.current;
    if (!el) return;
    const cardWidth = el.firstElementChild
      ? (el.firstElementChild as HTMLElement).offsetWidth + 16
      : 300;
    const idx = Math.round(el.scrollLeft / cardWidth);
    setActiveDeptIndex(Math.max(0, Math.min(college.departments.length - 1, idx)));
  };

  const scrollDepartmentsBy = (direction: -1 | 1) => {
    const el = deptSliderRef.current;
    if (!el) return;
    const cardWidth = el.firstElementChild
      ? (el.firstElementChild as HTMLElement).offsetWidth + 16
      : 300;
    el.scrollBy({
      left: direction * cardWidth,
      behavior: reducedMotion ? 'auto' : 'smooth',
    });
  };

  return (
    <section
      id="leadership"
      ref={sectionRef}
      className="border-b border-sky-200 bg-[#E0F2FE]/60 py-16 lg:py-24"
    >
      <div className="mx-auto max-w-6xl px-4 sm:px-6 lg:px-8">
        <div className="flex flex-col justify-between gap-4 md:flex-row md:items-end">
          <div>
            <p className="font-tech-mono text-xs uppercase tracking-[0.14em] text-slate-500">
              Administration &amp; Governance
            </p>
            <h2 className="font-display-chapter mt-2 font-bold text-slate-900">Leadership</h2>
          </div>
          <p className="max-w-md text-sm text-slate-600">
            Executive, academic, examination, and administrative leadership guiding HTET.
          </p>
        </div>

        <div
          ref={sliderRef}
          onScroll={handleSliderScroll}
          className="cast-grid -mx-4 mt-10 flex snap-x snap-mandatory gap-4 overflow-x-auto scroll-smooth px-4 pb-2 [scrollbar-width:none] [-ms-overflow-style:none] [-webkit-overflow-scrolling:touch] [&::-webkit-scrollbar]:hidden sm:mx-0 sm:grid sm:grid-cols-2 sm:overflow-visible sm:px-0 sm:pb-0 lg:grid-cols-3"
        >
          {college.leadership.map((leader, idx) => (
            <article
              key={`${leader.position}-${leader.name}`}
              className="cast-row w-[80vw] max-w-[310px] shrink-0 snap-center rounded-2xl border border-slate-200 bg-white p-6 shadow-sm transition-all duration-300 ease-out hover:border-sky-300 hover:shadow-md active:scale-[0.98] sm:w-auto sm:max-w-none sm:shrink"
            >
              <div className="flex items-center justify-between">
                <span className="font-tech-mono text-xs font-semibold uppercase tracking-[0.08em] text-slate-500">
                  {leader.position}
                </span>
                <span className="font-tech-mono text-xs text-slate-400">
                  {String(idx + 1).padStart(2, '0')}
                </span>
              </div>
              <h3 className="mt-2.5 text-lg font-bold text-slate-900">{leader.name}</h3>
              <p className="mt-1.5 text-xs font-medium text-slate-600">
                {leader.experienceLabel} of experience
              </p>
            </article>
          ))}
        </div>

        <div className="mt-4 flex items-center justify-between sm:hidden">
          <div className="flex items-center gap-1.5" aria-hidden="true">
            {college.leadership.map((leader, idx) => (
              <span
                key={leader.name}
                className={`h-1.5 rounded-full transition-all duration-300 ease-out ${
                  idx === activeIndex ? 'w-5 bg-sky-600' : 'w-1.5 bg-sky-200'
                }`}
              />
            ))}
          </div>
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => scrollLeadershipBy(-1)}
              aria-label="Previous leadership card"
              className="inline-flex h-8 w-8 items-center justify-center rounded-full border border-sky-200 bg-white text-xs font-bold text-sky-700 shadow-2xs transition-transform duration-150 active:scale-95"
            >
              ←
            </button>
            <button
              type="button"
              onClick={() => scrollLeadershipBy(1)}
              aria-label="Next leadership card"
              className="inline-flex h-8 w-8 items-center justify-center rounded-full border border-sky-200 bg-white text-xs font-bold text-sky-700 shadow-2xs transition-transform duration-150 active:scale-95"
            >
              →
            </button>
          </div>
        </div>

        <div id="departments" className="mt-16">
          <div className="flex flex-col justify-between gap-4 md:flex-row md:items-end">
            <div>
              <p className="font-tech-mono text-xs uppercase tracking-[0.14em] text-slate-500">
                Total Departments: {college.departmentsSummary.totalDepartments} · Total B.Tech
                Branches: {college.departmentsSummary.totalBTechBranches}
              </p>
              <h2 className="font-display-chapter mt-2 font-bold text-slate-900">
                Departments &amp; HODs
              </h2>
            </div>
            <p className="max-w-md text-sm text-slate-600">
              Select a department to jump straight to its full 8-semester curriculum above.
            </p>
          </div>

          <div
            ref={deptSliderRef}
            onScroll={handleDeptSliderScroll}
            className="-mx-4 mt-8 flex snap-x snap-mandatory gap-4 overflow-x-auto scroll-smooth px-4 pb-2 [scrollbar-width:none] [-ms-overflow-style:none] [-webkit-overflow-scrolling:touch] [&::-webkit-scrollbar]:hidden lg:mx-0 lg:grid lg:grid-cols-2 lg:gap-6 lg:overflow-visible lg:px-0 lg:pb-0"
          >
            {college.departments.map((dept) => (
              <article
                key={dept.code}
                className="w-[86vw] max-w-[360px] shrink-0 snap-center rounded-2xl border border-slate-200 bg-white p-6 shadow-sm transition-all duration-300 ease-out hover:border-sky-300 hover:shadow-md active:scale-[0.99] sm:p-8 lg:w-auto lg:max-w-none lg:shrink"
              >
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <span className="rounded-md border border-slate-200 bg-slate-50 px-3 py-1 font-tech-mono text-xs font-semibold text-slate-900">
                    {dept.degree} · {dept.code}
                  </span>
                  <span className="font-tech-mono text-xs text-slate-500">{dept.subjectRange}</span>
                </div>

                <h3 className="mt-4 text-xl font-bold text-slate-900 sm:text-2xl">{dept.name}</h3>

                <dl className="mt-5 grid grid-cols-1 gap-4 border-t border-slate-200 pt-5 sm:grid-cols-3">
                  <div>
                    <dt className="font-tech-mono text-[11px] uppercase tracking-[0.08em] text-slate-500">
                      HOD
                    </dt>
                    <dd className="mt-1 text-sm font-semibold text-slate-900">{dept.hod}</dd>
                  </div>
                  <div>
                    <dt className="font-tech-mono text-[11px] uppercase tracking-[0.08em] text-slate-500">
                      Batch Size (2020–24)
                    </dt>
                    <dd className="mt-1 font-tech-mono text-sm text-slate-800">
                      {dept.batchSize} students
                    </dd>
                  </div>
                  <div>
                    <dt className="font-tech-mono text-[11px] uppercase tracking-[0.08em] text-slate-500">
                      Roll Range
                    </dt>
                    <dd className="mt-1 font-tech-mono text-xs text-slate-800">{dept.rollRange}</dd>
                  </div>
                </dl>

                <button
                  type="button"
                  onClick={() => onSelectBranch(dept.code)}
                  className="mt-6 inline-flex items-center gap-2 rounded-lg bg-sky-600 px-5 py-2.5 text-xs font-semibold text-white transition-colors hover:bg-sky-700"
                >
                  <span>View {dept.code} Curriculum</span>
                  <ArrowRightIcon />
                </button>
              </article>
            ))}
          </div>

          <div className="mt-4 flex items-center justify-between lg:hidden">
            <div className="flex items-center gap-1.5" aria-hidden="true">
              {college.departments.map((dept, idx) => (
                <span
                  key={dept.code}
                  className={`h-1.5 rounded-full transition-all duration-300 ease-out ${
                    idx === activeDeptIndex ? 'w-5 bg-sky-600' : 'w-1.5 bg-sky-200'
                  }`}
                />
              ))}
            </div>
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={() => scrollDepartmentsBy(-1)}
                aria-label="Previous department card"
                className="inline-flex h-8 w-8 items-center justify-center rounded-full border border-sky-200 bg-white text-xs font-bold text-sky-700 shadow-2xs transition-transform duration-150 active:scale-95"
              >
                ←
              </button>
              <button
                type="button"
                onClick={() => scrollDepartmentsBy(1)}
                aria-label="Next department card"
                className="inline-flex h-8 w-8 items-center justify-center rounded-full border border-sky-200 bg-white text-xs font-bold text-sky-700 shadow-2xs transition-transform duration-150 active:scale-95"
              >
                →
              </button>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
};
