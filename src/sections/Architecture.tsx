import { Upload, BookOpen, Layers, MessageSquare, GraduationCap, TrendingUp, Search, Sparkles } from 'lucide-react';
import SectionHeader from '@/components/SectionHeader';

const techBadges = [
  'Python Ingest',
  'Vector Indexer',
  'ChromaDB Local Store',
  'Google Gemini API',
  'Sentence Transformers',
  'FastAPI Gateway',
];

const flowBlocks = [
  {
    icon: Upload,
    title: '1. Upload',
    subtitle: 'Import PDFs, books or notes',
  },
  {
    icon: BookOpen,
    title: '2. Understand',
    subtitle: 'Extract text & context',
  },
  {
    icon: Layers,
    title: '3. Learn',
    subtitle: 'Concept mapping & semantic indexing',
  },
  {
    icon: MessageSquare,
    title: '4. Ask',
    subtitle: 'Interact with AI Study Assistant',
  },
  {
    icon: GraduationCap,
    title: '5. Practice',
    subtitle: 'Solve dynamic revision quizzes',
  },
  {
    icon: TrendingUp,
    title: '6. Master',
    subtitle: 'Inspect concept mastery metrics',
  },
];

export default function Architecture() {
  return (
    <section id="how-ai-works" className="bg-[#1A1D21] py-20 px-6 scroll-mt-14">
      <div className="max-w-[1100px] mx-auto">
        <SectionHeader label="System Design" title="How EduSphere AI Works" />

        {/* Architecture Diagram */}
        <div className="bg-[#2C3035] border border-white/[0.06] rounded-2xl p-8 mb-8 shadow-xl">
          {/* Main Pipeline */}
          <div className="grid grid-cols-2 md:grid-cols-6 gap-4 relative">
            {flowBlocks.map((block, index) => (
              <div key={block.title} className="flex flex-col items-center justify-between text-center h-full">
                <div className="flex-1 w-full bg-[#1C1F22] border border-white/[0.04] p-4 rounded-xl group transition-all duration-300 hover:border-[rgba(92,126,108,0.4)] hover:shadow-[0_0_20px_rgba(92,126,108,0.1)] flex flex-col justify-center">
                  <block.icon
                    size={28}
                    className="text-[#5C7E6C] mx-auto mb-2 transition-transform duration-300 group-hover:scale-110"
                  />
                  <div className="text-xs font-bold text-[#E8E4E0] leading-tight">
                    {block.title}
                  </div>
                  <div className="text-[10px] text-[#8A8580] mt-1.5 leading-snug">{block.subtitle}</div>
                </div>

                {index < flowBlocks.length - 1 && (
                  <div className="hidden md:block w-full h-[1px] bg-[rgba(92,126,108,0.15)] relative mt-4">
                    <div
                      className="absolute top-1/2 -translate-y-1/2 w-1.5 h-1.5 rounded-full bg-[#5C7E6C] flow-dot-anim"
                      style={{
                        animationDelay: `${index * 0.5}s`,
                      }}
                    />
                  </div>
                )}
              </div>
            ))}
          </div>

          {/* Query Flow Branch */}
          <div className="mt-8 pt-8 border-t border-white/[0.04]">
            <div className="flex flex-col md:flex-row items-center justify-center gap-6">
              <div className="bg-[#1C1F22] border border-white/[0.06] px-6 py-4 rounded-xl text-center flex items-center gap-3 shadow-md">
                <Search size={22} className="text-[#C4956A]" />
                <div className="text-left">
                  <div className="text-sm font-semibold text-[#E8E4E0]">Student Inquiry</div>
                  <div className="text-[11px] text-[#8A8580] mt-0.5">Natural language query</div>
                </div>
              </div>

              <div className="hidden md:flex items-center gap-2">
                <div className="relative w-14 h-[1px] bg-[rgba(197,149,106,0.3)]">
                  <div className="absolute top-1/2 -translate-y-1/2 w-1.5 h-1.5 rounded-full bg-[#C4956A] flow-dot-anim" />
                </div>
                <span className="text-[9px] font-mono text-[#8A8580] uppercase tracking-wider">Semantic Retrieval</span>
                <div className="relative w-14 h-[1px] bg-[rgba(197,149,106,0.3)]">
                  <div className="absolute top-1/2 -translate-y-1/2 w-1.5 h-1.5 rounded-full bg-[#C4956A] flow-dot-anim" style={{ animationDelay: '0.4s' }} />
                </div>
              </div>

              <div className="flex gap-3">
                <div className="bg-[#1C1F22]/80 border border-white/[0.04] px-4 py-3 rounded-lg text-center opacity-85">
                  <Layers size={18} className="text-[#5C7E6C] mx-auto mb-1" />
                  <div className="text-[11px] text-[#8A8580]">Context Match</div>
                </div>
                <div className="bg-[#1C1F22]/80 border border-white/[0.04] px-4 py-3 rounded-lg text-center opacity-85">
                  <Sparkles size={18} className="text-[#5C7E6C] mx-auto mb-1" />
                  <div className="text-[11px] text-[#8A8580]">AI Synthesis</div>
                </div>
              </div>
            </div>
          </div>
        </div>

        {/* Tech Stack Badges */}
        <div className="flex flex-wrap justify-center gap-2">
          {techBadges.map((badge) => (
            <span
              key={badge}
              className="bg-[rgba(92,126,108,0.06)] border border-[rgba(92,126,108,0.12)] text-[#5C7E6C] rounded-full px-3 py-1 font-mono text-[10px] uppercase tracking-[0.06em]"
            >
              {badge}
            </span>
          ))}
        </div>
      </div>
    </section>
  );
}

