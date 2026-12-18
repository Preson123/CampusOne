import React, { useMemo, useRef, useState } from 'react';
import {
  ArrowRight,
  Bot,
  RotateCcw,
  Send,
  Sparkles,
  User,
  Wand2,
} from 'lucide-react';
import { useCampus } from '../context/CampusContext';
import {
  CAMPUS_FAQ_PROMPTS,
  categorizeComplaintText,
  generateAiReply,
} from '../services/aiAssistant';
import type { CategorizationResult } from '../services/aiAssistant';
import { StatusBadge } from './StatusBadge';

interface ChatMessage {
  id: string;
  sender: 'user' | 'assistant';
  text: string;
  categorization?: CategorizationResult;
  suggestedAction?: {
    label: string;
    tab: string;
  };
}

function renderSimpleMarkdown(text: string) {
  return text.split('\n').map((line, i) => {
    const parts = line.split(/(\*\*.*?\*\*)/g);
    return (
      <p key={i} className={i > 0 ? 'mt-1.5' : ''}>
        {parts.map((part, idx) =>
          part.startsWith('**') && part.endsWith('**') ? (
            <strong key={idx} className="font-semibold">
              {part.slice(2, -2)}
            </strong>
          ) : (
            <span key={idx}>{part}</span>
          )
        )}
      </p>
    );
  });
}

