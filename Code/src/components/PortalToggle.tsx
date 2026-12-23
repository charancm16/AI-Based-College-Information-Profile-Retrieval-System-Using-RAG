import React from 'react';
import { motion } from 'framer-motion';
import type { PortalRole } from '../lib/auth';

interface PortalToggleProps {
  activeRole: PortalRole;
  onChange: (role: PortalRole) => void;
  reducedMotion: boolean;
}

/**
 * Segmented toggle (Student | Faculty) with sliding pill indicator for mobile viewports.
 */
export const PortalToggle: React.FC<PortalToggleProps> = ({
  activeRole,
  onChange,
  reducedMotion,
}) => {
  return (
    <div
      role="tablist"
      aria-label="Select portal login type"
      className="grid grid-cols-2 rounded-2xl border border-slate-200 bg-slate-100/90 p-1 lg:hidden"
    >
      {(['student', 'faculty'] as PortalRole[]).map((role) => {
        const selected = activeRole === role;
        const accentBg = role === 'student' ? '#0F172A' : '#0F766E';

        return (
          <button
            key={role}
            type="button"
            role="tab"
            aria-selected={selected}
            onClick={() => onChange(role)}
            className={`relative min-h-[44px] rounded-xl px-4 py-2 font-tech-mono text-xs font-semibold uppercase tracking-[0.12em] transition-colors ${
              selected ? 'text-white' : 'text-slate-600 hover:text-slate-900'
            }`}
          >
            {selected ? (
              <motion.span
                layoutId={reducedMotion ? undefined : 'portalMobilePill'}
                transition={{ type: 'spring', stiffness: 400, damping: 32 }}
                className="absolute inset-0 rounded-xl shadow-sm"
                style={{ backgroundColor: accentBg }}
              />
            ) : null}
            <span className="relative z-10">{role === 'student' ? 'Student' : 'Faculty'}</span>
          </button>
        );
      })}
    </div>
  );
};
