import React, { useEffect, useRef, useState } from 'react';
import { CAMPUS_VIDEO } from '../data/campusGallery';
import { PauseIcon, PlayIcon } from './Icons';

interface VideoShowcaseSectionProps {
  reducedMotion: boolean;
}

const COLLEGE_HIGHLIGHTS = [
  {
    label: 'Academic Structure',
    title: '8-Semester B.Tech Curriculum',
    detail:
      '72 CSE subjects (7,200 max marks) and 70 ECE subjects (7,000 max marks) evaluated on a balanced 30 internal + 70 external framework.',
  },
  {
    label: 'Faculty Mentorship',
    title: '22 Department Specialists',
    detail:
      '12 CSE and 10 ECE faculty members leading theory lectures, 2-period laboratory blocks, practical workshops, and final-year projects.',
  },
  {
    label: 'Digital Governance',
    title: 'Unified Student & Faculty Portals',
    detail:
      'Transparent semester marksheets, Section A working timetables, 75% attendance eligibility tracking, and AI-assisted academic analytics.',
  },
];

/**
 * Chapter 4 — Campus Video Watermark & College Overview:
 * Plays the aerial campus video as a subtle, muted background watermark
 * behind foreground informational cards about High Tech Engineering & Technology.
 */
export const VideoShowcaseSection: React.FC<VideoShowcaseSectionProps> = ({ reducedMotion }) => {
  const sectionRef = useRef<HTMLElement | null>(null);
  const videoRef = useRef<HTMLVideoElement | null>(null);
  const [isPlaying, setIsPlaying] = useState(false);
  const [userPaused, setUserPaused] = useState(false);

  useEffect(() => {
    const videoEl = videoRef.current;
    const sectionEl = sectionRef.current;
    if (!videoEl || !sectionEl) return;

    const observer = new IntersectionObserver(
      ([entry]) => {
        if (!entry.isIntersecting) {
          videoEl.pause();
          setIsPlaying(false);
        } else if (!reducedMotion && !userPaused) {
          videoEl
            .play()
            .then(() => setIsPlaying(true))
            .catch(() => setIsPlaying(false));
        }
      },
      { threshold: 0.2 }
    );

    observer.observe(sectionEl);
    return () => observer.disconnect();
  }, [reducedMotion, userPaused]);

  const toggleWatermarkVideo = () => {
    const videoEl = videoRef.current;
    if (!videoEl) return;
    if (videoEl.paused) {
      setUserPaused(false);
      videoEl
        .play()
        .then(() => setIsPlaying(true))
        .catch(() => setIsPlaying(false));
    } else {
      setUserPaused(true);
      videoEl.pause();
      setIsPlaying(false);
    }
  };

  return (
    <section
      id="video-showcase"
      ref={sectionRef}
      className="relative flex min-h-[620px] items-center overflow-hidden border-b border-sky-200 bg-white py-20 lg:py-28"
    >
      {/* Background Campus Video with Soft White Shade */}
      <div aria-hidden="true" className="pointer-events-none absolute inset-0 z-0 overflow-hidden">
        <video
          ref={videoRef}
          className="h-full w-full object-cover opacity-100"
          muted
          loop
          playsInline
          preload="metadata"
          poster={CAMPUS_VIDEO.posterJpg}
          onPlay={() => setIsPlaying(true)}
          onPause={() => setIsPlaying(false)}
        >
          <source src={CAMPUS_VIDEO.webm} type="video/webm" />
          <source src={CAMPUS_VIDEO.mp4} type="video/mp4" />
        </video>
        <div className="absolute inset-0 bg-gradient-to-r from-white/85 via-white/55 to-white/15" />
        <div className="absolute inset-0 bg-gradient-to-t from-white/60 via-transparent to-white/30" />
      </div>

      {/* Foreground College Informational Content */}
      <div className="relative z-10 mx-auto w-full max-w-6xl px-4 sm:px-6 lg:px-8">
        <div className="flex flex-col justify-between gap-6 md:flex-row md:items-start">
          <div className="max-w-2xl">
            <h2 className="font-display-chapter font-extrabold tracking-tight text-slate-950">
              High Tech Engineering &amp; Technology
            </h2>
            <p className="mt-3 text-sm leading-relaxed font-medium text-slate-800 sm:text-base">
              Spanning 300 acres in Tech Valley, Vijayawada, HTET delivers a structured 4-year
              B.Tech experience across Computer Science &amp; Engineering (CSE) and Electronics
              &amp; Communication Engineering (ECE) — uniting dedicated laboratories, central
              academic blocks, and faculty mentorship.
            </p>
          </div>

          <div className="shrink-0">
            <button
              type="button"
              onClick={toggleWatermarkVideo}
              aria-label={isPlaying ? 'Pause background campus video' : 'Play background campus video'}
              className="inline-flex items-center gap-2 rounded-full border border-sky-200 bg-white px-4 py-2 text-xs font-bold text-slate-900 shadow-sm transition-colors hover:bg-sky-50 hover:text-sky-700"
            >
              <span
                className={`h-2 w-2 rounded-full ${
                  isPlaying ? 'animate-pulse bg-sky-500' : 'bg-slate-400'
                }`}
              />
              {isPlaying ? <PauseIcon /> : <PlayIcon />}
              <span>{isPlaying ? 'Pause Campus Video' : 'Play Campus Video'}</span>
            </button>
          </div>
        </div>

        <div className="mt-10 grid grid-cols-1 gap-4 md:grid-cols-3">
          {COLLEGE_HIGHLIGHTS.map((item, idx) => (
            <div
              key={item.title}
              className="glass-card group p-5 transition-transform duration-200 hover:-translate-y-0.5"
            >
              <div
                aria-hidden="true"
                className="mb-3.5 h-1 w-10 rounded-full bg-gradient-to-r from-sky-500 to-sky-300 transition-all duration-200 group-hover:w-14"
              />
              <div className="flex items-center justify-between gap-2">
                <span className="font-tech-mono text-[10px] font-bold uppercase tracking-wider text-sky-800">
                  {item.label}
                </span>
                <span className="font-tech-mono rounded-lg border border-white/50 bg-white/40 px-2 py-0.5 text-[11px] font-extrabold text-sky-800">
                  0{idx + 1}
                </span>
              </div>
              <h3 className="mt-2 text-base font-extrabold tracking-tight text-slate-950">
                {item.title}
              </h3>
              <p className="mt-1.5 text-xs leading-relaxed font-medium text-slate-800 sm:text-sm">
                {item.detail}
              </p>
            </div>
          ))}
        </div>
      </div>
    </section>
  );
};
