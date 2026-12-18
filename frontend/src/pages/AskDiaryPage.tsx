import React, { useState, useEffect, useRef } from 'react';
import { useTranslation } from 'react-i18next';
import { Link, useNavigate } from 'react-router-dom';
import { useSettings } from '../hooks/useSettings';
import { ChatService } from '../services/chatService';
import { AskDiaryResponse, UsedDiaryEntry } from '../types';
import { Card, Button, Spinner, Modal } from '../components/common';
import { useToast } from '../components/common/Toast';
import {
 Send,
 Sparkles,
 Calendar,
 BookOpen,
 AlertCircle,
 HelpCircle,
 ExternalLink,
 ShieldCheck,
 HeartHandshake,
 Trash2
} from 'lucide-react';

interface HistoryMessage {
 id: string;
 sender: 'user' | 'assistant';
 content: string;
 sources?: string[];
 createdAt: string | Date;
}

export const AskDiaryPage: React.FC = () => {
 const { t, i18n } = useTranslation();
 const { settings } = useSettings();
 const toast = useToast();
 const navigate = useNavigate();

 const [question, setQuestion] = useState('');
 const [isLoading, setIsLoading] = useState(false);
 const [result, setResult] = useState<AskDiaryResponse | null>(null);
 const [lastQuestion, setLastQuestion] = useState('');
 const [selectedEntry, setSelectedEntry] = useState<UsedDiaryEntry | null>(null);
 const [aiDisabled, setAiDisabled] = useState(false);
 const [askError, setAskError] = useState<string | null>(null);
 const [historyMessages, setHistoryMessages] = useState<HistoryMessage[]>([]);

 const earlierMessages = (result ? historyMessages.slice(0, -2) : historyMessages).slice(-20);

 const isAIOffInSettings = settings.allowAIFeatures === false || settings.allowDiaryAI === false;

 // Bumped whenever local history changes (ask / forget) so a slow initial load can't overwrite it
 const historyGeneration = useRef(0);

 useEffect(() => {
 let isMounted = true;
 const generation = historyGeneration.current;
 const loadHistory = async () => {
 try {
 const msgs = await ChatService.getMessages('diary');
 if (isMounted && generation === historyGeneration.current) {
 setHistoryMessages(msgs.map((m, idx) => ({
 id: m._id || m.id || `h-${idx}`,
 sender: (m.role || (m as { sender?: 'user' | 'assistant' }).sender) === 'user' ? 'user' : 'assistant',
 content: m.content,
 createdAt: m.createdAt || new Date()
 })));
 }
 } catch {
 // Soft fallback
 }
 };
 loadHistory();
 return () => {
 isMounted = false;
 };
 }, []);

 const handleForgetChat = async () => {
 try {
 await ChatService.clearMessages('diary');
 historyGeneration.current += 1;
 setHistoryMessages([]);
 setResult(null);
 setLastQuestion('');
 toast.success(t('askDiary.chatCleared'));
 } catch {
 toast.error(t('askDiary.chatClearError'));
 }
 };

 const suggestedQuestions = [
 t('askDiary.q1'),
 t('askDiary.q2'),
 t('askDiary.q3')
 ];

 const handleAsk = async (queryText?: string) => {
 const q = (queryText || question).trim();
 if (!q) return;

 if (isAIOffInSettings) {
 setAiDisabled(true);
 return;
 }

 setIsLoading(true);
 setResult(null);
 setAskError(null);
 setLastQuestion(q);
 setAiDisabled(false);

 try {
 const chatRes = await ChatService.sendMessage(q, 'diary');
 const data: AskDiaryResponse = { ...chatRes.diaryResult!, safetyLevel: chatRes.safety.level };
 setResult(data);
 historyGeneration.current += 1;
 // Append to local history list
 setHistoryMessages(prev => [
 ...prev,
 { id: `u-${Date.now()}`, sender: 'user', content: q, createdAt: new Date() },
 { id: `a-${Date.now()}`, sender: 'assistant', content: data.answer, sources: data.usedEntryIds, createdAt: new Date() }
 ]);
 setQuestion('');
 } catch (err: unknown) {
 const apiErr = err as { code?: string; message?: string };
 if (apiErr?.code === 'DIARY_AI_DISABLED' || apiErr?.code === 'AI_DISABLED') {
 setAiDisabled(true);
 } else {
 const msg = apiErr?.code === 'FREE_TIER_DIARY_AI_DISABLED'
 ? t('askDiary.providerBlocked')
 : apiErr?.code === 'AI_BLOCKED'
 ? t('ai.blocked')
 : apiErr?.code === 'AI_TRUNCATED'
 ? t('ai.truncated')
 : apiErr?.code === 'AI_EMPTY'
 ? t('ai.empty')
 : (apiErr?.message || t('askDiary.genericError'));
 setAskError(msg);
 toast.error(msg);
 }
 } finally {
 setIsLoading(false);
 }
 };

 const handleKeyDown = (e: React.KeyboardEvent<HTMLTextAreaElement>) => {
 if (e.key === 'Enter' && !e.shiftKey) {
 e.preventDefault();
 handleAsk();
 }
 };

 const formatDate = (dateVal: string | Date) => {
 try {
 const d = new Date(dateVal);
 return d.toLocaleDateString(i18n.language === 'hi' ? 'hi-IN' : 'en-US', {
 month: 'short',
 day: 'numeric',
 year: 'numeric'
 });
 } catch {
 return '';
 }
 };

 return (
 <div className="max-w-4xl mx-auto space-y-6 py-4 animate-fade-in">
 {/* Header */}
 <div className="border-b border-border pb-5 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
 <div>
 <h1 className="text-2xl font-serif font-bold text-text ">
 {t('askDiary.title')}
 </h1>
 </div>

 {historyMessages.length > 0 && (
 <Button
 variant="ghost"
 size="sm"
 onClick={handleForgetChat}
 icon={<Trash2 className="w-3.5 h-3.5 text-danger" />}
 className="text-xs text-danger hover:bg-danger self-start sm:self-auto"
 >
 {t('askDiary.forgetChat')}
 </Button>
 )}
 </div>

 {/* AI Disabled State */}
 {(isAIOffInSettings || aiDisabled) && (
 <Card className="p-6 border-l-4 border-l-accent bg-accent-tint ">
 <div className="flex items-start gap-3">
 <AlertCircle className="w-5 h-5 text-text shrink-0 mt-0.5" />
 <div className="space-y-2">
 <h3 className="text-sm font-semibold text-text ">
 {settings.allowAIFeatures === false
 ? t('askDiary.aiOffTitle')
 : t('askDiary.diaryOffTitle')}
 </h3>
 <p className="text-xs text-text leading-relaxed">
 {settings.allowAIFeatures === false
 ? t('askDiary.aiOffDesc')
 : t('askDiary.diaryOffDesc')}
 </p>
 <Link to="/settings">
 <Button variant="outline" size="sm" className="mt-2 text-xs">
 {t('askDiary.goToSettings')}
 </Button>
 </Link>
 </div>
 </div>
 </Card>
 )}

 {/* Retryable AI Error State */}
 {askError && (
 <Card className="p-4 border-l-4 border-l-danger bg-accent-tint flex items-center justify-between gap-3">
 <p className="text-xs text-danger ">{askError}</p>
 {lastQuestion && (
 <Button variant="outline" size="sm" onClick={() => handleAsk(lastQuestion)} className="shrink-0 text-xs">
 {t('ai.retry')}
 </Button>
 )}
 </Card>
 )}

 {/* Input Box */}
 <Card className="p-4 sm:p-5 space-y-3">
 <label htmlFor="ask-diary-input" className="block text-xs font-medium text-muted ">
 {t('askDiary.inputPlaceholder')}
 </label>
 <div className="relative">
 <textarea
 id="ask-diary-input"
 value={question}
 onChange={(e) => setQuestion(e.target.value)}
 onKeyDown={handleKeyDown}
 disabled={isLoading || isAIOffInSettings}
 rows={3}
 placeholder={t('askDiary.inputPlaceholder')}
 className="w-full p-3.5 pr-12 rounded-xl text-sm border border-border bg-accent-tint text-text placeholder-muted focus:outline-none focus:ring-2 focus:ring-border disabled:opacity-50 resize-none"
 />
 <button
 type="button"
 onClick={() => handleAsk()}
 disabled={!question.trim() || isLoading || isAIOffInSettings}
 className="absolute bottom-3 right-3 p-2 rounded-lg bg-primary-400 hover:bg-primary-500 text-on-accent disabled:opacity-40 transition-colors"
 title={t('askDiary.askBtn')}
 aria-label={t('askDiary.sendQuestion')}
 >
 {isLoading ? <Spinner size="sm" /> : <Send className="w-4 h-4" />}
 </button>
 </div>

 {/* Suggested Questions */}
 <div className="pt-2">
 <div className="flex items-center gap-1.5 text-xs font-medium text-muted mb-2">
 <Sparkles className="w-3.5 h-3.5 text-text" />
 <span>{t('askDiary.suggestedTitle')}:</span>
 </div>
 <div className="flex flex-wrap gap-2">
 {suggestedQuestions.map((sq, idx) => (
 <button
 key={idx}
 type="button"
 onClick={() => {
 setQuestion(sq);
 handleAsk(sq);
 }}
 disabled={isLoading || isAIOffInSettings}
 className="text-xs text-left px-3 py-1.5 rounded-full border border-border bg-surface hover:bg-accent-tint text-text transition-colors disabled:opacity-50"
 >
 {sq}
 </button>
 ))}
 </div>
 </div>
 </Card>

 {/* Earlier conversation (saved encrypted on the server until "Forget this chat") */}
 {earlierMessages.length > 0 && (
 <section aria-label={t('askDiary.earlierTitle')} className="space-y-3">
 <h2 className="text-xs font-semibold uppercase tracking-wide text-muted">
 {t('askDiary.earlierTitle')}
 </h2>
 <ol className="space-y-2.5">
 {earlierMessages.map((m) => (
 <li key={m.id} className={`flex ${m.sender === 'user' ? 'justify-end' : 'justify-start'}`}>
 <div
 className={`max-w-[85%] rounded-2xl px-4 py-2.5 text-sm leading-relaxed whitespace-pre-wrap ${
 m.sender === 'user'
 ? 'bg-primary-100 text-ink rounded-br-md'
 : 'bg-surface border border-border text-text font-serif rounded-bl-md'
 }`}
 >
 {m.content}
 </div>
 </li>
 ))}
 </ol>
 </section>
 )}

 {/* Loading State */}
 {isLoading && (
 <Card className="p-8 text-center space-y-3 animate-pulse">
 <div className="w-10 h-10 mx-auto rounded-full bg-accent-tint text-text flex items-center justify-center">
 <Spinner size="md" />
 </div>
 <p className="text-sm font-medium text-text ">
 {t('askDiary.loading')}
 </p>
 <p className="text-xs text-muted">
 {t('askDiary.loadingDetail')}
 </p>
 </Card>
 )}

 {/* Answer Section */}
 {result && !isLoading && (
 <div className="space-y-4 animate-fade-in">
 {/* High risk crisis banner if triggered */}
 {result.safetyLevel === 'high' && (
 <div className="p-4 rounded-xl bg-danger border border-danger flex items-start gap-3">
 <HeartHandshake className="w-5 h-5 text-danger shrink-0 mt-0.5" />
 <div className="text-xs text-danger space-y-1">
 <p className="font-semibold">{t('askDiary.supportAvailable')}</p>
 <p>{t('askDiary.crisisCallNotice')}</p>
 </div>
 </div>
 )}

 <Card className="p-6 space-y-4 border-l-4 border-l-primary-500 ">
 <div className="flex items-center justify-between border-b border-border pb-3">
 <div className="flex items-center gap-2 text-xs font-semibold text-text ">
 <BookOpen className="w-4 h-4 text-text " />
 <span>{t('askDiary.questionLabel', { question: lastQuestion })}</span>
 </div>
 {result.quotaRemaining !== undefined && (
 <span className="text-[11px] text-muted">
 {t('askDiary.quotaNotice', { count: result.quotaRemaining })}
 </span>
 )}
 </div>

 <div className="text-sm text-text leading-relaxed font-serif whitespace-pre-wrap">
 {result.answer}
 </div>

 {/* Based on these entries section */}
 {result.usedEntries && result.usedEntries.length > 0 && (
 <div className="pt-4 border-t border-border space-y-3">
 <div className="flex items-center gap-1.5 text-xs font-semibold text-muted ">
 <ShieldCheck className="w-4 h-4 text-text" />
 <span>{t('askDiary.basedOnEntries')}:</span>
 </div>

 <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
 {result.usedEntries.map((entry) => (
 <div
 key={entry.id}
 onClick={() => setSelectedEntry(entry)}
 className="p-3 rounded-xl border border-border bg-surface hover:border-border hover: transition-all cursor-pointer group"
 >
 <div className="flex items-center justify-between text-xs mb-1">
 <span className="font-semibold text-text truncate group-hover:text-text transition-colors">
 {entry.title}
 </span>
 <div className="flex items-center gap-1 text-[11px] text-muted shrink-0">
 <Calendar className="w-3 h-3" />
 <span>{formatDate(entry.date)}</span>
 </div>
 </div>
 <p className="text-[11px] text-muted line-clamp-2 leading-relaxed">
 {entry.snippet}
 </p>
 </div>
 ))}
 </div>
 </div>
 )}
 </Card>
 </div>
 )}

 {/* Entry Excerpt Modal */}
 {selectedEntry && (
 <Modal
 isOpen={Boolean(selectedEntry)}
 onClose={() => setSelectedEntry(null)}
 title={selectedEntry.title}
 maxWidth="md"
 >
 <div className="space-y-4">
 <div className="flex items-center gap-2 text-xs text-muted pb-2 border-b border-border ">
 <Calendar className="w-3.5 h-3.5" />
 <span>{formatDate(selectedEntry.date)}</span>
 </div>

 <div className="p-3.5 rounded-xl bg-accent-tint text-xs text-text leading-relaxed font-serif whitespace-pre-wrap border border-border ">
 {selectedEntry.snippet}
 </div>

 <div className="flex items-center justify-end gap-2 pt-2">
 <Button
 variant="outline"
 size="sm"
 onClick={() => setSelectedEntry(null)}
 >
 {t('common.close')}
 </Button>
 <Button
 variant="primary"
 size="sm"
 icon={<ExternalLink className="w-3.5 h-3.5" />}
 onClick={() => {
 const id = selectedEntry.id;
 setSelectedEntry(null);
 navigate(`/write/${id}`, { state: { entryId: id, from: '/talk?mode=diary' } });
 }}
 >
 {t('askDiary.openInWrite')}
 </Button>
 </div>
 </div>
 </Modal>
 )}

 {/* Privacy & Medical Disclaimer */}
 <div className="p-4 rounded-xl border border-border bg-accent-tint flex items-start gap-2.5 text-[11px] text-muted leading-relaxed">
 <HelpCircle className="w-4 h-4 shrink-0 text-muted mt-0.5" />
 <div>
 {t('askDiary.disclaimer')}{' '}
 <Link to="/privacy" className="text-text hover:underline">
 {t('askDiary.readPrivacyCommitments')}
 </Link>
 </div>
 </div>
 </div>
 );
};

export default AskDiaryPage;
