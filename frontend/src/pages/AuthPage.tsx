import React, { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { LoginForm } from '../components/Auth/LoginForm';
import { SignUpForm } from '../components/Auth/SignUpForm';
import { ForgotPassword } from '../components/Auth/ForgotPassword';
import { AuthSanctuaryIllustration } from '../components/common/Illustrations';
import { Feather, Heart, ShieldCheck, Sparkles, Lock } from 'lucide-react';

export const AuthPage: React.FC = () => {
  const { t } = useTranslation();
  const [mode, setMode] = useState<'login' | 'signup' | 'forgot'>('login');

  const benefits = [
    { icon: Lock, text: t('auth.heroBenefit1', 'AES-256-GCM encrypted private reflections') },
    { icon: Sparkles, text: t('auth.heroBenefit2', 'Gentle mood check-ins & calm breathing tools') },
    { icon: ShieldCheck, text: t('auth.heroBenefit3', 'Optional AI companion, always under your control') },
  ];

  return (
    <div className="min-h-screen bg-bg text-text flex items-center justify-center p-4 sm:p-6 lg:p-10 selection:bg-accent-tint">
      <div className="w-full max-w-5xl grid grid-cols-1 lg:grid-cols-12 gap-6 lg:gap-10 items-center animate-fade-in">
        {/* Left Hero Panel (compact on mobile, full calming panel on desktop) */}
        <div className="lg:col-span-6 rounded-3xl bg-gradient-to-br from-primary-100/80 via-lavender-tint to-sage-tint dark:from-primary-900/30 dark:via-lavender-tint dark:to-sage-tint border border-border p-6 sm:p-8 lg:p-10 shadow-soft space-y-6">
          <div className="flex items-center gap-2.5">
            <span className="p-2.5 rounded-2xl bg-primary-400 text-on-accent shadow-soft">
              <Feather className="w-5 h-5" />
            </span>
            <span className="font-serif font-bold text-2xl sm:text-3xl tracking-tight text-text">
              {t('common.appName')}
            </span>
          </div>

          <div className="hidden sm:block py-2 animate-float-slow">
            <AuthSanctuaryIllustration className="w-full max-w-[300px] mx-auto" />
          </div>

          <div className="space-y-2">
            <h1 className="font-serif text-xl sm:text-2xl font-bold text-text leading-snug">
              {t('auth.heroTitle', 'A quiet, private room for your mind.')}
            </h1>
            <p className="text-sm text-muted leading-relaxed">
              {t('auth.tagline')}
            </p>
          </div>

          <ul className="hidden lg:space-y-3 lg:block pt-2">
            {benefits.map((b, idx) => {
              const Icon = b.icon;
              return (
                <li key={idx} className="flex items-center gap-3 text-sm text-text">
                  <span className="w-8 h-8 rounded-xl bg-surface/80 border border-border flex items-center justify-center shrink-0 text-primary-700 dark:text-primary-300">
                    <Icon className="w-4 h-4" />
                  </span>
                  <span>{b.text}</span>
                </li>
              );
            })}
          </ul>
        </div>

        {/* Right Form Column */}
        <div className="lg:col-span-6 w-full max-w-md mx-auto">
          {mode === 'login' && (
            <LoginForm
              onToggleForm={() => setMode('signup')}
              onForgotPassword={() => setMode('forgot')}
            />
          )}

          {mode === 'signup' && (
            <SignUpForm onToggleForm={() => setMode('login')} />
          )}

          {mode === 'forgot' && (
            <ForgotPassword onBack={() => setMode('login')} />
          )}

          <footer className="mt-6 text-center text-xs text-muted flex items-center justify-center gap-1.5">
            <span>{t('auth.footerSafe')}</span>
            <span>•</span>
            <span className="inline-flex items-center gap-1">
              {t('auth.madeWith')} <Heart className="w-3 h-3 text-danger fill-danger" />
            </span>
          </footer>
        </div>
      </div>
    </div>
  );
};
