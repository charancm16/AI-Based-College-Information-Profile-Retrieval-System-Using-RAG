import React, { useMemo, useState } from 'react';
import {
  clampPercent,
  type AssignmentItem,
  type UpcomingClassItem,
  type WeeklyActivityData,
} from '../lib/studentDashboardData';

export const STATUS_PILL_CLASSES: Record<string, string> = {
  PASS: 'border-sky-200 bg-sky-50 text-sky-700',
  ELIGIBLE: 'border-sky-200 bg-sky-50 text-sky-700',
  Completed: 'border-sky-200 bg-sky-50 text-sky-700',
  Pending: 'border-sky-200 bg-sky-50 text-sky-700',
  'In Progress': 'border-blue-200 bg-blue-50 text-blue-700',
  Live: 'border-sky-200 bg-sky-50 text-sky-700',
  FAIL: 'border-sky-200 bg-sky-50 text-sky-700',
  'NOT ELIGIBLE': 'border-sky-200 bg-sky-50 text-sky-700',
};

export const CircularRing: React.FC<{
  percent: number;
  size?: number;
  strokeWidth?: number;
  accentColor?: string;
  trackColor?: string;
  centerLabel?: string;
  subLabel?: string;
}> = ({
  percent,
  size = 96,
  strokeWidth = 8,
  accentColor = '#0F766E',
  trackColor = '#E2E8F0',
  centerLabel,
  subLabel,
}) => {
  const safe = clampPercent(percent);
  const radius = (size - strokeWidth) / 2;
  const circumference = 2 * Math.PI * radius;
  const offset = circumference - (safe / 100) * circumference;

  return (
    <div
      className="relative inline-flex items-center justify-center"
      style={{ width: size, height: size }}
    >
      <svg width={size} height={size} className="-rotate-90" aria-hidden="true">
        <circle
          cx={size / 2}
          cy={size / 2}
          r={radius}
          fill="none"
          stroke={trackColor}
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
          className="transition-all duration-500 ease-out"
        />
      </svg>
      {centerLabel ? (
        <div className="absolute inset-0 flex flex-col items-center justify-center text-center">
          <span className="text-lg font-extrabold tracking-tight text-slate-900">
            {centerLabel}
          </span>
          {subLabel ? (
            <span className="text-[10px] font-semibold uppercase tracking-[0.08em] text-slate-500">
              {subLabel}
            </span>
          ) : null}
        </div>
      ) : null}
    </div>
  );
};

export const ActivityCard: React.FC<{ activity: WeeklyActivityData }> = ({ activity }) => {
  const maxHours = useMemo(() => {
    const m = Math.max(...activity.days.map((d) => d.hours), 1);
    return m;
  }, [activity.days]);

  const completionPct =
    activity.targetHours > 0
      ? clampPercent((activity.completedHours / activity.targetHours) * 100)
      : 0;

  return (
    <section
      aria-labelledby="activity-card-heading"
      className="rounded-2xl border border-slate-200/80 bg-white p-5 shadow-[0_2px_12px_-4px_rgba(15,23,42,0.05)]"
    >
      <div className="flex items-center justify-between gap-3">
        <div>
          <p className="text-[11px] font-semibold uppercase tracking-[0.12em] text-slate-400">
            Weekly Activity
          </p>
          <h2 id="activity-card-heading" className="mt-0.5 text-base font-bold text-slate-900">
            Study Hours
          </h2>
        </div>
        <div className="flex items-center gap-2.5">
          <CircularRing
            percent={completionPct}
            size={48}
            strokeWidth={5}
            accentColor="#0F766E"
            centerLabel={`${Math.round(completionPct)}%`}
          />
          <div className="text-right">
            <p className="text-sm font-bold text-slate-900">{activity.completedHours}h</p>
            <p className="text-[11px] text-slate-500">of {activity.targetHours}h</p>
          </div>
        </div>
      </div>

      {activity.days.length === 0 ? (
        <p className="mt-6 rounded-xl bg-slate-50 py-6 text-center text-xs text-slate-500">
          No weekly activity logged yet.
        </p>
      ) : (
        <div className="mt-5 grid grid-cols-5 items-end gap-2.5 pt-2" role="img" aria-label="Weekly study hours Mon to Fri">
          {activity.days.map((item) => {
            const heightPct = Math.max(14, Math.round((item.hours / maxHours) * 100));
            return (
              <div key={item.day} className="group flex flex-col items-center gap-1.5">
                <span className="text-[11px] font-semibold text-slate-500 opacity-80 transition-opacity group-hover:text-sky-700 group-hover:opacity-100">
                  {item.hours}h
                </span>
                <div className="flex h-24 w-full items-end justify-center rounded-lg bg-slate-100/80 p-1">
                  <div
                    className="w-full rounded-md bg-sky-600/85 transition-all duration-300 group-hover:bg-sky-700"
                    style={{ height: `${heightPct}%` }}
                  />
                </div>
                <span className="text-[11px] font-medium text-slate-500">{item.day}</span>
              </div>
            );
          })}
        </div>
      )}
    </section>
  );
};

