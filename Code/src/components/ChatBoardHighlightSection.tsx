import React, { useState } from 'react';

interface ChatBoardHighlightSectionProps {
  onNavigate: (targetId: string) => void;
}

const TOPICS = [
  {
    id: 'policies',
    label: 'Policies',
    summary:
      'Minimum 75% attendance is required per semester, with 30 internal + 70 external marks and fee clearance before exams.',
  },
  {
    id: 'curriculum',
    label: 'Curriculum',
    summary:
      '8-semester B.Tech programs with 72 CSE subjects (7,200 marks) and 70 ECE subjects (7,000 marks), including 2-period labs.',
  },
  {
    id: 'campus',
    label: 'Campus',
    summary:
      '300-acre Tech Valley campus in Vijayawada (Code HTET2026), operating Monday to Saturday with smart classrooms and labs.',
  },
  {
    id: 'admissions',
    label: 'Admissions',
    summary:
      '45 CSE and 40 ECE students per batch, guided by 22 department faculty members across theory, labs, and projects.',
  },
];

export const ChatBoardHighlightSection: React.FC<ChatBoardHighlightSectionProps> = ({
  onNavigate,
}) => {
  const [selectedId, setSelectedId] = useState<string>(TOPICS[0].id);
  const active = TOPICS.find((t) => t.id === selectedId) ?? TOPICS[0];

  return (
    <section
      id="chat-board-info"
      className="border-b border-sky-200 bg-[#EFF6FF] py-12 lg:py-16"
    >
      <div className="mx-auto max-w-4xl px-4 sm:px-6">
        <div className="rounded-2xl border border-sky-200 bg-white p-6 text-center shadow-sm sm:p-8">
          <p className="font-tech-mono text-[11px] font-semibold uppercase tracking-widest text-sky-600">
            College Chat Board
          </p>
          <h2 className="font-display-chapter mt-2 text-2xl font-bold text-slate-900 sm:text-3xl">
            Browse College Information
          </h2>
          <p className="mx-auto mt-2 max-w-xl text-sm text-slate-600">
            Choose a topic below or open our Chat Board to explore HTET rules, curriculum, and campus details.
          </p>

          <div className="mt-5 flex flex-wrap justify-center gap-2">
            {TOPICS.map((topic) => (
              <button
                key={topic.id}
                type="button"
                onClick={() => setSelectedId(topic.id)}
                className={`rounded-full px-4 py-1.5 text-xs font-semibold transition-colors ${
                  topic.id === active.id
                    ? 'bg-sky-600 text-white'
                    : 'border border-sky-200 bg-[#F8FBFF] text-slate-700 hover:border-sky-400 hover:text-sky-700'
                }`}
              >
                {topic.label}
              </button>
            ))}
          </div>

          <p className="mx-auto mt-4 max-w-2xl rounded-xl bg-[#F8FBFF] px-4 py-3 text-xs leading-relaxed text-slate-700 sm:text-sm">
            {active.summary}
          </p>

          <div className="mt-5">
            <button
              type="button"
              onClick={() => onNavigate('ai')}
              className="inline-flex items-center gap-2 rounded-full bg-sky-600 px-5 py-2.5 text-xs font-semibold text-white transition-colors hover:bg-sky-700"
            >
              <span>Open Chat Board</span>
              <span aria-hidden="true">→</span>
            </button>
          </div>
        </div>
      </div>
    </section>
  );
};
