import { BookOpen, Clock, MessageSquare, TrendingUp, Layers, FileText } from 'lucide-react';
import SectionHeader from '@/components/SectionHeader';
import MetricCard from '@/components/MetricCard';

const stats = [
  { icon: BookOpen, value: '12', label: 'Books Uploaded' },
  { icon: Clock, value: '48', label: 'Study Sessions' },
  { icon: MessageSquare, value: '847', label: 'Questions Answered' },
  { icon: TrendingUp, value: '99.2%', label: 'Learning Accuracy' },
];

const pipelineSteps = [
  { icon: FileText, title: 'Upload Ingestion', subtitle: 'Drop texts & guides' },
  { icon: Layers, title: 'Concept Segmentation', subtitle: 'Extract paragraphs' },
  { icon: TrendingUp, title: 'Semantic Linkage', subtitle: 'Generate vectors' },
  { icon: MessageSquare, title: 'Tutor Activation', subtitle: 'Quiz & Chat ready' },
];

export default function Dashboard() {
  return (
    <section id="study-progress" className="bg-[#1A1D21] py-20 px-6 scroll-mt-14">
      <div className="max-w-[1200px] mx-auto">
        <SectionHeader label="Study Progress" title="Your Educational AI Workspace" />

        {/* Stats Row */}
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 mb-12">
          {stats.map((stat, i) => (
            <MetricCard
              key={i}
              icon={stat.icon}
              value={stat.value}
              label={stat.label}
            />
          ))}
        </div>

        {/* Pipeline Visualization */}
        <div className="bg-[#2C3035] border border-white/[0.06] rounded-2xl p-8 shadow-xl">
          <h3 className="text-[16px] font-semibold text-[#E8E4E0] mb-8 font-mono tracking-wide uppercase text-[#5C7E6C]">
            EduSphere Cognitive Processing Flow
          </h3>
          <div className="flex flex-col md:flex-row items-center justify-between gap-4 relative">
            {pipelineSteps.map((step, index) => (
              <div key={step.title} className="flex flex-col md:flex-row items-center w-full md:w-auto">
                <div className="flex-1 md:w-[200px] bg-[#1C1F22] border border-white/[0.04] rounded-2xl p-5 text-center transition-all duration-300 hover:border-[rgba(92,126,108,0.5)] hover:shadow-[0_0_16px_rgba(92,126,108,0.1)] group outline-none focus-within:ring-2 focus-within:ring-[#5C7E6C]">
                  <step.icon
                    size={28}
                    className="text-[#5C7E6C] mx-auto mb-3 transition-transform duration-300 group-hover:scale-110"
                  />
                  <div className="text-sm font-semibold text-[#E8E4E0]">{step.title}</div>
                  <div className="text-xs text-[#8A8580] mt-1">{step.subtitle}</div>
                </div>

                {index < pipelineSteps.length - 1 && (
                  <div className="hidden md:flex items-center w-12 h-[1px] bg-[rgba(92,126,108,0.2)] relative mx-2 flex-shrink-0">
                    <div
                      className="w-2 h-2 rounded-full bg-[#5C7E6C] absolute flow-dot-anim"
                      style={{
                        animationDelay: `${index * 0.7}s`,
                      }}
                    />
                  </div>
                )}
                {index < pipelineSteps.length - 1 && (
                  <div className="md:hidden w-[1px] h-8 bg-[rgba(92,126,108,0.2)] my-2" />
                )}
              </div>
            ))}
          </div>
        </div>
      </div>
    </section>
  );
}