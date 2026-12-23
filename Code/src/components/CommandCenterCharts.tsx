import React, { useMemo, useState } from 'react';
import { clampPercent } from '../lib/studentDashboardData';

export interface SemesterTrendPoint {
  semester: number;
  percentage: number;
  total: number;
  maxMarks: number;
  result: string;
}

export interface CategoryStatPoint {
  category: string;
  average: number;
  count: number;
}

export const RadialProgressRing: React.FC<{
  percent: number;
  threshold?: number;
  size?: number;
  strokeWidth?: number;
  accentColor: string;
  label: string;
  sublabel: string;
}> = ({
  percent,
  threshold,
  size = 112,
  strokeWidth = 9,
  accentColor,
  label,
  sublabel,
}) => {
  const safe = clampPercent(percent);
  const radius = (size - strokeWidth) / 2;
  const circumference = 2 * Math.PI * radius;
  const offset = circumference - (safe / 100) * circumference;

  // Optional threshold marker angle
  const thresholdAngle = threshold !== undefined ? (threshold / 100) * 360 - 90 : null;
  const markerPos =
    thresholdAngle !== null
      ? {
          x: size / 2 + radius * Math.cos((thresholdAngle * Math.PI) / 180),
          y: size / 2 + radius * Math.sin((thresholdAngle * Math.PI) / 180),
        }
      : null;

  return (
    <div className="flex items-center gap-4">
      <div className="relative shrink-0" style={{ width: size, height: size }}>
        <svg width={size} height={size} className="-rotate-90" aria-hidden="true">
          <circle
            cx={size / 2}
            cy={size / 2}
            r={radius}
            fill="none"
            stroke="var(--cc-border)"
            strokeWidth={strokeWidth}
          />
          <circle
            cx={size / 2}
            cy={size / 2}
            r={radius}
            fill="none"
            stroke={accentColor}
            strokeWidth={strokeWidth}
            strokeLinecap="round"
            strokeDasharray={circumference}
            strokeDashoffset={offset}
            style={{ transition: 'stroke-dashoffset 600ms cubic-bezier(0.22, 1, 0.36, 1)' }}
          />
        </svg>
        {markerPos ? (
          <span
            title={`Threshold: ${threshold}%`}
            className="absolute h-2.5 w-2.5 -translate-x-1/2 -translate-y-1/2 rounded-full border-2 border-[var(--cc-surface)] bg-sky-400"
            style={{ left: markerPos.x, top: markerPos.y }}
          />
        ) : null}
        <div className="absolute inset-0 flex flex-col items-center justify-center text-center">
          <span className="cc-mono text-lg font-bold tracking-tight text-[var(--cc-text)]">
            {safe.toFixed(1)}%
          </span>
        </div>
      </div>
      <div className="min-w-0">
        <p className="text-xs font-semibold text-[var(--cc-text)]">{label}</p>
        <p className="mt-0.5 text-[11px] text-[var(--cc-text-muted)]">{sublabel}</p>
      </div>
    </div>
  );
};

