import React, { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { useSpeechToText } from '../../hooks/useSpeechToText';
import { useSettings } from '../../hooks/useSettings';
import { Mic, MicOff, AlertCircle, Info, Shield } from 'lucide-react';
import { Modal } from '../common/Modal';
import { Button } from '../ui';

interface VoiceInputProps {
 onInsertText: (text: string) => void;
 className?: string;
}

export const VoiceInput: React.FC<VoiceInputProps> = ({ onInsertText, className = '' }) => {
 const { t } = useTranslation();
 const { settings } = useSettings();
 const [showUnsupportedModal, setShowUnsupportedModal] = useState(false);
 const [showPrivacyTooltip, setShowPrivacyTooltip] = useState(false);

 const speechLang = settings.speechLanguage || 'en-US';

 const {
 isSupported,
 isListening,
 interimTranscript,
 error,
 startListening,
 stopListening
 } = useSpeechToText({
 lang: speechLang,
 continuous: true,
 onFinalResult: (finalChunk) => {
 if (finalChunk.trim()) {
 onInsertText(finalChunk.trim() + ' ');
 }
 }
 });

 const handleToggle = () => {
 if (!isSupported) {
 setShowUnsupportedModal(true);
 return;
 }

 if (isListening) {
 stopListening();
 } else {
 startListening();
 }
 };

 return (
 <div className={`relative inline-flex items-center gap-1.5 ${className}`}>
 {/* Mic Action Button */}
 <button
 type="button"
 onClick={handleToggle}
 aria-label={isListening ? t('voice.stopDictation') : t('voice.startDictation')}
 className={`p-2 rounded-xl text-xs font-medium transition-all flex items-center gap-1.5 ${
 isListening
 ? 'bg-danger text-white ring-2 ring-danger animate-pulse '
 : 'text-muted hover:bg-accent-tint '
 }`}
 title={isSupported ? t('voice.clickToDictate') : t('voice.notSupported')}
 >
 {isListening ? (
 <>
 <MicOff className="w-4 h-4" />
 <span className="hidden sm:inline">{t('voice.listening')}</span>
 </>
 ) : (
 <>
 <Mic className="w-4 h-4 text-text " />
 <span className="hidden sm:inline">{t('voice.dictate')}</span>
 </>
 )}
 </button>

 {/* Privacy note icon */}
 <button
 type="button"
 onClick={() => setShowPrivacyTooltip(!showPrivacyTooltip)}
 aria-label={t('voice.privacyNotice')}
 className="p-1 text-muted hover:text-muted "
 title={t('voice.privacyDetails')}
 >
 <Info className="w-3.5 h-3.5" />
 </button>

 {/* Floating interim preview while speaking */}
 {isListening && interimTranscript && (
 <div className="absolute top-full left-0 mt-2 z-30 p-2.5 rounded-xl bg-ink-900 text-white text-xs max-w-xs animate-fade-in pointer-events-none">
 <span className="italic text-text">{`"${interimTranscript}"`}</span>
 </div>
 )}

 {/* Error banner if permission denied or error occurred */}
 {error && (
 <div className="absolute top-full left-0 mt-2 z-30 p-2.5 rounded-xl bg-danger/10 border border-danger text-danger text-xs max-w-sm flex items-start gap-1.5 animate-fade-in">
 <AlertCircle className="w-3.5 h-3.5 shrink-0 mt-0.5" />
 <span>{error}</span>
 </div>
 )}

 {/* Privacy tooltip dropdown */}
 {showPrivacyTooltip && (
 <div className="absolute top-full right-0 mt-2 z-30 w-64 p-3 bg-surface border border-border rounded-xl text-xs space-y-1.5 animate-fade-in">
 <div className="flex items-center gap-1.5 font-semibold text-text ">
 <Shield className="w-3.5 h-3.5 text-text" />
 <span>{t('voice.voicePrivacy')}</span>
 </div>
 <p className="text-muted leading-relaxed text-[11px]">
 {t('voice.voicePrivacyDesc')}
 </p>
 <div className="pt-1 text-[10px] text-muted">
 {t('voice.languageIndicator', { lang: speechLang })}
 </div>
 </div>
 )}

 {/* Unsupported Browser Friendly Modal */}
 <Modal
 isOpen={showUnsupportedModal}
 onClose={() => setShowUnsupportedModal(false)}
 title={t('voice.unsupportedModalTitle')}
 maxWidth="sm"
 >
 <div className="space-y-4 text-center">
 <div className="w-12 h-12 rounded-2xl bg-accent-tint text-muted flex items-center justify-center mx-auto">
 <MicOff className="w-6 h-6" />
 </div>
 <p className="text-sm text-muted leading-relaxed">
 {t('voice.unsupportedTitle')}
 </p>
 <p className="text-xs text-muted ">
 {t('voice.unsupportedDesc')}
 </p>
 <Button
 onClick={() => setShowUnsupportedModal(false)}
 variant="secondary"
 size="sm"
 className="w-full"
 >
 {t('common.understood')}
 </Button>
 </div>
 </Modal>
 </div>
 );
};
