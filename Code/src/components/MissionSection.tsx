import React, { useEffect, useRef, useState } from 'react';
import gsap from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import collegeRaw from '../data/college.json';
import curriculumRaw from '../data/curriculum.json';
import type { CollegeData, CurriculumData } from '../types/college';
import { PlaceholderBadge } from './PlaceholderBadge';

gsap.registerPlugin(ScrollTrigger);

const college = collegeRaw as CollegeData;
const curriculum = curriculumRaw as CurriculumData;

interface MissionSectionProps {
  reducedMotion: boolean;
}

const KEY_STATS = [
  { target: 300, label: 'Acres Campus', sub: college.general.campusType.value },
  { target: 2012, label: 'Established', sub: `Code ${college.general.collegeCode.value}` },
  { target: 2, label: 'Departments', sub: 'CSE & ECE B.Tech' },
  { target: 8, label: 'Semesters', sub: `${curriculum.metadata.durationYears} Years` },
  { target: 85, label: 'Students / Batch', sub: '45 CSE + 40 ECE' },
  { target: 100, label: 'Marks / Subject', sub: '30 Internal + 70 External' },
];

/**
 * Chapter 2 — College Overview & General Information:
 * Clean white cards summarizing institutional metrics and every verified field from college.json.
 */
export const MissionSection: React.FC<MissionSectionProps> = ({ reducedMotion }) => {
  const sectionRef = useRef<HTMLElement | null>(null);
  const factsSliderRef = useRef<HTMLDListElement | null>(null);
  const [activeFactIndex, setActiveFactIndex] = useState(0);

  useEffect(() => {
    if (reducedMotion) return;

    const ctx = gsap.context(() => {
      gsap.utils.toArray<HTMLElement>('.mission-stat-value').forEach((el) => {
        const endValue = Number(el.dataset.target || '0');
        const proxy = { val: 0 };
        gsap.to(proxy, {
          val: endValue,
          duration: 1.0,
          ease: 'power2.out',
          scrollTrigger: {
            trigger: el,
            start: 'top 90%',
            once: true,
          },
          onUpdate: () => {
            el.textContent = String(Math.round(proxy.val));
          },
        });
      });
    }, sectionRef);

    return () => ctx.revert();
  }, [reducedMotion]);

  const generalFacts = [
    { label: 'College Type', field: college.general.collegeType },
    { label: 'Institution Category', field: college.general.institutionCategory },
    {
      label: 'Campus Type & Area',
      value: `${college.general.campusType.value} · ${college.general.campusArea.value}`,
      isPlaceholder: false,
    },
    { label: 'Language of Instruction', field: college.general.languageOfInstruction },
    { label: 'Academic System', field: college.general.academicSystem },
    { label: 'Working Days', field: college.general.workingDays },
    { label: 'College Timing', field: college.general.collegeTiming },
    { label: 'College Info Year', field: college.general.academicYear },
    { label: 'University', field: college.general.university },
    { label: 'Affiliation', field: college.general.affiliation },
    { label: 'Approval', field: college.general.approval },
    { label: 'Accreditation', field: college.general.accreditation },
  ];

  const handleFactsScroll = () => {
    const el = factsSliderRef.current;
    if (!el) return;
    const center = el.scrollLeft + el.clientWidth / 2;
    let closestIdx = 0;
    let minDist = Infinity;
    Array.from(el.children).forEach((child, idx) => {
      const node = child as HTMLElement;
      const nodeCenter = node.offsetLeft + node.offsetWidth / 2;
      const dist = Math.abs(center - nodeCenter);
      if (dist < minDist) {
        minDist = dist;
        closestIdx = idx;
      }
    });
    setActiveFactIndex(closestIdx);
  };

  const scrollFactsBy = (direction: -1 | 1) => {
    const el = factsSliderRef.current;
    if (!el) return;
    const nextIdx = Math.max(0, Math.min(generalFacts.length - 1, activeFactIndex + direction));
    const target = el.children[nextIdx] as HTMLElement | undefined;
    if (!target) return;
    target.scrollIntoView({
      behavior: reducedMotion ? 'auto' : 'smooth',
      inline: 'center',
      block: 'nearest',
    });
  };

  return (
    <section
      id="mission"
      ref={sectionRef}
      className="border-b border-sky-200 bg-[#E0F2FE]/60 py-16 lg:py-20"
    >
      <div className="mx-auto max-w-6xl px-4 sm:px-6 lg:px-8">
        <div className="max-w-3xl">
          <p className="font-tech-mono text-xs uppercase tracking-[0.14em] text-slate-500">
            About the College
          </p>
          <h2 className="font-display-chapter mt-2 font-bold text-slate-900">
            Focused Engineering Education Since 2012
          </h2>
          <p className="mt-3 text-base text-slate-600">
            Located across 300 acres in Tech Valley, Vijayawada, High Tech Engineering and
            Technology delivers English-medium undergraduate engineering programmes in Computer
            Science (45 seats per batch) and Electronics &amp; Communication (40 seats per batch),
            operating Monday to Saturday from 9:00 AM to 4:30 PM.
          </p>
        </div>

        {/* 6 Clean Key Metric Cards */}
        <div className="mt-10 grid grid-cols-2 gap-4 sm:grid-cols-3 lg:grid-cols-6">
          {KEY_STATS.map((stat) => (
            <div
              key={stat.label}
              className="rounded-xl border border-slate-200 bg-white p-5 shadow-sm"
            >
              <div className="text-2xl font-extrabold text-slate-900 sm:text-3xl">
                <span className="mission-stat-value" data-target={stat.target}>
                  {stat.target}
                </span>
              </div>
              <div className="mt-1.5 text-xs font-semibold text-slate-900">{stat.label}</div>
              <div className="mt-0.5 text-xs text-slate-500">{stat.sub}</div>
            </div>
          ))}
        </div>

        {/* Institutional Information Sheet */}
        <div className="mt-10 rounded-2xl border border-slate-200 bg-white p-6 shadow-sm sm:p-8">
          <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-200 pb-4">
            <div>
              <h3 className="text-lg font-bold text-slate-900">College Information Summary</h3>
              <p className="mt-0.5 text-xs text-slate-500">
                Academic Year {college.general.academicYear.value} ·{' '}
                {college.general.collegeName.value} ({college.general.shortName.value})
              </p>
            </div>
            <span className="rounded-md border border-slate-200 bg-slate-50 px-3 py-1 font-tech-mono text-xs text-slate-700">
              Code: {college.general.collegeCode.value}
            </span>
          </div>

          <dl
            ref={factsSliderRef}
            onScroll={handleFactsScroll}
            className="-mx-6 mt-6 flex snap-x snap-mandatory items-center gap-3 overflow-x-auto scroll-smooth px-[16vw] py-2 [scrollbar-width:none] [-ms-overflow-style:none] [-webkit-overflow-scrolling:touch] [&::-webkit-scrollbar]:hidden sm:mx-0 sm:grid sm:grid-cols-2 sm:items-stretch sm:gap-4 sm:overflow-visible sm:px-0 sm:py-0 lg:grid-cols-4"
          >
            {generalFacts.map((item, idx) => {
              const displayValue = 'field' in item && item.field ? item.field.value : item.value;
              const isPlaceholder =
                'field' in item && item.field ? item.field.isPlaceholder : item.isPlaceholder;
              const isCenter = idx === activeFactIndex;

              return (
                <div
                  key={item.label}
                  className={`w-[68vw] max-w-[280px] shrink-0 snap-center rounded-xl border px-4 py-3.5 transition-all duration-300 ease-out sm:w-auto sm:max-w-none sm:shrink sm:scale-100 sm:opacity-100 sm:shadow-none ${
                    isCenter
                      ? 'scale-100 border-sky-300 bg-white opacity-100 shadow-md sm:border-slate-200/80 sm:bg-slate-50/50'
                      : 'scale-[0.86] border-slate-200/70 bg-slate-50/60 opacity-70 sm:border-slate-200/80 sm:bg-slate-50/50'
                  }`}
                >
                  <dt className="font-tech-mono text-[11px] uppercase tracking-[0.08em] text-slate-500">
                    {item.label}
                  </dt>
                  <dd className="mt-1 text-sm font-semibold text-slate-900">
                    {displayValue}
                    <PlaceholderBadge show={Boolean(isPlaceholder)} />
                  </dd>
                </div>
              );
            })}
          </dl>

          <div className="mt-3 flex items-center justify-between sm:hidden">
            <span className="font-tech-mono text-[11px] text-slate-500">
              {String(activeFactIndex + 1).padStart(2, '0')} / {String(generalFacts.length).padStart(2, '0')}
            </span>
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={() => scrollFactsBy(-1)}
                aria-label="Previous college info card"
                className="inline-flex h-8 w-8 items-center justify-center rounded-full border border-sky-200 bg-white text-xs font-bold text-sky-700 shadow-2xs transition-transform duration-150 active:scale-95"
              >
                ←
              </button>
              <button
                type="button"
                onClick={() => scrollFactsBy(1)}
                aria-label="Next college info card"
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
