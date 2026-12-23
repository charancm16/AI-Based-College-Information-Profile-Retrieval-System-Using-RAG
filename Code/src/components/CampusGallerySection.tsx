import React, { useEffect, useRef, useState } from 'react';
import gsap from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import { Flip } from 'gsap/Flip';
import { CAMPUS_GALLERY_ITEMS } from '../data/campusGallery';
import type { CampusPhoto } from '../types/college';
import { ArrowLeftIcon, ArrowRightIcon, CloseIcon } from './Icons';

gsap.registerPlugin(ScrollTrigger, Flip);

interface CampusGallerySectionProps {
  reducedMotion: boolean;
}

/**
 * Chapter 3 — Campus Gallery:
 * Clean, bright 2x2 white gallery cards showing each aerial zone clearly without dark overlays
 * or scroll-trapping. Clicking any card opens a clean white-framed lightbox with keyboard navigation.
 */
export const CampusGallerySection: React.FC<CampusGallerySectionProps> = ({ reducedMotion }) => {
  const sectionRef = useRef<HTMLElement | null>(null);
  const [activeIndex, setActiveIndex] = useState<number | null>(null);
  const flipStateRef = useRef<Flip.FlipState | null>(null);
  const lightboxFrameRef = useRef<HTMLDivElement | null>(null);
  const lastTriggerRef = useRef<HTMLButtonElement | null>(null);

  useEffect(() => {
    if (reducedMotion) return;
    const ctx = gsap.context(() => {
      gsap.from('.gallery-card', {
        y: 20,
        opacity: 0,
        duration: 0.55,
        stagger: 0.1,
        ease: 'power2.out',
        scrollTrigger: {
          trigger: '.gallery-grid',
          start: 'top 85%',
          once: true,
        },
      });
    }, sectionRef);
    return () => ctx.revert();
  }, [reducedMotion]);

  useEffect(() => {
    if (activeIndex === null) return;

    if (!reducedMotion && flipStateRef.current && lightboxFrameRef.current) {
      Flip.from(flipStateRef.current, {
        targets: lightboxFrameRef.current,
        duration: 0.42,
        ease: 'power3.inOut',
        absolute: false,
      });
      flipStateRef.current = null;
    }

    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        closeLightbox();
      } else if (e.key === 'ArrowRight') {
        setActiveIndex((prev) =>
          prev === null ? 0 : (prev + 1) % CAMPUS_GALLERY_ITEMS.length
        );
      } else if (e.key === 'ArrowLeft') {
        setActiveIndex((prev) =>
          prev === null
            ? 0
            : (prev - 1 + CAMPUS_GALLERY_ITEMS.length) % CAMPUS_GALLERY_ITEMS.length
        );
      }
    };

    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [activeIndex, reducedMotion]);

  const openLightbox = (index: number, triggerEl: HTMLButtonElement) => {
    lastTriggerRef.current = triggerEl;
    const frame = triggerEl.querySelector<HTMLElement>('[data-flip-id]');
    if (frame && !reducedMotion) {
      flipStateRef.current = Flip.getState(frame);
    }
    setActiveIndex(index);
  };

  const closeLightbox = () => {
    setActiveIndex(null);
    requestAnimationFrame(() => {
      lastTriggerRef.current?.focus();
    });
  };

  const activePhoto: CampusPhoto | null =
    activeIndex !== null ? CAMPUS_GALLERY_ITEMS[activeIndex] : null;

  return (
    <section
      id="campus-gallery"
      ref={sectionRef}
      className="border-b border-sky-200 bg-[#EFF6FF] py-16 lg:py-24"
    >
      <div className="mx-auto max-w-6xl px-4 sm:px-6 lg:px-8">
        <div className="flex flex-col justify-between gap-4 md:flex-row md:items-end">
          <div>
            <p className="font-tech-mono text-xs uppercase tracking-[0.14em] text-slate-500">
              300-Acre Campus Architecture
            </p>
            <h2 className="font-display-chapter mt-2 font-bold text-slate-900">
              Campus Views &amp; Zones
            </h2>
          </div>
          <p className="max-w-md text-sm text-slate-600">
            Explore four panoramic aerial views of Tech Valley, Vijayawada. Click any photograph to
            inspect it fullscreen.
          </p>
        </div>

        <p className="mt-4 font-tech-mono text-[11px] font-semibold text-sky-700 md:hidden">
          ← Swipe left or right to view all 4 photos →
        </p>

        <div className="gallery-grid -mx-4 mt-4 flex snap-x snap-mandatory gap-4 overflow-x-auto px-4 pb-3 md:mx-0 md:mt-10 md:grid md:grid-cols-2 md:gap-6 md:overflow-visible md:px-0 md:pb-0">
          {CAMPUS_GALLERY_ITEMS.map((photo, idx) => (
            <article
              key={photo.id}
              className="gallery-card w-[84vw] shrink-0 snap-center md:w-auto"
            >
              <button
                type="button"
                onClick={(e) => openLightbox(idx, e.currentTarget)}
                aria-label={`Open fullscreen view of ${photo.title}`}
                className="group block w-full overflow-hidden rounded-2xl border border-slate-200 bg-white text-left shadow-sm transition-all duration-200 hover:border-slate-300 hover:shadow-md"
              >
                <div
                  data-flip-id={`campus-photo-${photo.id}`}
                  className="aspect-[16/9] w-full overflow-hidden bg-slate-100"
                >
                  <picture>
                    <source
                      media="(min-width: 1024px)"
                      srcSet={photo.desktopWebp}
                      type="image/webp"
                    />
                    <source
                      media="(min-width: 1024px)"
                      srcSet={photo.desktopJpg}
                      type="image/jpeg"
                    />
                    <source srcSet={photo.mobileWebp} type="image/webp" />
                    <img
                      src={photo.mobileJpg}
                      alt={photo.alt}
                      loading="lazy"
                      className="h-full w-full object-cover transition-transform duration-300 group-hover:scale-[1.03]"
                    />
                  </picture>
                </div>

                <div className="p-5 sm:p-6">
                  <div className="flex items-start justify-between gap-4">
                    <div>
                      <span className="font-tech-mono text-[11px] uppercase tracking-[0.1em] text-slate-500">
                        0{idx + 1} · {photo.zone}
                      </span>
                      <h3 className="mt-1 text-lg font-bold text-slate-900">{photo.title}</h3>
                    </div>
                    <span className="shrink-0 rounded-md border border-slate-200 bg-slate-50 px-2.5 py-1 font-tech-mono text-[11px] text-slate-700 group-hover:border-slate-900 group-hover:bg-sky-600 group-hover:text-white">
                      Inspect
                    </span>
                  </div>
                  <p className="mt-2.5 text-sm leading-relaxed text-slate-600">{photo.caption}</p>
                </div>
              </button>
            </article>
          ))}
        </div>
      </div>

      {/* Clean White Fullscreen Lightbox */}
      {activePhoto !== null && activeIndex !== null ? (
        <div
          role="dialog"
          aria-modal="true"
          aria-label={activePhoto.title}
          className="fixed inset-0 z-[90] flex items-center justify-center bg-sky-600/75 p-4 backdrop-blur-sm sm:p-8"
          onClick={closeLightbox}
        >
          <div
            className="relative w-full max-w-5xl overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-2xl"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between border-b border-slate-200 px-5 py-3.5">
              <div>
                <p className="font-tech-mono text-[11px] uppercase tracking-[0.1em] text-slate-500">
                  {activePhoto.zone} · {activeIndex + 1} / {CAMPUS_GALLERY_ITEMS.length}
                </p>
                <h3 className="text-base font-bold text-slate-900 sm:text-lg">
                  {activePhoto.title}
                </h3>
              </div>

              <button
                type="button"
                onClick={closeLightbox}
                aria-label="Close fullscreen image"
                className="inline-flex h-9 w-9 items-center justify-center rounded-lg border border-slate-200 bg-white text-slate-700 hover:bg-slate-100 hover:text-slate-900"
              >
                <CloseIcon />
              </button>
            </div>

            <div
              ref={lightboxFrameRef}
              data-flip-id={`campus-photo-${activePhoto.id}`}
              className="aspect-[16/9] w-full bg-slate-100"
            >
              <picture>
                <source
                  media="(min-width: 1024px)"
                  srcSet={activePhoto.heroWebp || activePhoto.desktopWebp}
                  type="image/webp"
                />
                <source
                  media="(min-width: 1024px)"
                  srcSet={activePhoto.heroJpg || activePhoto.desktopJpg}
                  type="image/jpeg"
                />
                <source srcSet={activePhoto.mobileWebp} type="image/webp" />
                <img
                  src={activePhoto.mobileJpg}
                  alt={activePhoto.alt}
                  className="h-full w-full object-contain"
                />
              </picture>
            </div>

            <div className="flex flex-col items-start justify-between gap-4 border-t border-slate-200 bg-white px-5 py-4 sm:flex-row sm:items-center">
              <p className="max-w-3xl text-sm text-slate-600">{activePhoto.caption}</p>
              <div className="flex shrink-0 items-center gap-2">
                <button
                  type="button"
                  onClick={() =>
                    setActiveIndex(
                      (activeIndex - 1 + CAMPUS_GALLERY_ITEMS.length) %
                        CAMPUS_GALLERY_ITEMS.length
                    )
                  }
                  aria-label="Previous campus photo"
                  className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-3.5 py-2 text-xs font-semibold text-slate-800 hover:bg-slate-50"
                >
                  <ArrowLeftIcon />
                  <span>Prev</span>
                </button>
                <button
                  type="button"
                  onClick={() =>
                    setActiveIndex((activeIndex + 1) % CAMPUS_GALLERY_ITEMS.length)
                  }
                  aria-label="Next campus photo"
                  className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-3.5 py-2 text-xs font-semibold text-slate-800 hover:bg-slate-50"
                >
                  <span>Next</span>
                  <ArrowRightIcon />
                </button>
              </div>
            </div>
          </div>
        </div>
      ) : null}
    </section>
  );
};
