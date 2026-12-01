import React, { useState, useEffect } from 'react';
import { useTranslation } from 'react-i18next';
import { WellnessService } from '../../services/wellnessService';
import { EmotionWheel } from './EmotionWheel';
import { MoodFaceSvg } from '../common/Illustrations';
import { Button } from '../ui';
import { Card } from '../ui';
import { useToast } from '../common/Toast';
import { Moon, Battery, Flame, Wind, CheckCircle2 , CloudRain, Cloud, Droplet, Meh, Heart, Smile, Sun, Sparkles , type LucideIcon } from 'lucide-react';
import { CheckIn as CheckInType } from '../../types';
import { SafetyBanner } from './SafetyBanner';
import { useSettings } from '../../hooks/useSettings';

interface CheckInProps {
 initialCheckIn?: CheckInType | null;
 onSuccess?: (checkIn: CheckInType) => void;
 onCancel?: () => void;
}

const MOOD_EMOJIS: Record<number, { Icon: LucideIcon; label: string; color: string }> = {
  1: { Icon: CloudRain, label: 'Very Heavy', color: 'text-muted' },
  2: { Icon: Cloud, label: 'Struggling', color: 'text-muted' },
  3: { Icon: Droplet, label: 'Low', color: 'text-text' },
  4: { Icon: Meh, label: 'Tired / Meh', color: 'text-muted' },
  5: { Icon: Meh, label: 'Okay / Neutral', color: 'text-muted' },
  6: { Icon: Heart, label: 'Mildly Good', color: 'text-text' },
  7: { Icon: Heart, label: 'Peaceful', color: 'text-text' },
  8: { Icon: Smile, label: 'Happy', color: 'text-text' },
  9: { Icon: Sun, label: 'Vibrant', color: 'text-text' },
  10: { Icon: Sparkles, label: 'Thriving', color: 'text-text' },
};

const QUICK_TAG_SUGGESTIONS = [
 'Work', 'Family', 'Rest', 'Nature', 'Exercise', 'Reading', 'Friends',
 'Creativity', 'Study', 'Overwhelmed', 'Grateful', 'Coffee', 'Solitude'
];

