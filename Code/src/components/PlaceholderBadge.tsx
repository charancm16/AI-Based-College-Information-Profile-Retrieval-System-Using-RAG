import React from 'react';
import { PLACEHOLDER_BADGE_LABEL, SHOW_PLACEHOLDER_BADGES } from '../config/siteConfig';

interface PlaceholderBadgeProps {
  show?: boolean;
  label?: string;
  title?: string;
}

/**
 * Minimal monochrome badge for demo/placeholder values in college.json.
 * Controlled globally by SHOW_PLACEHOLDER_BADGES in src/config/siteConfig.ts.
 */
export const PlaceholderBadge: React.FC<PlaceholderBadgeProps> = ({
  show = true,
  label = PLACEHOLDER_BADGE_LABEL,
  title = 'Demo or placeholder entry from the college information sheet — replace prior to production publishing.',
}) => {
  if (!SHOW_PLACEHOLDER_BADGES || !show) return null;

  return (
    <span
      title={title}
      className="ml-2 inline-flex items-center rounded border border-slate-300 bg-white px-1.5 py-0.5 font-tech-mono text-[10px] font-medium uppercase tracking-[0.08em] text-slate-500 align-middle"
    >
      {label}
    </span>
  );
};
