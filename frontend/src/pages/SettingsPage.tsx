import React, { useState, useEffect } from 'react';
import { useTranslation } from 'react-i18next';
import { useLocation } from 'react-router-dom';
import { UserSettings } from '../components/Settings/UserSettings';
import { PrivacySettings } from '../components/Settings/PrivacySettings';
import { CopingPlanSettings } from '../components/Settings/CopingPlanSettings';
import {
 Palette,
 Globe,
 HeartHandshake,
 Shield,
 UserCheck,
 ChevronRight,
 ArrowLeft
} from 'lucide-react';

type SettingsSection = 'menu' | 'look' | 'language' | 'safety' | 'privacy' | 'account';

export const SettingsPage: React.FC = () => {
 const { t } = useTranslation();
 const location = useLocation();

 const [section, setSection] = useState<SettingsSection>(() => {
 if (window.location.hash === '#coping-plan') return 'safety';
 return 'menu';
 });

 useEffect(() => {
 if (location.hash === '#coping-plan') {
 setSection('safety');
 }
 }, [location.hash]);

 const rows: Array<{
 id: Exclude<SettingsSection, 'menu'>;
 label: string;
 desc: string;
 icon: React.ComponentType<{ className?: string }>;
 }> = [
 {
 id: 'look',
 label: t('settings.rowLook', 'Look'),
 desc: t('settings.rowLookDesc', 'Font and text size'),
 icon: Palette,
 },
 {
 id: 'language',
 label: t('settings.rowLanguage', 'Language'),
 desc: t('settings.rowLanguageDesc', 'App language, voice, and reminders'),
 icon: Globe,
 },
 {
 id: 'safety',
 label: t('settings.rowSafety', 'Safety'),
 desc: t('settings.rowSafetyDesc', 'Coping plan and trusted contacts'),
 icon: HeartHandshake,
 },
 {
 id: 'privacy',
 label: t('settings.rowPrivacy', 'AI & privacy'),
 desc: t('settings.rowPrivacyDesc', 'AI permissions and data controls'),
 icon: Shield,
 },
 {
 id: 'account',
 label: t('settings.rowAccount', 'Account'),
 desc: t('settings.rowAccountDesc', 'App lock, export, and account'),
 icon: UserCheck,
 },
 ];

 const activeDesktopSection = section === 'menu' ? 'look' : section;

 return (
 <div className="space-y-6 animate-fade-in">
 <div className="flex items-center gap-3">
 {section !== 'menu' && (
 <button
 type="button"
 onClick={() => setSection('menu')}
 aria-label={t('common.back', 'Back')}
 className="md:hidden p-2 rounded-xl border border-border bg-surface text-text hover:bg-accent-tint min-h-[44px] min-w-[44px] flex items-center justify-center"
 >
 <ArrowLeft className="w-4 h-4" />
 </button>
 )}
 <h1 className="text-2xl font-serif font-bold text-text ">
 {section === 'menu'
 ? t('settings.title')
 : rows.find((r) => r.id === section)?.label}
 </h1>
 </div>

 {/* Mobile drill-down menu */}
 <div className="md:hidden">
 {section === 'menu' ? (
 <div className="divide-y divide-border rounded-2xl border border-border bg-surface shadow-soft overflow-hidden">
 {rows.map((row) => {
 const Icon = row.icon;
 return (
 <button
 key={row.id}
 type="button"
 onClick={() => setSection(row.id)}
 className="w-full min-h-[44px] flex items-center gap-4 px-5 py-4 text-left hover:bg-accent-tint transition-colors"
 >
 <div className="w-10 h-10 rounded-xl bg-accent-tint text-primary-700 dark:text-primary-300 flex items-center justify-center shrink-0">
 <Icon className="w-5 h-5" />
 </div>
 <div className="flex-1 min-w-0">
 <div className="text-sm font-semibold text-text ">
 {row.label}
 </div>
 <div className="text-xs text-muted truncate">
 {row.desc}
 </div>
 </div>
 <ChevronRight className="w-4 h-4 text-muted shrink-0" />
 </button>
 );
 })}
 </div>
 ) : (
 <div className="pt-1">
 {section === 'look' && <UserSettings section="look" />}
 {section === 'language' && <UserSettings section="language" />}
 {section === 'safety' && <CopingPlanSettings />}
 {(section === 'privacy' || section === 'account') && <PrivacySettings />}
 </div>
 )}
 </div>

 {/* Desktop sticky side navigation + content */}
 <div className="hidden md:grid md:grid-cols-12 gap-6 items-start">
 <nav
 aria-label={t('settings.title')}
 className="md:col-span-4 sticky top-24 rounded-2xl border border-border bg-surface shadow-soft p-2 space-y-1"
 >
 {rows.map((row) => {
 const Icon = row.icon;
 const active = activeDesktopSection === row.id;
 return (
 <button
 key={row.id}
 type="button"
 onClick={() => setSection(row.id)}
 className={`w-full min-h-[44px] flex items-center gap-3 px-3.5 py-3 rounded-xl text-left transition-all ${
 active
 ? 'bg-accent-tint text-text font-semibold shadow-soft border border-primary-400/30'
 : 'text-muted hover:text-text hover:bg-surface-subtle border border-transparent'
 }`}
 >
 <span className={`w-9 h-9 rounded-xl flex items-center justify-center shrink-0 ${active ? 'bg-primary-400/25 text-primary-700 dark:text-primary-300' : 'bg-surface-subtle text-muted'}`}>
 <Icon className="w-4 h-4" />
 </span>
 <div className="min-w-0 flex-1">
 <div className="text-sm font-semibold text-text truncate">{row.label}</div>
 <div className="text-xs text-muted truncate">{row.desc}</div>
 </div>
 </button>
 );
 })}
 </nav>
 <div className="md:col-span-8">
 {activeDesktopSection === 'look' && <UserSettings section="look" />}
 {activeDesktopSection === 'language' && <UserSettings section="language" />}
 {activeDesktopSection === 'safety' && <CopingPlanSettings />}
 {(activeDesktopSection === 'privacy' || activeDesktopSection === 'account') && <PrivacySettings />}
 </div>
 </div>
 </div>
 );
};