export const CheckIn: React.FC<CheckInProps> = ({
 initialCheckIn,
 onSuccess,
 onCancel
}) => {
 const { t } = useTranslation();
 const toast = useToast();
 const { settings } = useSettings();
 const [mode] = useState<'quick' | 'full'>('quick');
 const [safetyLevel, setSafetyLevel] = useState<'none' | 'concern' | 'high'>('none');

 const [moodScore, setMoodScore] = useState<number>(initialCheckIn?.moodScore || 7);
 const [emotions, setEmotions] = useState<string[]>(initialCheckIn?.emotions || []);
 const [sleepHours, setSleepHours] = useState<number>(initialCheckIn?.sleepHours || 7.5);
 const [energy, setEnergy] = useState<number>(initialCheckIn?.energy || 3);
 const [stress, setStress] = useState<number>(initialCheckIn?.stress || 2);
 const [anxiety, setAnxiety] = useState<number>(initialCheckIn?.anxiety || 2);
 const [tags, setTags] = useState<string[]>(initialCheckIn?.tags || []);
 const [note, setNote] = useState<string>(initialCheckIn?.note || '');
 const [isSubmitting, setIsSubmitting] = useState(false);

 useEffect(() => {
 if (initialCheckIn) {
 setMoodScore(initialCheckIn.moodScore);
 setEmotions(initialCheckIn.emotions || []);
 if (initialCheckIn.sleepHours != null) setSleepHours(initialCheckIn.sleepHours);
 if (initialCheckIn.energy != null) setEnergy(initialCheckIn.energy);
 if (initialCheckIn.stress != null) setStress(initialCheckIn.stress);
 if (initialCheckIn.anxiety != null) setAnxiety(initialCheckIn.anxiety);
 setTags(initialCheckIn.tags || []);
 setNote(initialCheckIn.note || '');
 }
 }, [initialCheckIn]);

 const [step, setStep] = useState<1 | 2 | 3>(1);

 const toggleTag = (tag: string) => {
 if (tags.includes(tag)) {
 setTags(tags.filter((t) => t !== tag));
 } else {
 setTags([...tags, tag]);
 }
 };

 const handleSubmit = async (e: React.FormEvent) => {
 e.preventDefault();
 setIsSubmitting(true);

 try {
 const payload: Partial<CheckInType> = {
 moodScore,
 emotions,
 tags,
 date: new Date()
 };

 if (mode === 'full' || step > 1) {
 payload.sleepHours = sleepHours;
 payload.energy = energy;
 payload.stress = stress;
 payload.anxiety = anxiety;
 payload.note = note.trim();
 }

 const saved = await WellnessService.saveCheckIn(payload);
 toast.success('Your daily reflection was noted with care.');

 const safetyReturned = (saved as CheckInType & { safety?: { level: 'none' | 'concern' | 'high' } })?.safety?.level;
 if (safetyReturned && safetyReturned !== 'none') {
 setSafetyLevel(safetyReturned);
 } else if (onSuccess) {
 onSuccess(saved);
 }
 } catch (err) {
 console.error(err);
 toast.error('Could not save your check-in. Please try again.');
 } finally {
 setIsSubmitting(false);
 }
 };

 const currentMoodMeta = MOOD_EMOJIS[moodScore] || MOOD_EMOJIS[7];

 return (
 <>
 <SafetyBanner
 level={safetyLevel}
 onDismiss={() => {
 setSafetyLevel('none');
 if (onSuccess && initialCheckIn) onSuccess(initialCheckIn);
 }}
 country={settings.country}
 trustedContact={settings.trustedContact}
 />

 <Card className="p-6 md:p-8 max-w-2xl mx-auto border-border animate-fade-in ">
 {/* Header & 3-Step Progress Bar */}
 <div className="space-y-4 pb-5 border-b border-border ">
 <div className="flex items-center justify-between gap-4">
 <h2 className="text-xl font-serif font-bold text-text ">
 {t('dashboard.howAreYouFeeling', 'How are you feeling today?')}
 </h2>
 <span className="text-xs font-semibold text-text tabular-nums shrink-0">
 {t('checkin.stepProgress', { step, defaultValue: `${step} / 3` })}
 </span>
 </div>
 <div className="h-2 w-full rounded-full bg-surface-subtle overflow-hidden">
 <div
 className="h-full bg-gradient-to-r from-primary-400 to-lavender transition-all duration-300 rounded-full"
 style={{ width: `${(step / 3) * 100}%` }}
 />
 </div>
 </div>

 <form onSubmit={handleSubmit} className="space-y-6 pt-6">
 {step === 1 && (
 <>
 {/* Step 1: Mood */}
 <div className="text-center p-6 rounded-2xl bg-gradient-to-br from-primary-100/60 via-surface to-lavender-tint/50 dark:from-primary-900/25 dark:via-surface dark:to-lavender-tint/20 border border-border shadow-soft">
 <div className="mb-2 flex justify-center select-none">
 <MoodFaceSvg score={moodScore} className="w-14 h-14 transition-transform duration-150" />
 </div>
 <div className="text-lg font-serif font-bold text-text ">
 {currentMoodMeta.label}
 </div>
 <div className="text-xs text-muted font-medium mt-0.5">
 {t('checkin.ratingScore', { score: moodScore })}
 </div>

 <div className="mt-5 px-2">
 <input
 type="range"
 min={1}
 max={10}
 step={1}
 value={moodScore}
 onChange={(e) => setMoodScore(Number(e.target.value))}
 aria-label={t('checkin.moodSliderAria', 'Mood score slider')}
 className="w-full h-2.5 bg-gradient-to-r from-peach via-primary-400 to-sage rounded-lg appearance-none cursor-pointer accent-primary-600"
 />
 <div className="flex justify-between text-[11px] text-muted mt-2 font-medium">
 <span>{t('checkin.moodHeavy')}</span>
 <span>{t('checkin.moodNeutral')}</span>
 <span>{t('checkin.moodVibrant')}</span>
 </div>
 </div>
 </div>

 <div>
 <label className="block text-xs font-semibold uppercase tracking-wider text-text mb-2">
 {t('checkin.emotionsPrompt', 'Emotions')}
 </label>
 <EmotionWheel
 selectedEmotions={emotions}
 onChange={setEmotions}
 maxSelection={5}
 />
 </div>

 <div className="pt-4 border-t border-border flex flex-wrap items-center justify-between gap-2">
 {onCancel ? (
 <Button type="button" variant="ghost" size="sm" onClick={onCancel} className="whitespace-nowrap">
 {t('common.cancel', 'Cancel')}
 </Button>
 ) : (
 <Button
 type="submit"
 variant="ghost"
 size="sm"
 loading={isSubmitting}
 className="whitespace-nowrap"
 >
 {isSubmitting ? t('checkin.saving', 'Saving...') : t('checkin.save', 'Save Check-In')}
 </Button>
 )}

 <div className="flex items-center gap-2 ml-auto">
 {onCancel && (
 <Button type="submit" variant="outline" size="sm" loading={isSubmitting} className="whitespace-nowrap">
 {isSubmitting ? t('checkin.saving', 'Saving...') : t('checkin.save', 'Save Check-In')}
 </Button>
 )}
 <Button type="button" variant="primary" size="sm" onClick={() => setStep(2)} className="whitespace-nowrap">
 {t('common.next', 'Next')}
 </Button>
 </div>
 </div>
 </>
 )}

 {step === 2 && (
 <>
 {/* Step 2: Body (sleep, energy, stress, anxiety) */}
 <div className="space-y-5">
 <div>
 <div className="flex justify-between text-xs mb-1.5 font-medium">
 <span className="flex items-center gap-1.5 text-text ">
 <Moon className="w-4 h-4 text-text" />
 <span>{t('checkin.sleepHours', 'Sleep')}</span>
 </span>
 <span className="font-bold text-text ">
 {t('checkin.sleepValue', { hours: sleepHours, defaultValue: `${sleepHours}h` })}
 </span>
 </div>
 <input
 type="range"
 min={0}
 max={14}
 step={0.5}
 value={sleepHours}
 onChange={(e) => setSleepHours(Number(e.target.value))}
 className="w-full h-2 bg-border rounded-lg appearance-none cursor-pointer accent-primary-600"
 />
 </div>

 <div>
 <div className="flex justify-between text-xs mb-1.5 font-medium">
 <span className="flex items-center gap-1.5 text-text ">
 <Battery className="w-4 h-4 text-text" />
 <span>{t('checkin.energyLevel')}</span>
 </span>
 <span className="font-bold text-text ">{t('checkin.outOfFive', { score: energy })}</span>
 </div>
 <input
 type="range"
 min={1}
 max={5}
 step={1}
 value={energy}
 onChange={(e) => setEnergy(Number(e.target.value))}
 className="w-full h-2 bg-border rounded-lg appearance-none cursor-pointer accent-text"
 />
 </div>

 <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
 <div>
 <div className="flex justify-between text-xs mb-1.5 font-medium">
 <span className="flex items-center gap-1 text-text ">
 <Flame className="w-3.5 h-3.5 text-danger" />
 <span>{t('checkin.stressLevel')}</span>
 </span>
 <span className="font-bold">{t('checkin.outOfFive', { score: stress })}</span>
 </div>
 <input
 type="range"
 min={1}
 max={5}
 step={1}
 value={stress}
 onChange={(e) => setStress(Number(e.target.value))}
 className="w-full h-2 bg-border rounded-lg appearance-none cursor-pointer accent-danger"
 />
 </div>

 <div>
 <div className="flex justify-between text-xs mb-1.5 font-medium">
 <span className="flex items-center gap-1 text-text ">
 <Wind className="w-3.5 h-3.5 text-text" />
 <span>{t('checkin.anxietyLevel')}</span>
 </span>
 <span className="font-bold">{t('checkin.outOfFive', { score: anxiety })}</span>
 </div>
 <input
 type="range"
 min={1}
 max={5}
 step={1}
 value={anxiety}
 onChange={(e) => setAnxiety(Number(e.target.value))}
 className="w-full h-2 bg-border rounded-lg appearance-none cursor-pointer accent-text"
 />
 </div>
 </div>
 </div>

 <div className="pt-4 border-t border-border flex items-center justify-between gap-3">
 <Button type="button" variant="ghost" onClick={() => setStep(1)}>
 {t('common.back', 'Back')}
 </Button>
 <Button type="button" variant="primary" onClick={() => setStep(3)}>
 {t('common.next', 'Next')}
 </Button>
 </div>
 </>
 )}

 {step === 3 && (
 <>
 {/* Step 3: Gratitude / Note (optional) */}
 <div className="space-y-4">
 <div>
 <label htmlFor="checkin-note" className="block text-xs font-semibold uppercase tracking-wider text-text mb-1.5">
 {t('checkin.gratitudeLabel', 'Gratitude or note')}
 </label>
 <input
 id="checkin-note"
 type="text"
 value={note}
 onChange={(e) => setNote(e.target.value.slice(0, 500))}
 placeholder={t('checkin.notePlaceholder')}
 className="w-full p-3 rounded-xl border border-border bg-surface text-sm text-text placeholder-muted focus:ring-2 focus:ring-border focus:outline-none"
 />
 </div>

 <div className="flex flex-wrap gap-1.5">
 {QUICK_TAG_SUGGESTIONS.map((tag) => {
 const isSelected = tags.includes(tag);
 return (
 <button
 key={tag}
 type="button"
 onClick={() => toggleTag(tag)}
 className={`px-3 py-1.5 rounded-xl text-xs font-medium border transition-all ${
 isSelected
 ? 'bg-accent text-on-accent border-border shadow-xs font-semibold'
 : 'bg-surface border-border text-text hover:bg-accent-tint'
 }`}
 >
 #{tag}
 </button>
 );
 })}
 </div>
 </div>

 <div className="pt-4 border-t border-border flex items-center justify-between gap-3">
 <Button type="button" variant="ghost" onClick={() => setStep(2)}>
 {t('common.back', 'Back')}
 </Button>
 <Button
 type="submit"
 variant="primary"
 size="lg"
 loading={isSubmitting}
 icon={<CheckCircle2 className="w-4 h-4" />}
 >
 {isSubmitting ? t('checkin.saving', 'Saving...') : t('checkin.save', 'Save Check-In')}
 </Button>
 </div>
 </>
 )}
 </form>
 </Card>
 </>
 );
};
