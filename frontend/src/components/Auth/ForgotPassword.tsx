import React, { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { useAuth } from '../../contexts/AuthContext';
import { ArrowLeft, Mail, ShieldCheck } from 'lucide-react';
import { Button, Card } from '../common';

interface ForgotPasswordProps {
 onBack: () => void;
}

export const ForgotPassword: React.FC<ForgotPasswordProps> = ({ onBack }) => {
 const { t } = useTranslation();
 const [email, setEmail] = useState('');
 const [loading, setLoading] = useState(false);
 const [submitted, setSubmitted] = useState(false);
 const [error, setError] = useState('');
 const { resetPassword } = useAuth();

 const handleSubmit = async (e: React.FormEvent) => {
 e.preventDefault();
 setError('');
 setLoading(true);

 try {
 await resetPassword(email.trim());
 setSubmitted(true);
 } catch (err) {
 setError(err instanceof Error ? err.message : 'Reset request failed');
 } finally {
 setLoading(false);
 }
 };

 if (submitted) {
 return (
 <Card className="p-8 shadow-xl border-border text-center">
 <div className="mx-auto flex items-center justify-center h-14 w-14 rounded-2xl bg-accent-tint text-text mb-4">
 <ShieldCheck className="h-7 w-7" />
 </div>
 <h2 className="text-2xl font-serif font-bold text-text ">{t('auth.requestReceivedTitle')}</h2>
 <p className="mt-3 text-sm text-muted leading-relaxed">
 {t('auth.requestReceivedDesc')}
 </p>
 <p className="mt-2 text-xs text-muted ">
 {t('auth.checkSpamDesc')}
 </p>
 <Button
 onClick={onBack}
 variant="secondary"
 size="md"
 className="mt-6 w-full"
 >
 {t('auth.backToSignIn')}
 </Button>
 </Card>
 );
 }

 return (
 <Card className="p-8 shadow-xl border-border ">
 <button
 onClick={onBack}
 className="inline-flex items-center gap-1.5 text-xs font-medium text-muted hover:text-text mb-6 transition-colors"
 >
 <ArrowLeft className="h-4 w-4" />
 {t('auth.backToSignIn')}
 </button>

 <div className="text-center mb-6">
 <div className="inline-flex items-center justify-center w-14 h-14 bg-accent-tint rounded-2xl mb-3 text-text ">
 <Mail className="w-7 h-7" />
 </div>
 <h2 className="text-2xl font-serif font-bold text-text ">{t('auth.resetPasswordTitle')}</h2>
 <p className="text-sm text-muted mt-1">
 {t('auth.resetPasswordSubtitle')}
 </p>
 </div>

 {error && (
 <div className="mb-5 p-3.5 bg-danger/10 border border-danger rounded-xl text-sm text-danger font-medium">
 {error}
 </div>
 )}

 <form onSubmit={handleSubmit} className="space-y-4">
 <div>
 <label htmlFor="reset-email" className="block text-xs font-semibold uppercase tracking-wider text-text mb-1.5">
 {t('auth.emailLabel')}
 </label>
 <div className="relative">
 <div className="absolute inset-y-0 left-0 pl-3.5 flex items-center pointer-events-none text-muted">
 <Mail className="h-4 w-4" />
 </div>
 <input
 id="reset-email"
 type="email"
 value={email}
 onChange={(e) => setEmail(e.target.value)}
 required
 className="block w-full pl-10 pr-3 py-2.5 bg-surface border border-border rounded-xl text-sm text-text placeholder-muted focus:outline-none focus:ring-2 focus:ring-border focus:border-transparent transition-colors"
 placeholder="you@example.com"
 autoComplete="email"
 />
 </div>
 </div>

 <Button
 type="submit"
 variant="primary"
 size="lg"
 loading={loading}
 className="w-full mt-2"
 >
 {loading ? t('auth.sendingLink') : t('auth.sendResetLink')}
 </Button>
 </form>
 </Card>
 );
};
