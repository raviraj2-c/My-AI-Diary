import React, { useState, useEffect } from 'react';
import { useTranslation } from 'react-i18next';
import { BreathingCircle } from '../components/Wellness/BreathingCircle';
import { SoundPlayer } from '../components/Wellness/SoundPlayer';
import { ThoughtChallenger } from '../components/Wellness/ThoughtChallenger';
import { WellnessService } from '../services/wellnessService';
import { Card } from '../components/ui';
import { Button } from '../components/ui';
import { useToast } from '../components/common/Toast';
import {
 Wind,
 Compass,
 Activity,
 Headphones,
 Flame,
 CheckCircle2,
 Sparkles,
 Shield,
 RotateCcw,
 ChevronRight,
 BrainCircuit
} from 'lucide-react';

export const CalmPage: React.FC = () => {
 const { t } = useTranslation();
 const toast = useToast();
 const [activeTab, setActiveTab] = useState<'breathing' | 'grounding' | 'relaxation' | 'sounds' | 'vent' | 'cbt'>('breathing');

 // Grounding 5-4-3-2-1 state
 const [groundingStep, setGroundingStep] = useState(0);
 const [groundingInputs, setGroundingInputs] = useState<string[]>(['', '', '', '', '']);
 const [groundingDone, setGroundingDone] = useState(false);

 // Progressive Muscle Relaxation state
 const [pmrStep, setPmrStep] = useState(0);
 const [pmrActive, setPmrActive] = useState(false);
 const [pmrSeconds, setPmrSeconds] = useState(30);
 const [pmrDone, setPmrDone] = useState(false);

 // Vent & Let Go state (STRICT: NEVER sent to network or stored in state outside this component)
 const [ventText, setVentText] = useState('');
 const [isBurning, setIsBurning] = useState(false);
 const [hasBurned, setHasBurned] = useState(false);

 const groundingPrompts = [
 { title: '5 things you can SEE', desc: 'Look around your room or out a window. Notice small details: shadow, texture, color, a shape you haven’t focused on today.' },
 { title: '4 things you can TOUCH', desc: 'Feel your clothes against your skin, your feet firmly supported by the floor, the texture of a surface or blanket.' },
 { title: '3 things you can HEAR', desc: 'Close your eyes. Listen for distant sounds: traffic, clock ticking, wind, ambient room hum.' },
 { title: '2 things you can SMELL', desc: 'Breathe gently through your nose. Notice the air, rain, soap, or the scent of a shirt or cup.' },
 { title: '1 thing you can TASTE', desc: 'Notice the lingering taste of mint, tea, water, or simply take a gentle swallow and soften your jaw.' }
 ];

 const pmrSteps = [
 { title: '1. Forehead & Brow', instruction: 'Scrunch your forehead and squeeze your eyebrows down tight for 10 seconds... now release completely. Feel the tension melting away.' },
 { title: '2. Shoulders & Neck', instruction: 'Gently pull your shoulders up toward your ears. Hold gently for 10 seconds... and drop them down loose and heavy.' },
 { title: '3. Hands & Forearms', instruction: 'Clench your hands into soft fists, tightening your forearms... hold... now open your fingers wide and let them soften into your lap.' },
 { title: '4. Stomach & Chest', instruction: 'Tighten your abdomen and take a deep breath into your ribs... hold for a moment... exhale slowly, letting your belly soften.' },
 { title: '5. Legs & Feet', instruction: 'Curl your toes down and gently tighten your calves and thighs... hold... and release. Feel heavy, supported, and grounded.' }
 ];

 // PMR countdown timer
 useEffect(() => {
 if (!pmrActive) return;
 const interval = setInterval(() => {
 setPmrSeconds((prev) => {
 if (prev <= 1) {
 if (pmrStep < pmrSteps.length - 1) {
 setPmrStep((s) => s + 1);
 return 30;
 } else {
 setPmrActive(false);
 setPmrDone(true);
 WellnessService.logCalmSession({ type: 'relaxation', durationMinutes: 3, technique: 'Progressive Muscle Relaxation' });
 return 0;
 }
 }
 return prev - 1;
 });
 }, 1000);
 return () => clearInterval(interval);
 }, [pmrActive, pmrStep, pmrSteps.length]);

 const handleGroundingNext = () => {
 if (groundingStep < groundingPrompts.length - 1) {
 setGroundingStep((s) => s + 1);
 } else {
 setGroundingDone(true);
 WellnessService.logCalmSession({ type: 'grounding', durationMinutes: 2, technique: '5-4-3-2-1 Sensory Grounding' });
 toast.success(t('calm.wellDone'));
 }
 };

 const handleResetGrounding = () => {
 setGroundingStep(0);
 setGroundingInputs(['', '', '', '', '']);
 setGroundingDone(false);
 };

 // Vent & Let go burn action (purely client-side fade/destroy)
 const handleBurnVent = () => {
 if (!ventText.trim()) return;
 setIsBurning(true);
 setTimeout(() => {
 setVentText('');
 setIsBurning(false);
 setHasBurned(true);
 toast.info(t('calm.ventDissolved'));
 WellnessService.logCalmSession({ type: 'vent', durationMinutes: 1, technique: 'Release & Let Go' });
 }, 1200);
 };

 return (
 <div className="space-y-8 animate-fade-in">
 {/* Header Banner with real calm nature photo */}
 <div className="relative overflow-hidden rounded-3xl border border-border shadow-soft h-36 sm:h-44 flex items-end p-6">
 <img
 src="/images/calm-water.webp"
 alt={t('calm.title')}
 loading="lazy"
 className="absolute inset-0 w-full h-full object-cover"
 />
 <div className="absolute inset-0 bg-gradient-to-t from-ink/75 via-ink/30 to-transparent" />
 <h1 className="relative z-10 text-2xl sm:text-3xl font-serif font-bold text-white">
 {t('calm.title')}
 </h1>
 </div>

 {/* Tool Card Grid */}
 <div className="grid grid-cols-2 sm:grid-cols-3 gap-3">
 {(
 [
 { id: 'breathing', label: t('calm.breathingTabTitle', 'Guided Breathing'), icon: Wind, grad: 'from-primary-100/80 to-surface dark:from-primary-900/30', iconBg: 'bg-accent-tint text-primary-700 dark:text-primary-300' },
 { id: 'grounding', label: t('calm.groundingTitle'), icon: Compass, grad: 'from-sage-tint to-surface', iconBg: 'bg-sage-tint text-sage' },
 { id: 'relaxation', label: t('calm.pmrTitle'), icon: Activity, grad: 'from-lavender-tint to-surface', iconBg: 'bg-lavender-tint text-lavender' },
 { id: 'sounds', label: t('calm.soundsTitle'), icon: Headphones, grad: 'from-primary-100/60 to-surface dark:from-primary-900/25', iconBg: 'bg-accent-tint text-primary-700 dark:text-primary-300' },
 { id: 'cbt', label: t('calm.thoughtChallengerTitle'), icon: BrainCircuit, grad: 'from-lavender-tint to-surface', iconBg: 'bg-lavender-tint text-lavender' },
 { id: 'vent', label: t('calm.ventTitle'), icon: Flame, grad: 'from-peach-tint to-surface', iconBg: 'bg-peach-tint text-peach' }
 ] as const
 ).map((tab) => {
 const Icon = tab.icon;
 const isCurrent = activeTab === tab.id;
 return (
 <button
 key={tab.id}
 type="button"
 onClick={() => setActiveTab(tab.id)}
 aria-pressed={isCurrent}
 className={`min-h-[44px] flex items-center gap-3 p-3.5 rounded-2xl border text-left transition-all duration-150 bg-gradient-to-br ${tab.grad} ${
 isCurrent
 ? 'border-primary-500 shadow-card ring-2 ring-primary-400/30'
 : 'border-border shadow-soft hover:-translate-y-0.5 hover:shadow-card'
 }`}
 >
 <span className={`w-9 h-9 rounded-xl flex items-center justify-center shrink-0 ${tab.iconBg}`}>
 <Icon className="w-4 h-4" strokeWidth={1.75} />
 </span>
 <span className="text-xs sm:text-sm font-semibold text-text leading-snug">{tab.label}</span>
 </button>
 );
 })}
 </div>

 {/* Main Tab Panels */}
 <div className="min-h-[420px]">
 {/* 1. Breathing Circle */}
 {activeTab === 'breathing' && (
 <BreathingCircle
 onSessionComplete={(_type, mins, tech) => {
 WellnessService.logCalmSession({ type: 'breathing', durationMinutes: mins, technique: tech });
 }}
 />
 )}

 {/* 2. 5-4-3-2-1 Sensory Grounding */}
 {activeTab === 'grounding' && (
 <div className="max-w-xl mx-auto space-y-6">
 <Card className="p-6 sm:p-8 border-border space-y-6">
 {!groundingDone ? (
 <>
 <div className="flex items-center justify-between pb-3 border-b border-border ">
 <span className="text-xs font-semibold uppercase tracking-wider text-text ">
 {t('calm.groundingStepCount', { current: groundingStep + 1, total: 5 })}
 </span>
 <span className="text-xs text-muted">{t('calm.sensoryReconnection')}</span>
 </div>

 <div className="space-y-2">
 <h3 className="text-lg font-serif font-bold text-muted ">
 {groundingPrompts[groundingStep].title}
 </h3>
 <p className="text-xs text-muted leading-relaxed font-serif">
 {groundingPrompts[groundingStep].desc}
 </p>
 </div>

 <div>
 <label htmlFor="grounding-input" className="block text-xs font-medium text-muted mb-1.5">
 {t('calm.groundingInputLabel')}
 </label>
 <textarea
 id="grounding-input"
 rows={3}
 value={groundingInputs[groundingStep]}
 onChange={(e) => {
 const next = [...groundingInputs];
 next[groundingStep] = e.target.value;
 setGroundingInputs(next);
 }}
 placeholder={t('calm.ventPlaceholder')}
 className="w-full p-3 bg-surface border border-border rounded-xl text-xs font-serif text-muted focus:ring-2 focus:ring-border outline-none"
 />
 </div>

 <div className="flex items-center justify-between pt-2">
 <button
 type="button"
 onClick={handleResetGrounding}
 className="text-xs text-muted hover:text-muted flex items-center gap-1"
 >
 <RotateCcw className="w-3 h-3" />
 <span>{t('calm.reset')}</span>
 </button>
 <Button
 variant="primary"
 size="sm"
 onClick={handleGroundingNext}
 icon={ChevronRight}
 >
 {groundingStep === 4 ? t('common.done') : t('common.next')}
 </Button>
 </div>
 </>
 ) : (
 <div className="text-center py-8 space-y-4 animate-fade-in">
 <div className="w-12 h-12 rounded-2xl bg-accent-tint text-text mx-auto flex items-center justify-center">
 <CheckCircle2 className="w-6 h-6" />
 </div>
 <h3 className="text-xl font-serif font-bold text-muted ">
 {t('calm.wellDone')}
 </h3>
 <p className="text-xs text-muted max-w-sm mx-auto font-serif">
 {t('calm.ventDissolved')}
 </p>
 <Button
 variant="outline"
 size="sm"
 onClick={handleResetGrounding}
 icon={RotateCcw}
 >
 {t('calm.pmrRepeat')}
 </Button>
 </div>
 )}
 </Card>
 </div>
 )}

 {/* 3. Progressive Muscle Relaxation */}
 {activeTab === 'relaxation' && (
 <div className="max-w-xl mx-auto space-y-6">
 <Card className="p-6 sm:p-8 border-border space-y-6 text-center">
 {!pmrDone ? (
 <>
 <div className="flex items-center justify-between pb-3 border-b border-border text-xs">
 <span className="font-semibold uppercase tracking-wider text-text ">
 {t('calm.pmrStepCount', { current: pmrStep + 1, total: pmrSteps.length })}
 </span>
 <span className="font-mono text-muted">
 {pmrActive ? `${pmrSeconds}s` : t('calm.pmrPerZone')}
 </span>
 </div>

 <div className="space-y-3 py-4">
 <h3 className="text-xl font-serif font-bold text-muted ">
 {pmrSteps[pmrStep].title}
 </h3>
 <p className="text-sm text-muted leading-relaxed font-serif max-w-md mx-auto">
 {pmrSteps[pmrStep].instruction}
 </p>
 </div>

 {pmrActive && (
 <div className="w-48 mx-auto h-2 bg-surface rounded-full overflow-hidden">
 <div
 className="h-full bg-accent-tint transition-all duration-1000"
 style={{ width: `${((30 - pmrSeconds) / 30) * 100}%` }}
 />
 </div>
 )}

 <div className="flex items-center justify-center gap-3 pt-4">
 <Button
 variant="primary"
 size="md"
 onClick={() => setPmrActive(!pmrActive)}
 >
 {pmrActive ? t('calm.pauseBreathing') : t('calm.pmrStart')}
 </Button>
 <Button
 variant="ghost"
 size="sm"
 onClick={() => {
 setPmrActive(false);
 setPmrStep(0);
 setPmrSeconds(30);
 }}
 >
 {t('calm.reset')}
 </Button>
 </div>
 </>
 ) : (
 <div className="py-8 space-y-4 animate-fade-in">
 <div className="w-12 h-12 rounded-2xl bg-accent-tint text-text mx-auto flex items-center justify-center">
 <CheckCircle2 className="w-6 h-6" />
 </div>
 <h3 className="text-lg font-serif font-bold text-muted ">
 {t('calm.pmrReleasedTitle')}
 </h3>
 <p className="text-xs text-muted font-serif max-w-sm mx-auto">
 {t('calm.pmrReleasedDesc')}
 </p>
 <Button
 variant="outline"
 size="sm"
 onClick={() => {
 setPmrDone(false);
 setPmrStep(0);
 setPmrSeconds(30);
 }}
 >
 {t('calm.pmrRepeat')}
 </Button>
 </div>
 )}
 </Card>
 </div>
 )}

 {/* 4. Ambient Nature Sounds */}
 {activeTab === 'sounds' && (
 <div className="max-w-md mx-auto">
 <SoundPlayer />
 </div>
 )}

 {/* 5. Vent & Let Go */}
 {activeTab === 'vent' && (
 <div className="max-w-xl mx-auto space-y-6">
 <Card className="p-6 sm:p-8 border-border space-y-5">
 <div className="space-y-1">
 <div className="flex items-center justify-between">
 <div className="flex items-center gap-1.5 text-xs font-semibold text-danger ">
 <Flame className="w-3.5 h-3.5" />
 <span>{t('calm.ventLetGo')}</span>
 </div>
 <span className="flex items-center gap-1 text-[11px] text-muted">
 <Shield className="w-3 h-3 text-text" />
 <span>{t('calm.neverSaved')}</span>
 </span>
 </div>
 <h3 className="text-base font-serif font-bold text-muted ">
 {t('calm.releaseCannotCarry')}
 </h3>
 <p className="text-xs text-muted font-serif">
 {t('calm.ventDescription')}
 </p>
 </div>

 <div className="relative">
 <textarea
 rows={6}
 value={ventText}
 onChange={(e) => {
 setVentText(e.target.value);
 if (hasBurned) setHasBurned(false);
 }}
 disabled={isBurning}
 placeholder={t('calm.ventPlaceholder')}
 className={`w-full p-4 bg-surface border border-border rounded-2xl text-xs sm:text-sm font-serif leading-relaxed text-muted focus:ring-2 focus:ring-danger outline-none transition-all duration-1000 ${
 isBurning ? 'opacity-0 blur-sm scale-95' : 'opacity-100'
 }`}
 />
 </div>

 <div className="flex items-center justify-between pt-2">
 <span className="text-[11px] text-muted italic">
 {ventText.length > 0 ? t('calm.wordsReady', { count: ventText.trim().split(/\s+/).length }) : t('calm.completelyPrivate')}
 </span>

 <Button
 variant="danger"
 size="md"
 icon={Flame}
 disabled={!ventText.trim() || isBurning}
 onClick={handleBurnVent}
 className="px-5 "
 >
 {isBurning ? t('calm.releasing') : t('calm.letGoButton')}
 </Button>
 </div>

 {hasBurned && (
 <div className="p-3 rounded-xl bg-accent-tint text-center text-xs text-text animate-fade-in flex items-center justify-center gap-2">
 <Sparkles className="w-3.5 h-3.5 text-muted" />
 <span>{t('calm.ventReleasedNotice')}</span>
 </div>
 )}
 </Card>
 </div>
 )}

 {/* 6. CBT Thought Challenger */}
 {activeTab === 'cbt' && (
 <ThoughtChallenger />
 )}
 </div>
 </div>
 );
};

export default CalmPage;
