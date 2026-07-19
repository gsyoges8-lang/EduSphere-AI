import type { LucideIcon } from 'lucide-react';

interface MetricCardProps {
  icon: LucideIcon;
  value: string;
  label: string;
}

export default function MetricCard({ icon: Icon, value, label }: MetricCardProps) {
  return (
    <div className="bg-[#2C3035] border border-white/[0.06] rounded-2xl p-6 transition-all duration-300 hover:border-[rgba(92,126,108,0.3)] hover:shadow-[0_0_16px_rgba(92,126,108,0.1)] focus-within:ring-2 focus-within:ring-[#5C7E6C] focus-within:ring-offset-2 focus-within:ring-offset-[#1A1D21] outline-none">
      <Icon size={24} className="text-[#5C7E6C] mb-3 animate-pulse" />
      <div className="text-[28px] font-semibold text-[#E8E4E0] leading-tight">
        {value}
      </div>
      <div className="text-[13px] text-[#8A8580] mt-1">{label}</div>
    </div>
  );
}