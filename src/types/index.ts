// Message and Chat Types
export interface Message {
  id: string;
  author: string;
  originalText: string;
  translatedText?: string; // Deprecated - use translations map
  sourceLang: string;
  targetLang: string;
  timestamp: Date;
  translationMeta?: {
    provider: string;
    quality?: number;
    translatedAt: Date;
  };
  // Store translations for ALL languages
  translations?: Record<string, {
    text: string;
    provider: string;
    quality?: number;
  }>;
  // NEW: Advanced features
  reactions?: MessageReaction[];
  isEdited?: boolean;
  editedAt?: Date;
  replyTo?: string; // ID of message being replied to
}

export interface MessageReaction {
  emoji: string;
  users: string[];
  count: number;
}

export interface TypingIndicator {
  username: string;
  timestamp: number;
}

export interface UserPresence {
  username: string;
  status: 'online' | 'offline' | 'away';
  lastSeen: Date;
  currentLanguage: string;
}

export interface ChatRoom {
  id: string;
  name: string;
  createdBy: string;
  createdAt: Date;
  participants: string[];
  messages: Message[];
}

export interface User {
  username: string;
  preferredLanguage: string;
  joinedAt: Date;
}

// Translation API Types
export interface TranslationRequest {
  text: string;
  sourceLang: string;
  targetLang: string;
}

export interface TranslationResponse {
  original: string;
  translated: string;
  sourceLang: string;
  targetLang: string;
  provider: string;
  quality?: number;
  metadata?: Record<string, unknown>;
}

export interface QualityAnalysisRequest {
  original: string;
  lingoTranslation: string;
  altTranslation?: string;
}

export interface QualityScore {
  metric: string;
  score: number; // 0-100
  level: 'excellent' | 'good' | 'fair' | 'poor';
}

export interface QualityAnalysisResponse {
  overallScore: number; // 0-100
  scores: QualityScore[];
  issues: {
    segment: string;
    type: string; // 'named-entity', 'formatting', 'tense', 'meaning'
    severity: 'critical' | 'warning' | 'info';
    suggestion?: string;
  }[];
  sentenceScores: {
    sentence: string;
    score: number;
  }[];
}

export interface Document {
  id: string;
  title: string;
  content: string;
  sourceLang: string;
  createdAt: Date;
  updatedAt: Date;
}

// Translation Memory & Cache
export interface TranslationCacheEntry {
  sourceText: string;
  targetText: string;
  sourceLang: string;
  targetLang: string;
  timestamp: Date;
  usageCount: number;
}

export interface GlossaryTerm {
  term: string;
  translation: Record<string, string>; // lang code -> translation
  context?: string;
  category?: 'technical' | 'medical' | 'legal' | 'general';
}

// Export & History
export interface ExportOptions {
  format: 'html' | 'json' | 'txt' | 'csv';
  includeOriginal: boolean;
  includeTranslations: boolean;
  languages?: string[];
}
