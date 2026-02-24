/**
 * Core types and interfaces for multi-language support feature
 */

/**
 * Supported languages for the application
 */
export type SupportedLanguage = 'es' | 'hi' | 'pt' | 'zh' | 'fr' | 'en';

/**
 * Language display information including native and English names
 */
export interface LanguageDisplay {
  code: SupportedLanguage;
  nativeName: string;
  englishName: string;
}

/**
 * OTP record stored in the system
 */
export interface OTPRecord {
  identifier: string;        // Email or mobile number
  otp: string;              // Hashed OTP value
  createdAt: Date;
  expiresAt: Date;
  failedAttempts: number;
  isInvalidated: boolean;
}

/**
 * Language preference for a user
 */
export interface LanguagePreference {
  userId: string | null;     // Null for guest users
  language: SupportedLanguage;
  lastUpdated: Date;
  verificationMethod: 'email' | 'mobile';
}

/**
 * Rate limit tracking record
 */
export interface RateLimitRecord {
  identifier: string;
  requestCount: number;
  windowStart: Date;
  windowEnd: Date;
}

/**
 * Translation cache entry
 */
export interface TranslationCacheEntry {
  key: string;
  language: SupportedLanguage;
  translation: string;
  cachedAt: Date;
}

/**
 * Result of OTP request operation
 */
export interface OTPRequestResult {
  success: boolean;
  expiresAt: Date;
  error?: string;
}

/**
 * Result of OTP verification operation
 */
export interface VerificationResult {
  success: boolean;
  attemptsRemaining: number;
  error?: string;
}

/**
 * OTP validation result
 */
export interface OTPValidation {
  valid: boolean;
  expired: boolean;
  attemptsExceeded: boolean;
}

/**
 * Page content structure for translation
 */
export interface PageContent {
  staticContent: Record<string, string>;
  dynamicContent: Record<string, string>;
}

/**
 * Translated content with fallback tracking
 */
export interface TranslatedContent {
  staticContent: Record<string, string>;
  dynamicContent: Record<string, string>;
  fallbackKeys: string[];
}

/**
 * Authentication strategy interface
 */
export interface AuthenticationStrategy {
  requestOTP(identifier: string): Promise<OTPRequestResult>;
  verifyOTP(identifier: string, otp: string): Promise<VerificationResult>;
}

/**
 * Language selector component props
 */
export interface LanguageSelectorProps {
  currentLanguage: SupportedLanguage;
  onLanguageSelect: (language: SupportedLanguage) => void;
  availableLanguages: SupportedLanguage[];
}
