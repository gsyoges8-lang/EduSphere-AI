import { ChevronDown } from 'lucide-react';

export default function Hero() {
  const scrollToLibrary = () => {
    const el = document.getElementById('learning-library');
    if (el) el.scrollIntoView({ behavior: 'smooth' });
  };

  const scrollToProgress = () => {
    const el = document.getElementById('study-progress');
    if (el) el.scrollIntoView({ behavior: 'smooth' });
  };

  return (
    <section id="hero" className="relative w-full h-screen overflow-hidden flex items-center justify-center">
      {/* Video Background */}
      <video
        autoPlay
        loop
        muted
        playsInline
        poster="/images/bg-abstract.jpg"
        className="absolute inset-0 w-full h-full object-cover opacity-60"
      >
        <source src="/videos/hero-ocean.mp4" type="video/mp4" />
      </video>

      {/* Background Overlay */}
      <div className="absolute inset-0 bg-gradient-to-b from-[#1A1D21]/20 via-[#1A1D21]/60 to-[#1A1D21]" />

      {/* Content */}
      <div className="relative z-10 flex items-center justify-center px-4 max-w-3xl text-center">
        <div className="glass-panel">
          <p className="font-mono text-[11px] uppercase tracking-[0.15em] text-[#5C7E6C] mb-4 font-semibold">
            Social Impact Learning Platform
          </p>
          <h1 className="text-[clamp(32px,5vw,52px)] font-bold text-white leading-[1.15] tracking-[-0.03em] mb-4">              Every textbook deserves an
            <br />
            <span className="text-white">intelligent tutor.</span>
          </h1>
          <p className="text-sm sm:text-base text-[#8A8580] max-w-[520px] mx-auto mb-8 leading-relaxed">
            Upload textbooks, notes and previous papers. Generate summaries, quizzes, flashcards and ask questions using AI.
          </p>

          <div className="flex flex-col sm:flex-row items-center justify-center gap-3">
            <button
              onClick={scrollToLibrary}
              className="w-full sm:w-auto inline-flex items-center justify-center gap-2 bg-[#5C7E6C] hover:bg-[#6B8F7B] text-white font-medium text-sm px-8 py-3 rounded-full transition-all duration-300 hover:shadow-[0_0_24px_rgba(92,126,108,0.3)] outline-none focus-visible:ring-2 focus-visible:ring-[#5C7E6C] focus-visible:ring-offset-2 focus-visible:ring-offset-[#1A1D21]"
            >
              Start Learning
            </button>
            <button
              onClick={scrollToProgress}
              className="w-full sm:w-auto inline-flex items-center justify-center gap-2 border border-white/[0.12] text-[#8A8580] hover:text-[#E8E4E0] hover:bg-white/[0.04] font-medium text-sm px-8 py-3 rounded-full transition-all duration-300 outline-none focus-visible:ring-2 focus-visible:ring-[#5C7E6C] focus-visible:ring-offset-2 focus-visible:ring-offset-[#1A1D21]"
            >
              Explore Demo
            </button>
          </div>
        </div>
      </div>

      {/* Scroll indicator */}
      <button
        onClick={scrollToProgress}
        className="absolute bottom-8 left-1/2 -translate-x-1/2 z-10 bounce-subtle p-2 text-[#8A8580] hover:text-[#E8E4E0] outline-none focus-visible:ring-2 focus-visible:ring-[#5C7E6C] rounded-full"
        aria-label="Scroll to Study Progress"
      >
        <ChevronDown size={24} className="opacity-50 hover:opacity-100 transition-opacity" />
      </button>
    </section>
  );
}