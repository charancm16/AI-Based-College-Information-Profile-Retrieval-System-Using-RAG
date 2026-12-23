import React, { useEffect, useMemo, useRef, useState } from 'react';
import allFacultyRaw from '../data/faculty.json';
import allStudentsRaw from '../data/students.json';
import collegePoliciesRaw from '../data/collegePolicies.json';
import type { FacultyMember, Student } from '../types/college';
import { buildPolicyContextSection, type CollegePoliciesBundle } from '../lib/policySearch';
import { getInitials } from '../lib/studentDashboardData';

type ChartKind = 'semester-load' | 'student-audit' | 'category-mix';

interface AiThoughtStep {
  label: string;
  detail: string;
}

interface ChatMessage {
  id: string;
  role: 'user' | 'assistant';
  content: string;
  timestamp: string;
  thoughtSteps?: AiThoughtStep[];
  thoughtDuration?: string;
  chart?: {
    title: string;
    subtitle: string;
    kind: ChartKind;
  };
}

interface FacultyAiChatBoardProps {
  faculty: FacultyMember;
  deptStudents: Student[];
  totalClassesHeld: number;
  uniqueSemesters: number[];
  onToast: (msg: string) => void;
}

function formatTimeNow(): string {
  return new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
}

export const FacultyAiChatBoard: React.FC<FacultyAiChatBoardProps> = ({
  faculty,
  deptStudents,
  totalClassesHeld,
  uniqueSemesters,
  onToast,
}) => {
  const [messages, setMessages] = useState<ChatMessage[]>([]);
  const [input, setInput] = useState('');
  const [isThinking, setIsThinking] = useState(false);
  const [isListening, setIsListening] = useState(false);
  const [expandedThoughts, setExpandedThoughts] = useState<Record<string, boolean>>({});
  const [activeChartByMsg, setActiveChartByMsg] = useState<Record<string, ChartKind>>({});

  const scrollEndRef = useRef<HTMLDivElement | null>(null);

  const deptStats = useMemo(() => {
    const total = deptStudents.length;
    const passCount = deptStudents.filter((s) => s.finalResult.toUpperCase().includes('PASS')).length;
    const backlogCount = total - passCount;
    const shortageCount = deptStudents.filter((s) => s.overallAttendance < 75).length;
    const eligibleCount = total - shortageCount;
    const avgCgpa =
      total > 0 ? (deptStudents.reduce((acc, s) => acc + s.cgpa, 0) / total).toFixed(2) : '0.00';
    const avgAttendance =
      total > 0
        ? (deptStudents.reduce((acc, s) => acc + s.overallAttendance, 0) / total).toFixed(1)
        : '0.0';

    return {
      total,
      passCount,
      backlogCount,
      shortageCount,
      eligibleCount,
      avgCgpa,
      avgAttendance,
    };
  }, [deptStudents]);

  const semesterHours = useMemo(() => {
    const map: Record<number, number> = { 1: 0, 2: 0, 3: 0, 4: 0, 5: 0, 6: 0, 7: 0, 8: 0 };
    faculty.subjects.forEach((s) => {
      map[s.semester] = (map[s.semester] || 0) + s.classesHeld;
    });
    return Object.entries(map).map(([sem, hours]) => ({
      sem: `S${sem}`,
      hours,
    }));
  }, [faculty.subjects]);

  const categoryDistribution = useMemo(() => {
    const map: Record<string, { count: number; hours: number }> = {};
    faculty.subjects.forEach((s) => {
      if (!map[s.category]) map[s.category] = { count: 0, hours: 0 };
      map[s.category].count += 1;
      map[s.category].hours += s.classesHeld;
    });
    return Object.entries(map).map(([category, info]) => ({
      category,
      count: info.count,
      hours: info.hours,
    }));
  }, [faculty.subjects]);

  useEffect(() => {
    setMessages([]);
    setInput('');
  }, [faculty.facultyId]);

  useEffect(() => {
    scrollEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages, isThinking]);

  const facultyContext = useMemo(() => {
    const subjectLines = faculty.subjects
      .map((s) => `Sem ${s.semester} | ${s.code} | ${s.subjectName} | ${s.category} | ${s.classesHeld} hrs`)
      .join('\n');
    const shortageList = deptStudents
      .filter((s) => s.overallAttendance < 75)
      .sort((a, b) => a.overallAttendance - b.overallAttendance)
      .slice(0, 6)
      .map((s) => `${s.userId} (${s.fullName}: ${s.overallAttendance.toFixed(1)}%, CGPA ${s.cgpa})`)
      .join('; ');

    return (
      `Faculty: ${faculty.fullName} (${faculty.facultyId}), ${faculty.designation}, ${faculty.department}, ` +
      `Qualification: ${faculty.qualification}, Experience: ${faculty.experienceLabel}\n` +
      `Total Subjects: ${faculty.subjects.length}, Total Classes Held: ${totalClassesHeld}, ` +
      `Semesters: ${uniqueSemesters.map((s) => `S${s}`).join(', ')}\n` +
      `Assigned Subjects:\n${subjectLines}\n` +
      `${faculty.department} Students (${deptStats.total} total): PASS=${deptStats.passCount}, BACKLOG=${deptStats.backlogCount}, ` +
      `Eligible(>=75%)=${deptStats.eligibleCount}, Shortage(<75%)=${deptStats.shortageCount}, Avg CGPA=${deptStats.avgCgpa}, Avg Attendance=${deptStats.avgAttendance}%\n` +
      (shortageList ? `Lowest Attendance Students: ${shortageList}` : 'All students meet >=75% attendance.')
    );
  }, [faculty, totalClassesHeld, uniqueSemesters, deptStudents, deptStats]);

  const sendPrompt = async (promptText: string) => {
    const trimmed = promptText.trim();
    if (!trimmed || isThinking) return;

    const userMsg: ChatMessage = {
      id: `u-${Date.now()}`,
      role: 'user',
      content: trimmed,
      timestamp: formatTimeNow(),
    };

    const historyPayload = messages.slice(-6).map((m) => ({
      role: m.role,
      content: m.content,
    }));

    setMessages((prev) => [...prev, userMsg]);
    setInput('');
    setIsThinking(true);

    const startedAt = performance.now();
    try {
      let data: {
        model?: string;
        thoughts?: AiThoughtStep[];
        answer?: string;
        chartKind?: ChartKind | null;
      } | null = null;

      try {
        const res = await fetch('/api/faculty-ai', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            prompt: trimmed,
            facultyId: faculty.facultyId,
            history: historyPayload,
            facultyContext,
          }),
        });

        const contentType = res.headers.get('content-type') || '';
        if (res.ok && contentType.includes('application/json')) {
          data = (await res.json()) as typeof data;
        }
      } catch {
        data = null;
      }

      if (!data) {
        const viteEnv = (import.meta as unknown as { env?: Record<string, string | undefined> }).env;
        const clientKey = viteEnv?.VITE_GEMINI_API_KEY?.trim();
        const clientModel = viteEnv?.VITE_GEMINI_MODEL?.trim() || 'gemini-3.5-flash-lite';
        if (!clientKey) {
          throw new Error('No Gemini endpoint or client key available');
        }

        const allFacLines = (allFacultyRaw as FacultyMember[])
          .map(
            (f) =>
              `${f.facultyId} | ${f.fullName} | ${f.department} | ${f.designation} | Subjects: ${f.subjects
                .map((s) => `${s.code}(S${s.semester})`)
                .join(', ')}`,
          )
          .join('\n');
        const allStudLines = (allStudentsRaw as Student[])
          .map(
            (s) =>
              `${s.userId} | ${s.fullName} | ${s.branch} | CGPA:${s.cgpa} | ${s.overallPercentage}% | ${s.finalResult} | Att:${s.overallAttendance}%`,
          )
          .join('\n');

        const policyContext = buildPolicyContextSection(
          collegePoliciesRaw as CollegePoliciesBundle,
          trimmed,
        );

        const systemInstruction =
          'You are HTET Faculty AI for High Tech Engineering & Technology (HTET). ' +
          'Use ONLY the provided records and official college policy documents—never invent student IDs, marks, subject codes, or rules. ' +
          'Return strict JSON with keys: ' +
          '"thoughts" (array of 3-4 objects with "label" and "detail"), ' +
          '"answer" (concise, well-formatted plain text with bullet points using "• "), and ' +
          '"chartKind" (one of "semester-load", "student-audit", "category-mix", or null).\n\n' +
          `LOGGED-IN FACULTY:\n${facultyContext}\n\nALL 22 FACULTY:\n${allFacLines}\n\nALL 85 STUDENTS:\n${allStudLines}\n\n${policyContext}`;

        const endpoint = `https://generativelanguage.googleapis.com/v1beta/models/${encodeURIComponent(
          clientModel,
        )}:generateContent?key=${encodeURIComponent(clientKey)}`;

        let apiRes: Response | null = null;
        for (let attempt = 0; attempt < 3; attempt++) {
          apiRes = await fetch(endpoint, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({
              system_instruction: { parts: [{ text: systemInstruction }] },
              contents: [
                ...historyPayload.map((m) => ({
                  role: m.role === 'assistant' ? 'model' : 'user',
                  parts: [{ text: m.content }],
                })),
                { role: 'user', parts: [{ text: trimmed }] },
              ],
              generationConfig: {
                temperature: 0.35,
                maxOutputTokens: 2048,
                responseMimeType: 'application/json',
                responseSchema: {
                  type: 'OBJECT',
                  properties: {
                    thoughts: {
                      type: 'ARRAY',
                      items: {
                        type: 'OBJECT',
                        properties: {
                          label: { type: 'STRING' },
                          detail: { type: 'STRING' },
                        },
                        required: ['label', 'detail'],
                      },
                    },
                    answer: { type: 'STRING' },
                    chartKind: { type: 'STRING', nullable: true },
                  },
                  required: ['thoughts', 'answer'],
                },
              },
            }),
          });
          if (apiRes.ok || (apiRes.status !== 503 && apiRes.status !== 429)) {
            break;
          }
          await new Promise((r) => window.setTimeout(r, 600 * (attempt + 1)));
        }

        if (!apiRes || !apiRes.ok) {
          throw new Error(`Gemini HTTP ${apiRes?.status ?? 500}`);
        }

        const apiJson = (await apiRes.json()) as {
          candidates?: Array<{ content?: { parts?: Array<{ text?: string }> } }>;
        };
        const rawText = apiJson.candidates?.[0]?.content?.parts?.[0]?.text ?? '';
        const cleaned = rawText
          .trim()
          .replace(/^```(?:json)?\s*/i, '')
          .replace(/\s*```$/i, '');
        const parsedUnknown = JSON.parse(cleaned) as unknown;
        let parsedThoughts: AiThoughtStep[] = [];
        let parsedAnswer = '';
        let parsedChartKind: ChartKind | null = null;

        if (Array.isArray(parsedUnknown)) {
          const items = parsedUnknown
            .filter((x): x is { label?: string; detail?: string } => Boolean(x && typeof x === 'object'))
            .map((x) => ({
              label: String(x.label ?? 'Policy Point'),
              detail: String(x.detail ?? ''),
            }))
            .filter((x) => x.detail);
          parsedThoughts = items.slice(0, 3);
          parsedAnswer = items.map((x) => `• ${x.label}: ${x.detail}`).join('\n');
        } else if (parsedUnknown && typeof parsedUnknown === 'object') {
          const obj = parsedUnknown as {
            thoughts?: AiThoughtStep[];
            answer?: unknown;
            chartKind?: ChartKind | null;
          };
          parsedThoughts = Array.isArray(obj.thoughts) ? obj.thoughts : [];
          parsedChartKind = obj.chartKind ?? null;
          if (typeof obj.answer === 'string') {
            parsedAnswer = obj.answer;
          } else if (parsedThoughts.length > 0) {
            parsedAnswer = parsedThoughts.map((t) => `• ${t.label}: ${t.detail}`).join('\n');
          }
        }

        data = {
          model: clientModel,
          thoughts: parsedThoughts,
          answer: parsedAnswer || cleaned,
          chartKind: parsedChartKind,
        };
      }

      const elapsed = ((performance.now() - startedAt) / 1000).toFixed(1);
      const aiId = `a-${Date.now()}`;
      const validChart =
        data.chartKind === 'semester-load' ||
        data.chartKind === 'student-audit' ||
        data.chartKind === 'category-mix'
          ? data.chartKind
          : null;

      const aiMsg: ChatMessage = {
        id: aiId,
        role: 'assistant',
        timestamp: formatTimeNow(),
        thoughtDuration: `${elapsed}s`,
        thoughtSteps:
          Array.isArray(data.thoughts) && data.thoughts.length > 0
            ? data.thoughts
            : [
                {
                  label: 'Gemini Context',
                  detail: `Processed ${faculty.facultyId} (${faculty.department}) with ${data.model ?? 'Gemini'}.`,
                },
              ],
        content: data.answer?.trim() || 'No response generated.',
        chart: validChart
          ? {
              title: 'Faculty Chart',
              subtitle: `${faculty.facultyId} · ${faculty.department}`,
              kind: validChart,
            }
          : undefined,
      };

      setMessages((prev) => [...prev, aiMsg]);
      if (validChart) {
        setActiveChartByMsg((prev) => ({ ...prev, [aiId]: validChart }));
      }
      setIsThinking(false);
    } catch (err) {
      const reason = err instanceof Error ? err.message : 'Unable to reach Gemini API';
      const aiId = `a-${Date.now()}`;
      const aiMsg: ChatMessage = {
        id: aiId,
        role: 'assistant',
        timestamp: formatTimeNow(),
        content: `Gemini AI request failed (${reason}). Please verify your .env GEMINI_API_KEY and network connection, then click Regenerate.`,
      };
      setMessages((prev) => [...prev, aiMsg]);
      setIsThinking(false);
    }
  };

  const handleVoiceInput = () => {
    const SpeechRec =
      (window as unknown as { SpeechRecognition?: new () => unknown; webkitSpeechRecognition?: new () => unknown })
        .SpeechRecognition ||
      (window as unknown as { webkitSpeechRecognition?: new () => unknown }).webkitSpeechRecognition;

    if (!SpeechRec) {
      setInput((prev) =>
        prev ? `${prev} Analyze my teaching load across semesters.` : 'Analyze my teaching load across semesters.',
      );
      onToast('Voice prompt inserted');
      return;
    }

    if (isListening) {
      setIsListening(false);
      return;
    }

    try {
      const recognition = new SpeechRec() as {
        lang: string;
        interimResults: boolean;
        onresult: (e: { results: ArrayLike<ArrayLike<{ transcript: string }>> }) => void;
        onerror: () => void;
        onend: () => void;
        start: () => void;
      };
      recognition.lang = 'en-IN';
      recognition.interimResults = false;
      setIsListening(true);
      recognition.onresult = (event) => {
        const transcript = event.results[0]?.[0]?.transcript ?? '';
        if (transcript) {
          setInput((prev) => (prev ? `${prev} ${transcript}` : transcript));
        }
      };
      recognition.onerror = () => setIsListening(false);
      recognition.onend = () => setIsListening(false);
      recognition.start();
    } catch {
      setIsListening(false);
      onToast('Voice input unavailable');
    }
  };

  const handleRegenerate = (msgIndex: number) => {
    const prevUser = [...messages].slice(0, msgIndex).reverse().find((m) => m.role === 'user');
    if (!prevUser) return;
    sendPrompt(prevUser.content);
  };

  const renderFacultyChart = (msgId: string, defaultKind: ChartKind) => {
    const kind = activeChartByMsg[msgId] ?? defaultKind;
    const maxSemHours = Math.max(40, ...semesterHours.map((s) => s.hours));

    return (
      <div className="mt-4 rounded-xl border border-slate-200/70 bg-slate-50 p-4">
        <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-200/70 pb-3">
          <div>
            <p className="text-xs font-bold text-[#0F172A]">
              Faculty Chart ·{' '}
              {kind === 'semester-load'
                ? 'Semester Load'
                : kind === 'student-audit'
                  ? `${faculty.department} Student Audit`
                  : 'Category Mix'}
            </p>
            <p className="font-tech-mono text-[11px] text-[#0F172A]/65">
              {faculty.facultyId} · {faculty.department}
            </p>
          </div>

          <div className="inline-flex rounded-lg border border-slate-200/70 bg-white p-0.5">
            {(
              [
                { id: 'semester-load', label: 'Semesters' },
                { id: 'student-audit', label: 'Students' },
                { id: 'category-mix', label: 'Categories' },
              ] as { id: ChartKind; label: string }[]
            ).map((tab) => (
              <button
                key={tab.id}
                type="button"
                onClick={() => setActiveChartByMsg((prev) => ({ ...prev, [msgId]: tab.id }))}
                className={`rounded-md px-2.5 py-1 text-[11px] font-semibold transition-all ${
                  kind === tab.id
                    ? 'bg-[#0284C7] text-white shadow-2xs'
                    : 'text-[#0F172A]/65 hover:text-[#0F172A]'
                }`}
              >
                {tab.label}
              </button>
            ))}
          </div>
        </div>

        {kind === 'semester-load' && (
          <div className="mt-4 grid grid-cols-8 items-end gap-2.5 pt-2">
            {semesterHours.map((item) => {
              const heightPct = item.hours > 0 ? Math.max(14, Math.round((item.hours / maxSemHours) * 100)) : 0;
              return (
                <div key={item.sem} className="flex flex-col items-center gap-1.5">
                  <span className="font-tech-mono text-[11px] font-semibold text-[#0F172A]">
                    {item.hours > 0 ? item.hours : '—'}
                  </span>
                  <div className="flex h-28 w-full items-end rounded-lg bg-sky-50 p-1">
                    <div
                      className="w-full rounded-md bg-gradient-to-t from-sky-400 to-sky-500 transition-all duration-300"
                      style={{ height: `${heightPct}%` }}
                      title={`${item.sem}: ${item.hours} classes`}
                    />
                  </div>
                  <span className="font-tech-mono text-[11px] font-medium text-[#0F172A]/65">{item.sem}</span>
                </div>
              );
            })}
          </div>
        )}

        {kind === 'student-audit' && (
          <div className="mt-4 grid grid-cols-1 gap-3 sm:grid-cols-2">
            {[
              { label: 'PASS Students', val: deptStats.passCount, total: deptStats.total, barCls: 'bg-[#0284C7]' },
              { label: 'BACKLOG Students', val: deptStats.backlogCount, total: deptStats.total, barCls: 'bg-[#0284C7]' },
              { label: 'Attendance >= 75%', val: deptStats.eligibleCount, total: deptStats.total, barCls: 'bg-[#0284C7]' },
              { label: 'Attendance Shortage', val: deptStats.shortageCount, total: deptStats.total, barCls: 'bg-[#0284C7]' },
            ].map((bar) => {
              const pct = bar.total > 0 ? Math.round((bar.val / bar.total) * 100) : 0;
              return (
                <div key={bar.label} className="rounded-lg border border-slate-200/70 bg-white p-3">
                  <div className="flex items-center justify-between text-xs font-semibold text-[#0F172A]">
                    <span>{bar.label}</span>
                    <span className="font-tech-mono text-[#0F172A]/65">
                      {bar.val} / {bar.total} ({pct}%)
                    </span>
                  </div>
                  <div className="mt-2 h-2 w-full overflow-hidden rounded-full bg-sky-50">
                    <div className={`h-full rounded-full transition-all duration-300 ${bar.barCls}`} style={{ width: `${pct}%` }} />
                  </div>
                </div>
              );
            })}
          </div>
        )}

        {kind === 'category-mix' && (
          <div className="mt-4 space-y-2.5">
            {categoryDistribution.map((cat) => {
              const pct = totalClassesHeld > 0 ? Math.round((cat.hours / totalClassesHeld) * 100) : 0;
              return (
                <div key={cat.category} className="rounded-lg border border-slate-200/70 bg-white p-2.5">
                  <div className="flex items-center justify-between text-xs font-semibold text-[#0F172A]">
                    <span>
                      {cat.category} ({cat.count} {cat.count === 1 ? 'subject' : 'subjects'})
                    </span>
                    <span className="font-tech-mono text-[#0F172A]/65">
                      {cat.hours} hrs ({pct}%)
                    </span>
                  </div>
                  <div className="mt-1.5 h-2 w-full overflow-hidden rounded-full bg-sky-50">
                    <div className="h-full rounded-full bg-[#0284C7] transition-all duration-300" style={{ width: `${pct}%` }} />
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>
    );
  };

  const renderComposer = (centered: boolean) => {
    if (centered) {
      return (
        <div className="w-full rounded-2xl border border-sky-200 bg-white px-4 pt-3.5 pb-2.5 shadow-[0_10px_30px_-10px_rgba(2,132,199,0.16)] transition-shadow focus-within:border-sky-400 focus-within:ring-2 focus-within:ring-sky-100">
          <textarea
            rows={2}
            maxLength={3000}
            value={input}
            onChange={(e) => setInput(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === 'Enter' && !e.shiftKey) {
                e.preventDefault();
                sendPrompt(input);
              }
            }}
            placeholder="Ask HTET AI about students, marks, policies, or schedules..."
            className="max-h-32 min-h-[48px] w-full resize-none bg-transparent text-sm leading-relaxed text-slate-900 placeholder:text-slate-400 focus:outline-none"
          />

          <div className="mt-2 flex items-center justify-between gap-3 pt-1">
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={() => {
                  setMessages([]);
                  setInput('');
                }}
                title="New chat"
                aria-label="New chat"
                className="flex h-8 w-8 items-center justify-center rounded-lg text-slate-600 transition-colors hover:bg-sky-50 hover:text-sky-700"
              >
                <svg className="h-4 w-4" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2}>
                  <path strokeLinecap="round" strokeLinejoin="round" d="M12 4.5v15m7.5-7.5h-15" />
                </svg>
              </button>
              <span className="rounded-lg bg-sky-50 px-2.5 py-1 text-[11px] font-semibold text-[#0284C7]">
                HTET Chat
              </span>
            </div>

            <div className="flex items-center gap-2">
              <span className="hidden font-tech-mono text-[11px] text-slate-400 sm:inline">
                {faculty.facultyId} · {faculty.department}
              </span>
              <button
                type="button"
                onClick={handleVoiceInput}
                title="Voice input"
                aria-label="Voice input"
                className={`flex h-8 w-8 items-center justify-center rounded-lg transition-colors ${
                  isListening
                    ? 'bg-sky-100 text-sky-700'
                    : 'text-slate-600 hover:bg-sky-50 hover:text-sky-700'
                }`}
              >
                <svg className="h-4 w-4" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2}>
                  <path strokeLinecap="round" strokeLinejoin="round" d="M12 1a3 3 0 00-3 3v8a3 3 0 006 0V4a3 3 0 00-3-3z" />
                  <path strokeLinecap="round" strokeLinejoin="round" d="M19 10v2a7 7 0 01-14 0v-2M12 19v4m-4 0h8" />
                </svg>
              </button>
              <button
                type="button"
                onClick={() => sendPrompt(input)}
                disabled={!input.trim() || isThinking}
                aria-label="Send prompt"
                className="flex h-8 w-8 items-center justify-center rounded-lg bg-sky-500 text-white transition-colors hover:bg-sky-600 disabled:bg-slate-200 disabled:text-slate-400"
              >
                <svg className="h-4 w-4" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2.2}>
                  <path strokeLinecap="round" strokeLinejoin="round" d="M22 2L11 13M22 2l-7 20-4-9-9-4 20-7z" />
                </svg>
              </button>
            </div>
          </div>
        </div>
      );
    }

    return (
      <div className="flex w-full items-center gap-2 rounded-full border border-sky-200 bg-white px-3.5 py-1.5 shadow-[0_4px_16px_-4px_rgba(2,132,199,0.14)] transition-shadow focus-within:border-sky-400 focus-within:ring-2 focus-within:ring-sky-100">
        <span className="shrink-0 text-sky-500" aria-hidden="true">
          <svg className="h-4 w-4" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2}>
            <path
              strokeLinecap="round"
              strokeLinejoin="round"
              d="M9.813 15.904L9 18.75l-.813-2.846a4.5 4.5 0 00-3.09-3.09L2.25 12l2.846-.813a4.5 4.5 0 003.09-3.09L9 5.25l.813 2.846a4.5 4.5 0 003.09 3.09L15.75 12l-2.846.813a4.5 4.5 0 00-3.09 3.09z"
            />
          </svg>
        </span>

        <textarea
          rows={1}
          maxLength={3000}
          value={input}
          onChange={(e) => setInput(e.target.value)}
          onKeyDown={(e) => {
            if (e.key === 'Enter' && !e.shiftKey) {
              e.preventDefault();
              sendPrompt(input);
            }
          }}
          placeholder="Ask..."
          className="max-h-24 min-h-[28px] w-full resize-none bg-transparent py-1 text-xs leading-snug text-slate-900 placeholder:text-slate-400 focus:outline-none sm:text-sm"
        />

        <div className="flex shrink-0 items-center gap-1.5">
          <button
            type="button"
            onClick={handleVoiceInput}
            title="Voice input"
            aria-label="Voice input"
            className={`flex h-8 w-8 items-center justify-center rounded-full border transition-colors ${
              isListening
                ? 'border-sky-400 bg-sky-100 text-sky-700'
                : 'border-sky-100 bg-sky-50 text-slate-600 hover:border-sky-300 hover:text-sky-700'
            }`}
          >
            <svg className="h-3.5 w-3.5" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2}>
              <path strokeLinecap="round" strokeLinejoin="round" d="M12 1a3 3 0 00-3 3v8a3 3 0 006 0V4a3 3 0 00-3-3z" />
              <path strokeLinecap="round" strokeLinejoin="round" d="M19 10v2a7 7 0 01-14 0v-2M12 19v4m-4 0h8" />
            </svg>
          </button>

          <button
            type="button"
            onClick={() => sendPrompt(input)}
            disabled={!input.trim() || isThinking}
            aria-label="Send prompt"
            className="flex h-8 w-8 items-center justify-center rounded-full bg-sky-500 text-white transition-colors hover:bg-sky-600 disabled:bg-slate-200 disabled:text-slate-400"
          >
            <svg className="h-3.5 w-3.5" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2.2}>
              <path strokeLinecap="round" strokeLinejoin="round" d="M22 2L11 13M22 2l-7 20-4-9-9-4 20-7z" />
            </svg>
          </button>
        </div>
      </div>
    );
  };

  return (
    <section
      aria-label="Faculty AI Chat Board"
      className="flex min-h-[calc(100vh-3.5rem)] flex-1 flex-col justify-between border-y-2 border-black bg-gradient-to-br from-[#E0F2FE] via-[#EFF6FF] to-[#DBEAFE]/80 text-[#0F172A]"
    >
      {messages.length > 0 ? (
        <div className="flex items-center justify-end px-5 pt-3 sm:px-8">
          <button
            type="button"
            onClick={() => setMessages([])}
            className="rounded-xl border border-sky-200 bg-white px-3.5 py-1.5 text-xs font-semibold text-[#0F172A] shadow-2xs transition-colors hover:bg-sky-50 hover:text-[#0284C7]"
          >
            + New Chat
          </button>
        </div>
      ) : null}

      {/* Center Welcome State (Minimalist) or Active Chat Stream */}
      {messages.length === 0 ? (
        <div className="flex flex-1 flex-col items-center justify-center px-4 py-12 text-center sm:px-8">
          <div className="flex items-center justify-center gap-3.5">
            <div className="h-10 w-10 shrink-0 overflow-hidden rounded-full border border-sky-200 bg-white shadow-2xs">
              <img
                src="/ai-assistant.png"
                alt="HTET Faculty AI"
                className="h-full w-full scale-[1.85] object-cover"
              />
            </div>
            <h3 className="text-2xl font-bold tracking-tight text-[#0F172A] sm:text-3xl">
              Welcome, {faculty.fullName}
            </h3>
          </div>
        </div>
      ) : (
        <>
          <div className="flex-1 overflow-y-auto px-4 py-6 sm:px-8">
            <div className="mx-auto max-w-5xl space-y-6">
              {messages.map((msg, idx) => {
                const isUser = msg.role === 'user';
                const thoughtOpen = !!expandedThoughts[msg.id];

                if (isUser) {
                  const isFirstUserMessage =
                    messages.findIndex((m) => m.role === 'user') === idx;
                  return (
                    <div key={msg.id} className="flex items-end justify-end gap-3">
                      <div className="flex max-w-[80%] flex-col items-end gap-1.5">
                        {isFirstUserMessage ? (
                          <div className="flex items-center gap-2 px-1">
                            <span className="text-[11px] font-semibold text-slate-600">
                              {faculty.fullName}
                            </span>
                            <span className="font-tech-mono rounded-full border border-sky-200 bg-sky-50 px-2 py-0.5 text-[10px] font-bold text-[#0284C7]">
                              {faculty.facultyId}
                            </span>
                            <span className="font-tech-mono text-[10px] text-slate-400">
                              {msg.timestamp}
                            </span>
                          </div>
                        ) : null}
                        <div className="rounded-2xl rounded-br-sm border border-sky-200/90 bg-white px-4 py-2.5 text-black shadow-[0_6px_18px_-8px_rgba(2,132,199,0.22)]">
                          <p className="text-xs leading-relaxed font-medium text-black sm:text-sm">
                            {msg.content}
                          </p>
                        </div>
                      </div>
                      {faculty.avatar ? (
                        <img
                          src={faculty.avatar}
                          alt={faculty.fullName}
                          className="h-9 w-9 shrink-0 rounded-full border-2 border-white bg-white object-cover object-top shadow-sm ring-2 ring-sky-200"
                        />
                      ) : (
                        <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full border-2 border-white bg-sky-500 text-xs font-extrabold text-white shadow-sm ring-2 ring-sky-200">
                          {getInitials(faculty.fullName)}
                        </div>
                      )}
                    </div>
                  );
                }

                const stripMd = (val: string) =>
                  val.replace(/\*\*/g, '').replace(/__/g, '').replace(/`/g, '').trim();

                const lines = msg.content.split('\n');
                const blocks: Array<
                  | { type: 'paragraph'; text: string }
                  | { type: 'list'; items: string[] }
                > = [];

                for (const rawLine of lines) {
                  const trimmed = rawLine.trim();
                  if (!trimmed) continue;
                  const isBullet =
                    trimmed.startsWith('•') ||
                    trimmed.startsWith('- ') ||
                    /^\d+\.\s+/.test(trimmed);
                  if (isBullet) {
                    const clean = stripMd(
                      trimmed
                        .replace(/^[•-]\s*/, '')
                        .replace(/^\d+\.\s+/, '')
                    );
                    const last = blocks[blocks.length - 1];
                    if (last && last.type === 'list') {
                      last.items.push(clean);
                    } else {
                      blocks.push({ type: 'list', items: [clean] });
                    }
                  } else {
                    blocks.push({ type: 'paragraph', text: stripMd(trimmed) });
                  }
                }

                return (
                  <div key={msg.id} className="flex items-start gap-3.5">
                    <div className="mt-0.5 h-9 w-9 shrink-0 overflow-hidden rounded-full border border-sky-200 bg-white shadow-2xs">
                      <img
                        src="/ai-assistant.png"
                        alt="HTET Faculty AI"
                        className="h-full w-full scale-[1.85] object-cover"
                      />
                    </div>

                    <div className="min-w-0 flex-1 space-y-3">
                      {/* Clean Conversational Meta Row */}
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <div className="flex items-center gap-2.5">
                          <span className="text-xs font-extrabold tracking-tight text-[#0F172A] sm:text-sm">
                            HTET Faculty AI
                          </span>
                          <span className="font-tech-mono text-[10px] text-slate-400">
                            {msg.timestamp}
                          </span>
                        </div>

                        {msg.thoughtSteps && msg.thoughtSteps.length > 0 ? (
                          <button
                            type="button"
                            onClick={() =>
                              setExpandedThoughts((prev) => ({
                                ...prev,
                                [msg.id]: !prev[msg.id],
                              }))
                            }
                            className="inline-flex items-center gap-1.5 rounded-lg border border-sky-200 bg-white px-2.5 py-1 text-[11px] font-medium text-slate-600 shadow-2xs transition-all hover:border-sky-300 hover:text-[#0284C7]"
                          >
                            <svg
                              className="h-3.5 w-3.5 text-[#0284C7]"
                              viewBox="0 0 24 24"
                              fill="none"
                              stroke="currentColor"
                              strokeWidth={2}
                            >
                              <path
                                strokeLinecap="round"
                                strokeLinejoin="round"
                                d="M9.663 17h4.673M12 3v1m6.364 1.636l-.707.707M21 12h-1M4 12H3m3.343-5.657l-.707-.707m2.828 9.9a5 5 0 117.072 0l-.548.547A3.374 3.374 0 0014 18.469V19a2 2 0 11-4 0v-.531c0-.895-.356-1.754-.988-2.386l-.548-.547z"
                              />
                            </svg>
                            <span>
                              Thought for {msg.thoughtDuration}
                            </span>
                            <svg
                              className={`h-3 w-3 transition-transform duration-150 ${
                                thoughtOpen ? 'rotate-180' : ''
                              }`}
                              viewBox="0 0 24 24"
                              fill="none"
                              stroke="currentColor"
                              strokeWidth={2.2}
                            >
                              <path strokeLinecap="round" strokeLinejoin="round" d="M19 9l-7 7-7-7" />
                            </svg>
                          </button>
                        ) : null}
                      </div>

                      {/* Lightweight Timeline AI Thought */}
                      {thoughtOpen && msg.thoughtSteps && msg.thoughtSteps.length > 0 ? (
                        <ol className="space-y-2 border-l-2 border-sky-300 pl-3.5 text-[11px] leading-relaxed text-slate-600">
                          {msg.thoughtSteps.map((step, stepIdx) => (
                            <li key={step.label}>
                              <span className="font-tech-mono mr-1.5 font-bold text-[#0284C7]">
                                0{stepIdx + 1}
                              </span>
                              <span className="font-semibold text-[#0F172A]">{step.label}:</span>{' '}
                              {step.detail}
                            </li>
                          ))}
                        </ol>
                      ) : null}

                      {/* Clean Single-Flow Conversational AI Answer */}
                      <div className="space-y-2.5">
                        {blocks.map((block, bIdx) => {
                          if (block.type === 'paragraph') {
                            return (
                              <p
                                key={bIdx}
                                className="text-xs leading-relaxed font-medium text-[#0F172A] sm:text-sm sm:leading-relaxed"
                              >
                                {block.text}
                              </p>
                            );
                          }

                          return (
                            <ul key={bIdx} className="space-y-2 pl-1">
                              {block.items.map((itemText, itemIdx) => {
                                const colonIdx = itemText.indexOf(':');
                                const hasLabel = colonIdx > 0 && colonIdx < 42;
                                if (hasLabel) {
                                  const label = stripMd(itemText.slice(0, colonIdx));
                                  const detail = stripMd(itemText.slice(colonIdx + 1));
                                  return (
                                    <li
                                      key={itemIdx}
                                      className="flex items-start gap-2.5 text-xs leading-relaxed text-slate-700 sm:text-sm"
                                    >
                                      <span
                                        aria-hidden="true"
                                        className="mt-2 h-1.5 w-1.5 shrink-0 rounded-full bg-[#0284C7]"
                                      />
                                      <span className="min-w-0 flex-1">
                                        <span className="font-bold text-[#0F172A]">{label}:</span>{' '}
                                        {detail}
                                      </span>
                                    </li>
                                  );
                                }

                                return (
                                  <li
                                    key={itemIdx}
                                    className="flex items-start gap-2.5 text-xs leading-relaxed text-slate-700 sm:text-sm"
                                  >
                                    <span
                                      aria-hidden="true"
                                      className="mt-2 h-1.5 w-1.5 shrink-0 rounded-full bg-[#0284C7]"
                                    />
                                    <span className="min-w-0 flex-1">{stripMd(itemText)}</span>
                                  </li>
                                );
                              })}
                            </ul>
                          );
                        })}

                        {msg.chart ? renderFacultyChart(msg.id, msg.chart.kind) : null}
                      </div>

                      {/* Minimalist Action Row */}
                      <div className="flex flex-wrap items-center gap-2 pt-1">
                        <button
                          type="button"
                          onClick={() => {
                            navigator.clipboard.writeText(msg.content).then(() => onToast('Response copied'));
                          }}
                          className="inline-flex items-center gap-1.5 rounded-full border border-sky-200 bg-white px-3 py-1 text-[11px] font-semibold text-slate-700 transition-colors hover:border-sky-400 hover:bg-sky-50 hover:text-[#0284C7]"
                        >
                          <svg className="h-3 w-3" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2}>
                            <rect x="9" y="9" width="13" height="13" rx="2" ry="2" />
                            <path d="M5 15H4a2 2 0 01-2-2V4a2 2 0 012-2h9a2 2 0 012 2v1" />
                          </svg>
                          <span>Copy</span>
                        </button>
                        <button
                          type="button"
                          onClick={() => handleRegenerate(idx)}
                          className="inline-flex items-center gap-1.5 rounded-full border border-sky-200 bg-white px-3 py-1 text-[11px] font-semibold text-slate-700 transition-colors hover:border-sky-400 hover:bg-sky-50 hover:text-[#0284C7]"
                        >
                          <svg className="h-3 w-3" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2}>
                            <path strokeLinecap="round" strokeLinejoin="round" d="M4 4v5h.582m15.356 2A8.001 8.001 0 004.582 9m0 0H9m11 11v-5h-.581m0 0a8.003 8.003 0 01-15.357-2m15.357 2H15" />
                          </svg>
                          <span>Regenerate</span>
                        </button>
                      </div>
                    </div>
                  </div>
                );
              })}

              {isThinking ? (
                <div className="flex items-start gap-3.5">
                  <div className="mt-0.5 h-9 w-9 shrink-0 animate-pulse overflow-hidden rounded-full border border-sky-200 bg-white shadow-2xs">
                    <img
                      src="/ai-assistant.png"
                      alt="HTET Faculty AI"
                      className="h-full w-full scale-[1.85] object-cover"
                    />
                  </div>
                  <div className="rounded-2xl rounded-tl-md border border-sky-200 bg-white px-5 py-3.5 text-xs font-semibold text-[#0284C7] shadow-sm">
                    <span className="font-tech-mono animate-pulse">
                      Thinking · Querying HTET datasets &amp; Gemini AI...
                    </span>
                  </div>
                </div>
              ) : null}

              <div ref={scrollEndRef} />
            </div>
          </div>
        </>
      )}

      <div className="sticky bottom-0 z-20 border-t border-black/80 bg-[#E0F2FE]/85 px-4 py-3 backdrop-blur-md sm:px-8">
        <div className="mx-auto max-w-5xl">{renderComposer(false)}</div>
      </div>
    </section>
  );
};
