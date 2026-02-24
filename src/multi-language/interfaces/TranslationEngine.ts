import { SupportedLanguage, PageContent, TranslatedContent } from '../types';

/**
 * Translation engine for content localization
 */
export interface TranslationEngine {
  /**
   * Translate entire page content
   */
  translatePage(pageContent: PageContent, targetLanguage: SupportedLanguage): Promise<TranslatedContent>;

  /**
   * Translate a single text string
   */
  translateText(text: string, targetLanguage: SupportedLanguage): Promise<string>;

  /**
   * Get translation for a specific key
   */
  getTranslation(key: string, targetLanguage: SupportedLanguage): string;

  /**
   * Check if translation exists for a key
   */
  hasTranslation(key: string, targetLanguage: SupportedLanguage): boolean;
}
