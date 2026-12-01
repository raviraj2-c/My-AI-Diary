import React, { ReactNode, useEffect } from 'react';
import { useTranslation } from 'react-i18next';
import { useNavigate } from 'react-router-dom';
import { Header } from './Header';
import { Sidebar } from './Sidebar';
import { MobileBottomBar } from './MobileBottomBar';
import { OnboardingModal } from './OnboardingModal';
import { useSettings } from '../../hooks/useSettings';

interface LayoutProps {
  children: ReactNode;
}

export const Layout: React.FC<LayoutProps> = ({ children }) => {
  const { settings } = useSettings();
  const { t } = useTranslation();
  const navigate = useNavigate();

  // Global keyboard shortcut: 'N' for New Entry when not typing
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.metaKey || e.ctrlKey || e.altKey) return;
      const target = e.target as HTMLElement | null;
      if (
        target &&
        (target.tagName === 'INPUT' ||
          target.tagName === 'TEXTAREA' ||
          target.tagName === 'SELECT' ||
          target.isContentEditable)
      ) {
        return;
      }
      if (e.key.toLowerCase() === 'n') {
        e.preventDefault();
        navigate('/write');
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [navigate]);

  const fontSizeClasses = {
    small: 'text-sm',
    medium: 'text-base',
    large: 'text-lg'
  };

  const fontFamilyClasses = {
    inter: 'font-sans',
    serif: 'font-serif',
    mono: 'font-mono'
  };

  return (
    <div
      className={`min-h-screen bg-bg text-text transition-colors duration-200 ${
        fontSizeClasses[settings.fontSize] || 'text-base'
      } ${
        fontFamilyClasses[settings.fontFamily] || 'font-sans'
      }`}
    >
      <a
        href="#main-content"
        className="sr-only focus:not-sr-only focus:fixed focus:top-3 focus:left-3 focus:z-50 focus:px-4 focus:py-2 focus:bg-accent focus:text-on-accent focus:rounded-card focus:border focus:border-ink focus:outline-none"
      >
        {t('common.skipToMain')}
      </a>

      <Header />

      <div className="flex pt-16">
        <Sidebar />

        <main
          id="main-content"
          tabIndex={-1}
          className="flex-1 w-full md:pl-20 lg:pl-56 min-h-[calc(100vh-4rem)] p-4 sm:p-6 md:p-8 pb-28 md:pb-12 animate-fade-in flex flex-col justify-between overflow-x-hidden"
        >
          <div className="max-w-[1100px] mx-auto w-full">{children}</div>

          <footer className="max-w-[1100px] mx-auto w-full mt-12 pt-6 border-t border-border text-center text-xs text-muted">
            <p>{t('sos.disclaimer')}</p>
          </footer>
        </main>
      </div>

      <MobileBottomBar />
      <OnboardingModal />
    </div>
  );
};
