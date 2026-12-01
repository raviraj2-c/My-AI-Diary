import { Smile, Meh, Frown, Heart, Droplet, Flame, Sparkles, type LucideIcon } from 'lucide-react';
import { DiaryEntry } from '../types';

export type MoodType = DiaryEntry['mood'];

export interface MoodConfig {
  value: MoodType;
  label: string;
  icon: LucideIcon;
  colorHex: string;
  stripeClass: string;
  badgeClass: string;
  dotClass: string;
  textClass: string;
  bgLightClass: string;
  bgDarkClass: string;
  borderClass: string;
  description: string;
}

export const MOODS: Record<MoodType, MoodConfig> = {
  excited: {
    value: 'excited',
    label: 'Excited',
    icon: Sparkles,
    colorHex: '#87CEEB',
    stripeClass: 'bg-accent',
    badgeClass: 'bg-accent text-on-accent border border-text',
    dotClass: 'bg-accent',
    textClass: 'text-text',
    bgLightClass: 'bg-accent-tint',
    bgDarkClass: '',
    borderClass: 'border-border',
    description: 'Energetic, inspired, and motivated'
  },
  happy: {
    value: 'happy',
    label: 'Happy',
    icon: Smile,
    colorHex: '#87CEEB',
    stripeClass: 'bg-accent',
    badgeClass: 'bg-accent-tint text-text border border-border',
    dotClass: 'bg-accent',
    textClass: 'text-text',
    bgLightClass: 'bg-accent-tint',
    bgDarkClass: '',
    borderClass: 'border-border',
    description: 'Bright, joyful, and optimistic'
  },
  peaceful: {
    value: 'peaceful',
    label: 'Peaceful',
    icon: Heart,
    colorHex: '#87CEEB',
    stripeClass: 'bg-accent',
    badgeClass: 'bg-accent-tint text-text border border-border',
    dotClass: 'bg-accent',
    textClass: 'text-text',
    bgLightClass: 'bg-accent-tint',
    bgDarkClass: '',
    borderClass: 'border-border',
    description: 'Calm, grounded, and content'
  },
  neutral: {
    value: 'neutral',
    label: 'Neutral',
    icon: Meh,
    colorHex: '#0A0A0A',
    stripeClass: 'bg-border',
    badgeClass: 'bg-surface text-text border border-border',
    dotClass: 'bg-muted',
    textClass: 'text-muted',
    bgLightClass: 'bg-surface',
    bgDarkClass: '',
    borderClass: 'border-border',
    description: 'Quiet, observing, and balanced'
  },
  anxious: {
    value: 'anxious',
    label: 'Anxious',
    icon: Droplet,
    colorHex: '#0A0A0A',
    stripeClass: 'bg-text',
    badgeClass: 'bg-surface text-text border border-border',
    dotClass: 'bg-text',
    textClass: 'text-text',
    bgLightClass: 'bg-surface',
    bgDarkClass: '',
    borderClass: 'border-border',
    description: 'Tender, uneasy, or needing gentleness'
  },
  sad: {
    value: 'sad',
    label: 'Sad',
    icon: Frown,
    colorHex: '#0A0A0A',
    stripeClass: 'bg-text',
    badgeClass: 'bg-surface text-text border border-border',
    dotClass: 'bg-text',
    textClass: 'text-text',
    bgLightClass: 'bg-surface',
    bgDarkClass: '',
    borderClass: 'border-border',
    description: 'Heavy-hearted, tender, or reflective'
  },
  angry: {
    value: 'angry',
    label: 'Frustrated',
    icon: Flame,
    colorHex: '#0A0A0A',
    stripeClass: 'bg-text',
    badgeClass: 'bg-surface text-text border border-border',
    dotClass: 'bg-text',
    textClass: 'text-text',
    bgLightClass: 'bg-surface',
    bgDarkClass: '',
    borderClass: 'border-border',
    description: 'Tense, overwhelmed, or needing space'
  }
};

export const MOOD_LIST: MoodConfig[] = Object.values(MOODS);

export function getAllMoods(): MoodConfig[] {
  return MOOD_LIST;
}

export function getMoodConfig(mood?: string): MoodConfig {
  if (mood && mood in MOODS) {
    return MOODS[mood as MoodType];
  }
  return MOODS.neutral;
}

export const getMoodMeta = getMoodConfig;
