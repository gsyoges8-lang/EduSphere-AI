import {
  BarChart,
  Bar,
  XAxis,
  YAxis,
  Tooltip,
  ResponsiveContainer,
  Cell,
  PieChart,
  Pie,
} from 'recharts';
import { TrendingUp, Database, Clock, Layers } from 'lucide-react';
import SectionHeader from '@/components/SectionHeader';

const queryData = [
  { day: 'Mon', queries: 92 },
  { day: 'Tue', queries: 128 },
  { day: 'Wed', queries: 156 },
  { day: 'Thu', queries: 114 },
  { day: 'Fri', queries: 178 },
  { day: 'Sat', queries: 89 },
  { day: 'Sun', queries: 90 },
];

const topDocs = [
  { name: 'AI Research Papers', count: 342 },
  { name: 'Company Policies', count: 256 },
  { name: 'Legal Contracts', count: 198 },
  { name: 'Training Manuals', count: 51 },
];

const accuracyData = [
  { name: 'Correct Recall', value: 94.2, color: '#5C7E6C' },
  { name: 'Partial Match', value: 4.1, color: '#C4956A' },
  { name: 'Incorrect Recall', value: 1.7, color: '#B85C5C' },
];

const miniStats = [
  { icon: Layers, label: 'Indexed Concept Elements', value: '12,480 Chunks' },
  { icon: Database, label: 'Avg. Chunk Density', value: '512 tokens' },
  { icon: TrendingUp, label: 'Local Store Footprint', value: '4.8 MB' },
  { icon: Clock, label: 'Last Study Update', value: '2 hours ago' },
];

const CustomTooltip = ({ active, payload, label }: { active?: boolean; payload?: Array<{ value: number }>; label?: string }) => {
  if (active && payload && payload.length) {
    return (
      <div className="bg-[#1C1F22] border border-white/[0.08] rounded-xl px-3 py-2 shadow-xl">
        <p className="text-xs text-[#8A8580] font-mono">{label}</p>
        <p className="text-sm font-semibold text-[#E8E4E0] mt-0.5">{payload[0].value} queries</p>
      </div>
    );
  }
  return null;
};

export default function Analytics() {
  return (
    <section id="learning-insights" className="bg-[#1A1D21] py-20 px-6 scroll-mt-14">
      <div className="max-w-[1200px] mx-auto">
        <SectionHeader label="Learning Insights" title="Your Study Performance Analytics" />

        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          {/* Query Distribution */}
          <div className="bg-[#2C3035] border border-white/[0.06] rounded-2xl p-6 shadow-xl">
            <h3 className="text-sm font-semibold text-[#E8E4E0] mb-6 font-mono uppercase tracking-wider text-[#5C7E6C]">
              Daily Study Activity
            </h3>
            <ResponsiveContainer width="100%" height={220}>
              <BarChart data={queryData}>
                <XAxis
                  dataKey="day"
                  tick={{ fill: '#8A8580', fontSize: 11 }}
                  axisLine={{ stroke: 'rgba(255,255,255,0.06)' }}
                  tickLine={false}
                />
                <YAxis
                  tick={{ fill: '#8A8580', fontSize: 11 }}
                  axisLine={false}
                  tickLine={false}
                />
                <Tooltip content={<CustomTooltip />} />
                <Bar dataKey="queries" radius={[4, 4, 0, 0]}>
                  {queryData.map((_, index) => (
                    <Cell key={`cell-${index}`} fill="#5C7E6C" opacity={0.7 + index * 0.05} className="transition-all hover:opacity-100 duration-200" />
                  ))}
                </Bar>
              </BarChart>
            </ResponsiveContainer>
          </div>

          {/* Top Documents */}
          <div className="bg-[#2C3035] border border-white/[0.06] rounded-2xl p-6 shadow-xl">
            <h3 className="text-sm font-semibold text-[#E8E4E0] mb-6 font-mono uppercase tracking-wider text-[#5C7E6C]">
              Top Ingested Textbooks
            </h3>
            <div className="space-y-4 pt-1">
              {topDocs.map((doc, idx) => (
                <div key={doc.name}>
                  <div className="flex justify-between text-xs mb-2">
                    <span className="text-[#E8E4E0] font-medium">{doc.name}</span>
                    <span className="text-[#8A8580] font-mono">{doc.count} references</span>
                  </div>
                  <div className="h-2 bg-white/[0.06] rounded-full overflow-hidden">
                    <div
                      className="h-full rounded-full transition-all duration-1000"
                      style={{
                        width: `${(doc.count / 400) * 100}%`,
                        background: `linear-gradient(90deg, #5C7E6C 0%, ${
                          idx === 0 ? '#8A8580' : idx === 1 ? '#6B8F7B' : '#5C7E6C'
                        } 100%)`,
                      }}
                    />
                  </div>
                </div>
              ))}
            </div>
          </div>

          {/* Response Accuracy */}
          <div className="bg-[#2C3035] border border-white/[0.06] rounded-2xl p-6 shadow-xl">
            <h3 className="text-sm font-semibold text-[#E8E4E0] mb-6 font-mono uppercase tracking-wider text-[#5C7E6C]">
              Answer Recall Mastery
            </h3>
            <div className="flex flex-col sm:flex-row items-center justify-center gap-6">
              <div className="flex-shrink-0">
                <ResponsiveContainer width={160} height={160}>
                  <PieChart>
                    <Pie
                      data={accuracyData}
                      cx="50%"
                      cy="50%"
                      innerRadius={50}
                      outerRadius={75}
                      dataKey="value"
                      strokeWidth={0}
                    >
                      {accuracyData.map((entry, index) => (
                        <Cell key={`cell-${index}`} fill={entry.color} />
                      ))}
                    </Pie>
                  </PieChart>
                </ResponsiveContainer>
              </div>
              <div className="space-y-3 w-full max-w-[200px]">
                <div className="text-3xl font-bold text-[#E8E4E0] font-mono leading-none">94.2%</div>
                <div className="space-y-1.5 border-t border-white/[0.04] pt-2">
                  {accuracyData.map((item) => (
                    <div key={item.name} className="flex items-center gap-2">
                      <div
                        className="w-2.5 h-2.5 rounded-full flex-shrink-0"
                        style={{ backgroundColor: item.color }}
                      />
                      <span className="text-xs text-[#8A8580] truncate">
                        {item.name} ({item.value}%)
                      </span>
                    </div>
                  ))}
                </div>
              </div>
            </div>
          </div>

          {/* Embedding Stats */}
          <div className="bg-[#2C3035] border border-white/[0.06] rounded-2xl p-6 shadow-xl">
            <h3 className="text-sm font-semibold text-[#E8E4E0] mb-6 font-mono uppercase tracking-wider text-[#5C7E6C]">
              Knowledge Base Summary
            </h3>
            <div className="grid grid-cols-2 gap-4">
              {miniStats.map((stat, i) => (
                <div
                  key={i}
                  className="bg-[#1C1F22] border border-white/[0.04] rounded-xl p-4 transition-all duration-200 hover:border-white/[0.08]"
                >
                  <stat.icon size={20} className="text-[#5C7E6C] mb-2" />
                  <div className="text-base font-bold text-[#E8E4E0] font-mono">
                    {stat.value}
                  </div>
                  <div className="text-[11px] text-[#8A8580] mt-1 leading-snug">{stat.label}</div>
                </div>
              ))}
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}

