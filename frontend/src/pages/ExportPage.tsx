import React from 'react';
import { Link } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import { AuthService } from '../services/authService';
import { Card, Button } from '../components/common';
import { useToast } from '../components/common/Toast';
import { Download, Database, ShieldCheck, BookOpen } from 'lucide-react';

export const ExportPage: React.FC = () => {
 const { t } = useTranslation();
 const toast = useToast();

 const handleExportJSON = async () => {
 try {
 await AuthService.downloadAllData();
 toast.success(t('export.downloadSuccess', 'Your JSON diary backup was downloaded successfully.'));
 } catch (err) {
 console.error(err);
 toast.error('Could not export your diary data.');
 }
 };

 return (
 <div className="space-y-8 animate-fade-in">
 <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
 <div>
 <h1 className="text-2xl font-serif font-bold text-text ">{t('export.title')}</h1>
 <p className="text-sm text-muted mt-0.5">
 {t('export.subtitle')}
 </p>
 </div>
 <Link to="/journal?tab=stories">
 <Button variant="outline" size="sm" icon={<BookOpen className="w-4 h-4" />}>
 {t('export.storybookLibrary')}
 </Button>
 </Link>
 </div>

 <Card className="p-6 md:p-8 border-border ">
 <h3 className="text-base font-semibold text-text mb-1">{t('export.ownershipTitle')}</h3>
 <p className="text-xs text-muted mb-6">
 {t('export.ownershipDesc')}
 </p>

 <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
 <div className="p-4 rounded-xl border border-border bg-accent-tint flex flex-col justify-between">
 <div>
 <div className="flex items-center gap-2.5 mb-2 text-text ">
 <BookOpen className="h-5 w-5" />
 <h4 className="font-semibold text-sm text-text ">{t('export.storybookCardTitle')}</h4>
 </div>
 <p className="text-xs text-muted leading-relaxed">
 {t('export.storybookCardDesc')}
 </p>
 </div>
 <div className="mt-4 flex items-center text-xs text-muted">
 <span>{t('export.storybookConfigurable')}</span>
 </div>
 </div>

 <div className="p-4 rounded-xl border border-border bg-accent-tint flex flex-col justify-between">
 <div>
 <div className="flex items-center gap-2.5 mb-2 text-text ">
 <Database className="h-5 w-5" />
 <h4 className="font-semibold text-sm text-text ">{t('export.jsonCardTitle')}</h4>
 </div>
 <p className="text-xs text-muted leading-relaxed">
 {t('export.jsonCardDesc')}
 </p>
 </div>
 <div className="mt-4">
 <Button
 onClick={handleExportJSON}
 variant="secondary"
 size="sm"
 icon={<Download className="h-4 w-4" />}
 className="w-full sm:w-auto"
 >
 {t('export.downloadJson')}
 </Button>
 </div>
 </div>
 </div>

 <div className="mt-6 pt-4 border-t border-border flex items-center gap-2 text-xs text-muted">
 <ShieldCheck className="w-4 h-4 text-muted" />
 <span>{t('export.browserNotice')}</span>
 </div>
 </Card>
 </div>
 );
};
