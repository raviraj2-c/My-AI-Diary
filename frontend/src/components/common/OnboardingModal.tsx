import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import { ShieldCheck, Sparkles, PenLine } from 'lucide-react';
import { Button, Modal, Toggle } from '../ui';
import { OnboardingStepIllustration } from './Illustrations';
import { useAuth } from '../../contexts/AuthContext';
import { useSettings } from '../../hooks/useSettings';

export const OnboardingModal: React.FC = () => {
  const { user } = useAuth();
  const { settings, updateSettings } = useSettings();
  const { t } = useTranslation();
  const navigate = useNavigate();

  const storageKey = user?.id ? `minddiary_onboarded_${user.id}` : null;
  const [open, setOpen] = useState(false);
  const [step, setStep] = useState<1 | 2 | 3>(1);

  useEffect(() => {
    if (!storageKey) return;
    try {
      const done = localStorage.getItem(storageKey);
      if (!done) setOpen(true);
    } catch {
      // ignore storage errors
    }
  }, [storageKey]);

  const markDone = () => {
    if (storageKey) {
      try {
        localStorage.setItem(storageKey, '1');
      } catch {
        // ignore
      }
    }
    setOpen(false);
  };

  const handleWriteFirst = () => {
    markDone();
    navigate('/write');
  };

  if (!open) return null;

  return (
    <Modal
      open={open}
      onClose={markDone}
      title={t('onboarding.stepOf', { current: step })}
      closeLabel={t('onboarding.skip', 'Skip')}
    >
      <div className="space-y-5">
        <div className="w-full h-1.5 rounded-chip bg-surface-subtle overflow-hidden" aria-hidden="true">
          <div
            className="h-full bg-gradient-to-r from-primary-400 to-lavender transition-all duration-300 rounded-chip"
            style={{ width: `${(step / 3) * 100}%` }}
          />
        </div>

        <div key={step} className="animate-fade-in space-y-4">
          <OnboardingStepIllustration step={step} />

        {step === 1 && (
          <div className="space-y-2.5 text-center">
            <div className="inline-flex items-center justify-center w-9 h-9 rounded-xl bg-accent-tint border border-primary-400/30 text-primary-700 dark:text-primary-300">
              <ShieldCheck size={18} strokeWidth={1.75} />
            </div>
            <h3 className="text-lg font-serif font-semibold text-text">
              {t('onboarding.step1Title', 'Private by design')}
            </h3>
            <p className="text-sm text-muted leading-relaxed">
              {t('onboarding.step1Body', 'Your entries are encrypted and belong only to you. We never sell or share your thoughts.')}
            </p>
          </div>
        )}

        {step === 2 && (
          <div className="space-y-4">
            <div className="inline-flex items-center justify-center w-10 h-10 rounded-card bg-accent-tint border border-border text-text">
              <Sparkles size={20} strokeWidth={1.75} />
            </div>
            <h3 className="text-lg font-semibold text-text">
              {t('onboarding.step2Title', 'Optional AI support')}
            </h3>
            <p className="text-sm text-muted leading-relaxed">
              {t('onboarding.step2Body', 'AI features like reflections and storybooks are completely optional. You can turn them on or off anytime.')}
            </p>
            <div className="flex items-center justify-between gap-3 p-3 rounded-card bg-bg border border-border">
              <span className="text-sm font-medium text-text">
                {t('onboarding.step2Toggle', 'Enable optional AI helpers')}
              </span>
              <Toggle
                checked={Boolean(settings.allowAIFeatures)}
                onChange={(checked) => updateSettings({ allowAIFeatures: checked })}
                label={t('onboarding.step2Toggle', 'Enable optional AI helpers')}
              />
            </div>
          </div>
        )}

        {step === 3 && (
          <div className="space-y-2.5 text-center">
            <div className="inline-flex items-center justify-center w-9 h-9 rounded-xl bg-sage-tint border border-sage/30 text-sage">
              <PenLine size={18} strokeWidth={1.75} />
            </div>
            <h3 className="text-lg font-serif font-semibold text-text">
              {t('onboarding.step3Title', 'Ready to begin')}
            </h3>
            <p className="text-sm text-muted leading-relaxed">
              {t('onboarding.step3Body', 'Start with a single sentence today. No pressure, no streaks required.')}
            </p>
          </div>
        )}
        </div>

        <div className="flex items-center justify-between gap-2 pt-3 border-t border-border">
          <Button type="button" variant="ghost" size="sm" onClick={markDone}>
            {t('onboarding.skip', 'Skip')}
          </Button>
          {step < 3 ? (
            <Button type="button" variant="primary" size="sm" onClick={() => setStep((s) => (s + 1) as 2 | 3)}>
              {t('onboarding.next', 'Next')}
            </Button>
          ) : (
            <Button type="button" variant="primary" size="sm" icon={PenLine} onClick={handleWriteFirst}>
              {t('onboarding.step3Cta', 'Write first entry')}
            </Button>
          )}
        </div>
      </div>
    </Modal>
  );
};
