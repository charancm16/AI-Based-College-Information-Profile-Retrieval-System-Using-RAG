import React, { useEffect, useMemo, useState } from 'react';
import type { BranchCode } from '../types/college';

interface PeriodSlot {
  id: string;
  time: string;
}

interface BreakSlot {
  id: string;
  time: string;
  afterPeriod: string;
}

interface TimetableCell {
  period: string;
  code: string | null;
  subject: string | null;
  faculty: string | null;
  type: 'Theory' | 'Laboratory' | 'Practical / Activity' | 'Project' | 'free' | string;
  span: number;
  needs_review?: boolean;
}

interface SemesterTimetable {
  year: string;
  term: string;
  periods: PeriodSlot[];
  breaks: BreakSlot[];
  days: Record<string, TimetableCell[]>;
}

interface BranchTimetablePayload {
  branch: BranchCode;
  section: string;
  semesters: Record<string, SemesterTimetable>;
}

interface ClassTimetableModuleProps {
  branch: BranchCode;
  defaultSemester: number;
}

const DAYS_ORDER = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'] as const;

function getTodayKolkata(): string {
  try {
    const day = new Intl.DateTimeFormat('en-US', {
      weekday: 'short',
      timeZone: 'Asia/Kolkata',
    }).format(new Date());
    return DAYS_ORDER.includes(day as (typeof DAYS_ORDER)[number]) ? day : 'Fri';
  } catch {
    return 'Fri';
  }
}

function getCellTint(type: string, isTodayRow: boolean): string {
  if (type === 'Theory') return 'bg-blue-50/70';
  if (type === 'Laboratory') return 'bg-sky-50/75';
  if (type === 'Practical / Activity') return 'bg-orange-50/75';
  if (type === 'Project') return 'bg-sky-50/70';
  return isTodayRow ? 'bg-sky-50/35' : 'bg-zinc-50/50';
}

