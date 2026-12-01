import React from 'react';
import { Link, useLocation } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import { Home, BookOpen, Smile, Wind, MessageCircle, Plus } from 'lucide-react';

export const MobileBottomBar: React.FC = () => {
  const location = useLocation();
  const { t } = useTranslation();

  const leftTabs = [
    { key: 'home', defaultName: 'Home', href: '/', icon: Home },
    { key: 'journal', defaultName: 'Journal', href: '/journal', icon: BookOpen },
  ];
  const rightTabs = [
    { key: 'mood', defaultName: 'Mood', href: '/mood', icon: Smile },
    { key: 'calm', defaultName: 'Calm', href: '/calm', icon: Wind },
    { key: 'talk', defaultName: 'Talk', href: '/talk', icon: MessageCircle },
  ];

  const renderTab = (tab: (typeof leftTabs)[number]) => {
    const isActive =
      tab.href === '/'
        ? location.pathname === '/'
        : location.pathname.startsWith(tab.href);
    const Icon = tab.icon;
    const label = t(`nav.${tab.key}`, tab.defaultName);
    return (
      <Link
        key={tab.key}
        to={tab.href}
        aria-label={label}
        aria-current={isActive ? 'page' : undefined}
        className={`flex flex-col items-center justify-center py-1 px-1 rounded-card transition-colors min-w-0 ${
          isActive ? 'text-text font-semibold' : 'text-muted hover:text-text'
        }`}
      >
        <Icon size={20} strokeWidth={1.75} />
        <span className="text-[11px] mt-0.5 truncate max-w-full">{label}</span>
      </Link>
    );
  };

  return (
    <nav
      aria-label="Mobile bottom navigation"
      className="md:hidden fixed bottom-0 left-0 right-0 h-16 z-40 bg-surface/90 backdrop-blur-md border-t border-border shadow-soft px-1 grid grid-cols-6 items-center"
    >
      {leftTabs.map(renderTab)}

      <div className="flex items-center justify-center">
        <Link
          to="/write"
          aria-label={t('nav.write', 'Write')}
          className="w-11 h-11 rounded-full bg-gradient-to-br from-primary-400 to-primary-500 text-on-accent border border-primary-500/40 shadow-card flex items-center justify-center hover:from-primary-500 hover:to-primary-600 hover:text-white transition-all active:scale-95"
        >
          <Plus size={22} strokeWidth={1.75} />
        </Link>
      </div>

      {rightTabs.map(renderTab)}
    </nav>
  );
};
