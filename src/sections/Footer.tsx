export default function Footer() {
  return (
    <footer className="bg-[#1A1D21] border-t border-white/[0.06] py-12 px-6">
      <div className="max-w-[1200px] mx-auto text-center">
        {/* Logo */}
        <div className="flex items-center justify-center gap-3 mb-3">
          <div className="w-6 h-6 rounded bg-[#5C7E6C] flex items-center justify-center shadow-md">
            <span className="text-white text-[10px] font-bold font-mono">E</span>
          </div>
          <span className="font-mono text-[11px] uppercase tracking-[0.12em] text-[#E8E4E0] font-bold">
            EduSphere AI
          </span>
        </div>
        <p className="text-[13px] text-[#8A8580] mb-6">
          Intelligent Learning Companion
        </p>

        {/* Links */}
        <div className="flex items-center justify-center gap-6 mb-8 text-xs font-medium">
          <a
            href="#"
            className="text-[#8A8580] hover:text-[#E8E4E0] transition-colors outline-none focus:underline"
          >
            Project Documentation
          </a>
          <a
            href="#"
            className="text-[#8A8580] hover:text-[#E8E4E0] transition-colors outline-none focus:underline"
          >
            Source Code
          </a>
          <a
            href="#"
            className="text-[#8A8580] hover:text-[#E8E4E0] transition-colors outline-none focus:underline"
          >
            NxtWave Community
          </a>
        </div>

        {/* Bottom */}
        <div className="space-y-1">
          <p className="font-mono text-[10px] text-[#8A8580] opacity-50">
            Engineered using LangChain Â· ChromaDB Â· Gemini API
          </p>
          <p className="font-mono text-[9px] text-[#8A8580] opacity-40">
            Â© 2026 EduSphere AI Â· Submitted for NxtWave Idea2Impact Hackathon
          </p>
        </div>
      </div>
    </footer>
  );
}

