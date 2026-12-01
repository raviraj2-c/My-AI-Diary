import React, { useState, useEffect } from 'react';
import { useTranslation } from 'react-i18next';
import { getHelplinesForCountry, isHelplineVerificationStale } from '../../data/helplines';
import { TrustedContact } from '../../types';
import { Phone, MessageSquare, Heart, Shield, ExternalLink, X } from 'lucide-react';

interface SafetyBannerProps {
 level: 'none' | 'concern' | 'high';
 onDismiss?: () => void;
 country?: string;
 trustedContact?: TrustedContact;
}

export const SafetyBanner: React.FC<SafetyBannerProps> = ({
 level,
 onDismiss,
 country,
 trustedContact
}) => {
 const { t } = useTranslation();
 const [showHelplineList, setShowHelplineList] = useState(false);
 const countryData = getHelplinesForCountry(country);
 const primaryHelpline = countryData.helplines[0];

 useEffect(() => {
 if (level !== 'high' || !onDismiss) return;
 const handleKeyDown = (e: KeyboardEvent) => {
 if (e.key === 'Escape') {
 onDismiss();
 }
 };
 window.addEventListener('keydown', handleKeyDown);
 return () => window.removeEventListener('keydown', handleKeyDown);
 }, [level, onDismiss]);

 if (level === 'none') return null;

 // Level: Concern — Soft, gentle caring card
 if (level === 'concern') {
 return (
 <div
 role="alert"
 aria-live="polite"
 className="my-4 p-4 rounded-2xl bg-accent-tint border border-border text-text animate-fade-in"
 >
 <div className="flex items-start justify-between gap-3">
 <div className="flex items-start gap-3">
 <span className="p-2 rounded-xl bg-accent-tint text-text shrink-0 mt-0.5">
 <Heart className="w-4 h-4 fill-current" />
 </span>
 <div className="space-y-1">
 <h4 className="text-sm font-semibold">{t('safety.concernTitle', 'We are here with you')}</h4>
 <p className="text-xs text-muted leading-relaxed font-serif">
 {t('safety.concernDesc', 'If thoughts feel heavy or exhausting today, remember that you never have to carry them alone. Gentle, confidential support is always available whenever you need a listening ear.')}
 </p>
 <div className="flex flex-wrap items-center gap-3 pt-2">
 {primaryHelpline && (
 <a
 href={primaryHelpline.callUrl}
 className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-accent-tint hover:bg-accent text-on-accent text-xs font-semibold transition-all"
 >
 <Phone className="w-3.5 h-3.5" />
 <span>{t('safety.callNow', 'Talk to')} {primaryHelpline.name} ({primaryHelpline.number})</span>
 </a>
 )}
 <button
 type="button"
 onClick={() => setShowHelplineList((prev) => !prev)}
 className="text-xs font-medium text-text hover:underline"
 >
 {showHelplineList ? t('safety.hideResources', 'Hide additional resources') : t('safety.moreResources', 'More helplines & resources')}
 </button>
 </div>

 {showHelplineList && (
 <div className="pt-3 mt-2 border-t border-border space-y-2">
 {countryData.helplines.map((h) => (
 <div key={h.name} className="flex items-center justify-between text-xs py-1">
 <div>
 <span className="font-semibold text-text ">{h.name}: </span>
 <span className="text-muted">{h.description}</span>
 {isHelplineVerificationStale(h.lastVerified) && (
 <div className="text-[10px] text-text font-medium">
 {t('sos.verifyNumber')}
 </div>
 )}
 </div>
 <a
 href={h.callUrl}
 className="px-2 py-1 rounded-lg bg-accent-tint text-text font-semibold hover:bg-border transition-colors shrink-0 ml-2"
 >
 {h.number}
 </a>
 </div>
 ))}
 {primaryHelpline?.lastVerified && !isHelplineVerificationStale(primaryHelpline.lastVerified) && (
 <div className="text-[10px] text-muted pt-1">
 {t('sos.lastVerifiedDate', { date: primaryHelpline.lastVerified })}
 </div>
 )}
 </div>
 )}
 </div>
 </div>

 {onDismiss && (
 <button
 type="button"
 onClick={onDismiss}
 aria-label="Close message"
 className="p-1 rounded-lg text-muted hover:text-muted transition-colors"
 >
 <X className="w-4 h-4" />
 </button>
 )}
 </div>
 </div>
 );
 }

 // Level: High — Calm full-screen overlay (non-punitive, dignified, caring)
 return (
 <div
 role="dialog"
 aria-modal="true"
 aria-labelledby="crisis-support-title"
 className="fixed inset-0 z-50 bg-surface/85 flex items-center justify-center p-4 sm:p-6 overflow-y-auto animate-fade-in"
 >
 <div className="w-full max-w-lg bg-surface rounded-3xl border border-border p-6 sm:p-8 text-center space-y-6">
 {/* Soft Dignified Icon */}
 <div className="w-14 h-14 rounded-2xl bg-accent-tint text-danger mx-auto flex items-center justify-center ">
 <Heart className="w-7 h-7 fill-danger" />
 </div>

 {/* Message */}
 <div className="space-y-2">
 <h2
 id="crisis-support-title"
 className="text-2xl sm:text-3xl font-serif font-bold text-muted "
 >
 {t('safety.highTitle', 'You matter. You are not alone.')}
 </h2>
 <p className="text-sm text-muted leading-relaxed font-serif max-w-md mx-auto">
 {t('safety.highDesc', 'If you are experiencing painful distress or thoughts of harm, caring support is available 24/7.')}
 </p>
 </div>

 {/* Direct Action Buttons */}
 <div className="space-y-3 pt-2">
 {primaryHelpline && (
 <a
 href={primaryHelpline.callUrl}
 className="w-full inline-flex items-center justify-center gap-2 px-6 py-3.5 rounded-2xl bg-danger hover:bg-danger text-white font-semibold text-base transition-all active:scale-[0.98]"
 >
 <Phone className="w-5 h-5" />
 <span>{t('safety.callNow', 'Call Helpline Now')} - {primaryHelpline.name} ({primaryHelpline.number})</span>
 </a>
 )}

 {/* Trusted Contact Button if configured */}
 {trustedContact?.phone && (
 <a
 href={`tel:${trustedContact.phone}`}
 className="w-full inline-flex items-center justify-center gap-2 px-6 py-3 rounded-2xl bg-accent-tint hover:bg-border text-text font-medium text-sm transition-all"
 >
 <MessageSquare className="w-4 h-4 text-muted" />
 <span>
 {t('safety.messageContact', 'Message Trusted Contact')} ({trustedContact.name || 'Friend'}: {trustedContact.phone})
 </span>
 </a>
 )}
 </div>

 {/* Helplines for Country */}
 <div className="pt-4 border-t border-border text-left space-y-2">
 <div className="flex items-center justify-between">
 <p className="text-xs font-semibold text-muted uppercase tracking-wider">
 {t('sos.freeConfidentialIn', { country: countryData.countryName })}
 </p>
 {primaryHelpline?.lastVerified && !isHelplineVerificationStale(primaryHelpline.lastVerified) && (
 <span className="text-[10px] text-muted">
 {t('sos.lastVerifiedDate', { date: primaryHelpline.lastVerified })}
 </span>
 )}
 </div>
 <div className="space-y-2">
 {countryData.helplines.map((h) => (
 <div
 key={h.name}
 className="p-3 rounded-xl bg-surface border border-border flex items-center justify-between text-xs"
 >
 <div>
 <div className="font-semibold text-muted ">{h.name}</div>
 <div className="text-[11px] text-muted">{h.description}</div>
 {isHelplineVerificationStale(h.lastVerified) && (
 <div className="text-[10px] text-text font-medium mt-0.5">
 {t('sos.verifyNumber')}
 </div>
 )}
 </div>
 <a
 href={h.callUrl}
 className="px-3 py-1.5 rounded-lg bg-surface border border-border text-text font-bold hover: shrink-0 ml-2"
 >
 {h.number}
 </a>
 </div>
 ))}
 </div>

 <div className="pt-2 text-center">
 <a
 href="https://findahelpline.com"
 target="_blank"
 rel="noopener noreferrer"
 className="inline-flex items-center gap-1 text-xs text-text hover:underline"
 >
 <span>{t('sos.internationalDirectory')}</span>
 <ExternalLink className="w-3 h-3" />
 </a>
 </div>
 </div>

 {/* Dismiss Option */}
 <div className="pt-2">
 <button
 type="button"
 onClick={onDismiss}
 className="text-xs text-muted hover:text-muted underline transition-colors"
 >
 {t('safety.continue')}
 </button>
 </div>

 {/* MindDiary Disclaimer */}
 <div className="flex items-center justify-center gap-1.5 text-[11px] text-muted pt-2">
 <Shield className="w-3 h-3" />
 <span>{t('sos.disclaimer')}</span>
 </div>
 </div>
 </div>
 );
};
