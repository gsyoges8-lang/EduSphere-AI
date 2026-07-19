import { useState } from 'react';
import { useLenis } from '@/hooks/useLenis';
import Navigation from '@/sections/Navigation';
import Hero from '@/sections/Hero';
import Dashboard from '@/sections/Dashboard';
import Documents from '@/sections/Documents';
import StudyWorkspace from '@/sections/StudyWorkspace';
import Chat from '@/sections/Chat';
import Quiz from '@/sections/Quiz';
import Analytics from '@/sections/Analytics';
import Architecture from '@/sections/Architecture';
import Footer from '@/sections/Footer';

function App() {
  useLenis();

  const [activeDocumentId, setActiveDocumentId] = useState<string | null>(null);
  const [activeFilename, setActiveFilename] = useState<string | null>(null);

  const handleWorkspaceReady = (documentId: string, filename: string) => {
    setActiveDocumentId(documentId);
    setActiveFilename(filename);
    setTimeout(() => {
      const el = document.getElementById('study-workspace');
      if (el) el.scrollIntoView({ behavior: 'smooth' });
    }, 100);
  };

  return (
    <div className="min-h-screen bg-[#1A1D21] text-[#E8E4E0] antialiased">
      {/* Sidebar Navigation (Fixed left on desktop, mobile slide-out drawer) */}
      <Navigation activeDocumentId={activeDocumentId} />
      
      {/* Padded Content Wrapper */}
      <main className="md:pl-64 min-h-screen flex flex-col pt-14 md:pt-0">
        <Hero />
        <Dashboard />
        <Documents onWorkspaceReady={handleWorkspaceReady} />
        <StudyWorkspace
          documentId={activeDocumentId}
          filename={activeFilename}
          onClearSelection={() => {
            setActiveDocumentId(null);
            setActiveFilename(null);
          }}
        />
        <Chat
          documentId={activeDocumentId}
          filename={activeFilename}
        />
        <Quiz />
        <Analytics />
        <Architecture />
        <Footer />
      </main>
    </div>
  );
}

export default App;