export const ClassTimetableModule: React.FC<ClassTimetableModuleProps> = ({
  branch,
  defaultSemester,
}) => {
  const [data, setData] = useState<BranchTimetablePayload | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [selectedSem, setSelectedSem] = useState<string>(String(defaultSemester));

  const today = useMemo(() => getTodayKolkata(), []);

  useEffect(() => {
    setSelectedSem(String(defaultSemester));
  }, [defaultSemester]);

  useEffect(() => {
    let cancelled = false;
    setLoading(true);
    setError(null);

    const load = async () => {
      try {
        const mod =
          branch === 'ECE'
            ? await import('../data/timetable_ece.json')
            : await import('../data/timetable_cse.json');
        const payload = (mod.default ?? mod) as BranchTimetablePayload;
        if (!cancelled) {
          setData(payload);
          setLoading(false);
        }
      } catch {
        if (!cancelled) {
          setError('Unable to load class timetable data.');
          setLoading(false);
        }
      }
    };

    void load();
    return () => {
      cancelled = true;
    };
  }, [branch]);

  const semesterKeys = useMemo(() => {
    if (!data) return [];
    return Object.keys(data.semesters).sort((a, b) => Number(a) - Number(b));
  }, [data]);

  const activeSem: SemesterTimetable | null = useMemo(() => {
    if (!data) return null;
    return data.semesters[selectedSem] ?? data.semesters[semesterKeys[0]] ?? null;
  }, [data, selectedSem, semesterKeys]);

  if (loading) {
    return (
      <section className="cc-card p-5">
        <p className="text-xs text-[var(--cc-text-muted)]">Loading class timetable...</p>
      </section>
    );
  }

  if (error || !data || !activeSem) {
    return (
      <section className="cc-card p-5" role="alert">
        <p className="text-xs font-semibold text-sky-600">
          {error ?? 'No class timetable available.'}
        </p>
      </section>
    );
  }

  return (
    <section className="cc-card tt-timetable-root p-5" aria-labelledby="cc-timetable-heading">
      {/* Top Bar */}
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[var(--cc-border)] pb-4">
        <div>
          <p className="text-[11px] font-medium uppercase tracking-[0.06em] text-[var(--cc-text-muted)]">
            {data.branch} · Section {data.section} · {activeSem.year} · {activeSem.term}
          </p>
          <h2 id="cc-timetable-heading" className="mt-0.5 text-base font-bold text-[var(--cc-text)]">
            Class Working Timetable
          </h2>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          {/* Semester Switcher */}
          <div
            role="tablist"
            aria-label="Select semester"
            className="flex flex-wrap gap-1 rounded-xl border border-[var(--cc-border)] bg-[var(--cc-surface-2)] p-1"
          >
            {semesterKeys.map((semKey) => {
              const active = semKey === selectedSem;
              return (
                <button
                  key={semKey}
                  type="button"
                  role="tab"
                  aria-selected={active}
                  onClick={() => setSelectedSem(semKey)}
                  className={`cc-mono rounded-lg px-2.5 py-1 text-xs font-semibold transition-colors ${
                    active
                      ? 'bg-sky-600 text-white'
                      : 'text-[var(--cc-text-secondary)] hover:text-[var(--cc-text)]'
                  }`}
                >
                  Sem {semKey}
                </button>
              );
            })}
          </div>

          <span className="cc-mono rounded-full border border-sky-200 bg-sky-50 px-3 py-1 text-xs font-semibold text-sky-700">
            Today: {today}
          </span>
        </div>
      </div>

      {/* Bordered Weekly HTML Table */}
      <div className="cc-scrollbar mt-4 overflow-x-auto rounded-xl border-2 border-black">
        <table className="w-full min-w-[960px] border-collapse text-left text-xs">
          <caption className="sr-only">
            {data.branch} Section {data.section} Semester {selectedSem} Class Working Timetable
          </caption>
          <thead>
            <tr className="border-b-2 border-black bg-zinc-100 text-[11px] font-semibold text-black">
              <th scope="col" className="w-16 border-r border-black px-3 py-2.5">
                Day
              </th>
              <th scope="col" className="border-r border-black px-3 py-2.5">
                <div>P1</div>
                <div className="cc-mono text-[10px] font-normal text-zinc-700">9:00–9:55</div>
              </th>
              <th scope="col" className="border-r border-black px-3 py-2.5">
                <div>P2</div>
                <div className="cc-mono text-[10px] font-normal text-zinc-700">9:55–10:50</div>
              </th>
              <th
                scope="col"
                className="w-10 border-r border-black bg-zinc-200/70 px-1 py-2.5 text-center text-[10px] font-semibold text-black"
              >
                <div>TEA</div>
                <div className="cc-mono text-[9px] font-normal">10:50</div>
              </th>
              <th scope="col" className="border-r border-black px-3 py-2.5">
                <div>P3</div>
                <div className="cc-mono text-[10px] font-normal text-zinc-700">11:05–12:00</div>
              </th>
              <th scope="col" className="border-r border-black px-3 py-2.5">
                <div>P4</div>
                <div className="cc-mono text-[10px] font-normal text-zinc-700">12:00–12:55</div>
              </th>
              <th
                scope="col"
                className="w-11 border-r border-black bg-zinc-200/70 px-1 py-2.5 text-center text-[10px] font-semibold text-black"
              >
                <div>LUNCH</div>
                <div className="cc-mono text-[9px] font-normal">12:55</div>
              </th>
              <th scope="col" className="border-r border-black px-3 py-2.5">
                <div>P5</div>
                <div className="cc-mono text-[10px] font-normal text-zinc-700">1:40–2:35</div>
              </th>
              <th scope="col" className="border-r border-black px-3 py-2.5">
                <div>P6</div>
                <div className="cc-mono text-[10px] font-normal text-zinc-700">2:35–3:30</div>
              </th>
              <th scope="col" className="px-3 py-2.5">
                <div>P7</div>
                <div className="cc-mono text-[10px] font-normal text-zinc-700">3:30–4:25</div>
              </th>
            </tr>
          </thead>
          <tbody className="divide-y divide-black">
            {DAYS_ORDER.map((day) => {
              const entries = activeSem.days[day] ?? [];
              const isToday = day === today;

              const morning = entries.filter((e) => e.period === 'P1' || e.period === 'P2');
              const midday = entries.filter((e) => e.period === 'P3' || e.period === 'P4');
              const afternoon = entries.filter(
                (e) => e.period === 'P5' || e.period === 'P6' || e.period === 'P7'
              );

              const renderCell = (cell: TimetableCell, isLastInRow = false) => {
                const isFree = cell.type === 'free' || !cell.code;
                const tint = getCellTint(cell.type, isToday);
                return (
                  <td
                    key={`${day}-${cell.period}`}
                    colSpan={cell.span}
                    className={`${isLastInRow ? '' : 'border-r border-black'} ${tint} px-3 py-2.5 align-top`}
                  >
                    {isFree ? (
                      <span className="text-[11px] font-medium text-zinc-400">Free</span>
                    ) : (
                      <div className="space-y-0.5">
                        <div className="flex flex-wrap items-center gap-1.5">
                          <span className="cc-mono text-[11px] font-bold text-zinc-900">
                            {cell.code}
                          </span>
                          {cell.span > 1 ? (
                            <span className="cc-mono rounded border border-zinc-300 bg-white/80 px-1 py-0.2 text-[9px] font-bold text-zinc-700">
                              2P
                            </span>
                          ) : null}
                          {cell.needs_review ? (
                            <span className="rounded border border-sky-300 bg-sky-100 px-1 text-[9px] font-semibold text-sky-900">
                              Review
                            </span>
                          ) : null}
                        </div>
                        <div className="text-xs font-medium leading-snug text-zinc-900">
                          {cell.subject}
                        </div>
                        <div className="text-[11px] text-zinc-600">{cell.faculty}</div>
                      </div>
                    )}
                  </td>
                );
              };

              return (
                <tr key={day} className={isToday ? 'bg-sky-50/40' : 'bg-white'}>
                  <th
                    scope="row"
                    className={`border-r border-black px-3 py-2.5 align-top text-xs font-bold ${
                      isToday ? 'bg-sky-100/70 text-sky-800' : 'bg-zinc-50 text-black'
                    }`}
                  >
                    <div>{day}</div>
                    {isToday ? (
                      <div className="mt-0.5 text-[10px] font-semibold text-sky-700">
                        Today
                      </div>
                    ) : null}
                  </th>

                  {morning.map((cell) => renderCell(cell))}

                  <td className="border-r border-black bg-zinc-100/80 px-1 py-2 text-center align-middle text-[10px] font-semibold text-zinc-600">
                    <span className="[writing-mode:vertical-rl] rotate-180 tracking-wider">
                      TEA
                    </span>
                  </td>

                  {midday.map((cell) => renderCell(cell))}

                  <td className="border-r border-black bg-zinc-100/80 px-1 py-2 text-center align-middle text-[10px] font-semibold text-zinc-600">
                    <span className="[writing-mode:vertical-rl] rotate-180 tracking-wider">
                      LUNCH
                    </span>
                  </td>

                  {afternoon.map((cell, idx) =>
                    renderCell(cell, idx === afternoon.length - 1)
                  )}
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
    </section>
  );
};
