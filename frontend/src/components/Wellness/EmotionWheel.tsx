import React, { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { EMOTION_WHEEL, CoreEmotion } from '../../data/emotions';
import { X, Check, Sun, Heart, CloudRain, AlertCircle, Flame, Sparkles } from 'lucide-react';
import { Badge } from '../common/Badge';

const CORE_META: Record<string, { Icon: React.ComponentType<{ className?: string }>; activeCls: string; iconCls: string }> = {
  joy: { Icon: Sun, activeCls: 'bg-peach-tint border-peach text-text', iconCls: 'text-peach' },
  love: { Icon: Heart, activeCls: 'bg-sage-tint border-sage text-text', iconCls: 'text-sage' },
  sadness: { Icon: CloudRain, activeCls: 'bg-accent-tint border-primary-500 text-text', iconCls: 'text-primary-600 dark:text-primary-300' },
  fear: { Icon: AlertCircle, activeCls: 'bg-lavender-tint border-lavender text-text', iconCls: 'text-lavender' },
  anger: { Icon: Flame, activeCls: 'bg-danger/10 border-danger text-text', iconCls: 'text-danger' },
  surprise: { Icon: Sparkles, activeCls: 'bg-peach-tint border-peach text-text', iconCls: 'text-peach' },
};

interface EmotionWheelProps {
 selectedEmotions: string[];
 onChange: (emotions: string[]) => void;
 maxSelection?: number;
}

export const EmotionWheel: React.FC<EmotionWheelProps> = ({
 selectedEmotions = [],
 onChange,
 maxSelection = 5
}) => {
 const { t } = useTranslation();
 const [activeCore, setActiveCore] = useState<CoreEmotion | null>(EMOTION_WHEEL[0]);

 const toggleEmotion = (emotionName: string) => {
 if (selectedEmotions.includes(emotionName)) {
 onChange(selectedEmotions.filter((e) => e !== emotionName));
 } else {
 if (selectedEmotions.length < maxSelection) {
 onChange([...selectedEmotions, emotionName]);
 }
 }
 };

 const removeEmotion = (name: string) => {
 onChange(selectedEmotions.filter((e) => e !== name));
 };

 return (
 <div className="space-y-4">
 {/* Selected emotions pill strip */}
 {selectedEmotions.length > 0 && (
 <div className="flex flex-wrap items-center gap-1.5 p-2.5 rounded-xl bg-accent-tint border border-border ">
 <span className="text-xs font-semibold text-muted mr-1">{t('emotionWheel.selected')}</span>
 {selectedEmotions.map((em) => (
 <Badge key={em} variant="primary" size="sm" className="flex items-center gap-1">
 <span>{em}</span>
 <button
 type="button"
 onClick={() => removeEmotion(em)}
 aria-label={t('emotionWheel.removeEmotion', { name: em })}
 className="hover:opacity-75 transition-opacity"
 >
 <X className="w-3 h-3" />
 </button>
 </Badge>
 ))}
 {selectedEmotions.length >= maxSelection && (
 <span className="text-[10px] text-muted ml-auto">{t('emotionWheel.maxReached', { max: maxSelection })}</span>
 )}
 </div>
 )}

 {/* Step 1: Core Emotions */}
 <div>
 <label className="block text-xs font-semibold uppercase tracking-wider text-text mb-2">
 {t('emotionWheel.chooseCore')}
 </label>
 <div className="grid grid-cols-3 sm:grid-cols-6 gap-2.5">
 {EMOTION_WHEEL.map((core) => {
 const isCurrent = activeCore?.id === core.id;
 const meta = CORE_META[core.id] || CORE_META.joy;
 const CoreIcon = meta.Icon;
 return (
 <button
 key={core.id}
 type="button"
 onClick={() => {
 setActiveCore(core);
 }}
 className={`min-h-[80px] p-3 rounded-2xl border text-center transition-all flex flex-col items-center justify-center gap-1.5 ${
 isCurrent
 ? `${meta.activeCls} shadow-soft font-semibold scale-[1.02]`
 : 'bg-surface border-border hover:border-primary-400/50 hover:bg-surface-subtle text-text'
 }`}
 >
 <CoreIcon className={`w-5 h-5 shrink-0 ${meta.iconCls}`} />
 <span className="text-xs leading-tight">{core.name}</span>
 </button>
 );
 })}
 </div>
 </div>

 {/* Step 2: Nuanced Emotion Branches */}
 {activeCore && (
 <div className="p-4 rounded-2xl bg-accent-tint border border-border space-y-3 animate-fade-in">
 <div className="flex items-center justify-between text-xs">
 <span className="font-semibold text-text flex items-center gap-1.5">
 <span>{t('emotionWheel.exploreNuances', { name: activeCore.name })}</span>
 </span>
 <span className="text-muted">{t('emotionWheel.clickToSelect')}</span>
 </div>

 <div className="space-y-2.5">
 {activeCore.subEmotions.map((subGroup) => (
 <div key={subGroup.name} className="space-y-1.5">
 <div className="flex items-center gap-2">
 <button
 type="button"
 onClick={() => toggleEmotion(subGroup.name)}
 className={`text-xs font-semibold px-2.5 py-1 rounded-lg border transition-all flex items-center gap-1 ${
 selectedEmotions.includes(subGroup.name)
 ? 'bg-accent text-on-accent border-border shadow-xs'
 : 'bg-surface border-border text-text hover:bg-accent-tint'
 }`}
 >
 {selectedEmotions.includes(subGroup.name) && <Check className="w-3 h-3" />}
 <span>{subGroup.name}</span>
 </button>
 <span className="text-text text-xs">→</span>
 <div className="flex flex-wrap gap-1.5">
 {subGroup.subEmotions.map((sub) => {
 const isSelected = selectedEmotions.includes(sub);
 return (
 <button
 key={sub}
 type="button"
 onClick={() => toggleEmotion(sub)}
 className={`text-xs px-2.5 py-1 rounded-lg border transition-all ${
 isSelected
 ? 'bg-accent text-on-accent border-border font-medium'
 : 'bg-surface border-border text-muted hover:border-text'
 }`}
 >
 {sub}
 </button>
 );
 })}
 </div>
 </div>
 </div>
 ))}
 </div>
 </div>
 )}
 </div>
 );
};
