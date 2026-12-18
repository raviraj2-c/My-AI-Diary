import React, { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { LoginForm } from '../components/Auth/LoginForm';
import { SignUpForm } from '../components/Auth/SignUpForm';
import { ForgotPassword } from '../components/Auth/ForgotPassword';
import { AuthHeroPhoto } from '../components/common/Illustrations';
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
        {/* Left Hero Panel: real landscape photo with a soft gradient for legible text */}
        <div className="relative lg:col-span-6 overflow-hidden rounded-3xl border border-border shadow-soft min-h-[220px] sm:min-h-[300px] lg:min-h-[560px] flex">
          <AuthHeroPhoto className="absolute inset-0 w-full h-full object-cover animate-slow-zoom" />
          <div
            aria-hidden="true"
            className="absolute inset-0 bg-gradient-to-t from-ink/85 via-ink/50 to-ink/25"
          />
          <div className="relative z-10 flex flex-col justify-between w-full p-6 sm:p-8 lg:p-10 gap-6 text-on-photo">
            <div className="flex items-center gap-2.5">
              <span className="p-2.5 rounded-2xl bg-on-photo/20 backdrop-blur-md border border-on-photo/30 shadow-soft">
                <Feather className="w-5 h-5" />
              </span>
              <span className="font-serif font-bold text-2xl sm:text-3xl tracking-tight drop-shadow">
                {t('common.appName')}
              </span>
            </div>

            <div className="space-y-4">
              <div className="space-y-2">
                <h1 className="font-serif text-2xl sm:text-3xl lg:text-4xl font-bold leading-tight drop-shadow-md">
                  {t('auth.heroTitle', 'A quiet, private room for your mind.')}
                </h1>
                <p className="text-sm sm:text-base text-on-photo/85 leading-relaxed max-w-md">
                  {t('auth.tagline')}
                </p>
              </div>

              <ul className="hidden lg:block space-y-2.5 pt-2">
                {benefits.map((b, idx) => {
                  const Icon = b.icon;
                  return (
                    <li key={idx} className="flex items-center gap-3 text-sm text-on-photo/95">
                      <span className="w-8 h-8 rounded-xl bg-on-photo/15 backdrop-blur-md border border-on-photo/25 flex items-center justify-center shrink-0">
                        <Icon className="w-4 h-4" />
                      </span>
                      <span>{b.text}</span>
                    </li>
                  );
                })}
              </ul>
            </div>
          </div>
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
