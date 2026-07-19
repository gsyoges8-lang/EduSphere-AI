import { useState, useEffect } from 'react';
import {
  LayoutDashboard,
  BookOpen,
  MessageSquare,
  GraduationCap,
  LineChart,
  Cpu,
  Menu,
  Sun,
  Moon,
  Info,
  Sparkles,
} from 'lucide-react';
import { Sheet, SheetContent, SheetTrigger } from '@/components/ui/sheet';
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from '@/components/ui/dialog';
import { toast } from 'sonner';

const navLinks = [
  { label: 'Study Progress', href: '#study-progress', icon: LayoutDashboard },
  { label: 'Learning Library', href: '#learning-library', icon: BookOpen },
  { label: 'Study Workspace', href: '#study-workspace', icon: Sparkles },
  { label: 'Study Assistant', href: '#study-assistant', icon: MessageSquare },
  { label: 'Smart Revision', href: '#smart-revision', icon: GraduationCap },
  { label: 'Learning Insights', href: '#learning-insights', icon: LineChart },
  { label: 'How AI Works', href: '#how-ai-works', icon: Cpu },
];

interface NavigationProps {
  activeDocumentId: string | null;
}

export default function Navigation({ activeDocumentId }: NavigationProps) {
  const [mobileOpen, setMobileOpen] = useState(false);
  const [isDarkMode, setIsDarkMode] = useState(() => {
    const saved = localStorage.getItem('theme');
    if (saved === 'light') return false;
    return true;
  });
  const [activeId, setActiveId] = useState('study-progress');

  // Apply theme class to document element on theme state change
  useEffect(() => {
    if (isDarkMode) {
      document.documentElement.classList.remove('light');
    } else {
      document.documentElement.classList.add('light');
    }
  }, [isDarkMode]);

  // Scrollspy implementation
  useEffect(() => {
    const observerOptions = {
      root: null,
      rootMargin: '-20% 0px -60% 0px',
      threshold: 0,
    };

    const observer = new IntersectionObserver((entries) => {
      entries.forEach((entry) => {
        if (entry.isIntersecting) {
          setActiveId(entry.target.id);
        }
      });
    }, observerOptions);

    navLinks.forEach((link) => {
      const id = link.href.substring(1);
      const el = document.getElementById(id);
      if (el) observer.observe(el);
    });

    return () => {
      navLinks.forEach((link) => {
        const id = link.href.substring(1);
        const el = document.getElementById(id);
        if (el) observer.unobserve(el);
      });
    };
  }, []);

  const handleClick = (e: React.MouseEvent<HTMLAnchorElement>, href: string) => {
    e.preventDefault();
    const targetId = href.substring(1);
    const el = document.getElementById(targetId);
    if (el) {
      if ((window as any).lenis) {
        (window as any).lenis.scrollTo(el, { duration: 1.2 });
      } else {
        el.scrollIntoView({ behavior: 'smooth' });
      }
      setActiveId(targetId);
    }
    setMobileOpen(false);
  };

  const handleLogoClick = (e: React.MouseEvent) => {
    e.preventDefault();
    setActiveId('study-progress');
    if ((window as any).lenis) {
      (window as any).lenis.scrollTo(0, { duration: 1.2 });
    } else {
      window.scrollTo({ top: 0, behavior: 'smooth' });
    }
    setMobileOpen(false);
  };

  const handleThemeToggle = () => {
    const nextDark = !isDarkMode;
    setIsDarkMode(nextDark);
    localStorage.setItem('theme', nextDark ? 'dark' : 'light');
    toast.success(
      nextDark
        ? 'Theme toggled: Dark mode active.'
        : 'Theme toggled: Light mode active.'
    );
  };

  const renderNavItems = () => {
    return (
      <div className="flex flex-col gap-1 w-full">
        {navLinks.map((link) => {
          const Icon = link.icon;
          const targetId = link.href.substring(1);
          const isActive = activeId === targetId;

          return (
            <a
              key={link.href}
              href={link.href}
              onClick={(e) => handleClick(e, link.href)}
              className={`flex items-center justify-between px-4 py-3 rounded-xl text-sm font-medium transition-all duration-200 outline-none focus-visible:ring-2 focus-visible:ring-[#5C7E6C] ${
                isActive
                  ? 'bg-[rgba(92,126,108,0.15)] text-[#5C7E6C] border-l-2 border-[#5C7E6C]'
                  : 'text-[#8A8580] hover:text-[#E8E4E0] hover:bg-white/[0.04]'
              }`}
            >
              <div className="flex items-center gap-3">
                <Icon size={18} className={`${isActive ? 'text-[#5C7E6C]' : ''}`} />
                <span>{link.label}</span>
              </div>
              {link.href === '#study-workspace' && activeDocumentId && (
                <span className="w-1.5 h-1.5 rounded-full bg-[#5C7E6C] status-pulse" title="Document Loaded" />
              )}
            </a>
          );
        })}
      </div>
    );
  };

  return (
    <>
      {/* Desktop Fixed Left Sidebar */}
      <aside className="hidden md:flex flex-col w-64 fixed left-0 top-0 bottom-0 bg-[#1C1F22] border-r border-white/[0.06] p-6 z-[90] justify-between shadow-2xl">
        <div className="space-y-8 w-full">
          {/* Logo / Branding */}
          <div
            onClick={handleLogoClick}
            className="flex items-center gap-3 px-2 cursor-pointer hover:opacity-90 active:scale-95 transition-all outline-none focus-visible:ring-2 focus-visible:ring-[#5C7E6C] rounded-lg"
            role="button"
            tabIndex={0}
            onKeyDown={(e) => {
              if (e.key === 'Enter' || e.key === ' ') {
                handleLogoClick(e as any);
              }
            }}
          >
            <div className="w-8 h-8 rounded-lg bg-[#5C7E6C] flex items-center justify-center shadow-lg shadow-[#5C7E6C]/20">
              <span className="text-white text-xs font-bold font-mono">E</span>
            </div>
            <div>
              <span className="font-mono text-sm uppercase tracking-[0.12em] text-[#E8E4E0] font-bold block">
                EduSphere AI
              </span>
              <span className="text-[10px] text-[#8A8580] block mt-0.5 font-sans tracking-wide">
                Idea2Impact Hackathon
              </span>
            </div>
          </div>

          {/* Navigation Links */}
          <nav className="w-full">
            {renderNavItems()}
          </nav>
        </div>

        {/* Bottom Actions */}
        <div className="space-y-2 pt-4 border-t border-white/[0.04] w-full">
          {/* Theme Toggle Button */}
          <button
            onClick={handleThemeToggle}
            className="flex items-center justify-between w-full px-4 py-3 rounded-xl text-sm font-medium text-[#8A8580] hover:text-[#E8E4E0] hover:bg-white/[0.04] transition-all outline-none focus-visible:ring-2 focus-visible:ring-[#5C7E6C]"
            aria-label="Toggle visual theme mode"
          >
            <div className="flex items-center gap-3">
              {isDarkMode ? <Moon size={18} /> : <Sun size={18} />}
              <span>Theme Mode</span>
            </div>
            <span className="text-[10px] font-mono uppercase bg-white/[0.06] text-[#8A8580] px-2 py-0.5 rounded">
              {isDarkMode ? 'Dark' : 'Light'}
            </span>
          </button>

          {/* About Modal Trigger */}
          <Dialog>
            <DialogTrigger asChild>
              <button
                className="flex items-center gap-3 w-full px-4 py-3 rounded-xl text-sm font-medium text-[#8A8580] hover:text-[#E8E4E0] hover:bg-white/[0.04] transition-all outline-none focus-visible:ring-2 focus-visible:ring-[#5C7E6C]"
                aria-label="About EduSphere AI"
              >
                <Info size={18} />
                <span>About Platform</span>
              </button>
            </DialogTrigger>
            <DialogContent className="bg-[#1A1D21] border border-white/[0.08] text-[#E8E4E0] max-w-md rounded-2xl">
              <DialogHeader>
                <DialogTitle className="text-xl font-bold tracking-tight text-white flex items-center gap-2">
                  <div className="w-6 h-6 rounded bg-[#5C7E6C] flex items-center justify-center">
                    <span className="text-white text-[10px] font-bold font-mono">E</span>
                  </div>
                  About EduSphere AI
                </DialogTitle>
              </DialogHeader>
              <div className="space-y-4 text-sm text-[#8A8580] leading-relaxed pt-2">
                <p>
                  <strong>EduSphere AI</strong> is a premium, AI-powered educational knowledge companion built for the NxtWave Idea2Impact Hackathon 2026.
                </p>
                <p>
                  It enables students, teachers, and NGOs to transform traditional, static PDFs, lecture notes, and study sheets into fully interactive knowledge hubs.
                </p>
                <div>
                  <h4 className="text-xs uppercase font-mono tracking-wider text-[#5C7E6C] mb-1 font-semibold">Key Capabilities:</h4>
                  <ul className="list-disc pl-5 space-y-1 text-xs">
                    <li>RAG Retrieval Study Assistant with textbook sources.</li>
                    <li>Dynamic conceptual evaluations via Smart Revision cards.</li>
                    <li>Subject-by-subject insights charts for learning tracking.</li>
                  </ul>
                </div>
                <div className="text-[11px] font-mono border-t border-white/[0.04] pt-3 text-center">
                  Theme 1: Sustainability & Social Impact (Education)
                </div>
              </div>
            </DialogContent>
          </Dialog>
        </div>
      </aside>

      {/* Mobile Top Navigation Header */}
      <nav className="md:hidden fixed top-0 left-0 right-0 h-14 bg-[#1A1D21]/90 backdrop-blur-md border-b border-white/[0.06] flex items-center justify-between px-6 z-[100] shadow-md">
        <div
          onClick={handleLogoClick}
          className="flex items-center gap-2 cursor-pointer active:scale-95 transition-all outline-none"
          role="button"
          tabIndex={0}
          onKeyDown={(e) => {
            if (e.key === 'Enter' || e.key === ' ') {
              handleLogoClick(e as any);
            }
          }}
        >
          <div className="w-6 h-6 rounded bg-[#5C7E6C] flex items-center justify-center">
            <span className="text-white text-[10px] font-bold font-mono">E</span>
          </div>
          <span className="font-mono text-xs uppercase tracking-[0.12em] text-[#E8E4E0] font-bold">
            EduSphere AI
          </span>
        </div>

        <div className="flex items-center gap-4">
          <div className="flex items-center gap-1.5">
            <div className="w-1.5 h-1.5 rounded-full bg-[#5C7E6C] animate-pulse" />
            <span className="font-mono text-[9px] uppercase tracking-wider text-[#8A8580]">
              Online
            </span>
          </div>

          <Sheet open={mobileOpen} onOpenChange={setMobileOpen}>
            <SheetTrigger asChild>
              <button
                className="p-1 text-[#8A8580] hover:text-[#E8E4E0] outline-none focus-visible:ring-2 focus-visible:ring-[#5C7E6C] rounded-lg"
                aria-label="Open navigation menu"
              >
                <Menu size={22} />
              </button>
            </SheetTrigger>
            <SheetContent side="left" className="bg-[#1A1D21] border-r border-white/[0.08] w-[280px] p-6 flex flex-col justify-between">
              <div className="space-y-6">
                <div
                  onClick={handleLogoClick}
                  className="flex items-center gap-2 pb-4 border-b border-white/[0.04] cursor-pointer"
                  role="button"
                  tabIndex={0}
                  onKeyDown={(e) => {
                    if (e.key === 'Enter' || e.key === ' ') {
                      handleLogoClick(e as any);
                    }
                  }}
                >
                  <div className="w-7 h-7 rounded bg-[#5C7E6C] flex items-center justify-center">
                    <span className="text-white text-[10px] font-bold font-mono">E</span>
                  </div>
                  <span className="font-mono text-sm uppercase tracking-wider text-[#E8E4E0] font-semibold">
                    EduSphere AI
                  </span>
                </div>
                <nav className="space-y-1">
                  {renderNavItems()}
                </nav>
              </div>

              <div className="space-y-3 pt-4 border-t border-white/[0.04]">
                <button
                  onClick={handleThemeToggle}
                  className="flex items-center justify-between w-full px-4 py-2 text-sm text-[#8A8580] hover:text-[#E8E4E0]"
                >
                  <span className="flex items-center gap-3">
                    {isDarkMode ? <Moon size={16} /> : <Sun size={16} />}
                    Theme Mode
                  </span>
                  <span className="text-[9px] uppercase font-mono">{isDarkMode ? 'Dark' : 'Light'}</span>
                </button>
              </div>
            </SheetContent>
          </Sheet>
        </div>
      </nav>
    </>
  );
}