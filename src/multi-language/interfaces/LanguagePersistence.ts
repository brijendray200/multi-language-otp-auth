import { SupportedLanguage } from '../types';

/**
 * Language preference persistence layer
 */
export interface LanguagePersistence {
  /**
   * Save language preference for user or guest
   */
  saveLanguagePreference(userId: string | null, language: SupportedLanguage): Promise<void>;

  /**
   * Get language preference for user or guest
   */
  getLanguagePreference(userId: string | null): Promise<SupportedLanguage | null>;

  /**
   * Clear language preference
   */
  clearLanguagePreference(userId: string | null): Promise<void>;
}

/**
 * Session storage interface
 */
export interface SessionStorage {
  /**
   * Set a value in session storage
   */
  set(key: string, value: string, expiresInDays?: number): void;

  /**
   * Get a value from session storage
   */
  get(key: string): string | null;

  /**
   * Remove a value from session storage
   */
  remove(key: string): void;
}

/**
 * User profile storage interface
 */
export interface UserProfileStorage {
  /**
   * Update user's language preference in profile
   */
  updateUserLanguage(userId: string, language: SupportedLanguage): Promise<void>;

  /**
   * Get user's language preference from profile
   */
  getUserLanguage(userId: string): Promise<SupportedLanguage | null>;
}
