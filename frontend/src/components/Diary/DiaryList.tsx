import React, { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { Image as ImageIcon, ChevronDown } from 'lucide-react';
import { DiaryEntry as DiaryEntryType } from '../../types';
import { getMoodMeta } from '../../utils/moods';
import { stripHtml } from '../../utils/sanitize';
import { DiaryEntry } from './DiaryEntry';
import { EmptyState } from '../ui';
import { Button } from '../ui';
import { EmptyJournalIllustration } from '../common/Illustrations';

interface DiaryListProps {
 entries: DiaryEntryType[];
 onEdit: (entry: DiaryEntryType) => void;
 onDelete: (id: string) => void;
 onWriteNew?: () => void;
 hasMore?: boolean;
 onLoadMore?: () => Promise<void> | void;
 isLoading?: boolean;
}

export const DiaryList: React.FC<DiaryListProps> = ({
 entries,
 onEdit,
 onDelete,
 onWriteNew,
 hasMore = false,
 onLoadMore,
 isLoading = false,
}) => {
 const { t, i18n } = useTranslation();
 const [expandedId, setExpandedId] = useState<string | null>(null);

 if (entries.length === 0) {
 return (
 <EmptyState
 icon={<EmptyJournalIllustration className="w-28 h-20" />}
 message={t('journal.noEntries', 'No entries yet')}
 actionLabel={t('journal.writeFirst', 'Write entry')}
 onAction={onWriteNew || (() => {})}
 />
 );
 }

 return (
 <div className="space-y-3">
 {entries.map((entry) => {
 const isExpanded = expandedId === entry.id;
 const moodMeta = getMoodMeta(entry.mood);
 const entryDate = new Date(entry.entryDate || entry.date || Date.now());
 const hasMedia = (entry.media?.length || 0) > 0 || (entry.images?.length || 0) > 0;
 const plainPreview = stripHtml(entry.content || '');

 return (
 <div key={entry.id} className="space-y-2">
 <button
 type="button"
 onClick={() => setExpandedId(isExpanded ? null : entry.id)}
 aria-expanded={isExpanded}
 className="w-full flex items-center gap-3.5 px-4 py-3.5 rounded-2xl bg-surface border border-border shadow-soft hover:shadow-card hover:-translate-y-0.5 text-left transition-all duration-150"
 >
 <div className="flex flex-col items-center justify-center w-11 h-11 rounded-xl bg-surface-subtle border border-border shrink-0">
 <span className="text-[10px] uppercase font-semibold text-muted leading-none">
 {entryDate.toLocaleDateString(i18n.language, { month: 'short' })}
 </span>
 <span className="text-sm font-bold text-text leading-tight">
 {entryDate.getDate()}
 </span>
 </div>
 <span
 className={`w-2.5 h-2.5 rounded-full shrink-0 ${moodMeta.stripeClass}`}
 title={moodMeta.label}
 />
 <div className="flex-1 min-w-0">
 <p className="font-serif text-sm sm:text-base font-semibold text-text truncate">
 {entry.title || t('journal.untitled', 'Untitled')}
 </p>
 {plainPreview && (
 <p className="text-xs text-muted truncate mt-0.5">{plainPreview}</p>
 )}
 </div>
 {hasMedia && (
 <ImageIcon className="w-4 h-4 text-muted shrink-0" aria-label={t('journal.hasMedia', 'Media attached')} />
 )}
 <ChevronDown
 className={`w-4 h-4 text-muted shrink-0 transition-transform ${isExpanded ? 'rotate-180' : ''}`}
 />
 </button>

 {isExpanded && (
 <div className="pl-2">
 <DiaryEntry entry={entry} onEdit={onEdit} onDelete={onDelete} />
 </div>
 )}
 </div>
 );
 })}
 {hasMore && onLoadMore && (
 <div className="pt-2 text-center">
 <Button variant="outline" size="sm" loading={isLoading} onClick={onLoadMore}>
 {t('common.more', 'More')}
 </Button>
 </div>
 )}
 </div>
 );
};
