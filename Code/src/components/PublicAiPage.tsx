import React, { useEffect, useRef, useState } from 'react';
import { HTET_CREST } from '../data/campusGallery';
import collegePoliciesRaw from '../data/collegePolicies.json';
import curriculumRaw from '../data/curriculum.json';
import { buildPolicyContextSection, type CollegePoliciesBundle } from '../lib/policySearch';
import '../styles/public-ai.css';

interface PublicChatMessage {
  id: string;
  role: 'user' | 'assistant';
  content: string;
  timestamp: string;
  sources?: string[];
  feedback?: 'up' | 'down' | null;
}

interface PublicAiPageProps {
  onBackHome: () => void;
}

const EXAMPLE_PROMPTS = [
  {
    id: 'rules',
    label: 'General College Rules',
    prompt: 'What are the general college rules and campus timings at HTET?',
    icon: (
      <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2}>
        <path strokeLinecap="round" strokeLinejoin="round" d="M12 6.253v13m0-13C10.832 5.477 9.246 5 7.5 5S4.168 5.477 3 6.253v13C4.168 18.477 5.754 18 7.5 18s3.332.477 4.5 1.253m0-13C13.168 5.477 14.754 5 16.5 5c1.747 0 3.332.477 4.5 1.253v13C19.832 18.477 18.247 18 16.5 18c-1.746 0-3.332.477-4.5 1.253" />
      </svg>
    ),
  },
  {
    id: 'attendance',
    label: '75% Attendance Policy',
    prompt: 'Explain the HTET student attendance, shortage, and condonation policy.',
    icon: (
      <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2}>
        <rect x="3" y="4" width="18" height="18" rx="2" />
        <path strokeLinecap="round" d="M16 2v4M8 2v4M3 10h18" />
      </svg>
    ),
  },
  {
    id: 'curriculum',
    label: 'CSE & ECE Curriculum',
    prompt: 'Summarize the B.Tech CSE and ECE 8-semester curriculum structure.',
    icon: (
      <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2}>
        <path strokeLinecap="round" strokeLinejoin="round" d="M16 18l6-6-6-6M8 6l-6 6 6 6" />
      </svg>
    ),
  },
  {
    id: 'reexam',
    label: 'How do I apply for a re-exam?',
    prompt: 'How do I apply for a re-exam or supplementary examination at HTET?',
    icon: (
      <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2}>
        <path strokeLinecap="round" strokeLinejoin="round" d="M9 12h6m-6 4h6m2 5H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z" />
      </svg>
    ),
  },
  {
    id: 'labs',
    label: 'What is the CSE lab schedule?',
    prompt: 'What are the laboratory rules and CSE lab period timings at HTET?',
    icon: (
      <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2}>
        <path strokeLinecap="round" strokeLinejoin="round" d="M9 3h6m-5 0v5l-4.5 8.5A2 2 0 007.2 19h9.6a2 2 0 001.7-2.5L14 8V3" />
      </svg>
    ),
  },
];

function formatNow(): string {
  return new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
}

