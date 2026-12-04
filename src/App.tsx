import React, { useState, useEffect } from 'react';
import { Header } from './components/Header';
import { Hero } from './components/Hero';
import { CounselingSection } from './components/CounselingSection';
import { AnonymousMailbox } from './components/AnonymousMailbox';
import { BreathingExercise } from './components/BreathingExercise';
import { StressQuiz } from './components/StressQuiz';
import { RelaxationGames } from './components/RelaxationGames';
import { ChatbotWidget } from './components/ChatbotWidget';
import { EmergencyModal } from './components/EmergencyModal';
import { SavedAdviceModal } from './components/SavedAdviceModal';
import { Footer } from './components/Footer';
import { FeedbackBox } from './components/FeedbackBox';
import { PageDecorations } from './components/PageDecorations';
import { CategoryType, SavedAdviceItem } from './types';
import { soundEngine } from './utils/audio';

export default function App() {
  const [activeTab, setActiveTabState] = useState<string>('home');
  const [selectedCategory, setSelectedCategory] = useState<CategoryType>('school');
  const [emergencyOpen, setEmergencyOpen] = useState(false);
  const [savedModalOpen, setSavedModalOpen] = useState(false);
  const [chatOpen, setChatOpen] = useState(false);
  const [siteMusicEnabled, setSiteMusicEnabled] = useState(true);

  // Stop site-wide gentle BGM immediately when entering "Thở Thư Giãn"
  // and scroll cleanly to the top so the selected section appears immediately
  const setActiveTab = (tab: string) => {
    if (tab === 'breathing') {
      soundEngine.stopSiteBgm();
    }
    setActiveTabState(tab);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  // Manage gentle low-volume site BGM across tabs & unlock cleanly on first interaction
  useEffect(() => {
    if (!siteMusicEnabled || activeTab === 'breathing') {
      soundEngine.stopSiteBgm();
      return;
    }

    const started = soundEngine.startSiteBgm();
    if (started) return;

    const handleFirstInteraction = () => {
      if (siteMusicEnabled && activeTab !== 'breathing') {
        soundEngine.startSiteBgm();
      }
      window.removeEventListener('pointerdown', handleFirstInteraction);
      window.removeEventListener('keydown', handleFirstInteraction);
    };

    window.addEventListener('pointerdown', handleFirstInteraction, { passive: true });
    window.addEventListener('keydown', handleFirstInteraction, { passive: true });

    return () => {
      window.removeEventListener('pointerdown', handleFirstInteraction);
      window.removeEventListener('keydown', handleFirstInteraction);
    };
  }, [siteMusicEnabled, activeTab]);

  // Ensure BGM cleans up on unmount
  useEffect(() => {
    return () => {
      soundEngine.stopSiteBgm();
    };
  }, []);

  const handleToggleSiteMusic = () => {
    if (activeTab === 'breathing') {
      // Keep site BGM silenced while inside "Thở Thư Giãn"
      soundEngine.stopSiteBgm();
      setSiteMusicEnabled(false);
      return;
    }

    setSiteMusicEnabled((prev) => {
      const next = !prev;
      if (next) {
        soundEngine.startSiteBgm();
      } else {
        soundEngine.stopSiteBgm();
      }
      return next;
    });
  };

  // Saved Advice in LocalStorage
  const [savedAdviceList, setSavedAdviceList] = useState<SavedAdviceItem[]>(() => {
    try {
      const stored = localStorage.getItem('taman_saved_advices');
      return stored ? JSON.parse(stored) : [];
    } catch {
      return [];
    }
  });

  useEffect(() => {
    try {
      localStorage.setItem('taman_saved_advices', JSON.stringify(savedAdviceList));
    } catch (e) {
      console.warn('LocalStorage error:', e);
    }
  }, [savedAdviceList]);

  const handleSelectCategory = (cat: CategoryType) => {
    setSelectedCategory(cat);
    setActiveTab('counseling');
  };

  const handleSaveAdvice = (item: Omit<SavedAdviceItem, 'id' | 'date'>) => {
    const newItem: SavedAdviceItem = {
      ...item,
      id: `saved-${Date.now()}`,
      date: new Date().toLocaleDateString('vi-VN')
    };
    setSavedAdviceList((prev) => [newItem, ...prev.filter((i) => i.title !== item.title)]);
  };

  const handleRemoveSaved = (id: string) => {
    setSavedAdviceList((prev) => prev.filter((i) => i.id !== id));
  };

  const handleClearAllSaved = () => {
    if (confirm('Bạn có chắc muốn xóa tất cả lời khuyên đã lưu trong sổ tay?')) {
      setSavedAdviceList([]);
    }
  };

  const isAdviceSaved = (title: string) => {
    return savedAdviceList.some((i) => i.title === title);
  };

  return (
    <div className="min-h-screen flex flex-col bg-sky-50/25 text-slate-800 relative">
      {/* Ambient decorative motifs around the page */}
      <PageDecorations />

      {/* Top Navigation */}
      <Header
        activeTab={activeTab}
        setActiveTab={setActiveTab}
        onOpenEmergency={() => setEmergencyOpen(true)}
        onOpenSavedModal={() => setSavedModalOpen(true)}
        savedAdviceCount={savedAdviceList.length}
        siteMusicEnabled={siteMusicEnabled}
        onToggleSiteMusic={handleToggleSiteMusic}
      />

      <main className="flex-1 relative z-10">
        {/* Main Landing View (shown initially and when clicking the brand logo) */}
        {activeTab === 'home' && (
          <>
            <Hero
              onSelectCategory={handleSelectCategory}
              onOpenMailbox={() => setActiveTab('mailbox')}
              onOpenChat={() => setChatOpen(true)}
            />
            <div className="space-y-12">
              <CounselingSection
                selectedCategory={selectedCategory}
                onSelectCategory={setSelectedCategory}
                onSaveAdvice={handleSaveAdvice}
                isSaved={isAdviceSaved}
              />
              <RelaxationGames />
              <BreathingExercise />
              <AnonymousMailbox mode="mailbox" />
            </div>
          </>
        )}

        {/* Dedicated Single-Section Views when clicking top navigation items */}
        {activeTab === 'counseling' && (
          <CounselingSection
            selectedCategory={selectedCategory}
            onSelectCategory={setSelectedCategory}
            onSaveAdvice={handleSaveAdvice}
            isSaved={isAdviceSaved}
          />
        )}

        {activeTab === 'mailbox' && <AnonymousMailbox mode="mailbox" />}

        {activeTab === 'community' && <AnonymousMailbox mode="community" />}

        {activeTab === 'games' && <RelaxationGames />}

        {activeTab === 'breathing' && <BreathingExercise />}

        {activeTab === 'quiz' && (
          <StressQuiz
            onNavigateToMailbox={() => setActiveTab('mailbox')}
            onNavigateToChat={() => setChatOpen(true)}
          />
        )}

        {/* Website Rating & Feedback Box (Admin-only review access) */}
        <FeedbackBox />
      </main>

      {/* Floating Decorative Owl & Label */}
      <ChatbotWidget
        isOpen={chatOpen}
        onOpenChange={setChatOpen}
        onOpenEmergency={() => setEmergencyOpen(true)}
      />

      {/* Modals */}
      <EmergencyModal
        isOpen={emergencyOpen}
        onClose={() => setEmergencyOpen(false)}
      />

      <SavedAdviceModal
        isOpen={savedModalOpen}
        onClose={() => setSavedModalOpen(false)}
        savedItems={savedAdviceList}
        onRemoveItem={handleRemoveSaved}
        onClearAll={handleClearAllSaved}
      />

      {/* Footer */}
      <Footer
        onSelectCategory={handleSelectCategory}
        onOpenMailbox={() => setActiveTab('mailbox')}
        onOpenEmergency={() => setEmergencyOpen(true)}
      />
    </div>
  );
}
