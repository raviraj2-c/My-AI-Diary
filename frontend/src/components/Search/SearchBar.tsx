import React, { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { Search, X } from 'lucide-react';

interface SearchBarProps {
 onSearch: (query: string) => void;
 placeholder?: string;
}

export const SearchBar: React.FC<SearchBarProps> = ({ onSearch, placeholder }) => {
 const { t } = useTranslation();
 const [query, setQuery] = useState('');
 const activePlaceholder = placeholder || t('search.inputPlaceholder', 'Search reflections, tags, or memories...');

 const handleSubmit = (e: React.FormEvent) => {
 e.preventDefault();
 onSearch(query);
 };

 const handleClear = () => {
 setQuery('');
 onSearch('');
 };

 return (
 <form onSubmit={handleSubmit} className="relative">
 <div className="relative">
 <Search className="absolute left-3.5 top-1/2 -translate-y-1/2 h-4 w-4 text-muted" />
 <input
 type="text"
 value={query}
 onChange={(e) => {
 setQuery(e.target.value);
 onSearch(e.target.value);
 }}
 placeholder={activePlaceholder}
 aria-label="Search entries"
 className="w-full pl-10 pr-10 py-3 bg-surface border border-border rounded-2xl text-sm text-text placeholder-muted focus:outline-none focus:ring-2 focus:ring-border focus:border-transparent shadow-xs transition-colors"
 />
 {query && (
 <button
 type="button"
 onClick={handleClear}
 aria-label="Clear search"
 className="absolute right-3.5 top-1/2 -translate-y-1/2 p-1 text-muted hover:text-muted rounded-full hover:bg-accent-tint transition-colors"
 >
 <X className="h-4 w-4" />
 </button>
 )}
 </div>
 </form>
 );
};
