import React, { useState, useRef, useEffect } from 'react';
import { useAuth } from '../../contexts/AuthContext';
import { useTranslation } from 'react-i18next';
import {
  LogOut,
  Settings,
  LifeBuoy,
  ChevronDown,
  GraduationCap,
  BookOpen,
  Mail,
  Archive,
  Download,
  ShieldCheck,
  Keyboard,
  Sun,
  Moon,
  Feather
} from 'lucide-react';
import { Link, useNavigate } from 'react-router-dom';
import { useSettings } from '../../hooks/useSettings';
import { Modal } from '../ui';

interface HeaderProps {
  onMenuClick?: () => void;
}

export const Header: React.FC<HeaderProps> = () => {
  const { user, logout } = useAuth();
  const { t, i18n } = useTranslation();
  const { settings, updateSettings } = useSettings();
  const navigate = useNavigate();
  const [dropdownOpen, setDropdownOpen] = useState(false);
  const [shortcutsOpen, setShortcutsOpen] = useState(false);
  const [scrolled, setScrolled] = useState(false);
  const dropdownRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 8);
    window.addEventListener('scroll', onScroll, { passive: true });
    return () => window.removeEventListener('scroll', onScroll);
  }, []);

  useEffect(() => {
    const handleClickOutside = (e: MouseEvent) => {
      if (dropdownRef.current && !dropdownRef.current.contains(e.target as Node)) {
        setDropdownOpen(false);
      }
    };
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  const setLanguage = (nextLang: 'en' | 'hi') => {
    i18n.changeLanguage(nextLang);
    updateSettings({ language: nextLang });
  };

  const handleSosClick = () => {
    window.dispatchEvent(new CustomEvent('minddiary_open_sos'));
  };

  const getInitials = (name?: string) => {
    if (!name) return 'U';
    return name.slice(0, 2).toUpperCase();
  };

  const isHindi = (i18n.language || settings.language || 'en').startsWith('hi');
  const isDark =
    settings.theme === 'dark' ||
    (settings.theme === 'system' &&
      typeof window !== 'undefined' &&
      window.matchMedia('(prefers-color-scheme: dark)').matches);

  const toggleTheme = () => {
    updateSettings({ theme: isDark ? 'light' : 'dark' });
  };

  const menuItems = [
    { label: t('nav.settings', 'Settings'), href: '/settings', icon: Settings },
    { label: t('nav.student', 'Student'), href: '/student', icon: GraduationCap },
    { label: t('nav.stories', 'Stories'), href: '/stories', icon: BookOpen },
    { label: t('nav.letters', 'Letters'), href: '/letters', icon: Mail },
    { label: t('happybox.title', 'Happy Box'), href: '/happy-box', icon: Archive },
    { label: t('nav.export', 'Export'), href: '/export', icon: Download },
    { label: t('privacy.title', 'Privacy'), href: '/privacy', icon: ShieldCheck },
  ];

  return (
    <>
      <header
        className={`fixed top-0 left-0 right-0 h-16 z-40 bg-surface/85 backdrop-blur-md border-b border-border transition-all duration-200 ${
          scrolled ? 'shadow-soft' : ''
        }`}
      >
        <div className="h-full max-w-7xl mx-auto px-4 sm:px-6 flex items-center justify-between gap-2">
          {/* Wordmark */}
          <Link
            to="/"
            className="flex items-center gap-2 rounded-card px-2 min-h-[44px] text-text font-serif font-bold text-lg tracking-tight shrink-0"
          >
            <span className="p-1.5 rounded-xl bg-primary-400 text-on-accent shadow-soft">
              <Feather className="w-4 h-4" />
            </span>
            <span>{t('common.appName', 'MindDiary')}</span>
          </Link>

          {/* Right actions: SOS + Language + Theme + Shortcuts + Account Menu */}
          <div className="flex items-center gap-1.5 sm:gap-2">
            <button
              type="button"
              onClick={handleSosClick}
              aria-label={t('sos.button', 'SOS')}
              title={t('sos.button', 'SOS')}
              className="inline-flex items-center gap-1.5 min-h-[44px] px-2.5 sm:px-3.5 py-2 rounded-chip text-xs font-semibold bg-danger text-white border border-danger shadow-soft hover:bg-danger/90 transition-colors shrink-0"
            >
              <LifeBuoy size={16} strokeWidth={1.75} />
              <span className="hidden sm:inline">{t('sos.button', 'SOS')}</span>
            </button>

            <button
              type="button"
              onClick={toggleTheme}
              aria-label={t('settings.toggleTheme', 'Toggle theme')}
              title={t('settings.toggleTheme', 'Toggle theme')}
              className="inline-flex items-center justify-center min-h-[44px] min-w-[44px] rounded-card text-muted hover:text-text border border-border bg-surface hover:bg-accent-tint transition-colors shrink-0"
            >
              {isDark ? <Sun size={18} strokeWidth={1.75} /> : <Moon size={18} strokeWidth={1.75} />}
            </button>

            <div
              role="group"
              aria-label={t('settings.language', 'Switch language')}
              title={t('settings.language', 'Switch language')}
              className="inline-flex items-center p-0.5 rounded-card border border-border bg-surface-subtle shrink-0"
            >
              <button
                type="button"
                onClick={() => setLanguage('en')}
                aria-pressed={!isHindi}
                className={`min-h-[38px] px-2 rounded-lg text-xs font-semibold transition-colors ${
                  !isHindi ? 'bg-surface text-text shadow-soft' : 'text-muted hover:text-text'
                }`}
              >
                EN
              </button>
              <button
                type="button"
                onClick={() => setLanguage('hi')}
                aria-pressed={isHindi}
                className={`min-h-[38px] px-2 rounded-lg text-xs font-semibold transition-colors ${
                  isHindi ? 'bg-surface text-text shadow-soft' : 'text-muted hover:text-text'
                }`}
              >
                {'हिं'}
              </button>
            </div>

            <button
              type="button"
              onClick={() => setShortcutsOpen(true)}
              aria-label={t('common.shortcuts', 'Keyboard shortcuts')}
              title={t('common.shortcuts', 'Keyboard shortcuts')}
              className="hidden sm:inline-flex items-center justify-center min-h-[44px] min-w-[44px] rounded-card text-muted hover:text-text hover:bg-accent-tint transition-colors shrink-0"
            >
              <Keyboard size={18} strokeWidth={1.75} />
            </button>

            <div className="relative" ref={dropdownRef}>
              <button
                type="button"
                onClick={() => setDropdownOpen((prev) => !prev)}
                aria-label="User account menu"
                aria-expanded={dropdownOpen}
                className="flex items-center gap-2 min-h-[44px] px-2 rounded-card hover:bg-accent-tint transition-colors"
              >
                <div className="w-8 h-8 rounded-full bg-accent-tint text-text font-semibold text-xs flex items-center justify-center border border-border">
                  {getInitials(user?.name)}
                </div>
                <span className="hidden sm:inline-block text-xs font-semibold text-text max-w-[120px] truncate">
                  {user?.name}
                </span>
                <ChevronDown size={16} strokeWidth={1.75} className="text-muted" />
              </button>

              {dropdownOpen && (
                <div
                  role="menu"
                  aria-label="Account menu"
                  className="absolute right-0 mt-2 w-56 bg-surface rounded-card border border-border p-1.5 z-50 animate-slide-up text-left"
                >
                  <div className="px-3 py-2 border-b border-border mb-1">
                    <p className="text-xs font-semibold text-text truncate">{user?.name}</p>
                    <p className="text-xs text-muted truncate">{user?.email}</p>
                  </div>

                  {menuItems.map((item) => {
                    const Icon = item.icon;
                    return (
                      <button
                        key={item.href}
                        type="button"
                        role="menuitem"
                        onClick={() => {
                          setDropdownOpen(false);
                          navigate(item.href);
                        }}
                        className="w-full flex items-center gap-2.5 min-h-[44px] px-3 py-2 rounded-card text-xs font-semibold text-text hover:bg-accent-tint transition-colors"
                      >
                        <Icon size={16} strokeWidth={1.75} className="text-text" />
                        <span>{item.label}</span>
                      </button>
                    );
                  })}

                  <div className="my-1 border-t border-border" />
                  <button
                    type="button"
                    role="menuitem"
                    onClick={() => {
                      setDropdownOpen(false);
                      logout();
                    }}
                    className="w-full flex items-center gap-2.5 min-h-[44px] px-3 py-2 rounded-card text-xs font-semibold text-danger hover:bg-accent-tint transition-colors"
                  >
                    <LogOut size={16} strokeWidth={1.75} />
                    <span>{t('nav.logout', 'Log out')}</span>
                  </button>
                </div>
              )}
            </div>
          </div>
        </div>
      </header>

      <Modal
        open={shortcutsOpen}
        onClose={() => setShortcutsOpen(false)}
        title={t('common.shortcuts', 'Keyboard shortcuts')}
        closeLabel={t('common.close', 'Close')}
      >
        <div className="space-y-2.5 text-sm">
          <div className="flex items-center justify-between py-1.5 border-b border-border">
            <span className="text-muted">{t('nav.write', 'New entry')}</span>
            <kbd className="px-2 py-0.5 rounded-card border border-border bg-bg text-xs font-mono">N</kbd>
          </div>
          <div className="flex items-center justify-between py-1.5 border-b border-border">
            <span className="text-muted">{t('write.saveEntry', 'Save entry')}</span>
            <kbd className="px-2 py-0.5 rounded-card border border-border bg-bg text-xs font-mono">{'Ctrl / Cmd + S'}</kbd>
          </div>
          <div className="flex items-center justify-between py-1.5">
            <span className="text-muted">{t('common.closeOverlay', 'Close dialog / Exit focus')}</span>
            <kbd className="px-2 py-0.5 rounded-card border border-border bg-bg text-xs font-mono">{'Esc'}</kbd>
          </div>
        </div>
      </Modal>
    </>
  );
};
