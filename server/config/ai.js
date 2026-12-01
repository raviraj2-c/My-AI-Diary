/**
 * Single source of truth for Gemini AI configuration.
 */

const GEMINI_API_BASE = 'https://generativelanguage.googleapis.com/v1beta/models';
const DEFAULT_MODEL = 'gemini-2.5-flash';
let warnedAiModelDeprecation = false;

function getModel() {
  if (process.env.GEMINI_MODEL && process.env.GEMINI_MODEL.trim()) {
    return process.env.GEMINI_MODEL.trim();
  }
  if (process.env.AI_MODEL && process.env.AI_MODEL.trim()) {
    if (!warnedAiModelDeprecation && process.env.NODE_ENV !== 'test') {
      warnedAiModelDeprecation = true;
      console.warn('⚠️ AI_MODEL is deprecated. Rename it to GEMINI_MODEL in your environment.');
    }
    return process.env.AI_MODEL.trim();
  }
  return DEFAULT_MODEL;
}

const MODEL = getModel();

function getApiKey() {
  const apiKey = process.env.GEMINI_API_KEY;
  if (!apiKey || apiKey === 'your_gemini_api_key') {
    return null;
  }
  return apiKey.trim();
}

function isAIConfigured() {
  return Boolean(getModel() && getApiKey());
}

function getGeminiTier() {
  return (process.env.GEMINI_TIER || 'free').trim().toLowerCase() === 'paid' ? 'paid' : 'free';
}

function isFreeTierDiaryAIBlocked() {
  return (
    process.env.NODE_ENV === 'production' &&
    getGeminiTier() === 'free' &&
    process.env.ALLOW_FREE_TIER_DIARY_AI !== 'true'
  );
}

function isDemoFreeTierAI() {
  return getGeminiTier() === 'free' && process.env.ALLOW_FREE_TIER_DIARY_AI === 'true';
}

module.exports = {
  MODEL,
  GEMINI_API_BASE,
  getModel,
  getApiKey,
  isAIConfigured,
  getGeminiTier,
  isFreeTierDiaryAIBlocked,
  isDemoFreeTierAI
};
