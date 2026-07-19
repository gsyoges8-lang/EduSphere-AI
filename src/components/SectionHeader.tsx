
interface SectionHeaderProps {
  label: string;
  title: string;
}

export default function SectionHeader({ label, title }: SectionHeaderProps) {
  return (
    <div className="mb-12">
      <p className="font-mono text-[11px] uppercase tracking-[0.12em] text-[#5C7E6C] mb-3">
        {label}
      </p>
      <h2 className="text-[32px] font-semibold text-[#E8E4E0] tracking-[-0.02em] leading-tight">
        {title}
      </h2>
    </div>
  );
}