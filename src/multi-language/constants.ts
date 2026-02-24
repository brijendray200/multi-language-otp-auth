/**
 * Constants for multi-language support feature
 */

import { SupportedLanguage, LanguageDisplay } from './types';

/**
 * All supported languages in the system
 */
export const SUPPORTED_LANGUAGES: SupportedLanguage[] = ['es', 'hi', 'pt', 'zh', 'fr', 'en'];

/**
 * Language display information with native and English names
 */
export const LANGUAGE_DISPLAYS: Record<SupportedLanguage, LanguageDisplay> = {
  es: {
    code: 'es',
    nativeName: 'Español',
    englishName: 'Spanish'
  },
  hi: {
    code: 'hi',
    nativeName: 'हिन्दी',
    englishName: 'Hindi'
  },
  pt: {
    code: 'pt',
    nativeName: 'Português',
    englishName: 'Portuguese'
  },
  zh: {
    code: 'zh',
    nativeName: '中文',
    englishName: 'Chinese'
  },
  fr: {
    code: 'fr',
    nativeName: 'Français',
    englishName: 'French'
  },
  en: {
    code: 'en',
    nativeName: 'English',
    englishName: 'English'
  }
};

/**
 * OTP configuration constants
 */
export const OTP_CONFIG = {
  LENGTH: 6,
  EXPIRATION_MINUTES: 10,
  MAX_FAILED_ATTEMPTS: 3,
  RATE_LIMIT_REQUESTS: 5,
  RATE_LIMIT_WINDOW_HOURS: 1,
  LOCKOUT_DURATION_HOURS: 1
} as const;

/**
 * Language preference storage keys
 */
export const STORAGE_KEYS = {
  LANGUAGE_PREFERENCE: 'language_preference',
  GUEST_LANGUAGE_EXPIRY_DAYS: 30
} as const;

/**
 * Authentication method based on language
 */
export const LANGUAGE_AUTH_METHOD: Record<SupportedLanguage, 'email' | 'mobile'> = {
  fr: 'email',
  es: 'mobile',
  hi: 'mobile',
  pt: 'mobile',
  zh: 'mobile',
  en: 'mobile'
};
