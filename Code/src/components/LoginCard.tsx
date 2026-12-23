import React, { useEffect, useRef, useState } from 'react';
import gsap from 'gsap';

interface LoginCardProps {
  accentHex: string;
  badgeText: string;
  title: string;
  subtitle: string;
  errorShakeTick: number;
  successSweep: boolean;
  reducedMotion: boolean;
  children: React.ReactNode;
}

/**
 * Modern elevated white form stage for Portal Access:
 * - Soft cursor-following radial sheen on desktop fine pointers
 * - Short horizontal shake on failed login attempt
 * - Brief light sweep across the stage upon authentication success
 */
export const LoginCard: React.FC<LoginCardProps> = ({
  accentHex,
  badgeText,
  title,
  subtitle,
  errorShakeTick,
  successSweep,
  reducedMotion,
  children,
}) => {
  const cardRef = useRef<HTMLDivElement | null>(null);
  const sweepRef = useRef<HTMLDivElement | null>(null);
  const [glowPos, setGlowPos] = useState({ x: 50, y: 50, active: false });
  const [canHoverGlow, setCanHoverGlow] = useState(false);

  useEffect(() => {
    if (reducedMotion || typeof window === 'undefined') {
      setCanHoverGlow(false);
      return;
    }
    const mq = window.matchMedia('(pointer: fine) and (hover: hover)');
    const sync = () => setCanHoverGlow(mq.matches);
    sync();
    mq.addEventListener('change', sync);
    return () => mq.removeEventListener('change', sync);
  }, [reducedMotion]);

  useEffect(() => {
    if (errorShakeTick === 0 || reducedMotion || !cardRef.current) return;
    gsap.fromTo(
      cardRef.current,
      { x: 0 },
      {
        keyframes: [
          { x: -8, duration: 0.05 },
          { x: 8, duration: 0.05 },
          { x: -6, duration: 0.05 },
          { x: 6, duration: 0.05 },
          { x: -3, duration: 0.04 },
          { x: 3, duration: 0.04 },
          { x: 0, duration: 0.04 },
        ],
        ease: 'power2.out',
      }
    );
  }, [errorShakeTick, reducedMotion]);

  useEffect(() => {
    if (!successSweep || reducedMotion || !sweepRef.current) return;
    gsap.fromTo(
      sweepRef.current,
      { xPercent: -120, opacity: 0.9 },
      { xPercent: 140, opacity: 0, duration: 0.55, ease: 'power2.inOut' }
    );
  }, [successSweep, reducedMotion]);

  const handleMouseMove = (e: React.MouseEvent<HTMLDivElement>) => {
    if (!canHoverGlow || !cardRef.current) return;
    const rect = cardRef.current.getBoundingClientRect();
    const px = ((e.clientX - rect.left) / rect.width) * 100;
    const py = ((e.clientY - rect.top) / rect.height) * 100;
    setGlowPos({ x: px, y: py, active: true });
  };

  const handleMouseLeave = () => {
    setGlowPos((prev) => ({ ...prev, active: false }));
  };

  return (
    <div
      ref={cardRef}
      onMouseMove={handleMouseMove}
      onMouseLeave={handleMouseLeave}
      className="relative overflow-hidden bg-white p-6 sm:p-9 lg:p-11"
    >
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 transition-opacity duration-300"
        style={{
          opacity: glowPos.active ? 1 : 0,
          background: `radial-gradient(380px circle at ${glowPos.x}% ${glowPos.y}%, ${accentHex}0A, transparent 70%)`,
        }}
      />

      <div
        ref={sweepRef}
        aria-hidden="true"
        className="pointer-events-none absolute inset-y-0 left-0 w-1/2 -skew-x-12 opacity-0"
        style={{
          background: `linear-gradient(90deg, transparent, ${accentHex}20, transparent)`,
        }}
      />

      <div className="relative z-10">
        <span
          className="inline-flex items-center gap-1.5 rounded-full border px-3 py-1 font-tech-mono text-[11px] font-semibold uppercase tracking-[0.12em]"
          style={{
            borderColor: `${accentHex}30`,
            backgroundColor: `${accentHex}0D`,
            color: accentHex,
          }}
        >
          <span
            className="h-1.5 w-1.5 rounded-full"
            style={{ backgroundColor: accentHex }}
            aria-hidden="true"
          />
          {badgeText}
        </span>

        <h3 className="mt-4 text-2xl font-extrabold tracking-tight text-slate-900">{title}</h3>
        <p className="mt-1 text-sm text-slate-500">{subtitle}</p>

        <div className="mt-7">{children}</div>
      </div>
    </div>
  );
};