function renderFormattedLine(text: string): React.ReactNode {
  const parts = text.split(/(\*\*[^*]+\*\*|`[^`]+`)/g);
  return parts.map((part, idx) => {
    if (part.startsWith('**') && part.endsWith('**')) {
      return <strong key={idx}>{part.slice(2, -2)}</strong>;
    }
    if (part.startsWith('`') && part.endsWith('`')) {
      return <code key={idx}>{part.slice(1, -1)}</code>;
    }
    return part;
  });
}

export const PublicAiPage: React.FC<PublicAiPageProps> = ({ onBackHome }) => {
  const [messages, setMessages] = useState<PublicChatMessage[]>([]);
  const [input, setInput] = useState('');
  const [isThinking, setIsThinking] = useState(false);
  const [copiedId, setCopiedId] = useState<string | null>(null);

  const shellRef = useRef<HTMLDivElement | null>(null);
  const endRef = useRef<HTMLDivElement | null>(null);
  const textareaRef = useRef<HTMLTextAreaElement | null>(null);

  useEffect(() => {
    endRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages.length, isThinking]);

  const resizeTextarea = (el: HTMLTextAreaElement | null) => {
    if (!el) return;
    el.style.height = 'auto';
    el.style.height = `${Math.min(el.scrollHeight, 144)}px`;
  };

  // Plug in your backend endpoint or custom Gemini call inside sendPrompt
  const sendPrompt = async (rawText: string, historyOverride?: PublicChatMessage[]) => {
    const trimmed = rawText.trim();
    if (!trimmed || isThinking) return;

    const baseHistory = historyOverride ?? messages;
    const userMsg: PublicChatMessage = {
      id: `u-${Date.now()}`,
      role: 'user',
      content: trimmed,
      timestamp: formatNow(),
    };
    const nextHistory = historyOverride ? historyOverride : [...baseHistory, userMsg];
    setMessages(nextHistory);
    setInput('');
    if (textareaRef.current) textareaRef.current.style.height = 'auto';
    setIsThinking(true);

    try {
      const viteEnv = (import.meta as unknown as { env?: Record<string, string | undefined> }).env;
      const clientKey = viteEnv?.VITE_GEMINI_API_KEY?.trim();
      const clientModel = viteEnv?.VITE_GEMINI_MODEL?.trim() || 'gemini-2.5-flash';

      const policyContext = buildPolicyContextSection(
        collegePoliciesRaw as CollegePoliciesBundle,
        trimmed
      );
      const currMeta = (curriculumRaw as { metadata?: unknown }).metadata;
      const publicContext =
        `INSTITUTION: High Tech Engineering & Technology (HTET, Code HTET2026), Tech Valley, Vijayawada, AP. ` +
        `Programs: B.Tech CSE (45 students/batch, 72 subjects) and B.Tech ECE (40 students/batch, 70 subjects), 8 Semesters (4 Years).\n` +
        `CURRICULUM METADATA: ${JSON.stringify(currMeta)}\n\n${policyContext}`;

      let answer = '';
      if (clientKey) {
        const endpoint = `https://generativelanguage.googleapis.com/v1beta/models/${encodeURIComponent(
          clientModel
        )}:generateContent?key=${encodeURIComponent(clientKey)}`;

        const res = await fetch(endpoint, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            system_instruction: {
              parts: [
                {
                  text:
                    'You are HTET Campus AI for High Tech Engineering & Technology (HTET). ' +
                    'Answer using ONLY the provided official HTET college policies, curriculum, and campus info. ' +
                    'Use clean markdown (headings, bullet points, bold key terms) where helpful.\n\n' +
                    publicContext,
                },
              ],
            },
            contents: nextHistory.slice(-6).map((m) => ({
              role: m.role === 'assistant' ? 'model' : 'user',
              parts: [{ text: m.content }],
            })),
            generationConfig: { temperature: 0.35, maxOutputTokens: 1400 },
          }),
        });

        if (res.ok) {
          const json = (await res.json()) as {
            candidates?: Array<{ content?: { parts?: Array<{ text?: string }> } }>;
          };
          answer = json.candidates?.[0]?.content?.parts?.[0]?.text?.trim() ?? '';
        }
      }

      if (!answer) {
        // Fallback: Vite /api/faculty-ai backend endpoint
        const res = await fetch('/api/faculty-ai', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            prompt: trimmed,
            history: nextHistory.slice(-6),
            facultyContext: 'Public Campus Visitor Inquiry (Policies, Admissions, Curriculum)',
          }),
        });
        if (res.ok) {
          const data = (await res.json()) as { answer?: string };
          answer = (data.answer ?? '').trim();
        }
      }

      const policyRefs = Array.from(
        new Set(answer.match(/HTET-[A-Z]+-\d{3}/g) || [])
      );

      setMessages((prev) => [
        ...prev,
        {
          id: `a-${Date.now()}`,
          role: 'assistant',
          content:
            answer ||
            'Unable to reach HTET AI right now. Please check your Gemini API key in .env and try again.',
          timestamp: formatNow(),
          sources: policyRefs.length > 0 ? policyRefs : ['HTET Official Policy & Curriculum Index'],
          feedback: null,
        },
      ]);
    } catch {
      setMessages((prev) => [
        ...prev,
        {
          id: `a-${Date.now()}`,
          role: 'assistant',
          content: 'Unable to reach HTET AI right now. Please try again.',
          timestamp: formatNow(),
        },
      ]);
    } finally {
      setIsThinking(false);
    }
  };

  const handleRegenerate = (msgIdx: number) => {
    const prevUser = [...messages].slice(0, msgIdx).reverse().find((m) => m.role === 'user');
    if (!prevUser) return;
    sendPrompt(prevUser.content, messages.slice(0, msgIdx));
  };

  const renderMarkdownContent = (content: string, msgId: string) => {
    const segments = content.split(/```(\w*)\n([\s\S]*?)```/g);
    const elements: React.ReactNode[] = [];

    for (let i = 0; i < segments.length; i += 3) {
      const textBlock = segments[i] ?? '';
      const lang = segments[i + 1];
      const code = segments[i + 2];

      if (textBlock.trim()) {
        const lines = textBlock.split('\n');
        let listBuffer: string[] = [];

        const flushList = (keyPrefix: string) => {
          if (listBuffer.length === 0) return;
          elements.push(
            <ul key={`${keyPrefix}-ul`}>
              {listBuffer.map((item, liIdx) => (
                <li key={liIdx}>{renderFormattedLine(item)}</li>
              ))}
            </ul>
          );
          listBuffer = [];
        };

        lines.forEach((raw, lIdx) => {
          const line = raw.trim();
          if (!line) {
            flushList(`${i}-${lIdx}`);
            return;
          }
          if (line.startsWith('### ') || line.startsWith('## ')) {
            flushList(`${i}-${lIdx}`);
            elements.push(
              <h3 key={`${i}-${lIdx}`}>{line.replace(/^#{2,3}\s*/, '')}</h3>
            );
          } else if (line.startsWith('•') || line.startsWith('- ') || /^\*\s+/.test(line)) {
            listBuffer.push(line.replace(/^[•*-]\s*/, ''));
          } else {
            flushList(`${i}-${lIdx}`);
            elements.push(<p key={`${i}-${lIdx}`}>{renderFormattedLine(line)}</p>);
          }
        });
        flushList(`${i}-end`);
      }

      if (code !== undefined) {
        const codeId = `${msgId}-code-${i}`;
        elements.push(
          <div key={codeId} className="htet-ai-code-block">
            <div className="htet-ai-code-bar">
              <span>{lang || 'text'}</span>
              <button
                type="button"
                className="htet-ai-code-copy"
                onClick={() => navigator.clipboard.writeText(code.trim())}
              >
                Copy code
              </button>
            </div>
            <pre>
              <code>{code.trim()}</code>
            </pre>
          </div>
        );
      }
    }

    return elements;
  };

  return (
    <div data-theme="light">
      <div
        ref={shellRef}
        className="htet-ai-shell"
        onMouseMove={(e) => {
          if (messages.length === 0 && shellRef.current) {
            shellRef.current.style.setProperty('--glow-x', `${e.clientX}px`);
            shellRef.current.style.setProperty('--glow-y', `${e.clientY}px`);
          }
        }}
      >
        {messages.length === 0 ? <div className="htet-ai-cursor-glow" aria-hidden="true" /> : null}

        <header className="htet-ai-header">
          <div className="htet-ai-header-inner">
            <div className="htet-ai-header-left">
              <button type="button" onClick={onBackHome} aria-label="Back to Home" className="htet-ai-back-btn">
                <svg className="htet-ai-hdr-icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2}>
                  <path strokeLinecap="round" strokeLinejoin="round" d="M3 10.5L12 3l9 7.5V20a1 1 0 01-1 1h-5v-6H9v6H4a1 1 0 01-1-1v-9.5z" />
                </svg>
                <span>Home</span>
              </button>
            </div>

            <div className="htet-ai-header-center">
              {messages.length > 0 ? (
                <button
                  type="button"
                  onClick={() => setMessages([])}
                  className="htet-ai-new-btn"
                >
                  + New chat
                </button>
              ) : null}
            </div>

            <div className="htet-ai-header-right">
              <div className="htet-ai-brand">
                <div className="htet-ai-crest">
                  {/* Replace HTET_CREST.mobileWebp with your custom college logo path if needed */}
                  <img src={HTET_CREST.mobileWebp} alt="HTET Crest" />
                </div>
                <p className="htet-ai-brand-title">HTET Campus AI</p>
              </div>
            </div>
          </div>
        </header>

        <main className="htet-ai-main">
          {messages.length === 0 ? (
            <section className="htet-ai-hero" aria-label="Welcome">
              <div className="htet-ai-orb-wrap">
                <div className="htet-ai-orb-ring" aria-hidden="true" />
                <div className="htet-ai-orb">
                  <img src="/ai-assistant.png" alt="HTET Campus AI" />
                </div>
              </div>
              <h1 className="htet-ai-hero-title">
                Ask <span className="htet-ai-gradient-text">HTET AI</span> anything
              </h1>
              <p className="htet-ai-hero-tagline">
                Instant answers on High Tech Engineering &amp; Technology rules, 75% attendance
                policy, examinations, CSE &amp; ECE curriculum, and campus facilities.
              </p>

              <div className="htet-ai-chips" role="list">
                {EXAMPLE_PROMPTS.map((chip) => (
                  <button
                    key={chip.id}
                    type="button"
                    onClick={() => sendPrompt(chip.prompt)}
                    className="htet-ai-chip"
                  >
                    {chip.icon}
                    <span>{chip.label}</span>
                  </button>
                ))}
              </div>
            </section>
          ) : (
            <div className="htet-ai-messages" role="log" aria-live="polite">
              {messages.map((m, idx) =>
                m.role === 'user' ? (
                  <div key={m.id} className="htet-ai-msg-row htet-ai-msg-row--user">
                    <div className="htet-ai-bubble-user">{m.content}</div>
                  </div>
                ) : (
                  <div key={m.id} className="htet-ai-msg-row htet-ai-msg-row--assistant">
                    <div className="htet-ai-msg-avatar">
                      <img src="/ai-assistant.png" alt="HTET AI" />
                    </div>
                    <div className="htet-ai-bot-wrap">
                      <div className="htet-ai-bubble-assistant">
                        {renderMarkdownContent(m.content, m.id)}
                      </div>

                      <div className="htet-ai-msg-actions">
                        <button
                          type="button"
                          className="htet-ai-action-btn"
                          onClick={() => {
                            navigator.clipboard.writeText(m.content);
                            setCopiedId(m.id);
                            window.setTimeout(() => setCopiedId(null), 1500);
                          }}
                        >
                          {copiedId === m.id ? 'Copied' : 'Copy'}
                        </button>
                        <button
                          type="button"
                          className="htet-ai-action-btn"
                          onClick={() => handleRegenerate(idx)}
                        >
                          Regenerate
                        </button>
                        <button
                          type="button"
                          aria-label="Thumbs up"
                          data-active={m.feedback === 'up'}
                          className="htet-ai-action-btn"
                          onClick={() =>
                            setMessages((prev) =>
                              prev.map((item) =>
                                item.id === m.id ? { ...item, feedback: 'up' } : item
                              )
                            )
                          }
                        >
                          👍
                        </button>
                        <button
                          type="button"
                          aria-label="Thumbs down"
                          data-active={m.feedback === 'down'}
                          className="htet-ai-action-btn"
                          onClick={() =>
                            setMessages((prev) =>
                              prev.map((item) =>
                                item.id === m.id ? { ...item, feedback: 'down' } : item
                              )
                            )
                          }
                        >
                          👎
                        </button>
                      </div>
                    </div>
                  </div>
                )
              )}

              {isThinking ? (
                <div className="htet-ai-msg-row htet-ai-msg-row--assistant">
                  <div className="htet-ai-msg-avatar">
                    <img src="/ai-assistant.png" alt="HTET AI" />
                  </div>
                  <div className="htet-ai-typing" aria-label="Thinking">
                    <span />
                    <span />
                    <span />
                  </div>
                </div>
              ) : null}
              <div ref={endRef} />
            </div>
          )}

          <form
            onSubmit={(e) => {
              e.preventDefault();
              sendPrompt(input);
            }}
            className="htet-ai-composer"
          >
            <textarea
              ref={textareaRef}
              rows={1}
              value={input}
              onChange={(e) => {
                setInput(e.target.value);
                resizeTextarea(e.currentTarget);
              }}
              onKeyDown={(e) => {
                if (e.key === 'Enter' && !e.shiftKey) {
                  e.preventDefault();
                  sendPrompt(input);
                }
              }}
              placeholder="Ask..."
              className="htet-ai-input"
            />
            <button
              type="submit"
              disabled={!input.trim() || isThinking}
              aria-label="Send message"
              className="htet-ai-send-btn"
            >
              Send
            </button>
          </form>
        </main>
      </div>
    </div>
  );
};