export const SemesterTrendChart: React.FC<{ points: SemesterTrendPoint[] }> = ({ points }) => {
  const [hoveredSem, setHoveredSem] = useState<number | null>(null);

  const width = 520;
  const height = 180;
  const padX = 34;
  const padY = 22;

  const { minY, maxY, coords } = useMemo(() => {
    if (points.length === 0) return { minY: 40, maxY: 100, coords: [] };
    const vals = points.map((p) => p.percentage);
    const lo = Math.max(0, Math.floor(Math.min(...vals) / 10) * 10 - 5);
    const hi = Math.min(100, Math.ceil(Math.max(...vals) / 10) * 10 + 5);
    const spanY = Math.max(10, hi - lo);
    const mapped = points.map((p, i) => {
      const x =
        points.length === 1
          ? width / 2
          : padX + (i / (points.length - 1)) * (width - padX * 2);
      const y = height - padY - ((p.percentage - lo) / spanY) * (height - padY * 2);
      return { ...p, x, y };
    });
    return { minY: lo, maxY: hi, coords: mapped };
  }, [points]);

  if (coords.length === 0) {
    return (
      <div className="flex h-44 items-center justify-center text-xs text-[var(--cc-text-muted)]">
        No semester trend data available.
      </div>
    );
  }

  const linePath = coords.map((c, idx) => `${idx === 0 ? 'M' : 'L'} ${c.x} ${c.y}`).join(' ');
  const areaPath = `${linePath} L ${coords[coords.length - 1].x} ${height - padY} L ${coords[0].x} ${height - padY} Z`;
  const activePoint = coords.find((c) => c.semester === hoveredSem) ?? coords[coords.length - 1];

  return (
    <div>
      <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
        <div>
          <p className="text-[11px] font-medium uppercase tracking-[0.08em] text-[var(--cc-text-muted)]">
            Performance Trajectory
          </p>
          <h3 className="text-sm font-semibold text-[var(--cc-text)]">
            Semester 1–{points.length} Percentage Trend
          </h3>
        </div>
        {activePoint ? (
          <div className="flex items-center gap-2 rounded-lg border border-[var(--cc-border)] bg-[var(--cc-surface-2)] px-2.5 py-1 text-xs">
            <span className="cc-mono font-semibold text-[var(--cc-accent-cyan)]">
              Sem {activePoint.semester}
            </span>
            <span className="cc-mono font-bold text-[var(--cc-text)]">
              {activePoint.percentage.toFixed(2)}%
            </span>
            <span className="text-[11px] text-[var(--cc-text-muted)]">
              ({activePoint.total}/{activePoint.maxMarks})
            </span>
          </div>
        ) : null}
      </div>

      <svg
        viewBox={`0 0 ${width} ${height}`}
        className="w-full overflow-visible"
        role="img"
        aria-label="Semester percentage trend line chart"
      >
        <defs>
          <linearGradient id="ccTrendFill" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor="var(--cc-accent)" stopOpacity="0.28" />
            <stop offset="100%" stopColor="var(--cc-accent)" stopOpacity="0" />
          </linearGradient>
        </defs>

        {/* Horizontal grid lines */}
        {[0, 0.5, 1].map((t) => {
          const y = height - padY - t * (height - padY * 2);
          const val = Math.round(minY + t * (maxY - minY));
          return (
            <g key={t}>
              <line
                x1={padX}
                y1={y}
                x2={width - padX}
                y2={y}
                stroke="var(--cc-border)"
                strokeDasharray="3 3"
              />
              <text
                x={padX - 8}
                y={y + 3}
                textAnchor="end"
                className="cc-mono fill-[var(--cc-text-muted)] text-[9px]"
              >
                {val}%
              </text>
            </g>
          );
        })}

        <path d={areaPath} fill="url(#ccTrendFill)" />
        <path
          d={linePath}
          fill="none"
          stroke="var(--cc-accent)"
          strokeWidth="2.25"
          strokeLinecap="round"
          strokeLinejoin="round"
        />

        {coords.map((pt) => {
          const isActive = pt.semester === activePoint?.semester;
          const isPass = pt.result === 'PASS';
          return (
            <g
              key={pt.semester}
              className="cursor-pointer"
              onMouseEnter={() => setHoveredSem(pt.semester)}
              onFocus={() => setHoveredSem(pt.semester)}
              tabIndex={0}
            >
              <circle
                cx={pt.x}
                cy={pt.y}
                r={isActive ? 5.5 : 3.5}
                fill={isPass ? 'var(--cc-emerald)' : 'var(--cc-crimson)'}
                stroke="var(--cc-surface)"
                strokeWidth="2"
              />
              <text
                x={pt.x}
                y={height - 4}
                textAnchor="middle"
                className={`cc-mono text-[9.5px] ${
                  isActive ? 'fill-[var(--cc-text)] font-bold' : 'fill-[var(--cc-text-muted)]'
                }`}
              >
                S{pt.semester}
              </text>
            </g>
          );
        })}
      </svg>
    </div>
  );
};

