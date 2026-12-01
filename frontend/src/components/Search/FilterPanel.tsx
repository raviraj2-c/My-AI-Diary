import React, { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { Filter, ChevronDown, ChevronUp, RotateCcw } from 'lucide-react';
import { SearchFilters } from '../../types';
import { getAllMoods } from '../../utils/moods';
import { Card, Badge } from '../common';

interface FilterPanelProps {
 filters: SearchFilters;
 onFiltersChange: (filters: SearchFilters) => void;
 availableTags: string[];
}

export const FilterPanel: React.FC<FilterPanelProps> = ({ filters, onFiltersChange, availableTags }) => {
 const { t } = useTranslation();
 const [isExpanded, setIsExpanded] = useState(false);
 const moods = getAllMoods();

 const handleDateRangeChange = (field: 'start' | 'end', value: string) => {
 if (!value) return;
 const dateVal = new Date(value);
 const newDateRange = {
 start: filters.dateRange?.start || dateVal,
 end: filters.dateRange?.end || dateVal,
 [field]: dateVal
 };

 onFiltersChange({
 ...filters,
 dateRange: newDateRange
 });
 };

 const handleTagToggle = (tag: string) => {
 const currentTags = filters.tags || [];
 const newTags = currentTags.includes(tag)
 ? currentTags.filter(t => t !== tag)
 : [...currentTags, tag];

 onFiltersChange({
 ...filters,
 tags: newTags
 });
 };

 const clearFilters = () => {
 onFiltersChange({
 query: filters.query
 });
 };

 const hasActiveFilters = !!(filters.mood || filters.tags?.length || filters.dateRange);

 return (
 <Card className="p-4 border-border ">
 <div className="flex items-center justify-between">
 <div className="flex items-center gap-2.5">
 <div className="w-8 h-8 rounded-lg bg-accent-tint text-muted flex items-center justify-center">
 <Filter className="h-4 w-4" />
 </div>
 <div>
 <h3 className="text-sm font-semibold text-text ">{t('common.filter', 'Filter Reflections')}</h3>
 <p className="text-xs text-muted">{t('search.subtitle', 'Filter by mood, tag, or time range')}</p>
 </div>
 {hasActiveFilters && (
 <Badge variant="primary" size="sm">{t('search.filterMood', 'Active Filters')}</Badge>
 )}
 </div>

 <div className="flex items-center gap-2">
 {hasActiveFilters && (
 <button
 onClick={clearFilters}
 className="text-xs text-muted hover:text-text inline-flex items-center gap-1 px-2 py-1 rounded-md hover:bg-accent-tint transition-colors"
 >
 <RotateCcw className="w-3 h-3" />
 {t('sos.resetGrounding', 'Reset')}
 </button>
 )}
 <button
 onClick={() => setIsExpanded(!isExpanded)}
 className="p-1.5 text-muted hover:text-text hover:bg-accent-tint rounded-lg transition-colors"
 aria-label={isExpanded ? 'Collapse filters' : 'Expand filters'}
 >
 {isExpanded ? <ChevronUp className="h-4 w-4" /> : <ChevronDown className="h-4 w-4" />}
 </button>
 </div>
 </div>

 {isExpanded && (
 <div className="space-y-5 pt-4 mt-4 border-t border-border animate-fade-in text-sm">
 {/* Mood Selector */}
 <div>
 <label className="block text-xs font-semibold uppercase tracking-wider text-text mb-2">
 {t('filter.byMood')}
 </label>
 <div className="flex flex-wrap gap-2">
 <button
 onClick={() => onFiltersChange({ ...filters, mood: undefined })}
 className={`px-3 py-1.5 rounded-xl text-xs font-medium border transition-colors ${
 !filters.mood
 ? 'bg-ink-900 text-white border-transparent'
 : 'bg-surface border-border text-text '
 }`}
 >
 {t('filter.allMoods')}
 </button>
 {moods.map(m => {
 const isSelected = filters.mood === m.value;
 return (
 <button
 key={m.value}
 onClick={() => onFiltersChange({ ...filters, mood: isSelected ? undefined : m.value })}
 className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-xs font-medium border transition-all ${
 isSelected
 ? 'border-border bg-accent-tint text-text ring-1 ring-border'
 : 'bg-surface border-border text-text hover:bg-accent-tint '
 }`}
 >
 <m.icon className="w-3.5 h-3.5 shrink-0" strokeWidth={1.75} />
 <span>{m.label}</span>
 </button>
 );
 })}
 </div>
 </div>

 {/* Tags */}
 {availableTags.length > 0 && (
 <div>
 <label className="block text-xs font-semibold uppercase tracking-wider text-text mb-2">
 {t('filter.byTags')}
 </label>
 <div className="flex flex-wrap gap-1.5 max-h-32 overflow-y-auto p-1">
 {availableTags.map(tag => {
 const isSelected = filters.tags?.includes(tag);
 return (
 <button
 key={tag}
 onClick={() => handleTagToggle(tag)}
 className={`px-2.5 py-1 rounded-lg text-xs font-medium border transition-colors ${
 isSelected
 ? 'bg-accent text-on-accent border-border'
 : 'bg-accent-tint border-border text-text hover:bg-accent-tint'
 }`}
 >
 #{tag}
 </button>
 );
 })}
 </div>
 </div>
 )}

 {/* Date Range */}
 <div>
 <label className="block text-xs font-semibold uppercase tracking-wider text-text mb-2">
 {t('export.selectHorizon')}
 </label>
 <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
 <div>
 <label className="block text-xs text-muted mb-1">{t('export.from')}</label>
 <input
 type="date"
 onChange={(e) => handleDateRangeChange('start', e.target.value)}
 className="w-full px-3 py-2 bg-surface border border-border rounded-xl text-xs text-text focus:ring-2 focus:ring-border focus:outline-none"
 />
 </div>
 <div>
 <label className="block text-xs text-muted mb-1">{t('export.until')}</label>
 <input
 type="date"
 onChange={(e) => handleDateRangeChange('end', e.target.value)}
 className="w-full px-3 py-2 bg-surface border border-border rounded-xl text-xs text-text focus:ring-2 focus:ring-border focus:outline-none"
 />
 </div>
 </div>
 </div>
 </div>
 )}
 </Card>
 );
};
