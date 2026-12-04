import React, { useState, useEffect } from 'react';
import {
  Heart,
  Sparkles,
  Volume2,
  VolumeX,
  PhoneCall,
  Bookmark,
  Menu,
  X,
  Compass,
  Wind,
  Gamepad2
} from 'lucide-react';

interface HeaderProps {
  activeTab: string;
  setActiveTab: (tab: string) => void;
  onOpenEmergency: () => void;
  onOpenSavedModal: () => void;
  savedAdviceCount: number;
  siteMusicEnabled: boolean;
  onToggleSiteMusic: () => void;
}

export const Header: React.FC<HeaderProps> = ({
  activeTab,
  setActiveTab,
  onOpenEmergency,
  onOpenSavedModal,
  savedAdviceCount,
  siteMusicEnabled,
  onToggleSiteMusic
}) => {
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [isScrolled, setIsScrolled] = useState(false);

  useEffect(() => {
    const handleScroll = () => {
      setIsScrolled(window.scrollY > 20);
    };
    window.addEventListener('scroll', handleScroll);
    return () => window.removeEventListener('scroll', handleScroll);
  }, []);

  const navItems = [
    { id: 'counseling', label: 'Tư Vấn 3 Mục', icon: Compass },
    { id: 'mailbox', label: 'Hòm Thư Mật Danh', icon: Sparkles },
    { id: 'community', label: 'Góc Chia Sẻ Ẩn Danh', icon: Heart },
    { id: 'games', label: 'Trò Chơi Thư Giãn', icon: Gamepad2 },
    { id: 'breathing', label: 'Thở Thư Giãn', icon: Wind },
    { id: 'quiz', label: 'Test Tâm Lý', labelSub: 'DASS' }
  ];

  const isMusicActive = siteMusicEnabled && activeTab !== 'breathing';

  return (
    <header
      className={`sticky top-0 z-40 transition-all duration-300 ${
        isScrolled
          ? 'bg-white/90 backdrop-blur-md shadow-sm border-b border-sky-100 py-2.5'
          : 'bg-white/75 backdrop-blur-sm py-3.5 border-b border-sky-50'
      }`}
    >
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="flex items-center justify-between gap-3">
          {/* Logo & Brand */}
          <div
            onClick={() => setActiveTab('home')}
            className="flex items-center gap-2.5 cursor-pointer group shrink-0"
          >
            <div className="w-10 h-10 rounded-2xl bg-gradient-to-tr from-sky-500 via-blue-500 to-indigo-500 flex items-center justify-center text-white shadow-md shadow-sky-200 group-hover:scale-105 transition-transform duration-300">
              <span className="text-lg">🌿</span>
            </div>
            <div>
              <div className="flex items-center gap-1.5">
                <span className="text-lg sm:text-xl font-bold bg-gradient-to-r from-sky-600 via-blue-600 to-indigo-700 bg-clip-text text-transparent whitespace-nowrap">
                  Tâm An
                </span>
                <span className="text-[11px] px-2 py-0.5 rounded-full bg-sky-100 text-sky-700 font-semibold border border-sky-200 whitespace-nowrap">
                  Học Đường
                </span>
              </div>
              <p className="text-[11px] text-slate-500 hidden sm:block whitespace-nowrap">
                Không gian an toàn lắng nghe tuổi học trò
              </p>
            </div>
          </div>

          {/* Desktop Nav */}
          <nav className="hidden xl:flex items-center gap-1 bg-sky-50/80 p-1 rounded-full border border-sky-100">
            {navItems.map((item) => {
              const isActive = activeTab === item.id;
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => setActiveTab(item.id)}
                  className={`px-3 py-1.5 rounded-full text-xs font-semibold transition-all duration-200 flex items-center gap-1.5 whitespace-nowrap shrink-0 cursor-pointer ${
                    isActive
                      ? 'bg-white text-sky-700 shadow-sm shadow-sky-200 font-bold'
                      : 'text-slate-600 hover:text-sky-600 hover:bg-white/60'
                  }`}
                >
                  {item.icon && (
                    <item.icon
                      className={`w-3.5 h-3.5 ${isActive ? 'text-sky-500' : 'text-slate-400'}`}
                    />
                  )}
                  <span>{item.label}</span>
                  {item.labelSub && (
                    <span className="text-[9px] px-1 rounded bg-sky-100 text-sky-600">
                      {item.labelSub}
                    </span>
                  )}
                </button>
              );
            })}
          </nav>

          {/* Right Action Icons */}
          <div className="flex items-center gap-2 shrink-0">
            {/* Gentle Site Background Music Toggle */}
            <button
              type="button"
              onClick={onToggleSiteMusic}
              title={
                activeTab === 'breathing'
                  ? 'Nhạc nền tự động tắt khi ở mục Thở Thư Giãn'
                  : isMusicActive
                  ? 'Tắt nhạc nền nhẹ nhàng'
                  : 'Bật nhạc nền nhẹ nhàng'
              }
              className={`flex items-center gap-1.5 px-2.5 py-1.5 rounded-full text-xs font-medium border transition-all whitespace-nowrap shrink-0 cursor-pointer ${
                isMusicActive
                  ? 'bg-sky-500 text-white border-sky-500 shadow-sm'
                  : 'bg-white text-slate-600 border-sky-100 hover:border-sky-300'
              }`}
            >
              {isMusicActive ? (
                <Volume2 className="w-4 h-4 text-white" />
              ) : (
                <VolumeX className="w-4 h-4 text-slate-400" />
              )}
              <span className="hidden lg:inline text-[11px]">
                {activeTab === 'breathing'
                  ? 'Nhạc nền: Đã tắt'
                  : isMusicActive
                  ? 'Nhạc nền: Bật'
                  : 'Nhạc nền: Tắt'}
              </span>
            </button>

            {/* Saved notebook */}
            <button
              type="button"
              onClick={onOpenSavedModal}
              title="Sổ tay lời khuyên đã lưu"
              className="relative p-2 rounded-full bg-white hover:bg-sky-50 border border-sky-100 text-slate-600 hover:text-sky-600 transition-colors cursor-pointer"
            >
              <Bookmark className="w-4 h-4" />
              {savedAdviceCount > 0 && (
                <span className="absolute -top-1 -right-1 w-4 h-4 rounded-full bg-amber-500 text-white text-[10px] flex items-center justify-center font-bold">
                  {savedAdviceCount}
                </span>
              )}
            </button>

            {/* Emergency SOS hotline */}
            <button
              type="button"
              onClick={onOpenEmergency}
              className="flex items-center gap-1.5 px-3 py-1.5 rounded-full text-xs font-bold bg-rose-50 hover:bg-rose-100 text-rose-600 border border-rose-200 transition-all hover:scale-105 active:scale-95 whitespace-nowrap shrink-0 cursor-pointer"
            >
              <PhoneCall className="w-3.5 h-3.5" />
              <span className="hidden sm:inline">Cần Hỗ Trợ Gấp (111)</span>
              <span className="sm:hidden">111</span>
            </button>

            {/* Mobile/Tablet menu button */}
            <button
              type="button"
              onClick={() => setMobileMenuOpen(!mobileMenuOpen)}
              className="xl:hidden p-2 rounded-xl text-slate-600 hover:bg-sky-50 border border-sky-100 cursor-pointer"
              aria-label="Mở menu điều hướng"
            >
              {mobileMenuOpen ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
            </button>
          </div>
        </div>

        {/* Mobile/Tablet Dropdown Nav */}
        {mobileMenuOpen && (
          <div className="xl:hidden pt-3 pb-2 border-t border-sky-100 mt-2 space-y-1">
            {navItems.map((item) => (
              <button
                key={item.id}
                type="button"
                onClick={() => {
                  setActiveTab(item.id);
                  setMobileMenuOpen(false);
                }}
                className={`w-full text-left px-3.5 py-2 rounded-xl text-sm font-semibold transition-all flex items-center justify-between cursor-pointer ${
                  activeTab === item.id
                    ? 'bg-sky-100/70 text-sky-700'
                    : 'text-slate-600 hover:bg-sky-50'
                }`}
              >
                <div className="flex items-center gap-2">
                  {item.icon && <item.icon className="w-4 h-4 text-sky-500" />}
                  <span>{item.label}</span>
                </div>
                {item.labelSub && (
                  <span className="text-[10px] px-1.5 py-0.5 rounded bg-sky-200 text-sky-800">
                    {item.labelSub}
                  </span>
                )}
              </button>
            ))}
          </div>
        )}
      </div>
    </header>
  );
};