export const AiAssistantView: React.FC<{
  onNavigateTab?: (tab: string) => void;
}> = ({ onNavigateTab }) => {
  const {
    state,
    currentUser,
    currentStudentProfile,
    getStudentAttendanceStats,
    addToast,
  } = useCampus();

  const studentStats = useMemo(() => {
    if (state.currentRole === 'student') {
      return getStudentAttendanceStats(currentUser.id);
    }
    return undefined;
  }, [state.currentRole, currentUser.id, getStudentAttendanceStats]);

  const makeWelcomeMessage = (): ChatMessage => ({
    id: 'msg-welcome',
    sender: 'assistant',
    text: `Hello **${currentUser.name}**! I'm your **CampusOne AI Assistant**. Ask me about live attendance, today's timetable, your academic profile, library hours, campus shuttles, or paste an issue to auto-categorize it.`,
  });

  const [messages, setMessages] = useState<ChatMessage[]>([
    makeWelcomeMessage(),
  ]);
  const [input, setInput] = useState('');
  const [inputError, setInputError] = useState<string | null>(null);
  const [classifierText, setClassifierText] = useState('');
  const chatEndRef = useRef<HTMLDivElement | null>(null);

  const liveClassification = useMemo(() => {
    if (classifierText.trim().length < 4) return null;
    return categorizeComplaintText(classifierText);
  }, [classifierText]);

  const sendPrompt = (text: string, fromForm = false) => {
    const trimmed = text.trim();
    if (!trimmed) {
      if (fromForm) {
        setInputError('Enter a question or campus topic before sending.');
        addToast({
          title: 'Please enter a message',
          variant: 'warning',
        });
      }
      return;
    }

    setInputError(null);

    const userMsg: ChatMessage = {
      id: `u-${Date.now()}`,
      sender: 'user',
      text: trimmed,
    };

    const reply = generateAiReply(
      trimmed,
      state,
      studentStats,
      currentStudentProfile,
      currentUser.id
    );
    const botMsg: ChatMessage = {
      id: `b-${Date.now() + 1}`,
      sender: 'assistant',
      text: reply.text,
      categorization: reply.categorization,
      suggestedAction: reply.suggestedAction,
    };

    setMessages((prev) => [...prev, userMsg, botMsg]);
    setInput('');
    window.setTimeout(() => {
      chatEndRef.current?.scrollIntoView({ behavior: 'smooth' });
    }, 60);
  };

  const handleClearChat = () => {
    setMessages([makeWelcomeMessage()]);
    setInput('');
    setInputError(null);
  };

  return (
    <div className="grid gap-6 lg:grid-cols-12">
      {/* Main Chat Panel */}
      <div className="flex h-[620px] flex-col overflow-hidden rounded-2xl border border-slate-200/80 bg-white shadow-xs lg:col-span-8">
        {/* Header */}
        <div className="flex items-center justify-between border-b border-slate-100 bg-[#0B1E3B] px-5 py-4 text-white">
          <div className="flex items-center gap-3">
            <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-cyan-500/20 text-cyan-300 ring-1 ring-cyan-400/30">
              <Bot className="h-5 w-5" />
            </div>
            <div>
              <h2 className="text-sm font-bold">CampusOne AI Assistant</h2>
              <p className="text-[11px] text-cyan-300">
                Smart Campus FAQ Engine & Complaint Triage
              </p>
            </div>
          </div>
          <div className="flex items-center gap-2">
            <span className="inline-flex items-center gap-1.5 rounded-full bg-emerald-500/15 px-2.5 py-1 text-[11px] font-semibold text-emerald-300">
              <span className="h-2 w-2 rounded-full bg-emerald-400" />
              Online
            </span>
            <button
              type="button"
              onClick={handleClearChat}
              className="inline-flex items-center gap-1 rounded-lg border border-white/15 bg-white/10 px-2.5 py-1 text-[11px] font-semibold text-slate-200 transition hover:bg-white/20"
              title="Reset conversation"
            >
              <RotateCcw className="h-3 w-3" />
              Clear
            </button>
          </div>
        </div>

        {/* Messages */}
        <div className="flex-1 space-y-4 overflow-y-auto bg-slate-50/60 p-5">
          {messages.map((msg) => (
            <div
              key={msg.id}
              className={`flex gap-3 ${
                msg.sender === 'user' ? 'flex-row-reverse' : 'flex-row'
              }`}
            >
              <div
                className={`flex h-8 w-8 shrink-0 items-center justify-center rounded-full ${
                  msg.sender === 'user'
                    ? 'bg-[#0B1E3B] text-cyan-300'
                    : 'bg-cyan-500 text-white'
                }`}
              >
                {msg.sender === 'user' ? (
                  <User className="h-4 w-4" />
                ) : (
                  <Bot className="h-4 w-4" />
                )}
              </div>

              <div
                className={`max-w-[82%] rounded-2xl px-4 py-3 text-sm leading-relaxed shadow-xs ${
                  msg.sender === 'user'
                    ? 'bg-[#0B1E3B] text-white'
                    : 'border border-slate-200 bg-white text-slate-700'
                }`}
              >
                {renderSimpleMarkdown(msg.text)}

                {msg.categorization && (
                  <div className="mt-3 flex flex-wrap items-center gap-2 rounded-xl border border-cyan-100 bg-cyan-50/60 p-2.5 text-xs">
                    <span className="font-semibold text-[#0B1E3B]">
                      Suggested Ticket:
                    </span>
                    <StatusBadge label={msg.categorization.category} tone="navy" />
                    <StatusBadge label={msg.categorization.priority} />
                    <span className="text-[11px] text-slate-500">
                      {msg.categorization.confidence}% confidence
                    </span>
                  </div>
                )}

                {msg.suggestedAction && onNavigateTab && (
                  <button
                    type="button"
                    onClick={() => onNavigateTab(msg.suggestedAction!.tab)}
                    className="mt-3 inline-flex items-center gap-1.5 rounded-lg bg-cyan-50 px-3 py-1.5 text-xs font-semibold text-cyan-700 transition hover:bg-cyan-100"
                  >
                    {msg.suggestedAction.label}
                    <ArrowRight className="h-3.5 w-3.5" />
                  </button>
                )}
              </div>
            </div>
          ))}
          <div ref={chatEndRef} />
        </div>

        {/* Quick Prompts + Input */}
        <div className="border-t border-slate-200 bg-white p-4">
          <div className="mb-3 flex flex-wrap gap-1.5">
            {CAMPUS_FAQ_PROMPTS.map((prompt) => (
              <button
                key={prompt}
                type="button"
                onClick={() => sendPrompt(prompt)}
                className="rounded-full border border-slate-200 bg-slate-50 px-3 py-1 text-[11px] font-medium text-slate-600 transition hover:border-cyan-400 hover:bg-cyan-50 hover:text-[#0B1E3B]"
              >
                {prompt}
              </button>
            ))}
          </div>

          <form
            onSubmit={(e) => {
              e.preventDefault();
              sendPrompt(input, true);
            }}
            noValidate
            className="flex gap-2"
          >
            <input
              type="text"
              value={input}
              onChange={(e) => {
                setInput(e.target.value);
                if (inputError) setInputError(null);
              }}
              placeholder="Ask about attendance, timetable, GPA, Wi-Fi, library, or categorize a complaint..."
              className={`flex-1 rounded-xl border px-4 py-2.5 text-sm outline-none ${
                inputError
                  ? 'border-rose-400 bg-rose-50/30'
                  : 'border-slate-200 bg-slate-50 focus:border-cyan-500 focus:bg-white'
              }`}
            />
            <button
              type="submit"
              className="inline-flex items-center gap-1.5 rounded-xl bg-[#0B1E3B] px-4 py-2.5 text-sm font-semibold text-white transition hover:bg-[#132E57]"
            >
              <Send className="h-4 w-4 text-cyan-400" />
              <span className="hidden sm:inline">Send</span>
            </button>
          </form>
          {inputError && (
            <p className="mt-1.5 text-xs font-medium text-rose-600">
              {inputError}
            </p>
          )}
        </div>
      </div>

      {/* Right: Live AI Complaint Categorizer & FAQ Card */}
      <div className="space-y-6 lg:col-span-4">
        <div className="rounded-2xl border border-slate-200/80 bg-white p-5 shadow-xs">
          <div className="flex items-center gap-2">
            <Wand2 className="h-5 w-5 text-cyan-600" />
            <h3 className="text-base font-bold text-[#0B1E3B]">
              AI Complaint Categorizer
            </h3>
          </div>
          <p className="mt-1 text-xs text-slate-500">
            Describe any campus issue below to instantly predict department
            routing & urgency.
          </p>

          <textarea
            rows={4}
            value={classifierText}
            onChange={(e) => setClassifierText(e.target.value)}
            placeholder="Example: The Wi-Fi keeps disconnecting in Turing Block Room 302 during online exams..."
            className="mt-3 w-full rounded-xl border border-slate-200 bg-slate-50 p-3 text-sm outline-none focus:border-cyan-500 focus:bg-white"
          />

          {liveClassification ? (
            <div className="mt-4 space-y-2.5 rounded-xl border border-cyan-200 bg-cyan-50/50 p-3.5">
              <div className="flex items-center justify-between text-xs">
                <span className="font-semibold text-slate-600">Category</span>
                <StatusBadge label={liveClassification.category} tone="navy" />
              </div>
              <div className="flex items-center justify-between text-xs">
                <span className="font-semibold text-slate-600">Priority</span>
                <StatusBadge label={liveClassification.priority} />
              </div>
              <div className="flex items-center justify-between text-xs">
                <span className="font-semibold text-slate-600">Confidence</span>
                <span className="font-bold text-[#0B1E3B]">
                  {liveClassification.confidence}%
                </span>
              </div>
              <p className="border-t border-cyan-200/70 pt-2 text-[11px] text-slate-600">
                {liveClassification.reason}
              </p>
              {onNavigateTab && (
                <button
                  type="button"
                  onClick={() => onNavigateTab('complaints')}
                  className="inline-flex w-full items-center justify-center gap-1.5 rounded-lg bg-[#0B1E3B] px-3 py-2 text-xs font-semibold text-white hover:bg-[#132E57]"
                >
                  Go to Complaint Form
                  <ArrowRight className="h-3.5 w-3.5 text-cyan-400" />
                </button>
              )}
            </div>
          ) : (
            <div className="mt-4 flex items-center gap-2 rounded-xl border border-dashed border-slate-200 p-3 text-xs text-slate-400">
              <Sparkles className="h-4 w-4 text-cyan-500" />
              Start typing an issue to see real-time AI triage...
            </div>
          )}
        </div>

        <div className="rounded-2xl border border-slate-200/80 bg-[#0B1E3B] p-5 text-white shadow-xs">
          <h3 className="text-sm font-bold text-cyan-300">
            Campus Quick Reference
          </h3>
          <ul className="mt-3 space-y-2.5 text-xs text-slate-300">
            <li className="flex justify-between border-b border-white/10 pb-2">
              <span>Library Hours</span>
              <span className="font-semibold text-white">7:30 AM – 11:30 PM</span>
            </li>
            <li className="flex justify-between border-b border-white/10 pb-2">
              <span>IT Helpdesk</span>
              <span className="font-semibold text-white">Turing Block 101</span>
            </li>
            <li className="flex justify-between border-b border-white/10 pb-2">
              <span>Medical Center</span>
              <span className="font-semibold text-white">24/7 Gate 2 Wing</span>
            </li>
            <li className="flex justify-between">
              <span>Campus Shuttle</span>
              <span className="font-semibold text-white">Every 12 mins</span>
            </li>
          </ul>
        </div>
      </div>
    </div>
  );
};
