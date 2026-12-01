import React, { useState, useEffect, useRef, useCallback } from 'react';
import { useTranslation } from 'react-i18next';
import { useEditor, EditorContent } from '@tiptap/react';
import StarterKit from '@tiptap/starter-kit';
import Placeholder from '@tiptap/extension-placeholder';
import {
  ArrowLeft,
  Bold,
  Calendar,
  Check,
  Clock,
  Eye,
  EyeOff,
  FileCheck2,
  Image as ImageIcon,
  Info,
  Italic,
  List,
  Maximize2,
  Minimize2,
  MoreHorizontal,
  Quote,
  Save,
  Sliders,
  Sparkles,
  Tag,
  X
} from 'lucide-react';
import { DiaryEntry, MediaItem } from '../../types';
import { getAllMoods } from '../../utils/moods';
import { BottomSheet, Button, IconButton } from '../ui';
import { Badge } from '../common/Badge';
import { ConfirmDialog } from '../common/ConfirmDialog';
import { useToast } from '../common/Toast';
import { useSettings } from '../../hooks/useSettings';
import { AIService } from '../../services/aiService';
import { MediaUploader } from './MediaUploader';
import { VoiceInput } from './VoiceInput';
import { PromptPicker } from './PromptPicker';
import { EmotionWheel } from '../Wellness/EmotionWheel';
import { useAuth } from '../../contexts/AuthContext';
import { getDraftKey, cleanExpiredDrafts } from '../../utils/storage';
import { getLocalDateKey, getTodayDateKey } from '../../utils/dates';

interface DiaryEditorProps {
  entry?: DiaryEntry;
  onSave: (entry: Omit<DiaryEntry, 'id' | 'createdAt' | 'updatedAt'>) => void;
  onCancel: () => void;
}

const allMoods = getAllMoods();

function formatDateChip(dateStr: string): string {
  const parsed = new Date(`${dateStr}T12:00:00`);
  if (Number.isNaN(parsed.getTime())) return dateStr;
  return parsed.toLocaleDateString(undefined, { weekday: 'short', day: 'numeric', month: 'short' });
}