export const DailyProgressCard: React.FC<{ percent: number }> = ({ percent }) => {
  const safe = clampPercent(percent);
  return (
    <section
      aria-labelledby="daily-progress-heading"
      className="flex flex-col items-center rounded-2xl border border-slate-200/80 bg-white p-5 text-center shadow-[0_2px_12px_-4px_rgba(15,23,42,0.05)]"
    >
      <div className="flex w-full items-center justify-between">
        <span className="text-[11px] font-semibold uppercase tracking-[0.12em] text-slate-400">
          Goal Tracker
        </span>
        <span className="rounded-full border border-sky-200 bg-sky-50 px-2.5 py-0.5 text-[11px] font-semibold text-sky-700">
          On Track
        </span>
      </div>
      <div className="my-4">
        <CircularRing
          percent={safe}
          size={128}
          strokeWidth={10}
          accentColor="#0F766E"
          centerLabel={`${Math.round(safe)}%`}
          subLabel="Daily Progress"
        />
      </div>
      <h2 id="daily-progress-heading" className="text-sm font-bold text-slate-900">
        Daily Progress
      </h2>
      <p className="mt-1 text-xs text-slate-500">
        Consistent attendance &amp; coursework completion
      </p>
    </section>
  );
};

const WEEK_LABELS = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'];

export const MiniCalendarCard: React.FC<{ upcomingClasses: UpcomingClassItem[] }> = ({
  upcomingClasses,
}) => {
  const [monthOffset, setMonthOffset] = useState(0);
  const [selectedDayIndex, setSelectedDayIndex] = useState(2);

  const viewDate = useMemo(() => {
    const base = new Date(2026, 11, 16); // Dec 2026
    return new Date(base.getFullYear(), base.getMonth() + monthOffset, 16);
  }, [monthOffset]);

  const monthTitle = viewDate.toLocaleDateString('en-US', { month: 'long', year: 'numeric' });
  const weekDates = useMemo(() => {
    const start = 14 + monthOffset * 7;
    return WEEK_LABELS.map((label, idx) => ({
      label,
      dayNum: ((start + idx - 1) % 28) + 1,
    }));
  }, [monthOffset]);

  return (
    <section
      aria-labelledby="calendar-card-heading"
      className="rounded-2xl border border-slate-200/80 bg-white p-5 shadow-[0_2px_12px_-4px_rgba(15,23,42,0.05)]"
    >
      <div className="flex items-center justify-between gap-2">
        <h2 id="calendar-card-heading" className="text-sm font-bold text-slate-900">
          {monthTitle}
        </h2>
        <div className="flex items-center gap-1">
          <button
            type="button"
            onClick={() => setMonthOffset((m) => m - 1)}
            aria-label="Previous week"
            className="inline-flex h-7 w-7 items-center justify-center rounded-lg border border-slate-200 text-slate-600 transition-colors hover:bg-slate-50 hover:text-slate-900 focus:outline-none focus:ring-2 focus:ring-sky-600"
          >
            ‹
          </button>
          <button
            type="button"
            onClick={() => setMonthOffset((m) => m + 1)}
            aria-label="Next week"
            className="inline-flex h-7 w-7 items-center justify-center rounded-lg border border-slate-200 text-slate-600 transition-colors hover:bg-slate-50 hover:text-slate-900 focus:outline-none focus:ring-2 focus:ring-sky-600"
          >
            ›
          </button>
        </div>
      </div>

      <div className="mt-4 grid grid-cols-7 gap-1 text-center">
        {weekDates.map((d, idx) => {
          const isSelected = idx === selectedDayIndex;
          return (
            <button
              key={d.label}
              type="button"
              onClick={() => setSelectedDayIndex(idx)}
              className={`flex flex-col items-center rounded-xl py-2 text-xs transition-colors focus:outline-none focus:ring-2 focus:ring-sky-600 ${
                isSelected
                  ? 'bg-sky-700 font-bold text-white shadow-xs'
                  : 'text-slate-600 hover:bg-slate-100'
              }`}
            >
              <span className={`text-[10px] ${isSelected ? 'text-sky-100' : 'text-slate-400'}`}>
                {d.label}
              </span>
              <span className="mt-1 font-semibold">{d.dayNum}</span>
            </button>
          );
        })}
      </div>

      <div className="mt-5 border-t border-slate-100 pt-4">
        <p className="text-[11px] font-semibold uppercase tracking-[0.12em] text-slate-400">
          Upcoming Classes
        </p>
        {upcomingClasses.length === 0 ? (
          <p className="mt-3 rounded-xl bg-slate-50 py-4 text-center text-xs text-slate-500">
            No upcoming classes scheduled.
          </p>
        ) : (
          <ul className="mt-3 space-y-2.5">
            {upcomingClasses.map((cls) => (
              <li
                key={cls.id}
                className="flex items-center justify-between gap-2 rounded-xl border border-slate-100 bg-slate-50/70 px-3 py-2.5"
              >
                <div className="min-w-0">
                  <p className="truncate text-xs font-semibold text-slate-900">{cls.title}</p>
                  <p className="mt-0.5 text-[11px] text-slate-500">{cls.time}</p>
                </div>
                <span
                  className={`shrink-0 rounded-full border px-2.5 py-0.5 text-[10px] font-semibold ${
                    cls.mode === 'Online'
                      ? 'border-blue-200 bg-blue-50 text-blue-700'
                      : 'border-sky-200 bg-sky-50 text-sky-700'
                  }`}
                >
                  {cls.mode}
                </span>
              </li>
            ))}
          </ul>
        )}
      </div>
    </section>
  );
};

