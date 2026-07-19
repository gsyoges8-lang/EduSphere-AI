import { useState, useRef, useEffect, useCallback } from 'react';
import {
  Send,
  ChevronDown,
  ChevronUp,
  FileText,
  BookOpen,
  GraduationCap,
  Sparkles,
  Loader2,
  Trash2,
  Brain,
  HelpCircle,
  Bookmark,
} from 'lucide-react';
import { useTypewriter } from '@/hooks/useTypewriter';
import SectionHeader from '@/components/SectionHeader';
import { tutorChat, clearTutorChat } from '@/services/api';
import type { ChatSource } from '@/types';
import { toast } from 'sonner';

interface Message {
  id: string;
  role: 'user' | 'assistant';
  content: string;
  sources?: ChatSource[];
  page_numbers?: number[];
  related_concepts?: string[];
  confidence_score?: number;
  follow_up_questions?: string[];
}

interface ChatProps {
  documentId: string | null;
  filename: string | null;
}

interface ChatMessageProps {
  message: Message;
  isLatest: boolean;
  onQuestionClick: (q: string) => void;
  onActionTrigger: (action: string) => void;
  isLoading: boolean;
}

function ChatMessage({
  message,
  isLatest,
  onQuestionClick,
  onActionTrigger,
  isLoading,
}: ChatMessageProps) {
  const [showSources, setShowSources] = useState(false);
  
  // Use existing typewriter hook for assistant streaming simulation
  const { displayed, isComplete } = useTypewriter(
    message.content,
    10,
    message.role === 'assistant' && isLatest
  );

  if (message.role === 'user') {
    return (
      <div className="flex justify-end mb-4">
        <div className="bg-[#5C7E6C] text-white rounded-2xl rounded-br-[4px] px-4 py-3 max-w-[80%] shadow-md">
          <p className="text-sm leading-relaxed whitespace-pre-wrap">{message.content}</p>
        </div>
      </div>
    );
  }

  const responseText = isLatest ? displayed : message.content;
  const showMetadata = message.sources || message.related_concepts || message.confidence_score !== undefined;

  return (
    <div className="flex justify-start mb-6 fade-in-up">
      <div className="bg-[#2C3035] border border-white/[0.06] rounded-2xl rounded-bl-[4px] p-5 w-full max-w-[85%] shadow-md space-y-4">
        {/* Tutor Identity */}
        <div className="flex items-center justify-between pb-2 border-b border-white/[0.04]">
          <div className="flex items-center gap-2">
            <GraduationCap size={16} className="text-[#5C7E6C]" />
            <span className="text-[11px] font-mono uppercase tracking-wider text-[#5C7E6C] font-bold">
              AI Tutor
            </span>
          </div>
          {message.confidence_score !== undefined && (
            <div className="flex items-center gap-1.5" title="Retrieval Grounding Score">
              <span className="text-[10px] font-mono text-[#8A8580]">
                Match: {Math.round(message.confidence_score * 100)}%
              </span>
              <div className="w-12 h-1 bg-white/[0.06] rounded-full overflow-hidden">
                <div
                  className="h-full bg-[#5C7E6C] rounded-full"
                  style={{ width: `${message.confidence_score * 100}%` }}
                />
              </div>
            </div>
          )}
        </div>

        {/* Answer bubble */}
        <div className="text-sm text-[#E8E4E0] leading-relaxed whitespace-pre-line">
          {responseText}
          {isLatest && !isComplete && (
            <span className="inline-block w-1.5 h-4 bg-[#5C7E6C] ml-0.5 animate-pulse" />
          )}
        </div>

        {/* Grounding & Metadata Actions */}
        {showMetadata && (
          <div className="pt-2 space-y-3">
            {/* Related Concepts badges */}
            {message.related_concepts && message.related_concepts.length > 0 && (
              <div className="flex flex-wrap gap-1.5">
                {message.related_concepts.map((concept, idx) => (
                  <span
                    key={idx}
                    className="text-[9px] font-mono bg-white/[0.04] text-[#8A8580] px-2 py-0.5 rounded border border-white/[0.04]"
                  >
                    #{concept}
                  </span>
                ))}
              </div>
            )}

            {/* Cited Sources & Page Numbers */}
            {message.sources && message.sources.length > 0 && (
              <div className="border-t border-white/[0.04] pt-3">
                <button
                  onClick={() => setShowSources(!showSources)}
                  aria-expanded={showSources}
                  className="flex items-center gap-1.5 text-xs font-mono text-[#5C7E6C] hover:text-[#6B8F7B] transition-colors outline-none"
                >
                  <FileText size={14} />
                  Study Citations ({message.sources.length})
                  {showSources ? <ChevronUp size={12} /> : <ChevronDown size={12} />}
                </button>

                {showSources && (
                  <div className="mt-3 space-y-2">
                    {message.sources.map((source, idx) => (
                      <div
                        key={idx}
                        className="bg-[#1C1F22] border border-white/[0.06] rounded-xl p-3 space-y-1.5"
                      >
                        <div className="flex items-center gap-2">
                          <span className="text-[10px] font-mono bg-white/[0.04] text-[#8A8580] px-1.5 py-0.5 rounded">
                            Page {source.page_number}
                          </span>
                          <span className="text-[10px] font-mono text-[#8A8580] opacity-40">
                            ID: {source.chunk_id}
                          </span>
                        </div>
                        <p className="text-xs text-[#8A8580] italic leading-relaxed">
                          "{source.chunk_text}"
                        </p>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            )}
          </div>
        )}

        {/* Action Controls for Interactive Tutor (Only displayed after typewriter completes) */}
        {(!isLatest || isComplete) && (
          <div className="flex flex-col gap-3 pt-3 border-t border-white/[0.04]">
            {/* Quick Actions (Simpler, Quiz, Flashcard) */}
            <div className="flex flex-wrap gap-2">
              <button
                disabled={isLoading}
                onClick={() => onActionTrigger('explain_simpler')}
                className="flex items-center gap-1.5 bg-[#1A1D21] border border-white/[0.08] hover:border-[#5C7E6C]/30 text-xs text-[#E8E4E0] hover:text-[#5C7E6C] px-3.5 py-1.5 rounded-lg transition-all"
              >
                <Brain size={13} />
                Explain Simpler
              </button>
              <button
                disabled={isLoading}
                onClick={() => onActionTrigger('quiz_me')}
                className="flex items-center gap-1.5 bg-[#1A1D21] border border-white/[0.08] hover:border-[#5C7E6C]/30 text-xs text-[#E8E4E0] hover:text-[#5C7E6C] px-3.5 py-1.5 rounded-lg transition-all"
              >
                <HelpCircle size={13} />
                Quiz Me
              </button>
              <button
                disabled={isLoading}
                onClick={() => onActionTrigger('flashcards')}
                className="flex items-center gap-1.5 bg-[#1A1D21] border border-white/[0.08] hover:border-[#5C7E6C]/30 text-xs text-[#E8E4E0] hover:text-[#5C7E6C] px-3.5 py-1.5 rounded-lg transition-all"
              >
                <Bookmark size={13} />
                Flashcards
              </button>
            </div>

            {/* Grounded Follow-up Questions */}
            {message.follow_up_questions && message.follow_up_questions.length > 0 && (
              <div className="space-y-1.5 mt-1">
                <p className="text-[10px] font-mono uppercase tracking-wider text-[#8A8580]">
                  Suggested Follow-up Questions:
                </p>
                <div className="flex flex-col gap-1.5">
                  {message.follow_up_questions.map((q, idx) => (
                    <button
                      key={idx}
                      disabled={isLoading}
                      onClick={() => onQuestionClick(q)}
                      className="text-left text-xs bg-[rgba(92,126,108,0.04)] hover:bg-[rgba(92,126,108,0.08)] border border-[rgba(92,126,108,0.12)] hover:border-[rgba(92,126,108,0.25)] text-[#5C7E6C] hover:text-white px-3 py-2 rounded-xl transition-all"
                    >
                      {q}
                    </button>
                  ))}
                </div>
              </div>
            )}
          </div>
        )}
      </div>
    </div>
  );
}

export default function Chat({ documentId, filename }: ChatProps) {
  const [messages, setMessages] = useState<Message[]>([]);
  const [input, setInput] = useState('');
  const [isTyping, setIsTyping] = useState(false);
  const scrollRef = useRef<HTMLDivElement>(null);

  // Auto scroll to bottom of chat list
  useEffect(() => {
    if (scrollRef.current) {
      scrollRef.current.scrollTop = scrollRef.current.scrollHeight;
    }
  }, [messages, isTyping]);

  // Load welcome message when active doc changes
  useEffect(() => {
    if (documentId && filename) {
      setMessages([
        {
          id: 'welcome',
          role: 'assistant',
          content: `Hi! I am your AI Study Tutor for "${filename}". I have analyzed the entire textbook and generated your study workspace. Ask me anything, or choose a prompt to begin!`,
        },
      ]);
    } else {
      setMessages([]);
    }
  }, [documentId, filename]);

  const handleSend = useCallback(async (text: string = input) => {
    if (!text.trim() || !documentId) return;

    const userMsg: Message = {
      id: Date.now().toString(),
      role: 'user',
      content: text,
    };

    setMessages((prev) => [...prev, userMsg]);
    setInput('');
    setIsTyping(true);

    try {
      const res = await tutorChat(text, documentId);
      const assistantMsg: Message = {
        id: (Date.now() + 1).toString(),
        role: 'assistant',
        content: res.answer,
        sources: res.sources,
        page_numbers: res.page_numbers,
        related_concepts: res.related_concepts,
        confidence_score: res.confidence_score,
        follow_up_questions: res.follow_up_questions,
      };
      setMessages((prev) => [...prev, assistantMsg]);
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : 'Tutor retrieval failure';
      toast.error(msg);
      setMessages((prev) => [
        ...prev,
        {
          id: (Date.now() + 1).toString(),
          role: 'assistant',
          content: `Sorry, I encountered an issue retrieving that information: ${msg}. Please try asking again.`,
        },
      ]);
    } finally {
      setIsTyping(false);
    }
  }, [input, documentId]);

  // Clear Session Chat history
  const handleClearChat = async () => {
    if (!documentId) return;
    try {
      await clearTutorChat(documentId);
      setMessages([
        {
          id: 'welcome_reset',
          role: 'assistant',
          content: `Conversation memory reset. I'm ready to answer any new questions about "${filename}".`,
        },
      ]);
      toast.success('Conversation memory reset successfully.');
    } catch {
      toast.error('Failed to reset memory cache.');
    }
  };

  // Trigger quick actions (Explain Simpler, Quiz, Flashcards)
  const handleActionTrigger = (action: string) => {
    if (!documentId) return;
    switch (action) {
      case 'explain_simpler':
        handleSend('Explain the previous answer in simpler terms.');
        break;
      case 'quiz_me':
        handleSend('Quiz me on this topic with a multiple-choice question.');
        break;
      case 'flashcards':
        handleSend('Create a Q&A study flashcard based on this concept.');
        break;
      default:
        break;
    }
  };

  // ---------------------------------------------------------------------------
  // Empty State (No active document)
  // ---------------------------------------------------------------------------
  if (!documentId) {
    return (
      <section id="study-assistant" className="bg-[#1A1D21] py-20 px-6 scroll-mt-14 border-t border-white/[0.04]">
        <div className="max-w-[800px] mx-auto text-center">
          <SectionHeader label="Study Assistant" title="Converse with Your Textbooks" />
          <div className="bg-[#2C3035]/40 border border-dashed border-white/[0.06] rounded-2xl p-16 max-w-lg mx-auto">
            <BookOpen className="mx-auto text-[#5C7E6C] opacity-40 mb-4 animate-pulse" size={40} />
            <h4 className="text-base font-semibold text-[#E8E4E0] mb-2">No Active Textbook</h4>
            <p className="text-sm text-[#8A8580] leading-relaxed mb-6">
              Upload or select study material in the library above to activate your interactive AI Study Tutor.
            </p>
            <a
              href="#learning-library"
              className="inline-flex items-center justify-center bg-[#5C7E6C] hover:bg-[#6B8F7B] text-white font-medium text-sm px-6 py-2.5 rounded-full transition-all duration-300 shadow-md"
            >
              Go to Learning Library
            </a>
          </div>
        </div>
      </section>
    );
  }

  const suggestedQueries = [
    'Summarize the core concepts',
    'Explain the main formulas or terms',
    'What are the logical exam questions?',
    'Quiz me on this material',
  ];

  return (
    <section id="study-assistant" className="bg-[#1A1D21] py-20 px-6 scroll-mt-14 border-t border-white/[0.04]">
      <div className="max-w-[800px] mx-auto">
        <SectionHeader label="Study Assistant" title="Converse with Your Textbooks" />

        {/* Chat Interface */}
        <div className="bg-[#2C3035] border border-white/[0.06] rounded-2xl overflow-hidden shadow-xl">
          {/* Header Action */}
          <div className="px-6 py-3 bg-[#1C1F22] border-b border-white/[0.04] flex justify-between items-center">
            <div className="flex items-center gap-2 text-xs font-mono text-[#8A8580]">
              <span className="w-2 h-2 rounded-full bg-[#5C7E6C] status-pulse" />
              <span>AI Tutor Active ({filename})</span>
            </div>
            {messages.length > 1 && (
              <button
                onClick={handleClearChat}
                className="flex items-center gap-1.5 text-[11px] font-mono text-[#8A8580] hover:text-[#B85C5C] transition-colors outline-none focus:underline"
              >
                <Trash2 size={12} />
                Clear Chat Memory
              </button>
            )}
          </div>

          {/* Messages List */}
          <div
            ref={scrollRef}
            className="h-[460px] overflow-y-auto p-6 scrollbar-thin space-y-4"
          >
            {messages.map((msg, idx) => (
              <ChatMessage
                key={msg.id}
                message={msg}
                isLatest={msg.role === 'assistant' && idx === messages.length - 1}
                onQuestionClick={handleSend}
                onActionTrigger={handleActionTrigger}
                isLoading={isTyping}
              />
            ))}

            {isTyping && (
              <div className="flex justify-start mb-4">
                <div className="bg-[#1C1F22] border border-white/[0.06] rounded-2xl rounded-bl-[4px] px-5 py-4 shadow-md flex items-center gap-2 text-xs text-[#8A8580] font-mono">
                  <Loader2 size={14} className="animate-spin text-[#5C7E6C]" />
                  Thinking, searching textbook context...
                </div>
              </div>
            )}
          </div>

          {/* Suggested Queries */}
          {!isTyping && messages.length <= 1 && (
            <div className="px-6 pb-4 flex flex-wrap gap-2">
              {suggestedQueries.map((query) => (
                <button
                  key={query}
                  onClick={() => handleSend(query)}
                  className="bg-[rgba(92,126,108,0.08)] border border-[rgba(92,126,108,0.18)] text-[#5C7E6C] rounded-full px-4 py-1.5 text-xs hover:bg-[rgba(92,126,108,0.15)] hover:text-white transition-all duration-200 outline-none"
                >
                  {query}
                </button>
              ))}
            </div>
          )}

          {/* Input Panel */}
          <div className="p-4 border-t border-white/[0.06] bg-[#1C1F22]/50">
            <form
              onSubmit={(e) => {
                e.preventDefault();
                handleSend();
              }}
              className="flex items-center gap-3 bg-[#1A1D21] border border-white/[0.08] rounded-xl px-4 py-3 focus-within:border-[#5C7E6C]/60 transition-colors"
            >
              <Sparkles size={18} className="text-[#5C7E6C] flex-shrink-0" />
              <input
                type="text"
                value={input}
                onChange={(e) => setInput(e.target.value)}
                aria-label="Ask your AI Tutor about textbook concepts"
                placeholder="Ask a question about textbook concepts..."
                className="flex-1 bg-transparent text-sm text-[#E8E4E0] placeholder-[#8A8580] outline-none"
                disabled={isTyping}
              />
              <button
                type="submit"
                disabled={isTyping || !input.trim()}
                className="text-[#5C7E6C] hover:text-[#6B8F7B] transition-colors disabled:opacity-20 flex-shrink-0 p-1 rounded"
                aria-label="Send study query"
              >
                <Send size={20} />
              </button>
            </form>
          </div>
        </div>
      </div>
    </section>
  );
}