export const CategoryBreakdownChart: React.FC<{ stats: CategoryStatPoint[] }> = ({ stats }) => {
  if (stats.length === 0) {
    return (
      <p className="py-8 text-center text-xs text-[var(--cc-text-muted)]">
        No category breakdown available.
      </p>
    );
  }

  return (
    <div>
      <p className="text-[11px] font-medium uppercase tracking-[0.08em] text-[var(--cc-text-muted)]">
        Subject Type Average
      </p>
      <h3 className="text-sm font-semibold text-[var(--cc-text)]">Category Breakdown</h3>

      <div className="mt-4 space-y-3">
        {stats.map((item) => {
          const pct = clampPercent(item.average);
          const color =
            item.category === 'Theory'
              ? 'var(--cc-accent)'
              : item.category === 'Lab'
                ? 'var(--cc-accent-cyan)'
                : 'var(--cc-emerald)';
          return (
            <div key={item.category}>
              <div className="flex items-center justify-between text-xs">
                <span className="font-medium text-[var(--cc-text-secondary)]">
                  {item.category}{' '}
                  <span className="text-[11px] text-[var(--cc-text-muted)]">({item.count})</span>
                </span>
                <span className="cc-mono font-semibold text-[var(--cc-text)]">
                  {item.average.toFixed(1)} / 100
                </span>
              </div>
              <div className="mt-1.5 h-2 w-full overflow-hidden rounded-full bg-[var(--cc-surface-2)]">
                <div
                  className="h-full rounded-full transition-all duration-500"
                  style={{ width: `${pct}%`, backgroundColor: color }}
                />
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
};

export const AttendanceRecoveryWidget: React.FC<{
  attended: number;
  total: number;
}> = ({ attended, total }) => {
  const [simulatedNext, setSimulatedNext] = useState(0);
  const currentPct = total > 0 ? (attended / total) * 100 : 0;
  const isShortage = currentPct < 75;

  // Formula: (attended + x) / (total + x) >= 0.75 => x >= (0.75 * total - attended) / 0.25
  const classesNeeded = isShortage
    ? Math.max(0, Math.ceil((0.75 * total - attended) / 0.25))
    : 0;

  const simAttended = attended + simulatedNext;
  const simTotal = total + simulatedNext;
  const simPct = simTotal > 0 ? (simAttended / simTotal) * 100 : 0;

  return (
    <div className="mt-4 rounded-xl border border-[var(--cc-border)] bg-[var(--cc-surface-2)] p-3.5">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <span className="text-[11px] font-semibold uppercase tracking-[0.06em] text-[var(--cc-text-secondary)]">
          Smart Attendance Recovery
        </span>
        {isShortage ? (
          <span className="cc-mono rounded-full border border-[var(--cc-sky-border)] bg-[var(--cc-sky-soft)] px-2.5 py-0.5 text-[11px] font-semibold text-sky-800">
            Need {classesNeeded} consecutive classes for 75%
          </span>
        ) : (
          <span className="cc-mono rounded-full border border-[var(--cc-sky-border)] bg-[var(--cc-sky-soft)] px-2.5 py-0.5 text-[11px] font-semibold text-sky-700">
            Above 75% threshold
          </span>
        )}
      </div>

      <div className="mt-3">
        <div className="flex items-center justify-between text-[11px] text-[var(--cc-text-muted)]">
          <label htmlFor="cc-att-sim">Simulate attending next consecutive classes:</label>
          <span className="cc-mono font-semibold text-[var(--cc-text)]">
            +{simulatedNext} classes →{' '}
            <span className={simPct >= 75 ? 'text-sky-700' : 'text-sky-700'}>
              {simPct.toFixed(2)}%
            </span>
          </span>
        </div>
        <input
          id="cc-att-sim"
          type="range"
          min={0}
          max={Math.max(100, classesNeeded + 40)}
          value={simulatedNext}
          onChange={(e) => setSimulatedNext(Number(e.target.value))}
          className="mt-2 h-1.5 w-full cursor-pointer accent-sky-500"
        />
      </div>
    </div>
  );
};