export const AssignmentListCard: React.FC<{ assignments: AssignmentItem[] }> = ({
  assignments,
}) => {
  const [expandedId, setExpandedId] = useState<string | null>(null);

  return (
    <section
      aria-labelledby="assignments-heading"
      className="rounded-2xl border border-slate-200/80 bg-white p-5 shadow-[0_2px_12px_-4px_rgba(15,23,42,0.05)]"
    >
      <div className="flex items-center justify-between">
        <div>
          <p className="text-[11px] font-semibold uppercase tracking-[0.12em] text-slate-400">
            Deadlines
          </p>
          <h2 id="assignments-heading" className="mt-0.5 text-base font-bold text-slate-900">
            Assignments
          </h2>
        </div>
        <span className="rounded-full bg-slate-100 px-2.5 py-0.5 text-xs font-semibold text-slate-600">
          {assignments.length}
        </span>
      </div>

      {assignments.length === 0 ? (
        <p className="mt-4 rounded-xl bg-slate-50 py-6 text-center text-xs text-slate-500">
          All caught up! No pending assignments.
        </p>
      ) : (
        <ul className="mt-4 space-y-2.5">
          {assignments.map((item) => {
            const isOpen = expandedId === item.id;
            return (
              <li
                key={item.id}
                className="rounded-xl border border-slate-100 bg-slate-50/60 transition-colors hover:bg-slate-50"
              >
                <button
                  type="button"
                  onClick={() => setExpandedId(isOpen ? null : item.id)}
                  aria-expanded={isOpen}
                  className="flex w-full items-center justify-between gap-3 px-3.5 py-3 text-left focus:outline-none focus:ring-2 focus:ring-sky-600 rounded-xl"
                >
                  <div className="flex min-w-0 items-center gap-3">
                    <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-sky-50 text-sky-700">
                      <svg className="h-4 w-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
                        <path strokeLinecap="round" strokeLinejoin="round" d="M9 12h6m-6 4h6m2 5H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z" />
                      </svg>
                    </span>
                    <div className="min-w-0">
                      <p className="truncate text-xs font-semibold text-slate-900">{item.title}</p>
                      <p className="mt-0.5 text-[11px] text-slate-500">
                        {item.dueDate} · {item.dueTime}
                      </p>
                    </div>
                  </div>
                  <span
                    className={`shrink-0 text-slate-400 transition-transform ${isOpen ? 'rotate-90 text-sky-700' : ''}`}
                    aria-hidden="true"
                  >
                    ›
                  </span>
                </button>
                {isOpen ? (
                  <div className="flex items-center justify-between border-t border-slate-200/70 px-3.5 py-2 text-[11px]">
                    <span className="text-slate-500">Submission Status</span>
                    <span
                      className={`rounded-full border px-2 py-0.5 font-semibold ${
                        STATUS_PILL_CLASSES[item.status] ?? 'border-slate-200 bg-white text-slate-700'
                      }`}
                    >
                      {item.status}
                    </span>
                  </div>
                ) : null}
              </li>
            );
          })}
        </ul>
      )}
    </section>
  );
};

export const StudentDashboardSkeleton: React.FC = () => (
  <div className="animate-pulse space-y-6" aria-label="Loading student dashboard">
    <div className="h-44 rounded-2xl border border-slate-200/80 bg-white p-6">
      <div className="h-3 w-40 rounded bg-slate-200" />
      <div className="mt-3 h-7 w-64 rounded bg-slate-200" />
      <div className="mt-6 grid grid-cols-2 gap-3 lg:grid-cols-4">
        {[1, 2, 3, 4].map((k) => (
          <div key={k} className="h-16 rounded-xl bg-slate-100" />
        ))}
      </div>
    </div>
    <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
      {[1, 2, 3].map((k) => (
        <div key={k} className="h-28 rounded-2xl bg-slate-200/70" />
      ))}
    </div>
    <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
      <div className="space-y-6 lg:col-span-8">
        <div className="grid grid-cols-1 gap-6 md:grid-cols-2">
          <div className="h-64 rounded-2xl bg-white" />
          <div className="h-64 rounded-2xl bg-white" />
        </div>
      </div>
      <div className="space-y-6 lg:col-span-4">
        <div className="h-52 rounded-2xl bg-white" />
        <div className="h-56 rounded-2xl bg-white" />
      </div>
    </div>
  </div>
);
