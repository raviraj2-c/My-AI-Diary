import React, { useState, useEffect } from 'react';
import { useLocation, useNavigate, useParams, useSearchParams } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import { useAuth } from '../contexts/AuthContext';
import { useDiary } from '../hooks/useDiary';
import { DiaryService } from '../services/diaryService';
import { DiaryEditor } from '../components/Diary/DiaryEditor';
import { DiaryList } from '../components/Diary/DiaryList';
import { DiaryEntry } from '../types';
import { PenTool } from 'lucide-react';
import { Button, ConfirmDialog, Spinner } from '../components/common';
import { useToast } from '../components/common/Toast';
import { SafetyBanner } from '../components/Wellness/SafetyBanner';

interface DiaryPageProps {
  mode?: 'list' | 'compose';
}

const buildDateEntry = (userId: string, dateVal: Date): DiaryEntry => ({
  id: '',
  userId,
  title: '',
  content: '',
  tags: [],
  mood: 'peaceful',
  entryDate: dateVal,
  date: dateVal,
  createdAt: new Date(),
  updatedAt: new Date(),
});

export const DiaryPage: React.FC<DiaryPageProps> = ({ mode = 'list' }) => {
  const { user } = useAuth();
  const { t } = useTranslation();
  const { entries, saveEntry, updateEntry, deleteEntry, hasMore, loadMore, loading } = useDiary(user?.id || '');
  const location = useLocation();
  const navigate = useNavigate();
  const params = useParams<{ id?: string }>();
  const [searchParams] = useSearchParams();
  const toast = useToast();

  const returnTo = (location.state as { from?: string } | null)?.from || '/journal';
  const [isEditing, setIsEditing] = useState(mode === 'compose');
  const [editingEntry, setEditingEntry] = useState<DiaryEntry | undefined>();
  const [loadingEntry, setLoadingEntry] = useState(false);
  const [deletingId, setDeletingId] = useState<string | null>(null);
  const [safetyLevel, setSafetyLevel] = useState<'none' | 'concern' | 'high'>('none');

  useEffect(() => {
    const state = location.state as { entry?: DiaryEntry; entryId?: string; selectedDate?: string | Date } | null;
    const targetId = params.id || state?.entryId;
    const queryDate = searchParams.get('date');

    if (state?.entry) {
      setEditingEntry(state.entry);
      setIsEditing(true);
      return;
    }

    if (targetId) {
      const existing = entries.find((e) => e.id === targetId);
      if (existing) {
        setEditingEntry(existing);
        setIsEditing(true);
        return;
      }
      let cancelled = false;
      setLoadingEntry(true);
      setIsEditing(true);
      DiaryService.fetchEntryById(targetId)
        .then((fetched) => {
          if (!cancelled) setEditingEntry(fetched);
        })
        .catch(() => {
          if (!cancelled) {
            toast.error(t('write.loadError', 'Could not load entry.'));
            navigate(returnTo, { replace: true });
          }
        })
        .finally(() => {
          if (!cancelled) setLoadingEntry(false);
        });
      return () => {
        cancelled = true;
      };
    }

    if (state?.selectedDate || queryDate) {
      const rawDate = state?.selectedDate || `${queryDate}T12:00:00`;
      const parsedDate = new Date(rawDate);
      setEditingEntry(buildDateEntry(user?.id || '', Number.isNaN(parsedDate.getTime()) ? new Date() : parsedDate));
      setIsEditing(true);
      return;
    }

    if (mode === 'compose') {
      setEditingEntry(undefined);
      setIsEditing(true);
    } else {
      setIsEditing(false);
      setEditingEntry(undefined);
    }
  }, [mode, params.id, searchParams, location.state, user?.id, entries, navigate, returnTo, t, toast]);

  const handleSave = async (entryData: Omit<DiaryEntry, 'id' | 'createdAt' | 'updatedAt'>) => {
    try {
      let saved: DiaryEntry;
      if (editingEntry?.id) {
        saved = await updateEntry(editingEntry.id, entryData);
        toast.success('Your reflections were gently updated.');
      } else {
        saved = await saveEntry({
          ...entryData,
          userId: user?.id || ''
        });
        toast.success('Your entry has been saved safely.');
      }

      const safetyLevelReturned = (saved as DiaryEntry & { safety?: { level: 'none' | 'concern' | 'high' } })?.safety?.level;
      if (safetyLevelReturned && safetyLevelReturned !== 'none') {
        setSafetyLevel(safetyLevelReturned);
      }

      if (mode === 'compose') {
        navigate(returnTo, { replace: true });
      } else {
        setIsEditing(false);
        setEditingEntry(undefined);
      }
    } catch (error) {
      console.error('Error saving entry:', error);
      toast.error('Could not save your entry. Please try again.');
    }
  };

  const handleEdit = (entry: DiaryEntry) => {
    navigate(`/write/${entry.id}`, { state: { entry, from: `${location.pathname}${location.search}` } });
  };

  const handleWriteNew = () => {
    navigate('/write', { state: { from: `${location.pathname}${location.search}` } });
  };

  const handleDeleteRequest = (id: string) => {
    setDeletingId(id);
  };

  const handleConfirmDelete = async () => {
    if (!deletingId) return;
    try {
      await deleteEntry(deletingId);
      toast.info('Entry was permanently removed.');
    } catch (error) {
      console.error('Error deleting entry:', error);
      toast.error('Failed to remove entry.');
    } finally {
      setDeletingId(null);
    }
  };

  const handleCancel = () => {
    if (mode === 'compose') {
      navigate(returnTo, { replace: true });
    } else {
      setIsEditing(false);
      setEditingEntry(undefined);
    }
  };

  if (isEditing) {
    return (
      <div className="space-y-6 animate-fade-in">
        <SafetyBanner
          level={safetyLevel}
          onDismiss={() => setSafetyLevel('none')}
          country={user?.settings?.country}
          trustedContact={user?.settings?.trustedContact}
        />

        {loadingEntry ? (
          <div className="flex justify-center py-12">
            <Spinner size="md" />
          </div>
        ) : (
          <DiaryEditor
            key={editingEntry?.id || (editingEntry ? searchParams.get('date') || 'date' : 'init')}
            entry={editingEntry}
            onSave={handleSave}
            onCancel={handleCancel}
          />
        )}
      </div>
    );
  }

  return (
    <div className="space-y-6 animate-fade-in">
      <SafetyBanner
        level={safetyLevel}
        onDismiss={() => setSafetyLevel('none')}
        country={user?.settings?.country}
        trustedContact={user?.settings?.trustedContact}
      />

      <div className="flex items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-serif font-bold text-text">{t('nav.journal', 'Journal')}</h1>
          <p className="text-sm text-muted mt-0.5">
            {t('journal.reflectionCount', { count: entries.length, defaultValue: entries.length === 1 ? '1 reflection' : `${entries.length} reflections` })}
          </p>
        </div>
        <Button
          onClick={handleWriteNew}
          variant="primary"
          icon={<PenTool className="h-4 w-4" />}
        >
          {t('dashboard.writeEntry', 'Write New Entry')}
        </Button>
      </div>

      <DiaryList
        entries={entries}
        onEdit={handleEdit}
        onDelete={handleDeleteRequest}
        onWriteNew={handleWriteNew}
        hasMore={hasMore}
        onLoadMore={loadMore}
        isLoading={loading}
      />

      <ConfirmDialog
        isOpen={!!deletingId}
        onClose={() => setDeletingId(null)}
        onConfirm={handleConfirmDelete}
        title={t('write.deleteEntryConfirm', 'Delete this entry?')}
        message={t('write.deleteEntryWarning', 'This action cannot be undone. Your journal entry and AI insights associated with it will be permanently deleted.')}
        confirmText={t('common.delete', 'Delete Entry')}
        cancelText={t('common.cancel', 'Cancel')}
        variant="danger"
      />
    </div>
  );
};
