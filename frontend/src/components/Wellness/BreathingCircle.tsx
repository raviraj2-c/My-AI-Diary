import React, { useState, useEffect, useCallback } from 'react';
import { useTranslation } from 'react-i18next';
import { Button } from '../ui';
import { Card } from '../ui';
import { Play, Pause, RotateCcw, Volume2, VolumeX, CheckCircle2 } from 'lucide-react';

export interface BreathingCircleProps {
 onSessionComplete?: (type: string, durationMinutes: number, technique: string) => void;
}

interface Technique {
 id: string;
 name: string;
 description: string;
 phases: Array<{ name: string; duration: number }>;
}

const TECHNIQUES: Technique[] = [
 {
 id: 'box',
 name: 'Box Breathing (4-4-4-4)',
 description: 'Grounding rhythm used by first responders to stabilize heart rate and panic.',
 phases: [
 { name: 'Inhale slowly...', duration: 4 },
 { name: 'Gently hold...', duration: 4 },
 { name: 'Exhale completely...', duration: 4 },
 { name: 'Rest empty...', duration: 4 }
 ]
 },
 {
 id: '478',
 name: '4-7-8 Deep Calm',
 description: 'Natural tranquilizer for the nervous system, great for sleep and racing minds.',
 phases: [
 { name: 'Inhale through nose...', duration: 4 },
 { name: 'Hold gently...', duration: 7 },
 { name: 'Exhale fully through mouth...', duration: 8 }
 ]
 },
 {
 id: 'simple',
 name: 'Simple Flow (4-6)',
 description: 'Extended exhale activates the parasympathetic relaxation response effortlessly.',
 phases: [
 { name: 'Inhale gently...', duration: 4 },
 { name: 'Exhale slowly...', duration: 6 }
 ]
 }
];

