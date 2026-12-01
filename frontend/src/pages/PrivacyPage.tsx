import React from 'react';
import { useTranslation } from 'react-i18next';
import { Link } from 'react-router-dom';
import { Lock, EyeOff, Download, Trash2, ArrowLeft, HeartHandshake, CheckCircle2, ChevronDown } from 'lucide-react';
import { Card } from '../components/ui';
import { Button } from '../components/ui';

export const PrivacyPage: React.FC = () => {
 const { t } = useTranslation();
 const [showMore, setShowMore] = React.useState(false);

 return (
 <div className="max-w-3xl mx-auto space-y-6 py-4 animate-fade-in">
 {/* Header */}
 <div className="flex items-center justify-between gap-4 border-b border-border pb-4">
 <div>
 <h1 className="text-2xl font-serif font-bold text-text ">
 {t('privacy.title')}
 </h1>
 <p className="text-sm text-muted mt-0.5 line-clamp-2">
 {t('privacy.subtitle')}
 </p>
 </div>

 <Link to="/settings" className="shrink-0">
 <Button variant="outline" size="sm" icon={<ArrowLeft className="w-4 h-4" />} className="whitespace-nowrap">
 {t('privacy.backToSettings')}
 </Button>
 </Link>
 </div>

 {/* Core Commitments */}
 <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
 <Card className="p-5 border-l-4 border-l-primary-500">
 <div className="w-10 h-10 rounded-xl bg-accent-tint text-text flex items-center justify-center mb-3">
 <Lock className="w-5 h-5" />
 </div>
 <h2 className="text-base font-semibold text-text ">
 {t('privacy.encryptedTitle')}
 </h2>
 <p className="text-xs text-muted mt-1.5 leading-relaxed">
 {t('privacy.encryptedDesc')}
 </p>
 </Card>

 <Card className="p-5 border-l-4 border-l-accent">
 <div className="w-10 h-10 rounded-xl bg-accent-tint text-text flex items-center justify-center mb-3">
 <EyeOff className="w-5 h-5" />
 </div>
 <h2 className="text-base font-semibold text-text ">
 {t('privacy.zeroTrackingTitle')}
 </h2>
 <p className="text-xs text-muted mt-1.5 leading-relaxed">
 {t('privacy.zeroTrackingDesc')}
 </p>
 </Card>

 <Card className="p-5 border-l-4 border-l-accent">
 <div className="w-10 h-10 rounded-xl bg-accent-tint text-text flex items-center justify-center mb-3">
 <Trash2 className="w-5 h-5" />
 </div>
 <h2 className="text-base font-semibold text-text ">
 {t('privacy.deletableTitle')}
 </h2>
 <p className="text-xs text-muted mt-1.5 leading-relaxed">
 {t('privacy.deletableDesc')}
 </p>
 </Card>
 </div>

 {/* Read more accordion */}
 <div>
 <button
 type="button"
 onClick={() => setShowMore((prev) => !prev)}
 aria-expanded={showMore}
 className="inline-flex items-center gap-2 text-sm font-medium text-text hover:underline"
 >
 {t('privacy.readMore', { defaultValue: 'Read more' })}
 <ChevronDown className={`w-4 h-4 transition-transform ${showMore ? 'rotate-180' : ''}`} />
 </button>
 </div>

 {/* Detailed Sections */}
 {showMore && (
 <div className="space-y-6">
 {/* Section 1: What is stored */}
 <Card className="p-6">
 <h2 className="text-lg font-serif font-bold text-text mb-3 flex items-center gap-2">
 <span className="w-6 h-6 rounded-full bg-accent-tint text-text text-xs flex items-center justify-center font-sans font-bold">1</span>
 {t('privacy.dataStoredTitle')}
 </h2>
 <div className="space-y-3 text-sm text-text leading-relaxed">
 <p>
 {t('privacy.storeIntro')}
 </p>
 <ul className="space-y-2 pl-4 list-disc text-xs text-muted ">
 <li><strong className="text-text ">{t('privacy.storeCreds')}</strong> {t('privacy.storeCredsDesc')}</li>
 <li><strong className="text-text ">{t('privacy.storeJournal')}</strong> {t('privacy.storeJournalDesc')}</li>
 <li><strong className="text-text ">{t('privacy.storeWellness')}</strong> {t('privacy.storeWellnessDesc')}</li>
 <li><strong className="text-text ">{t('privacy.storeCalm')}</strong> {t('privacy.storeCalmDesc')}</li>
 <li><strong className="text-text ">{t('privacy.storeSafety')}</strong> {t('privacy.storeSafetyDesc')}</li>
 </ul>
 <div className="mt-3 p-3 bg-accent-tint border border-border rounded-xl text-xs text-text ">
 <strong>{t('privacy.ventBoxTip')}</strong> {t('privacy.ventBoxTipDesc')}
 </div>
 </div>
 </Card>

 {/* Section 2: Encryption & Security Details */}
 <Card className="p-6">
 <h2 className="text-lg font-serif font-bold text-text mb-3 flex items-center gap-2">
 <span className="w-6 h-6 rounded-full bg-accent-tint text-text text-xs flex items-center justify-center font-sans font-bold">2</span>
 {t('privacy.howEncryptedTitle')}
 </h2>
 <div className="space-y-4 text-sm text-text leading-relaxed">
 <p>
 {t('privacy.encryptionIntro')}
 </p>

 {/* Exact honest encryption table */}
 <div className="overflow-x-auto rounded-xl border border-border ">
 <table className="w-full text-left text-xs">
 <thead className="bg-accent-tint text-text border-b border-border ">
 <tr>
 <th className="py-2.5 px-3 font-semibold">{t('privacy.tableClassification')}</th>
 <th className="py-2.5 px-3 font-semibold">{t('privacy.tableFields')}</th>
 <th className="py-2.5 px-3 font-semibold">{t('privacy.tableProtection')}</th>
 </tr>
 </thead>
 <tbody className="divide-y divide-border font-sans">
 <tr className="bg-surface ">
 <td className="py-2.5 px-3 font-semibold text-text flex items-center gap-1.5">
 <Lock className="w-3.5 h-3.5" /> {t('privacy.encryptedAtRest')}
 </td>
 <td className="py-2.5 px-3 text-muted ">
 {t('privacy.encryptedAtRestDesc')}
 </td>
 <td className="py-2.5 px-3 text-muted font-mono text-[11px]">{t('privacy.aesProtocol')}</td>
 </tr>
 <tr className="bg-surface ">
 <td className="py-2.5 px-3 font-semibold text-text ">
 {t('privacy.notEncrypted')}
 </td>
 <td className="py-2.5 px-3 text-muted ">
 {t('privacy.notEncryptedDesc')}
 </td>
 <td className="py-2.5 px-3 text-muted text-[11px]">{t('privacy.plaintextNote')}</td>
 </tr>
 <tr className="bg-surface ">
 <td className="py-2.5 px-3 font-semibold text-text ">
 {t('privacy.hashedOneWay')}
 </td>
 <td className="py-2.5 px-3 text-muted ">
 {t('privacy.hashedOneWayDesc')}
 </td>
 <td className="py-2.5 px-3 text-muted text-[11px]">{t('privacy.irreversibleHash')}</td>
 </tr>
 </tbody>
 </table>
 </div>

 <p className="text-xs text-muted italic">
 {t('privacy.securityNote')}
 </p>
 </div>
 </Card>

 {/* Section 3: AI and External Services */}
 <Card className="p-6">
 <h2 className="text-lg font-serif font-bold text-text mb-3 flex items-center gap-2">
 <span className="w-6 h-6 rounded-full bg-accent-tint text-text text-xs flex items-center justify-center font-sans font-bold">3</span>
 {t('privacy.aiTitle')}
 </h2>
 <div className="space-y-3 text-sm text-text leading-relaxed">
 <p>
 {t('privacy.aiUsageDesc')}
 </p>
 <ul className="space-y-2 pl-4 list-disc text-xs text-muted ">
 <li><strong className="text-text ">{t('privacy.onDemandOnlyTitle')}</strong> {t('privacy.onDemandOnlyDesc')}</li>
 <li><strong className="text-text ">{t('privacy.askDiaryConsentTitle')}</strong> {t('privacy.askDiaryConsentDesc')}</li>
 <li>
 <strong className="text-text ">{t('privacy.providerNoTrainingTitle')}</strong> {t('privacy.providerNoTrainingDesc')}{' '}
 <a
 href="https://ai.google.dev/gemini-api/terms"
 target="_blank"
 rel="noopener noreferrer"
 className="underline text-text hover:text-text"
 >
 {t('privacy.geminiTermsLink')}
 </a>
 </li>
 <li><strong className="text-text ">{t('privacy.mediaNoticeTitle')}</strong> {t('privacy.mediaNoticeDesc')}</li>
 </ul>
 </div>
 </Card>

 {/* Section 4: Data Control & Deletion */}
 <Card className="p-6">
 <h2 className="text-lg font-serif font-bold text-text mb-3 flex items-center gap-2">
 <span className="w-6 h-6 rounded-full bg-accent-tint text-text text-xs flex items-center justify-center font-sans font-bold">4</span>
 {t('privacy.exportDeleteTitle')}
 </h2>
 <div className="space-y-4 text-sm text-text leading-relaxed">
 <p>
 {t('privacy.portabilityDesc')}
 </p>
 <div className="flex flex-col sm:flex-row gap-3">
 <Link to="/settings" className="flex-1">
 <div className="p-4 rounded-xl border border-border hover:border-border transition-colors bg-surface ">
 <div className="flex items-center gap-2 text-text font-semibold text-xs mb-1">
 <Download className="w-4 h-4 text-text " />
 {t('privacy.downloadAllData')}
 </div>
 <p className="text-[11px] text-muted ">
 {t('privacy.downloadAllDataDesc')}
 </p>
 </div>
 </Link>

 <Link to="/settings" className="flex-1">
 <div className="p-4 rounded-xl border border-border hover:border-danger transition-colors bg-surface ">
 <div className="flex items-center gap-2 text-danger font-semibold text-xs mb-1">
 <Trash2 className="w-4 h-4" />
 {t('privacy.deleteAccountData')}
 </div>
 <p className="text-[11px] text-muted ">
 {t('privacy.deleteAccountDataDesc')}
 </p>
 </div>
 </Link>
 </div>
 </div>
 </Card>

 {/* Section 5: Crisis Safety Policy */}
 <Card className="p-6 bg-accent-tint border-border ">
 <h2 className="text-lg font-serif font-bold text-text mb-3 flex items-center gap-2">
 <HeartHandshake className="w-5 h-5 text-text " />
 {t('privacy.crisisPolicyTitle')}
 </h2>
 <div className="space-y-2 text-xs text-text leading-relaxed">
 <p>
 {t('privacy.crisisPolicyDesc')}
 </p>
 <div className="space-y-1.5 pl-3 border-l-2 border-border ">
 <p className="flex items-center gap-1.5 font-medium">
 <CheckCircle2 className="w-3.5 h-3.5 text-text shrink-0" />
 {t('privacy.neverStoreKeywords')}
 </p>
 <p className="flex items-center gap-1.5 font-medium">
 <CheckCircle2 className="w-3.5 h-3.5 text-text shrink-0" />
 {t('privacy.neverContactPolice')}
 </p>
 <p className="flex items-center gap-1.5 font-medium">
 <CheckCircle2 className="w-3.5 h-3.5 text-text shrink-0" />
 {t('privacy.compassionateAccess')}
 </p>
 </div>
 </div>
 </Card>
 </div>
 )}
 </div>
 );
};

export default PrivacyPage;
