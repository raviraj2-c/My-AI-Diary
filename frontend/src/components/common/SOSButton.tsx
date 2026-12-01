import React, { useState, useEffect, useContext } from 'react';
import { QueryClientContext } from '@tanstack/react-query';
import { useTranslation } from 'react-i18next';
import { useSettings } from '../../hooks/useSettings';
import { getHelplinesForCountry, isHelplineVerificationStale } from '../../data/helplines';
import { WellnessService } from '../../services/wellnessService';
import { AuthService } from '../../services/authService';
import { CopingPlanData } from '../../types';
import {
 HeartHandshake,
 X,
 Phone,
 MessageSquare,
 Wind,
 Shield,
 ExternalLink,
 ChevronRight,
 Sparkles
} from 'lucide-react';
import { Link } from 'react-router-dom';

export const SOSButton: React.FC<{ showFloatingButton?: boolean }> = ({ showFloatingButton = true }) => {
 const { t } = useTranslation();
 const [isOpen, setIsOpen] = useState(false);
 const [groundingStep, setGroundingStep] = useState(0);
 const [copingPlan, setCopingPlan] = useState<CopingPlanData | null>(null);
 const { settings } = useSettings();
 const countryData = getHelplinesForCountry(settings.country);
 const trustedContact = settings.trustedContact;

 // Safe check whether user is logged in (works inside and outside AuthProvider)
 const isAuth = Boolean(AuthService.getAuthToken());
 const queryClient = useContext(QueryClientContext);

 useEffect(() => {
 const onOpenSos = () => setIsOpen(true);
 window.addEventListener('minddiary_open_sos', onOpenSos);
 return () => window.removeEventListener('minddiary_open_sos', onOpenSos);
 }, []);

 useEffect(() => {
 // Only fetch coping plan when sheet opens and user is authenticated, then cache it
 if (!isOpen || !isAuth) return;

 const cached = queryClient?.getQueryData<CopingPlanData>(['copingPlan']);
 if (cached) {
 setCopingPlan(cached);
 return;
 }

 WellnessService.getCopingPlan()
 .then((plan) => {
 setCopingPlan(plan);
 queryClient?.setQueryData(['copingPlan'], plan);
 })
 .catch(() => setCopingPlan(null));
 }, [isOpen, isAuth, queryClient]);

 const hasPlanItems = Boolean(
 copingPlan &&
 ((copingPlan.warningSigns && copingPlan.warningSigns.length > 0) ||
 (copingPlan.copingStrategies && copingPlan.copingStrategies.length > 0) ||
 (copingPlan.peopleToContact && copingPlan.peopleToContact.length > 0) ||
 (copingPlan.safePlaces && copingPlan.safePlaces.length > 0) ||
 (copingPlan.reasonsToKeepGoing && copingPlan.reasonsToKeepGoing.length > 0))
 );

 const groundingSteps = [
 { label: t('calm.step1', '5 things you can SEE'), desc: 'Look around and notice 5 objects near you: colors, shapes, light.' },
 { label: t('calm.step2', '4 things you can TOUCH'), desc: 'Feel your feet on the ground, clothing texture, or desk surface.' },
 { label: t('calm.step3', '3 things you can HEAR'), desc: 'Listen closely for distant hums, breathing, or gentle ambient sounds.' },
 { label: t('calm.step4', '2 things you can SMELL'), desc: 'Notice the scent of the air, coffee, rain, or a nearby object.' },
 { label: t('calm.step5', '1 positive thing about yourself'), desc: 'Notice a sip of water or simply take one deep, gentle breath.' },
 ];

 return (
 <>
 {showFloatingButton && (
 <button
 type="button"
 onClick={() => setIsOpen(true)}
 aria-label={t('sos.openAria', 'Open emergency help and crisis lines')}
 className="md:hidden fixed bottom-20 right-4 z-40 inline-flex items-center gap-2 px-3.5 py-2.5 rounded-full bg-danger text-white font-semibold text-xs shadow-card transition-all duration-200 active:scale-95 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-danger focus-visible:ring-offset-2"
 >
 <HeartHandshake className="w-4 h-4 animate-pulse" />
 <span className="tracking-wide">{t('sos.button', 'SOS / Helplines')}</span>
 </button>
 )}

 {/* Slide-over / Modal Sheet (triggered from Header SOS button on mobile & desktop) */}
 {isOpen && (
 <div
 role="dialog"
 aria-modal="true"
 aria-labelledby="sos-sheet-title"
 className="fixed inset-0 z-50 bg-ink/60 flex justify-end animate-fade-in"
 onClick={() => setIsOpen(false)}
 >
 <div
 className="w-full max-w-md bg-surface h-full overflow-y-auto p-6 space-y-6 -2xl border-l border-border text-muted flex flex-col justify-between"
 onClick={(e) => e.stopPropagation()}
 >
 <div className="space-y-6">
 {/* Sheet Header */}
 <div className="flex items-center justify-between pb-4 border-b border-border ">
 <div className="flex items-center gap-2">
 <span className="p-2 rounded-xl bg-accent-tint text-danger ">
 <HeartHandshake className="w-5 h-5" />
 </span>
 <div>
 <h3 id="sos-sheet-title" className="text-base font-serif font-bold text-muted ">
 {t('sos.title', 'Crisis Support & Grounding')}
 </h3>
 <p className="text-xs text-muted">{t('sos.description', 'Free, confidential support available 24/7')}</p>
 </div>
 </div>
 <button
 type="button"
 onClick={() => setIsOpen(false)}
 aria-label="Close support sheet"
 className="p-1.5 rounded-xl hover:bg-surface text-muted hover:text-muted transition-colors"
 >
 <X className="w-5 h-5" />
 </button>
 </div>

 {/* Personal Safety Coping Plan (Shown First if available) */}
 {hasPlanItems && copingPlan ? (
 <div className="p-4 rounded-2xl bg-accent-tint border border-border space-y-3">
 <div className="flex items-center justify-between">
 <div className="flex items-center gap-1.5 text-xs font-semibold text-text uppercase tracking-wider">
 <Sparkles className="w-3.5 h-3.5 text-text " />
 <span>{t('copingPlan.myPlanTitle', 'My Personal Coping Plan')}</span>
 </div>
 <Link
 to="/settings#coping-plan"
 onClick={() => setIsOpen(false)}
 className="text-[11px] text-text font-medium hover:underline"
 >
 {t('common.edit', 'Edit')}
 </Link>
 </div>

 {copingPlan.copingStrategies && copingPlan.copingStrategies.length > 0 && (
 <div className="space-y-1">
 <span className="text-[11px] font-semibold text-text ">
 {t('copingPlan.strategiesLabel', 'What helps me:')}
 </span>
 <div className="flex flex-wrap gap-1">
 {copingPlan.copingStrategies.map((s: unknown, idx: number) => (
 <span
 key={idx}
 className="px-2 py-0.5 rounded-lg bg-surface text-[11px] text-text border border-border "
 >
 {typeof s === 'string' ? s : ''}
 </span>
 ))}
 </div>
 </div>
 )}

 {copingPlan.safePlaces && copingPlan.safePlaces.length > 0 && (
 <div className="space-y-1">
 <span className="text-[11px] font-semibold text-text ">
 {t('copingPlan.safePlacesLabel', 'My safe places:')}
 </span>
 <div className="flex flex-wrap gap-1">
 {copingPlan.safePlaces.map((p: unknown, idx: number) => (
 <span
 key={idx}
 className="px-2 py-0.5 rounded-lg bg-surface text-[11px] text-text border border-border "
 >
 {typeof p === 'string' ? p : ''}
 </span>
 ))}
 </div>
 </div>
 )}

 {copingPlan.reasonsToKeepGoing && copingPlan.reasonsToKeepGoing.length > 0 && (
 <div className="space-y-1">
 <span className="text-[11px] font-semibold text-text ">
 {t('copingPlan.reasonsLabel', 'Reasons to hold on:')}
 </span>
 <div className="flex flex-wrap gap-1">
 {copingPlan.reasonsToKeepGoing.map((r: unknown, idx: number) => (
 <span
 key={idx}
 className="px-2 py-0.5 rounded-lg bg-surface text-[11px] text-text border border-border "
 >
 {typeof r === 'string' ? r : ''}
 </span>
 ))}
 </div>
 </div>
 )}
 </div>
 ) : isAuth ? (
 <div className="p-3.5 rounded-2xl bg-accent-tint border border-border flex items-center justify-between gap-3 text-xs">
 <div>
 <div className="font-semibold text-text ">
 {t('copingPlan.gentlePromptTitle', 'Personal Coping Plan')}
 </div>
 <div className="text-[11px] text-muted ">
 {t('copingPlan.gentlePromptDesc', 'Have your own calming anchors ready.')}
 </div>
 </div>
 <Link
 to="/settings#coping-plan"
 onClick={() => setIsOpen(false)}
 className="px-2.5 py-1 rounded-xl bg-accent-tint text-text hover:bg-accent-tint font-semibold text-xs whitespace-nowrap transition-colors"
 >
 {t('copingPlan.makePlanLink', 'Make your plan →')}
 </Link>
 </div>
 ) : null}

 {/* Trusted Contact Card (Only when authenticated) */}
 {isAuth && (
 <div className="p-4 rounded-2xl bg-accent-tint border border-border space-y-2">
 <div className="flex items-center justify-between">
 <span className="text-xs font-semibold text-text uppercase tracking-wider">
 {t('sos.trustedContact', 'Trusted Contact')}
 </span>
 <Link
 to="/settings"
 onClick={() => setIsOpen(false)}
 className="text-[11px] text-text hover:underline"
 >
 {trustedContact?.phone ? t('common.edit', 'Edit') : t('sos.addInSettings', 'Add in Settings')}
 </Link>
 </div>

 {trustedContact?.phone ? (
 <div className="flex items-center justify-between pt-1">
 <div>
 <div className="text-sm font-bold text-muted ">
 {trustedContact.name || t('sos.savedContact', 'Saved Contact')}
 </div>
 <div className="text-xs text-muted">
 {trustedContact.relation ? `${trustedContact.relation} • ` : ''}
 {trustedContact.phone}
 </div>
 </div>
 <div className="flex items-center gap-2">
 <a
 href={`tel:${trustedContact.phone}`}
 className="p-2 rounded-xl bg-accent text-on-accent hover:bg-accent-tint transition-colors"
 title={t('sos.callContact', 'Call trusted contact')}
 >
 <Phone className="w-4 h-4" />
 </a>
 <a
 href={`sms:${trustedContact.phone}`}
 className="p-2 rounded-xl bg-border text-text hover:bg-accent-tint transition-colors"
 title={t('sos.messageContact', 'Message trusted contact')}
 >
 <MessageSquare className="w-4 h-4" />
 </a>
 </div>
 </div>
 ) : (
 <p className="text-xs text-muted leading-relaxed font-serif">
 {t('sos.trustedContactDesc', 'Save a trusted friend, family member, or counselor in Settings to reach them instantly in one tap.')}
 </p>
 )}
 </div>
 )}

 {/* National Helplines */}
 <div className="space-y-2.5">
 <div className="flex items-center justify-between text-xs">
 <span className="font-semibold text-muted uppercase tracking-wider">
 {t('sos.countryHelplines', '{{country}} Helplines', { country: countryData.countryName })}
 </span>
 <div className="text-right">
 <span className="text-muted">{t('sos.emergencyLabel', 'Emergency: {{number}}', { number: countryData.emergencyNumber })}</span>
 {countryData.helplines[0]?.lastVerified && !isHelplineVerificationStale(countryData.helplines[0].lastVerified) ? (
 <div className="text-[10px] text-muted">
 {t('sos.lastVerified', 'Numbers last verified: {{date}}', { date: countryData.helplines[0].lastVerified })}
 </div>
 ) : (
 <div className="text-[10px] text-text font-medium">
 {t('sos.verifyNumber', 'Please verify this number')}
 </div>
 )}
 </div>
 </div>

 <div className="space-y-2">
 {countryData.helplines.map((h) => (
 <div
 key={h.name}
 className="p-3 rounded-2xl bg-surface border border-border flex items-center justify-between gap-3 text-xs"
 >
 <div>
 <div className="font-bold text-muted ">{h.name}</div>
 <div className="text-[11px] text-muted">{h.description}</div>
 {(!h.lastVerified || isHelplineVerificationStale(h.lastVerified)) && (
 <div className="text-[10px] text-text font-medium mt-0.5">
 {t('sos.verifyNumber', 'Please verify this number')}
 </div>
 )}
 </div>
 <div className="flex items-center gap-1.5 shrink-0">
 <a
 href={h.callUrl}
 className="px-3 py-1.5 rounded-xl bg-danger hover:bg-danger text-white font-bold transition-colors inline-flex items-center gap-1"
 >
 <Phone className="w-3 h-3" />
 <span>{h.number}</span>
 </a>
 </div>
 </div>
 ))}
 </div>

 <div className="pt-1 text-center">
 <a
 href="https://findahelpline.com"
 target="_blank"
 rel="noopener noreferrer"
 className="inline-flex items-center gap-1 text-xs text-text hover:underline"
 >
 <span>{t('sos.moreCountries', 'More countries on findahelpline.com')}</span>
 <ExternalLink className="w-3 h-3" />
 </a>
 </div>
 </div>

 {/* Mini Grounding Exercise (5-4-3-2-1) */}
 <div className="p-4 rounded-2xl bg-accent-tint border border-border space-y-3">
 <div className="flex items-center justify-between">
 <div className="flex items-center gap-1.5 text-xs font-semibold text-text ">
 <Wind className="w-3.5 h-3.5" />
 <span>{t('sos.groundingTitle', '60-Second Grounding Pause')}</span>
 </div>
 <span className="text-[10px] text-text font-bold">
 {t('sos.stepOf', 'Step {{current}} of {{total}}', { current: groundingStep + 1, total: groundingSteps.length })}
 </span>
 </div>

 <div className="text-xs space-y-1">
 <div className="font-bold text-muted ">
 {groundingSteps[groundingStep].label}
 </div>
 <p className="text-muted leading-relaxed font-serif">
 {groundingSteps[groundingStep].desc}
 </p>
 </div>

 <div className="flex items-center justify-between pt-1">
 <Link
 to="/calm"
 onClick={() => setIsOpen(false)}
 className="text-xs text-text hover:underline"
 >
 {t('sos.openCalm', 'Open Calm Space →')}
 </Link>

 <button
 type="button"
 onClick={() => setGroundingStep((prev) => (prev + 1) % groundingSteps.length)}
 className="inline-flex items-center gap-1 px-3 py-1 rounded-lg bg-accent text-on-accent text-xs font-semibold hover:bg-accent-tint transition-colors"
 >
 <span>{t('common.next', 'Next')}</span>
 <ChevronRight className="w-3 h-3" />
 </button>
 </div>
 </div>
 </div>

 {/* Disclaimer at bottom */}
 <div className="pt-4 border-t border-border flex items-center justify-center gap-1 text-[11px] text-muted text-center">
 <Shield className="w-3 h-3 shrink-0" />
 <span>{t('sos.disclaimer', 'MindDiary is a support tool. It is not a doctor, therapist, or emergency service.')}</span>
 </div>
 </div>
 </div>
 )}
 </>
 );
};
