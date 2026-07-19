import { useState, useEffect, useCallback } from 'react';
import {
  Sparkles,
  Lightbulb,
  Bookmark,
  Target,
  FileText,
  Layers,
  HelpCircle,
  Clock,
  Gauge,
  Calendar,
  AlertCircle,
  RefreshCw,
  Search,
  CheckCircle2,
  ChevronDown,
  ChevronUp,
  Loader2,
} from 'lucide-react';
import SectionHeader from '@/components/SectionHeader';
import { getWorkspace, searchDocuments } from '@/services/api';
import type { StudyWorkspaceResponse, SearchResultResponse } from '@/types';
import { toast } from 'sonner';

interface StudyWorkspaceProps {
  documentId: string | null;
  filename: string | null;
  onClearSelection: () => void;
}

export default function StudyWorkspace({
  documentId,
  filename,
  onClearSelection,
}: StudyWorkspaceProps) {
  const [workspace, setWorkspace] = useState<StudyWorkspaceResponse | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  // Search state
  const [searchQuery, setSearchQuery] = useState('');
  const [searching, setSearching] = useState(false);
  const [searchResults, setSearchResults] = useState<SearchResultResponse[]>([]);
  const [searchError, setSearchError] = useState<string | null>(null);
  const [showSearch, setShowSearch] = useState(false);

  // Fetch Workspace Data
  const fetchWorkspace = useCallback(async (docId: string) => {
    setLoading(true);
    setError(null);
    try {
      const data = await getWorkspace(docId);
      setWorkspace(data);
      setSearchResults([]); // clear previous search
      setSearchQuery('');
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : 'Failed to retrieve workspace details';
      setError(msg);
      toast.error(msg);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    if (documentId) {
      fetchWorkspace(documentId);
    } else {
      setWorkspace(null);
    }
  }, [documentId, fetchWorkspace]);

  // Handle Search Submissions
  const handleSearch = async (e?: React.FormEvent) => {
    if (e) e.preventDefault();
    if (!searchQuery.trim() || !documentId) return;

    setSearching(true);
    setSearchError(null);
    try {
      const results = await searchDocuments(searchQuery, [documentId]);
      setSearchResults(results);
      if (results.length === 0) {
        toast.info('No relevant segments found matching query.');
      } else {
        toast.success(`Found ${results.length} relevant context matches.`);
      }
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : 'Search retrieval failed';
      setSearchError(msg);
      toast.error(msg);
    } finally {
      setSearching(false);
    }
  };

  const retrySearch = () => {
    handleSearch();
  };

  // Helper to format difficulty badge styling
  const getDifficultyColor = (diff?: string) => {
    switch (diff?.toLowerCase()) {
      case 'easy':
        return 'bg-[rgba(92,126,108,0.1)] text-[#5C7E6C] border-[#5C7E6C]/30';
      case 'medium':
        return 'bg-[rgba(196,149,106,0.1)] text-[#C4956A] border-[#C4956A]/30';
      case 'hard':
        return 'bg-[rgba(184,92,92,0.1)] text-[#B85C5C] border-[#B85C5C]/30';
      default:
        return 'bg-white/[0.04] text-[#8A8580] border-white/[0.08]';
    }
  };

  // ---------------------------------------------------------------------------
  // Empty State (No Document Selected)
  // ---------------------------------------------------------------------------
  if (!documentId) {
    return (
      <section id="study-workspace" className="bg-[#1A1D21] py-20 px-6 scroll-mt-14 border-t border-white/[0.04]">
        <div className="max-w-[1200px] mx-auto text-center">
          <SectionHeader label="Study Center" title="AI Study Workspace" />
          <div className="bg-[#2C3035]/40 border border-dashed border-white/[0.06] rounded-2xl p-16 max-w-lg mx-auto">
            <Sparkles className="mx-auto text-[#5C7E6C] opacity-40 mb-4 animate-pulse" size={40} />
            <h4 className="text-base font-semibold text-[#E8E4E0] mb-2">No Document Selected</h4>
            <p className="text-sm text-[#8A8580] leading-relaxed mb-6">
              Select or upload a PDF textbook inside the Learning Library above, and we will automatically generate your fully structured workspace.
            </p>
            <a
              href="#learning-library"
              className="inline-flex items-center justify-center bg-[#5C7E6C] hover:bg-[#6B8F7B] text-white font-medium text-sm px-6 py-2.5 rounded-full transition-all duration-300 shadow-md shadow-[#5C7E6C]/10"
            >
              Go to Learning Library
            </a>
          </div>
        </div>
      </section>
    );
  }

  // ---------------------------------------------------------------------------
  // Loading Skeleton State
  // ---------------------------------------------------------------------------
  if (loading) {
    return (
      <section id="study-workspace" className="bg-[#1A1D21] py-20 px-6 scroll-mt-14 border-t border-white/[0.04]">
        <div className="max-w-[1200px] mx-auto">
          <SectionHeader label="Study Center" title="AI Study Workspace" />

          {/* Skeleton Dashboard */}
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 mb-10">
            {[1, 2, 3, 4].map((i) => (
              <div key={i} className="bg-[#2C3035] border border-white/[0.06] rounded-2xl p-6 h-[112px] flex flex-col justify-between">
                <div className="w-8 h-8 rounded bg-white/[0.04] skeleton-shimmer" />
                <div className="w-3/4 h-6 rounded bg-white/[0.04] skeleton-shimmer" />
              </div>
            ))}
          </div>

          {/* Skeleton Body */}
          <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
            <div className="lg:col-span-2 space-y-6">
              {/* Executive Summary Skeleton */}
              <div className="bg-[#2C3035] border border-white/[0.06] rounded-2xl p-8 space-y-4">
                <div className="w-1/3 h-5 rounded bg-white/[0.04] skeleton-shimmer" />
                <div className="space-y-2">
                  <div className="w-full h-4 rounded bg-white/[0.04] skeleton-shimmer" />
                  <div className="w-full h-4 rounded bg-white/[0.04] skeleton-shimmer" />
                  <div className="w-5/6 h-4 rounded bg-white/[0.04] skeleton-shimmer" />
                </div>
              </div>

              {/* Revision Notes Skeleton */}
              <div className="bg-[#2C3035] border border-white/[0.06] rounded-2xl p-8 space-y-4">
                <div className="w-1/3 h-5 rounded bg-white/[0.04] skeleton-shimmer" />
                <div className="space-y-2">
                  <div className="w-full h-4 rounded bg-white/[0.04] skeleton-shimmer" />
                  <div className="w-11/12 h-4 rounded bg-white/[0.04] skeleton-shimmer" />
                  <div className="w-full h-4 rounded bg-white/[0.04] skeleton-shimmer" />
                  <div className="w-2/3 h-4 rounded bg-white/[0.04] skeleton-shimmer" />
                </div>
              </div>
            </div>

            <div className="space-y-6">
              {/* Side Panels Skeletons */}
              {[1, 2].map((i) => (
                <div key={i} className="bg-[#2C3035] border border-white/[0.06] rounded-2xl p-6 space-y-4">
                  <div className="w-1/2 h-5 rounded bg-white/[0.04] skeleton-shimmer" />
                  <div className="space-y-2">
                    <div className="w-full h-8 rounded bg-white/[0.04] skeleton-shimmer" />
                    <div className="w-full h-8 rounded bg-white/[0.04] skeleton-shimmer" />
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>
      </section>
    );
  }

  // ---------------------------------------------------------------------------
  // Error State
  // ---------------------------------------------------------------------------
  if (error || !workspace) {
    return (
      <section id="study-workspace" className="bg-[#1A1D21] py-20 px-6 scroll-mt-14 border-t border-white/[0.04]">
        <div className="max-w-[1200px] mx-auto text-center">
          <SectionHeader label="Study Center" title="AI Study Workspace" />
          <div className="bg-[#2C3035] border border-[#B85C5C]/20 rounded-2xl p-12 max-w-lg mx-auto error-shake">
            <AlertCircle size={40} className="text-[#B85C5C] mx-auto mb-4" />
            <h4 className="text-base font-semibold text-[#E8E4E0] mb-2">Error Loading Workspace</h4>
            <p className="text-sm text-[#8A8580] leading-relaxed mb-6">
              {error || 'Unable to build workspace cache. Verify document details and try again.'}
            </p>
            <div className="flex justify-center gap-3">
              <button
                onClick={() => fetchWorkspace(documentId)}
                className="flex items-center gap-2 bg-[#5C7E6C] hover:bg-[#6B8F7B] text-white font-medium text-sm px-6 py-2.5 rounded-full transition-all duration-300 outline-none"
              >
                <RefreshCw size={14} />
                Retry Loading
              </button>
              <button
                onClick={onClearSelection}
                className="border border-white/[0.12] text-[#8A8580] hover:text-[#E8E4E0] font-medium text-sm px-6 py-2.5 rounded-full transition-all duration-300 outline-none"
              >
                Clear Selection
              </button>
            </div>
          </div>
        </div>
      </section>
    );
  }

  // ---------------------------------------------------------------------------
  // Main Workspace Layout
  // ---------------------------------------------------------------------------
  return (
    <section id="study-workspace" className="bg-[#1A1D21] py-20 px-6 scroll-mt-14 border-t border-white/[0.04]">
      <div className="max-w-[1200px] mx-auto">
        <div className="flex flex-col md:flex-row justify-between items-start md:items-center mb-8 gap-4">
          <div>
            <p className="font-mono text-[11px] uppercase tracking-[0.12em] text-[#5C7E6C] mb-2">
              Active Session
            </p>
            <h2 className="text-[28px] sm:text-[32px] font-semibold text-[#E8E4E0] tracking-[-0.02em] leading-tight">
              {filename || 'AI Study Workspace'}
            </h2>
          </div>
          <button
            onClick={onClearSelection}
            className="text-xs font-mono uppercase bg-[#2C3035] border border-white/[0.06] text-[#8A8580] hover:text-[#E8E4E0] px-4 py-2 rounded-full transition-colors"
          >
            Clear Active Document
          </button>
        </div>

        {/* ── 5. AI Learning Dashboard (Metric Cards) ── */}
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-4 mb-10 fade-in-up">
          {/* Card 1: Processing Status */}
          <div className="bg-[#2C3035] border border-white/[0.06] rounded-2xl p-5 hover:border-[rgba(92,126,108,0.25)] transition-all">
            <div className="flex items-center justify-between mb-3">
              <CheckCircle2 size={20} className="text-[#5C7E6C]" />
              <span className="text-[10px] font-mono uppercase bg-[#5C7E6C]/10 text-[#5C7E6C] px-2 py-0.5 rounded-full">
                Active
              </span>
            </div>
            <div className="text-lg font-bold text-[#E8E4E0] truncate">Indexed & Loaded</div>
            <div className="text-[11px] text-[#8A8580] mt-1 font-mono">Cognitive Pipeline Ready</div>
          </div>

          {/* Card 2: Knowledge Base Stats */}
          <div className="bg-[#2C3035] border border-white/[0.06] rounded-2xl p-5 hover:border-[rgba(92,126,108,0.25)] transition-all">
            <div className="flex items-center justify-between mb-3">
              <Layers size={20} className="text-[#5C7E6C]" />
              <span className="text-[10px] font-mono text-[#8A8580]">Vector Space</span>
            </div>
            <div className="text-lg font-bold text-[#E8E4E0]">
              {workspace.total_chunks_processed} Chunks
            </div>
            <div className="text-[11px] text-[#8A8580] mt-1 font-mono">
              {workspace.total_words_processed.toLocaleString()} words analyzed
            </div>
          </div>

          {/* Card 3: Difficult / Time Estimate */}
          <div className="bg-[#2C3035] border border-white/[0.06] rounded-2xl p-5 hover:border-[rgba(92,126,108,0.25)] transition-all">
            <div className="flex items-center justify-between mb-3">
              <Clock size={20} className="text-[#5C7E6C]" />
              <span className="text-[10px] font-mono text-[#8A8580]">Study Target</span>
            </div>
            <div className="text-lg font-bold text-[#E8E4E0] truncate">
              {workspace.estimated_study_time || 'N/A'}
            </div>
            <div className="text-[11px] text-[#8A8580] mt-1 font-mono">
              Est. Study Duration
            </div>
          </div>

          {/* Card 4: Generated Time */}
          <div className="bg-[#2C3035] border border-white/[0.06] rounded-2xl p-5 hover:border-[rgba(92,126,108,0.25)] transition-all">
            <div className="flex items-center justify-between mb-3">
              <Calendar size={20} className="text-[#5C7E6C]" />
              <span className="text-[10px] font-mono text-[#8A8580]">Timestamp</span>
            </div>
            <div className="text-lg font-bold text-[#E8E4E0] truncate">
              {workspace.generated_at ? new Date(workspace.generated_at).toLocaleDateString() : 'Just now'}
            </div>
            <div className="text-[11px] text-[#8A8580] mt-1 font-mono truncate">
              Generated: {workspace.generated_at ? new Date(workspace.generated_at).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }) : 'Recently'}
            </div>
          </div>
        </div>

        {/* ── 7. Semantic Search Sub-Section ── */}
        <div className="bg-[#2C3035] border border-white/[0.06] rounded-2xl p-6 mb-8 fade-in-up">
          <button
            onClick={() => setShowSearch(!showSearch)}
            aria-expanded={showSearch}
            className="flex items-center justify-between w-full text-left font-sans"
          >
            <div className="flex items-center gap-3">
              <Search size={18} className="text-[#5C7E6C]" />
              <span className="font-mono text-sm uppercase tracking-wider text-[#E8E4E0] font-semibold">
                Explore Semantic Document Search
              </span>
            </div>
            <div className="text-[#8A8580] hover:text-[#E8E4E0]">
              {showSearch ? <ChevronUp size={16} /> : <ChevronDown size={16} />}
            </div>
          </button>

          {showSearch && (
            <div className="mt-6 pt-4 border-t border-white/[0.04] space-y-4">
              <form onSubmit={handleSearch} className="flex gap-2">
                <div className="flex-1 flex items-center bg-[#1A1D21] border border-white/[0.08] rounded-xl px-4 py-2.5 focus-within:border-[#5C7E6C]/60 transition-colors">
                  <input
                    type="text"
                    value={searchQuery}
                    onChange={(e) => setSearchQuery(e.target.value)}
                    aria-label="Search textbook context"
                    placeholder="Search for formulas, concepts, theorems, definitions inside this PDF..."
                    className="flex-1 bg-transparent text-sm text-[#E8E4E0] placeholder-[#8A8580] outline-none"
                  />
                </div>
                <button
                  type="submit"
                  disabled={searching || !searchQuery.trim()}
                  className="bg-[#5C7E6C] hover:bg-[#6B8F7B] disabled:opacity-30 text-white font-medium text-sm px-6 py-2.5 rounded-xl transition-all duration-300 flex items-center gap-2"
                >
                  {searching ? <Loader2 size={16} className="animate-spin" /> : <Search size={16} />}
                  Search
                </button>
              </form>

              {/* Search results rendering */}
              {searching && (
                <div className="space-y-2 pt-2">
                  {[1, 2].map((i) => (
                    <div key={i} className="bg-[#1C1F22] border border-white/[0.04] rounded-xl p-4 space-y-2">
                      <div className="w-1/4 h-4 rounded bg-white/[0.04] skeleton-shimmer" />
                      <div className="w-full h-8 rounded bg-white/[0.04] skeleton-shimmer" />
                    </div>
                  ))}
                </div>
              )}

              {searchError && (
                <div className="bg-[rgba(184,92,92,0.05)] border border-[#B85C5C]/20 rounded-xl p-4 flex flex-col items-center justify-center text-center">
                  <AlertCircle size={24} className="text-[#B85C5C] mb-2" />
                  <p className="text-xs text-[#8A8580] mb-2">Search API failed: {searchError}</p>
                  <button
                    onClick={retrySearch}
                    className="text-xs font-mono text-[#5C7E6C] hover:underline"
                  >
                    Retry Search
                  </button>
                </div>
              )}

              {!searching && !searchError && searchResults.length > 0 && (
                <div className="space-y-3 pt-2">
                  {searchResults.map((result, idx) => (
                    <div
                      key={idx}
                      className="bg-[#1C1F22] border border-white/[0.06] rounded-xl p-4 hover:border-[#5C7E6C]/30 transition-colors fade-in-up"
                    >
                      <div className="flex flex-wrap items-center justify-between gap-2 mb-2 pb-2 border-b border-white/[0.04]">
                        <div className="flex items-center gap-2">
                          <span className="text-xs font-mono bg-white/[0.04] text-[#8A8580] px-2 py-0.5 rounded">
                            Page {result.page_number}
                          </span>
                          <span className="text-[10px] font-mono text-[#8A8580]">
                            Chunk: {result.chunk_id}
                          </span>
                        </div>
                        {/* Similarity Score bar/percentage */}
                        <div className="flex items-center gap-2">
                          <span className="text-[10px] font-mono text-[#5C7E6C]">
                            Match Score: {Math.round(result.similarity_score * 100)}%
                          </span>
                          <div className="w-16 h-1.5 bg-white/[0.06] rounded-full overflow-hidden">
                            <div
                              className="h-full bg-[#5C7E6C] rounded-full"
                              style={{ width: `${result.similarity_score * 100}%` }}
                            />
                          </div>
                        </div>
                      </div>
                      <p className="text-xs text-[#8A8580] italic leading-relaxed">
                        "{result.chunk_text}"
                      </p>
                    </div>
                  ))}
                </div>
              )}
            </div>
          )}
        </div>

        {/* ── 6. Study Workspace Cards ── */}
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6 fade-in-up">
          {/* Main Study Details Panels (Left column) */}
          <div className="lg:col-span-2 space-y-6">
            {/* Executive Summary Card */}
            <div className="bg-[#2C3035] border border-white/[0.06] rounded-2xl p-8 hover:border-[#5C7E6C]/10 transition-colors">
              <div className="flex items-center gap-3 mb-6">
                <div className="w-8 h-8 rounded-lg bg-[rgba(92,126,108,0.1)] flex items-center justify-center">
                  <Sparkles size={18} className="text-[#5C7E6C]" />
                </div>
                <h3 className="text-lg font-semibold text-[#E8E4E0]">Executive Summary</h3>
              </div>
              <p className="text-sm text-[#8A8580] leading-relaxed whitespace-pre-line">
                {workspace.executive_summary}
              </p>
            </div>

            {/* Revision Notes Card */}
            <div className="bg-[#2C3035] border border-white/[0.06] rounded-2xl p-8 hover:border-[#5C7E6C]/10 transition-colors">
              <div className="flex items-center gap-3 mb-6">
                <div className="w-8 h-8 rounded-lg bg-[rgba(92,126,108,0.1)] flex items-center justify-center">
                  <FileText size={18} className="text-[#5C7E6C]" />
                </div>
                <h3 className="text-lg font-semibold text-[#E8E4E0]">Revision Notes</h3>
              </div>
              <div className="prose prose-invert max-w-none text-sm text-[#8A8580] leading-relaxed whitespace-pre-line">
                {workspace.revision_notes}
              </div>
            </div>

            {/* Sub-grid for definitions and potential questions in left column to avoid blank columns */}
            {(workspace.important_definitions.length > 0 || workspace.potential_exam_questions.length > 0) && (
              <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                {/* Important Definitions Card */}
                {workspace.important_definitions.length > 0 && (
                  <div className={`bg-[#2C3035] border border-white/[0.06] rounded-2xl p-6 ${
                    workspace.potential_exam_questions.length > 0 ? '' : 'md:col-span-2'
                  }`}>
                    <div className="flex items-center gap-2 mb-4">
                      <Bookmark size={16} className="text-[#5C7E6C]" />
                      <span className="font-mono text-xs uppercase tracking-wider text-[#E8E4E0] font-semibold">
                        Important Definitions
                      </span>
                    </div>
                    <div className="space-y-4">
                      {workspace.important_definitions.map((def, i) => (
                        <div key={i} className="space-y-1">
                          <div className="text-xs font-semibold text-[#E8E4E0] font-mono">
                            {def.term}
                          </div>
                          <div className="text-xs text-[#8A8580] leading-relaxed">
                            {def.definition}
                          </div>
                        </div>
                      ))}
                    </div>
                  </div>
                )}

                {/* Potential Exam Questions Card */}
                {workspace.potential_exam_questions.length > 0 && (
                  <div className={`bg-[#2C3035] border border-white/[0.06] rounded-2xl p-6 ${
                    workspace.important_definitions.length > 0 ? '' : 'md:col-span-2'
                  }`}>
                    <div className="flex items-center gap-2 mb-4">
                      <HelpCircle size={16} className="text-[#5C7E6C]" />
                      <span className="font-mono text-xs uppercase tracking-wider text-[#E8E4E0] font-semibold">
                        Potential Exam Questions
                      </span>
                    </div>
                    <ol className="space-y-3">
                      {workspace.potential_exam_questions.map((question, i) => (
                        <li key={i} className="text-xs text-[#8A8580] leading-relaxed flex items-start gap-2">
                          <span className="text-[#5C7E6C] font-mono">Q{i + 1}.</span>
                          <span>{question}</span>
                        </li>
                      ))}
                    </ol>
                  </div>
                )}
              </div>
            )}
          </div>

          {/* Structured Concept Meta Panels (Right column) */}
          <div className="space-y-6">
            {/* Topic & Objectives Card */}
            <div className="bg-[#2C3035] border border-white/[0.06] rounded-2xl p-6">
              {/* Estimated Difficulty and Study Time Badges */}
              <div className="flex gap-2 mb-6">
                <span
                  className={`text-xs font-semibold px-3 py-1 rounded-full border ${getDifficultyColor(
                    workspace.estimated_difficulty,
                  )}`}
                >
                  <Gauge size={12} className="inline mr-1" />
                  {workspace.estimated_difficulty || 'Medium'} Difficulty
                </span>
                <span className="text-xs font-semibold px-3 py-1 rounded-full border border-white/[0.08] bg-white/[0.02] text-[#8A8580]">
                  <Clock size={12} className="inline mr-1" />
                  {workspace.estimated_study_time || 'N/A'} Study Time
                </span>
              </div>

              {/* Learning Objectives */}
              <div className="mb-6">
                <div className="flex items-center gap-2 mb-3">
                  <Target size={16} className="text-[#5C7E6C]" />
                  <span className="font-mono text-xs uppercase tracking-wider text-[#E8E4E0] font-semibold">
                    Learning Objectives
                  </span>
                </div>
                <ul className="space-y-2">
                  {workspace.learning_objectives.map((obj, i) => (
                    <li key={i} className="text-xs text-[#8A8580] leading-relaxed flex items-start gap-2">
                      <span className="w-1.5 h-1.5 rounded-full bg-[#5C7E6C] mt-1.5 flex-shrink-0" />
                      <span>{obj}</span>
                    </li>
                  ))}
                </ul>
              </div>

              {/* Important Topics */}
              <div>
                <div className="flex items-center gap-2 mb-3">
                  <Layers size={16} className="text-[#5C7E6C]" />
                  <span className="font-mono text-xs uppercase tracking-wider text-[#E8E4E0] font-semibold">
                    Important Topics
                  </span>
                </div>
                <div className="flex flex-wrap gap-1.5">
                  {workspace.important_topics.map((topic, i) => (
                    <span
                      key={i}
                      className="text-[10px] font-mono bg-white/[0.04] text-[#8A8580] px-2.5 py-1 rounded-md border border-white/[0.04]"
                    >
                      {topic}
                    </span>
                  ))}
                </div>
              </div>
            </div>

            {/* Key Concepts Card */}
            <div className="bg-[#2C3035] border border-white/[0.06] rounded-2xl p-6">
              <div className="flex items-center gap-2 mb-4">
                <Lightbulb size={16} className="text-[#5C7E6C]" />
                <span className="font-mono text-xs uppercase tracking-wider text-[#E8E4E0] font-semibold">
                  Key Concepts
                </span>
              </div>
              <ul className="space-y-3">
                {workspace.key_concepts.map((concept, i) => (
                  <li key={i} className="text-xs text-[#8A8580] leading-relaxed flex items-start gap-2">
                    <span className="text-[#5C7E6C] font-semibold font-mono">{(i + 1).toString().padStart(2, '0')}.</span>
                    <span>{concept}</span>
                  </li>
                ))}
              </ul>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}