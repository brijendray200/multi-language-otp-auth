import { LanguagePersistence, UserProfileStorage } from '../interfaces/LanguagePersistence';
import { SupportedLanguage } from '../types';
import { SessionStorageImpl } from './SessionStorageImpl';
import { STORAGE_KEYS } from '../constants';

/**
 * Language persistence implementation with session and profile storage
 */
export class LanguagePersistenceImpl implements LanguagePersistence {
  private sessionStorage: SessionStorageImpl;
  private userProfileStorage?: UserProfileStorage;

  constructor(userProfileStorage?: UserProfileStorage) {
    this.sessionStorage = new SessionStorageImpl();
    this.userProfileStorage = userProfileStorage;
  }

  /**
   * Save language preference for user or guest
   */
  async saveLanguagePreference(userId: string | null, language: SupportedLanguage): Promise<void> {
    if (userId && this.userProfileStorage) {
      // Save to user profile for authenticated users
      await this.userProfileStorage.updateUserLanguage(userId, language);
    } else {
      // Save to session storage for guest users
      const key = this.getStorageKey(userId);
      this.sessionStorage.set(key, language, STORAGE_KEYS.GUEST_LANGUAGE_EXPIRY_DAYS);
    }
  }

  /**
   * Get language preference for user or guest
   */
  async getLanguagePreference(userId: string | null): Promise<SupportedLanguage | null> {
    if (userId && this.userProfileStorage) {
      // Get from user profile for authenticated users
      return await this.userProfileStorage.getUserLanguage(userId);
    } else {
      // Get from session storage for guest users
      const key = this.getStorageKey(userId);
      const language = this.sessionStorage.get(key);
      return language as SupportedLanguage | null;
    }
  }

  /**
   * Clear language preference
   */
  async clearLanguagePreference(userId: string | null): Promise<void> {
    const key = this.getStorageKey(userId);
    this.sessionStorage.remove(key);
  }

  /**
   * Get storage key for user or guest
   */
  private getStorageKey(userId: string | null): string {
    return userId 
      ? `${STORAGE_KEYS.LANGUAGE_PREFERENCE}_${userId}`
      : STORAGE_KEYS.LANGUAGE_PREFERENCE;
  }
}
