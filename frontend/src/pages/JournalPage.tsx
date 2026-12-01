import React from 'react';
import { useSearchParams } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import { Tabs, Chip } from '../components/ui';
import { DiaryPage } from './DiaryPage';
import { CalendarPage } from './CalendarPage';
import { SearchPage } from './SearchPage';
import { StoriesPage } from './StoriesPage';
import { HappyBox } from './HappyBox';

export const JournalPage: React.FC = () => {
 const { t } = useTranslation();
 const [searchParams, setSearchParams] = useSearchParams();

 const rawTab = searchParams.get('tab');
 const filter = searchParams.get('filter');
 const activeTab = rawTab === 'calendar' || rawTab === 'search' || rawTab === 'stories' ? rawTab : 'entries';
 const showFavorites = filter === 'favorites';

 const setTab = (id: string) => {
 const next = new URLSearchParams(searchParams);
 next.set('tab', id);
 if (id !== 'entries') next.delete('filter');
 setSearchParams(next, { replace: true });
 };

 const toggleFavorites = () => {
 const next = new URLSearchParams(searchParams);
 next.set('tab', 'entries');
 if (showFavorites) next.delete('filter');
 else next.set('filter', 'favorites');
 setSearchParams(next, { replace: true });
 };

 return (
 <div className="space-y-4">
 <div className="flex flex-wrap items-center justify-between gap-3">
 <Tabs
 items={[
 { id: 'entries', label: t('nav.entries', 'Entries') },
 { id: 'calendar', label: t('nav.calendar', 'Calendar') },
 { id: 'search', label: t('nav.search', 'Search') },
 { id: 'stories', label: t('nav.stories', 'Stories') },
 ]}
 value={activeTab}
 onChange={setTab}
 />

 {activeTab === 'entries' && (
 <button type="button" onClick={toggleFavorites} aria-pressed={showFavorites}>
 <Chip selected={showFavorites} tone="sky">
 {t('nav.favorites', 'Favorites')}
 </Chip>
 </button>
 )}
 </div>

 {activeTab === 'entries' && (showFavorites ? <HappyBox /> : <DiaryPage mode="list" />)}
 {activeTab === 'calendar' && <CalendarPage />}
 {activeTab === 'search' && <SearchPage />}
 {activeTab === 'stories' && <StoriesPage />}
 </div>
 );
};

export default JournalPage;
