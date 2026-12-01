import React, { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { useCalendarMonth, useEntries } from '../hooks/useQueries';
import { CalendarView } from '../components/Diary/CalendarView';
import { DiaryEntry } from '../types';
import { useNavigate } from 'react-router-dom';
import { sanitizeHtml } from '../utils/sanitize';
import { getMoodMeta } from '../utils/moods';
import { Card, Button, Badge } from '../components/common';
import { MediaGallery } from '../components/Diary/MediaGallery';
import { PenTool, X } from 'lucide-react';

const getCurrentMonthKey = () => {
 const d = new Date();
 return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}`;
};

const getTodayKey = () => {
 const d = new Date();
 return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
};

export const CalendarPage: React.FC = () => {
 const { t } = useTranslation();
 const navigate = useNavigate();
 const [visibleMonth, setVisibleMonth] = useState<string>(getCurrentMonthKey);
 const [selectedDayKey, setSelectedDayKey] = useState<string>(getTodayKey);
 const [selectedEntry, setSelectedEntry] = useState<DiaryEntry | null>(null);

 const monthQuery = useCalendarMonth(visibleMonth);
 const dayEntriesQuery = useEntries(1, { startDate: selectedDayKey, endDate: selectedDayKey });
 const entries = dayEntriesQuery.data?.entries || [];

 const handleDateSelect = (date: Date) => {
 const key = `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, '0')}-${String(date.getDate()).padStart(2, '0')}`;
 navigate(`/write?date=${key}`, { state: { selectedDate: date, from: '/journal?tab=calendar' } });
 };

 const handleEntrySelect = (entry: DiaryEntry) => {
 setSelectedEntry(entry);
 };

 const handleEditEntry = (entry: DiaryEntry) => {
 navigate(`/write/${entry.id}`, { state: { entry, from: '/journal?tab=calendar' } });
 };

 return (
 <div className="space-y-6 animate-fade-in">
 <div className="flex items-center justify-between">
 <div>
 <h1 className="text-2xl font-serif font-bold text-text ">{t('calendar.title', 'Calendar')}</h1>
 <p className="text-sm text-muted mt-0.5">
 {t('calendar.subtitle', 'Trace your emotional and personal journey over time')}
 </p>
 </div>
 </div>

 {monthQuery.isLoading ? (
 <div className="h-80 rounded-2xl bg-accent-tint animate-pulse" />
 ) : monthQuery.isError ? (
 <Card className="p-6 text-center space-y-3">
 <p className="text-sm text-danger ">{t('common.error')}</p>
 <Button variant="outline" size="sm" onClick={() => monthQuery.refetch()}>{t('common.retry')}</Button>
 </Card>
 ) : (
 <CalendarView
 entries={entries}
 monthItems={monthQuery.data || []}
 onMonthChange={setVisibleMonth}
 onDayTap={setSelectedDayKey}
 onDateSelect={handleDateSelect}
 onEntrySelect={handleEntrySelect}
 />
 )}

 {selectedEntry && (
 <Card className="p-6 md:p-8 animate-slide-up border-border ">
 <div className="flex items-start justify-between gap-4 pb-4 border-b border-border ">
 <div>
 <div className="flex items-center gap-2 mb-2">
 <span className={`inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-xs font-medium ${getMoodMeta(selectedEntry.mood).badgeClass}`}>
 {(() => { const Icon = getMoodMeta(selectedEntry.mood).icon; return <Icon className="w-3.5 h-3.5 shrink-0" strokeWidth={1.75} />; })()}
 <span>{getMoodMeta(selectedEntry.mood).label}</span>
 </span>
 <span className="text-xs text-muted">
 {new Date(selectedEntry.entryDate || selectedEntry.date || Date.now()).toLocaleDateString(undefined, {
 weekday: 'long',
 year: 'numeric',
 month: 'long',
 day: 'numeric'
 })}
 </span>
 </div>
 <h3 className="text-2xl font-serif font-bold text-text ">
 {selectedEntry.title || 'Untitled reflection'}
 </h3>
 </div>

 <div className="flex items-center gap-2">
 <Button
 onClick={() => handleEditEntry(selectedEntry)}
 variant="outline"
 size="sm"
 icon={<PenTool className="w-3.5 h-3.5" />}
 >
 {t('common.edit')}
 </Button>
 <button
 onClick={() => setSelectedEntry(null)}
 aria-label={t('common.close')}
 className="p-1.5 text-muted hover:text-muted rounded-lg hover:bg-accent-tint transition-colors"
 >
 <X className="w-4 h-4" />
 </button>
 </div>
 </div>

 <div
 className="pt-6 diary-prose max-w-none text-text"
 dangerouslySetInnerHTML={{ __html: sanitizeHtml(selectedEntry.content) }}
 />

 {selectedEntry.media && selectedEntry.media.length > 0 && (
 <MediaGallery media={selectedEntry.media} />
 )}

 {selectedEntry.tags.length > 0 && (
 <div className="flex gap-1.5 flex-wrap pt-6 mt-6 border-t border-border ">
 {selectedEntry.tags.map(tag => (
 <Badge key={tag} size="sm">#{tag}</Badge>
 ))}
 </div>
 )}
 </Card>
 )}
 </div>
 );
};