export const BreathingCircle: React.FC<BreathingCircleProps> = ({ onSessionComplete }) => {
 const { t } = useTranslation();
 const [selectedTechniqueId, setSelectedTechniqueId] = useState('box');
 const [isActive, setIsActive] = useState(false);
 const [phaseIndex, setPhaseIndex] = useState(0);
 const [secondsInPhase, setSecondsInPhase] = useState(0);
 const [sessionMinutes, setSessionMinutes] = useState(2);
 const [elapsedTotalSeconds, setElapsedTotalSeconds] = useState(0);
 const [hapticsEnabled, setHapticsEnabled] = useState(false);
 const [completed, setCompleted] = useState(false);

 const technique = TECHNIQUES.find((t) => t.id === selectedTechniqueId) || TECHNIQUES[0];
 const currentPhase = technique.phases[phaseIndex] || technique.phases[0];

 // Prefers-reduced-motion check
 const [reducedMotion, setReducedMotion] = useState(false);
 useEffect(() => {
 if (typeof window !== 'undefined') {
 setReducedMotion(window.matchMedia('(prefers-reduced-motion: reduce)').matches);
 }
 }, []);

 const triggerHaptic = useCallback(() => {
 if (hapticsEnabled && typeof navigator !== 'undefined' && 'vibrate' in navigator) {
 try {
 navigator.vibrate(60);
 } catch {
 // ignore
 }
 }
 }, [hapticsEnabled]);

 const resetSession = () => {
 setIsActive(false);
 setPhaseIndex(0);
 setSecondsInPhase(0);
 setElapsedTotalSeconds(0);
 setCompleted(false);
 };

 const handleTechniqueChange = (id: string) => {
 setSelectedTechniqueId(id);
 resetSession();
 };

 useEffect(() => {
 if (!isActive) return;

 const timer = setInterval(() => {
 setElapsedTotalSeconds((prev) => {
 const nextTotal = prev + 1;
 const targetTotalSeconds = sessionMinutes * 60;

 if (nextTotal >= targetTotalSeconds) {
 setIsActive(false);
 setCompleted(true);
 triggerHaptic();
 if (onSessionComplete) {
 onSessionComplete('breathing', sessionMinutes, technique.name);
 }
 }
 return nextTotal;
 });

 setSecondsInPhase((prev) => {
 const next = prev + 1;
 if (next >= currentPhase.duration) {
 setPhaseIndex((p) => {
 const nextP = (p + 1) % technique.phases.length;
 triggerHaptic();
 return nextP;
 });
 return 0;
 }
 return next;
 });
 }, 1000);

 return () => clearInterval(timer);
 }, [isActive, currentPhase, technique, sessionMinutes, triggerHaptic, onSessionComplete]);

 // Visual scale calculation
 const isExpanding = currentPhase.name.toLowerCase().includes('inhale');
 const isHolding = currentPhase.name.toLowerCase().includes('hold') || currentPhase.name.toLowerCase().includes('rest');

 let scaleClass = 'scale-100';
 if (!reducedMotion) {
 if (isExpanding) {
 scaleClass = 'scale-125 transition-transform duration-[4000ms] ease-out';
 } else if (isHolding) {
 scaleClass = 'scale-120 transition-transform duration-700 ease-in-out';
 } else {
 scaleClass = 'scale-75 transition-transform duration-[6000ms] ease-in';
 }
 }

 const phaseProgressPct = ((secondsInPhase + 1) / currentPhase.duration) * 100;
 const remainingPhaseSeconds = currentPhase.duration - secondsInPhase;

 return (
 <div className="max-w-xl mx-auto space-y-6 text-center">
 {/* Technique Switcher */}
 <div className="flex flex-wrap justify-center gap-2">
 {TECHNIQUES.map((t) => (
 <button
 key={t.id}
 type="button"
 onClick={() => handleTechniqueChange(t.id)}
 className={`px-3.5 py-1.5 rounded-xl text-xs font-semibold transition-all ${
 selectedTechniqueId === t.id
 ? 'bg-accent text-on-accent '
 : 'bg-surface text-muted border border-border hover:bg-surface'
 }`}
 >
 {t.name}
 </button>
 ))}
 </div>

 <p className="text-xs text-muted font-serif max-w-sm mx-auto">
 {technique.description}
 </p>

 {/* Main Animated Circle Container */}
 <Card className="p-8 sm:p-12 border-border flex flex-col items-center justify-center min-h-[360px] relative overflow-hidden bg-gradient-to-br from-primary-100/60 via-surface to-lavender-tint/50 dark:from-primary-900/25 dark:via-surface dark:to-lavender-tint/20 shadow-card">
 {/* Animated Expanding Rings */}
 <div className="relative flex items-center justify-center w-64 h-64">
 <div
 className={`absolute w-52 h-52 rounded-full bg-primary-400/35 blur-2xl transition-all duration-1000 ${
 isActive && isExpanding ? 'scale-150 opacity-100' : isActive ? 'scale-100 opacity-75' : 'scale-90 opacity-50'
 }`}
 />

 <div
 className={`w-44 h-44 rounded-full border-2 border-primary-400/60 shadow-glass flex flex-col items-center justify-center p-4 bg-surface/90 backdrop-blur-sm transform ${scaleClass}`}
 >
 <span className="text-sm sm:text-base font-serif font-bold text-text tracking-wide">
 {isActive ? currentPhase.name : completed ? t('calm.wellDone') : t('calm.ready')}
 </span>
 {isActive && (
 <span className="text-2xl font-mono font-bold text-primary-600 dark:text-primary-300 mt-1">
 {t('common.secondsShort', { count: remainingPhaseSeconds })}
 </span>
 )}
 </div>
 </div>

 {/* Phase progress line */}
 {isActive && (
 <div className="w-48 h-1.5 bg-surface-subtle rounded-full overflow-hidden mt-6">
 <div
 className="h-full bg-gradient-to-r from-primary-400 to-lavender rounded-full transition-all duration-300"
 style={{ width: `${phaseProgressPct}%` }}
 />
 </div>
 )}

 {/* Completion Message */}
 {completed && (
 <div className="mt-4 flex items-center gap-1.5 text-xs text-text font-medium animate-fade-in">
 <CheckCircle2 className="w-4 h-4" />
 <span>{t('calm.breathingLogged')}</span>
 </div>
 )}
 </Card>

 {/* Session Progress / Time Remaining */}
 <div className="text-center text-xs font-mono text-muted ">
 {t('calm.timeRemaining')}: {Math.floor(Math.max(0, sessionMinutes * 60 - elapsedTotalSeconds) / 60)}:
 {String(Math.max(0, sessionMinutes * 60 - elapsedTotalSeconds) % 60).padStart(2, '0')}
 </div>

 {/* Session Controls */}
 <div className="flex flex-wrap items-center justify-center gap-4">
 {/* Duration Select */}
 <div className="flex items-center bg-surface p-1 rounded-xl text-xs">
 {[1, 2, 5].map((m) => (
 <button
 key={m}
 type="button"
 disabled={isActive}
 onClick={() => {
 setSessionMinutes(m);
 resetSession();
 }}
 className={`px-3 py-1 rounded-lg font-medium transition-all ${
 sessionMinutes === m
 ? 'bg-surface text-muted '
 : 'text-muted hover:text-muted'
 }`}
 >
 {t('common.minutesShort', { count: m })}
 </button>
 ))}
 </div>

 {/* Play / Pause Button */}
 <Button
 variant="primary"
 size="md"
 icon={isActive ? Pause : Play}
 onClick={() => {
 if (completed) resetSession();
 setIsActive(!isActive);
 }}
 className="px-6"
 >
 {isActive ? t('calm.pauseBreathing', 'Pause') : completed ? t('sos.resetGrounding', 'Restart') : t('calm.startBreathing', 'Begin Breathing')}
 </Button>

 {/* Reset */}
 <Button
 variant="ghost"
 size="sm"
 icon={RotateCcw}
 onClick={resetSession}
 aria-label="Reset session"
 />

 {/* Haptics toggle if supported */}
 {typeof navigator !== 'undefined' && 'vibrate' in navigator && (
 <button
 type="button"
 onClick={() => setHapticsEnabled(!hapticsEnabled)}
 title={hapticsEnabled ? 'Haptic feedback on' : 'Haptic feedback off'}
 className={`p-2 rounded-xl border text-xs transition-colors ${
 hapticsEnabled
 ? 'border-border bg-accent-tint text-text '
 : 'border-border text-muted'
 }`}
 >
 {hapticsEnabled ? <Volume2 className="w-4 h-4" /> : <VolumeX className="w-4 h-4" />}
 </button>
 )}
 </div>
 </div>
 );
};