export const DiaryEditor: React.FC<DiaryEditorProps> = ({ entry, onSave, onCancel }) => {
  const { t } = useTranslation();
  const { info } = useToast();
  const { settings } = useSettings();
  const { user } = useAuth();
  const draftKey = getDraftKey(user?.id, entry?.id);

  useEffect(() => {
    cleanExpiredDrafts(30);
  }, []);

  const initialDateStr = entry?.entryDate
    ? getLocalDateKey(entry.entryDate)
    : entry?.date
    ? getLocalDateKey(entry.date)
    : getTodayDateKey();

  const [title, setTitle] = useState(entry?.title || '');
  const [tags, setTags] = useState<string[]>(entry?.tags || []);
  const [mood, setMood] = useState<DiaryEntry['mood']>(entry?.mood || 'peaceful');
  const [moodScore, setMoodScore] = useState<number>(entry?.moodScore ?? 5);
  const [emotions, setEmotions] = useState<string[]>(entry?.emotions || []);
  const [prompt, setPrompt] = useState<string | undefined>(entry?.prompt);
  const [date, setDate] = useState<string>(initialDateStr);
  const [showDatePicker, setShowDatePicker] = useState(false);
  const [media, setMedia] = useState<MediaItem[]>(entry?.media || []);
  const [aiExcluded, setAiExcluded] = useState<boolean>(Boolean(entry?.aiExcluded));
  const [newTag, setNewTag] = useState('');
  const [focusMode, setFocusMode] = useState(false);
  const [draftSavedAt, setDraftSavedAt] = useState<string | null>(null);
  const [showMoreSheet, setShowMoreSheet] = useState(false);
  const [activeDrawer, setActiveDrawer] = useState<'none' | 'media' | 'tags'>('none');
  const [confirmDiscard, setConfirmDiscard] = useState(false);

  const [moodDiscrepancy, setMoodDiscrepancy] = useState<{ suggestedScore: number; suggestedEmotions: string[] } | null>(null);
  const [starters, setStarters] = useState<string[]>([]);
  const [isLoadingStarters, setIsLoadingStarters] = useState(false);
  const [showStartersMenu, setShowStartersMenu] = useState(false);
  const [isCheckingMood, setIsCheckingMood] = useState(false);

  const editor = useEditor({
    extensions: [
      StarterKit,
      Placeholder.configure({
        placeholder: t('write.bodyPlaceholder', 'How is your heart feeling today? Pour your thoughts here without judgment...')
      })
    ],
    content: entry?.content || '',
    editorProps: {
      attributes: {
        class: 'diary-prose max-w-none focus:outline-none min-h-[340px] text-text'
      }
    }
  });

  const [wordCount, setWordCount] = useState(0);
  const updateStats = useCallback(() => {
    if (!editor) return;
    const text = editor.getText();
    const words = text ? text.trim().split(/\s+/).filter(Boolean).length : 0;
    setWordCount(words);
  }, [editor]);

  const handleGetStarters = async () => {
    if (!settings.allowAIFeatures) {
      info(t('write.aiDisabledHint', 'AI features are off. Turn on AI in Settings to use writing starters.'));
      return;
    }
    setIsLoadingStarters(true);
    try {
      const result = await AIService.getWritingStarters(prompt || title);
      setStarters(result);
      setShowStartersMenu(true);
    } catch {
      info(t('write.startersError', 'Could not fetch starters right now.'));
    } finally {
      setIsLoadingStarters(false);
    }
  };

  const handleInsertStarter = (starterText: string) => {
    if (editor) {
      editor.chain().focus().insertContent(`<p>${starterText} </p>`).run();
    }
    setShowStartersMenu(false);
  };

  const handleCheckMood = async () => {
    if (!settings.allowAIFeatures) {
      info(t('write.aiDisabledHint', 'AI features are off. Turn on AI in Settings to use tone analysis.'));
      return;
    }
    if (aiExcluded) {
      info(t('write.hiddenFromAI', 'This entry is hidden from AI features.'));
      return;
    }
    if (!editor) return;
    const currentText = editor.getText();
    if (!currentText || currentText.trim().split(/\s+/).length < 10) {
      info(t('write.needMoreWords', 'Write a little more before checking tone.'));
      return;
    }
    setIsCheckingMood(true);
    try {
      const analysis = await AIService.analyzeMood(currentText);
      const isUserHappy = moodScore >= 7 || ['happy', 'excited', 'peaceful'].includes(mood);
      if (isUserHappy && analysis.suggestedScore <= 4) {
        setMoodDiscrepancy({
          suggestedScore: analysis.suggestedScore,
          suggestedEmotions: analysis.suggestedEmotions
        });
      } else {
        setMoodDiscrepancy(null);
        info(`Detected tone: ${analysis.suggestedEmotions.join(', ')} (${analysis.suggestedScore}/10)`);
      }
    } catch {
      info(t('write.toneError', 'Could not analyze mood tone right now.'));
    } finally {
      setIsCheckingMood(false);
    }
  };

  useEffect(() => {
    if (!editor) return;
    editor.on('update', updateStats);
    updateStats();
    return () => {
      editor.off('update', updateStats);
    };
  }, [editor, updateStats]);

  // Restore draft on mount if available
  useEffect(() => {
    try {
      const savedDraft = localStorage.getItem(draftKey);
      if (savedDraft) {
        const parsed = JSON.parse(savedDraft);
        if (parsed.content && parsed.content !== entry?.content) {
          setTitle(parsed.title || '');
          setMood(parsed.mood || 'peaceful');
          if (parsed.moodScore != null) setMoodScore(parsed.moodScore);
          if (Array.isArray(parsed.emotions)) setEmotions(parsed.emotions);
          if (parsed.prompt) setPrompt(parsed.prompt);
          setDate(parsed.date || initialDateStr);
          setTags(parsed.tags || []);
          if (parsed.aiExcluded !== undefined) setAiExcluded(Boolean(parsed.aiExcluded));
          if (Array.isArray(parsed.media)) setMedia(parsed.media);
          if (editor && parsed.content) editor.commands.setContent(parsed.content);
          setDraftSavedAt(new Date(parsed.savedAt).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }));
          info(t('write.draftRestored', 'Restored your unsaved draft.'));
        }
      }
    } catch {
      // ignore
    }
  }, [draftKey, editor, entry?.content, info, initialDateStr, t]);

  // Periodic autosave every 5 seconds if changed
  const lastSavedRef = useRef<string>('');
  useEffect(() => {
    const timer = setInterval(() => {
      if (!editor) return;
      const currentContent = editor.getHTML();
      const payload = {
        title,
        content: currentContent,
        mood,
        moodScore,
        emotions,
        prompt,
        date,
        tags,
        media,
        aiExcluded,
        savedAt: new Date().toISOString()
      };
      const stringified = JSON.stringify(payload);
      if (stringified !== lastSavedRef.current && (title.trim() || editor.getText().trim() || media.length > 0)) {
        localStorage.setItem(draftKey, stringified);
        lastSavedRef.current = stringified;
        setDraftSavedAt(new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }));
      }
    }, 5000);
    return () => clearInterval(timer);
  }, [draftKey, editor, title, mood, moodScore, emotions, prompt, date, tags, media, aiExcluded]);

  const handleSave = useCallback(() => {
    if (!editor || !title.trim()) return;
    const content = editor.getHTML();
    const parsedDate = new Date(date);

    onSave({
      userId: entry?.userId || '',
      title: title.trim(),
      content,
      tags,
      mood,
      moodScore,
      emotions,
      prompt,
      media,
      images: media.filter((m) => m.type === 'image').map((m) => m.url),
      aiExcluded,
      entryDate: parsedDate,
      date: parsedDate
    });

    localStorage.removeItem(draftKey);
  }, [editor, title, date, onSave, entry?.userId, tags, mood, moodScore, emotions, prompt, media, aiExcluded, draftKey]);

  // Keyboard shortcuts: Esc exits focus mode; Ctrl/Cmd+S saves
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape' && focusMode) {
        e.preventDefault();
        setFocusMode(false);
        return;
      }
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 's') {
        e.preventDefault();
        handleSave();
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [focusMode, handleSave]);

  const isDirty = Boolean(
    title.trim() !== (entry?.title || '').trim() ||
    (editor && editor.getHTML() !== (entry?.content || '') && editor.getText().trim().length > 0) ||
    media.length !== (entry?.media?.length || 0) ||
    tags.length !== (entry?.tags?.length || 0)
  );

  const handleCancel = () => {
    if (isDirty) {
      setConfirmDiscard(true);
      return;
    }
    localStorage.removeItem(draftKey);
    onCancel();
  };

  const handleConfirmDiscard = () => {
    setConfirmDiscard(false);
    localStorage.removeItem(draftKey);
    onCancel();
  };

  const addTag = () => {
    const clean = newTag.trim().replace(/^#/, '');
    if (clean && !tags.includes(clean)) {
      setTags([...tags, clean]);
      setNewTag('');
    }
  };

  const removeTag = (tagToRemove: string) => {
    setTags(tags.filter((item) => item !== tagToRemove));
  };

  const handleTagKeyPress = (e: React.KeyboardEvent) => {
    if (e.key === 'Enter') {
      e.preventDefault();
      addTag();
    }
  };

  return (
    <div
      className={
        focusMode
          ? 'fixed inset-0 z-50 bg-bg text-text overflow-y-auto px-4 py-6 sm:p-12'
          : 'max-w-[900px] mx-auto bg-surface text-text border border-border rounded-3xl shadow-soft p-5 sm:p-8'
      }
    >
      <div className={focusMode ? 'max-w-3xl mx-auto space-y-6' : 'space-y-6'}>
        {/* Header Row */}
        {!focusMode ? (
          <div className="bg-bg border-b border-border pb-3 flex items-center justify-between gap-2 flex-wrap">
            <div className="flex items-center gap-2 min-w-0">
              <IconButton label={t('common.back', 'Back')} onClick={handleCancel}>
                <ArrowLeft className="w-5 h-5" strokeWidth={1.75} />
              </IconButton>
              <h1 className="text-lg sm:text-xl font-semibold text-text truncate">
                {entry?.id ? t('write.editTitle', 'Edit entry') : t('write.title', 'New entry')}
              </h1>
              <button
                type="button"
                onClick={() => setShowDatePicker((p) => !p)}
                aria-label={t('write.dateLabel', 'Date')}
                className="inline-flex items-center gap-1.5 min-h-[36px] px-3 py-1 rounded-chip bg-surface border border-border text-xs font-medium text-text hover:bg-accent-tint transition-colors shrink-0"
              >
                <Calendar className="w-3.5 h-3.5" strokeWidth={1.75} />
                <span>{formatDateChip(date)}</span>
              </button>
            </div>

            <div className="flex items-center gap-2 shrink-0">
              <Button
                type="button"
                variant="primary"
                size="sm"
                icon={Save}
                onClick={handleSave}
                disabled={!title.trim()}
              >
                {t('write.saveEntry', 'Save')}
              </Button>
            </div>
          </div>
        ) : (
          <div className="flex items-center justify-between pb-3 border-b border-border">
            <Button
              type="button"
              variant="ghost"
              size="sm"
              icon={Minimize2}
              onClick={() => setFocusMode(false)}
            >
              {t('write.exitFocus', 'Exit focus (Esc)')}
            </Button>
            <Button
              type="button"
              variant="primary"
              size="sm"
              icon={Save}
              onClick={handleSave}
              disabled={!title.trim()}
            >
              {t('write.saveEntry', 'Save')}
            </Button>
          </div>
        )}

        {/* Inline Date Picker when chip tapped */}
        {!focusMode && showDatePicker && (
          <div className="flex items-center gap-3 p-3 rounded-card bg-surface border border-border">
            <label htmlFor="write-entry-date" className="text-xs font-semibold text-text">
              {t('write.dateLabel', 'Date')}
            </label>
            <input
              id="write-entry-date"
              type="date"
              value={date}
              onChange={(e) => {
                setDate(e.target.value);
                setShowDatePicker(false);
              }}
              className="min-h-[44px] px-3 py-1.5 text-sm rounded-card border border-border bg-surface text-text"
            />
          </div>
        )}

        {/* Mood Selector Row */}
        {!focusMode && (
          <div className="space-y-2">
            <label className="block text-xs font-semibold text-muted">
              {t('write.howFeeling', 'How are you feeling?')}
            </label>
            <div className="flex flex-wrap gap-2">
              {allMoods.map((m) => {
                const isSelected = mood === m.value;
                return (
                  <button
                    key={m.value}
                    type="button"
                    onClick={() => setMood(m.value)}
                    title={m.description}
                    aria-pressed={isSelected}
                    className={`inline-flex items-center gap-2 min-h-[44px] px-3.5 py-2 rounded-card text-sm font-medium border transition-colors ${
                      isSelected
                        ? 'bg-accent text-on-accent border-ink font-semibold'
                        : 'bg-surface text-text border-border hover:bg-accent-tint'
                    }`}
                  >
                    <m.icon className="w-4 h-4 shrink-0" strokeWidth={1.75} />
                    <span>{m.label}</span>
                    {isSelected && <Check className="w-3.5 h-3.5 shrink-0" strokeWidth={2} />}
                  </button>
                );
              })}
            </div>

            {moodDiscrepancy && (
              <div className="px-3 py-2 bg-accent-tint border border-border rounded-card text-xs flex items-center justify-between gap-2 text-text">
                <div className="flex items-center gap-2 min-w-0">
                  <Info className="w-4 h-4 text-text shrink-0" />
                  <span className="truncate">
                    {t('diary.moodDiscrepancyShort', 'Your words sound heavier than your mood.')}
                  </span>
                </div>
                <div className="flex items-center gap-2 shrink-0">
                  <button
                    type="button"
                    onClick={() => {
                      setMood('sad');
                      setMoodScore(moodDiscrepancy.suggestedScore);
                      setMoodDiscrepancy(null);
                    }}
                    className="px-2.5 py-1 bg-accent text-on-accent rounded-card font-semibold border border-ink"
                  >
                    {t('diary.adjustToReflective', 'Adjust')}
                  </button>
                  <button
                    type="button"
                    onClick={() => setMoodDiscrepancy(null)}
                    className="text-text underline"
                  >
                    {t('diary.keepAsIs', 'Keep')}
                  </button>
                </div>
              </div>
            )}
          </div>
        )}

        {/* Title Input (same surface as page) */}
        <div>
          <input
            type="text"
            value={title}
            onChange={(e) => setTitle(e.target.value)}
            placeholder={t('write.titlePlaceholder', 'Give this moment a title...')}
            aria-label={t('write.titlePlaceholder', 'Title')}
            className="w-full text-xl sm:text-3xl font-semibold bg-transparent border-none outline-none text-text placeholder:text-muted focus:ring-0 py-1"
          />
        </div>

        {/* Formatting Toolbar at Top of Editor */}
        {!focusMode && (
          <div className="flex flex-wrap items-center gap-1 py-1.5 border-y border-border">
            <IconButton
              label={t('write.bold', 'Bold')}
              onClick={() => editor?.chain().focus().toggleBold().run()}
              className={editor?.isActive('bold') ? 'bg-accent-tint text-text' : 'text-muted'}
            >
              <Bold className="w-4 h-4" strokeWidth={1.75} />
            </IconButton>
            <IconButton
              label={t('write.italic', 'Italic')}
              onClick={() => editor?.chain().focus().toggleItalic().run()}
              className={editor?.isActive('italic') ? 'bg-accent-tint text-text' : 'text-muted'}
            >
              <Italic className="w-4 h-4" strokeWidth={1.75} />
            </IconButton>
            <IconButton
              label={t('write.bulletList', 'Bullet list')}
              onClick={() => editor?.chain().focus().toggleBulletList().run()}
              className={editor?.isActive('bulletList') ? 'bg-accent-tint text-text' : 'text-muted'}
            >
              <List className="w-4 h-4" strokeWidth={1.75} />
            </IconButton>
            <IconButton
              label={t('write.quote', 'Quote')}
              onClick={() => editor?.chain().focus().toggleBlockquote().run()}
              className={editor?.isActive('blockquote') ? 'bg-accent-tint text-text' : 'text-muted'}
            >
              <Quote className="w-4 h-4" strokeWidth={1.75} />
            </IconButton>

            <div className="w-px h-5 bg-border mx-1" aria-hidden="true" />

            <VoiceInput
              onInsertText={(text) => {
                if (editor) editor.chain().focus().insertContent(text).run();
              }}
            />

            <IconButton
              label={t('write.addMedia', 'Add photo')}
              onClick={() => setActiveDrawer(activeDrawer === 'media' ? 'none' : 'media')}
              className={activeDrawer === 'media' || media.length > 0 ? 'bg-accent-tint text-text' : 'text-muted'}
            >
              <ImageIcon className="w-4 h-4" strokeWidth={1.75} />
            </IconButton>

            <PromptPicker
              onSelectPrompt={(pickedPrompt) => {
                setPrompt(pickedPrompt);
                if (editor) {
                  editor.chain().focus().insertContent(`<blockquote><p><strong>${pickedPrompt}</strong></p></blockquote><p></p>`).run();
                }
              }}
            />

            <IconButton
              label={t('diary.checkMood', 'AI helper')}
              onClick={() => setShowMoreSheet(true)}
              className="text-muted"
            >
              <Sparkles className="w-4 h-4" strokeWidth={1.75} />
            </IconButton>

            <IconButton
              label={t('write.focusMode', 'Focus mode')}
              onClick={() => setFocusMode(true)}
              className="text-muted ml-auto"
            >
              <Maximize2 className="w-4 h-4" strokeWidth={1.75} />
            </IconButton>
          </div>
        )}

        {/* Writing Area (same surface as page, Lora 18px/1.7) */}
        <div className="min-h-[340px]">
          <EditorContent editor={editor} />
        </div>

        {/* Media Drawer */}
        {!focusMode && activeDrawer === 'media' && (
          <div className="p-4 rounded-card border border-border bg-surface">
            <MediaUploader media={media} onChange={setMedia} maxItems={10} />
          </div>
        )}

        {/* Tags Drawer */}
        {!focusMode && activeDrawer === 'tags' && (
          <div className="p-4 rounded-card border border-border bg-surface">
            <div className="flex flex-wrap items-center gap-2">
              <Tag className="h-4 w-4 text-muted shrink-0" />
              {tags.map((tag) => (
                <Badge key={tag} size="sm" variant="calm" className="flex items-center gap-1">
                  <span>#{tag}</span>
                  <button
                    type="button"
                    onClick={() => removeTag(tag)}
                    aria-label={`Remove tag ${tag}`}
                    className="hover:text-danger transition-colors"
                  >
                    <X className="h-3 w-3" />
                  </button>
                </Badge>
              ))}
              <div className="flex items-center gap-1.5">
                <input
                  type="text"
                  value={newTag}
                  onChange={(e) => setNewTag(e.target.value)}
                  onKeyDown={handleTagKeyPress}
                  placeholder={t('write.tagsPlaceholder', 'Add a tag...')}
                  className="min-h-[36px] px-2.5 py-1 text-xs rounded-card border border-border bg-surface text-text outline-none w-32"
                />
                <Button type="button" variant="secondary" size="sm" onClick={addTag}>
                  {t('write.addTag', 'Add')}
                </Button>
              </div>
            </div>
          </div>
        )}

        {/* Footer Meta: Autosave status, Word count, Tags & Privacy */}
        {!focusMode && (
          <div className="pt-3 border-t border-border flex flex-wrap items-center justify-between gap-3 text-xs text-muted">
            <div className="flex items-center gap-4 flex-wrap">
              {draftSavedAt && (
                <span className="inline-flex items-center gap-1 text-text">
                  <FileCheck2 className="h-3.5 w-3.5" />
                  <span>{t('write.draftSaved', { time: draftSavedAt })}</span>
                </span>
              )}
              <span>{t('write.wordCount', { count: wordCount, defaultValue: `${wordCount} words` })}</span>
              <span className="inline-flex items-center gap-1">
                <Clock className="h-3 w-3" />
                <span>{t('write.readingTime', { count: Math.max(1, Math.ceil(wordCount / 200)), defaultValue: `${Math.max(1, Math.ceil(wordCount / 200))} min read` })}</span>
              </span>
            </div>

            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={() => setActiveDrawer(activeDrawer === 'tags' ? 'none' : 'tags')}
                className="inline-flex items-center gap-1 min-h-[36px] px-2.5 py-1 rounded-card border border-border bg-surface text-text hover:bg-accent-tint"
              >
                <Tag className="w-3.5 h-3.5" />
                <span>{tags.length > 0 ? `${t('write.tags', 'Tags')} (${tags.length})` : t('write.tags', 'Tags')}</span>
              </button>
              <button
                type="button"
                onClick={() => setAiExcluded((prev) => !prev)}
                className={`inline-flex items-center gap-1 min-h-[36px] px-2.5 py-1 rounded-card border ${
                  aiExcluded ? 'bg-accent text-on-accent border-ink' : 'bg-surface text-text border-border hover:bg-accent-tint'
                }`}
              >
                {aiExcluded ? <EyeOff className="w-3.5 h-3.5" /> : <Eye className="w-3.5 h-3.5" />}
                <span>{aiExcluded ? t('write.hiddenFromAI', 'Hidden from AI') : t('write.hideFromAI', 'Hide from AI')}</span>
              </button>
              <button
                type="button"
                onClick={() => setShowMoreSheet(true)}
                className="inline-flex items-center gap-1 min-h-[36px] px-2.5 py-1 rounded-card border border-border bg-surface text-text hover:bg-accent-tint"
              >
                <MoreHorizontal className="w-3.5 h-3.5" />
                <span>{t('common.more', 'More')}</span>
              </button>
            </div>
          </div>
        )}
      </div>

      {/* More Sheet: Mood Score, EmotionWheel, AI helpers */}
      <BottomSheet
        open={showMoreSheet}
        onClose={() => setShowMoreSheet(false)}
        title={t('common.more', 'More')}
      >
        <div className="space-y-5">
          <div>
            <div className="flex items-center justify-between text-xs mb-1">
              <span className="font-medium text-text">{t('diary.moodScoreLabel')}</span>
              <span className="font-semibold text-text">{moodScore}/10</span>
            </div>
            <input
              type="range"
              min="1"
              max="10"
              value={moodScore}
              onChange={(e) => setMoodScore(parseInt(e.target.value, 10))}
              className="w-full accent-text cursor-pointer"
            />
          </div>

          <div>
            <div className="flex items-center gap-1.5 text-xs font-medium text-text mb-2">
              <Sliders className="w-3.5 h-3.5" />
              <span>{t('diary.feelingsWheel', 'Feelings wheel')}</span>
            </div>
            <EmotionWheel
              selectedEmotions={emotions}
              onChange={setEmotions}
              maxSelection={5}
            />
          </div>

          {settings.allowAIFeatures && !aiExcluded && (
            <div className="pt-3 border-t border-border space-y-3">
              <div className="flex flex-wrap gap-2">
                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  onClick={() => {
                    handleCheckMood();
                    setShowMoreSheet(false);
                  }}
                  disabled={isCheckingMood}
                  icon={Sparkles}
                >
                  {isCheckingMood ? t('diary.checkingTone') : t('diary.checkMood')}
                </Button>
                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  onClick={handleGetStarters}
                  disabled={isLoadingStarters}
                  icon={Sparkles}
                >
                  {isLoadingStarters ? t('common.loading', 'Loading...') : t('diary.getStarted', 'Get started')}
                </Button>
              </div>

              {showStartersMenu && starters.length > 0 && (
                <div className="space-y-1.5">
                  {starters.map((s, idx) => (
                    <button
                      key={idx}
                      type="button"
                      onClick={() => {
                        handleInsertStarter(s);
                        setShowMoreSheet(false);
                      }}
                      className="w-full text-left p-2.5 rounded-card text-xs bg-accent-tint text-text hover:bg-accent hover:text-on-accent transition-colors"
                    >
                      "{s}"
                    </button>
                  ))}
                </div>
              )}
            </div>
          )}
        </div>
      </BottomSheet>

      <ConfirmDialog
        isOpen={confirmDiscard}
        onClose={() => setConfirmDiscard(false)}
        onConfirm={handleConfirmDiscard}
        title={t('write.discardTitle', 'Discard changes?')}
        message={t('write.discardMessage', 'You have unsaved changes. Discard them and go back?')}
        confirmText={t('write.discardConfirm', 'Discard')}
        cancelText={t('common.cancel', 'Cancel')}
        variant="danger"
      />
    </div>
  );
};
