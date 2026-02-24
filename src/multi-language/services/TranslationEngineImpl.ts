import { TranslationEngine } from '../interfaces/TranslationEngine';
import { SupportedLanguage, PageContent, TranslatedContent } from '../types';

/**
 * Translation engine implementation with fallback support
 */
export class TranslationEngineImpl implements TranslationEngine {
  private translations: Map<string, Map<SupportedLanguage, string>>;

  constructor() {
    this.translations = new Map();
    this.initializeTranslations();
  }

  /**
   * Initialize common translations for all languages
   */
  private initializeTranslations(): void {
    // Common UI elements
    this.addTranslation('welcome', {
      en: 'Welcome',
      es: 'Bienvenido',
      hi: 'स्वागत है',
      pt: 'Bem-vindo',
      zh: '欢迎',
      fr: 'Bienvenue'
    });

    this.addTranslation('select_language', {
      en: 'Select Language',
      es: 'Seleccionar idioma',
      hi: 'भाषा चुनें',
      pt: 'Selecionar idioma',
      zh: '选择语言',
      fr: 'Sélectionner la langue'
    });

    this.addTranslation('verify_email', {
      en: 'Verify Email',
      es: 'Verificar correo electrónico',
      hi: 'ईमेल सत्यापित करें',
      pt: 'Verificar e-mail',
      zh: '验证电子邮件',
      fr: 'Vérifier l\'e-mail'
    });

    this.addTranslation('verify_mobile', {
      en: 'Verify Mobile',
      es: 'Verificar móvil',
      hi: 'मोबाइल सत्यापित करें',
      pt: 'Verificar celular',
      zh: '验证手机',
      fr: 'Vérifier le mobile'
    });

    this.addTranslation('enter_otp', {
      en: 'Enter OTP',
      es: 'Ingrese OTP',
      hi: 'OTP दर्ज करें',
      pt: 'Digite o OTP',
      zh: '输入OTP',
      fr: 'Entrez l\'OTP'
    });

    this.addTranslation('submit', {
      en: 'Submit',
      es: 'Enviar',
      hi: 'जमा करें',
      pt: 'Enviar',
      zh: '提交',
      fr: 'Soumettre'
    });

    this.addTranslation('cancel', {
      en: 'Cancel',
      es: 'Cancelar',
      hi: 'रद्द करें',
      pt: 'Cancelar',
      zh: '取消',
      fr: 'Annuler'
    });

    this.addTranslation('otp_sent', {
      en: 'OTP has been sent',
      es: 'Se ha enviado OTP',
      hi: 'OTP भेज दिया गया है',
      pt: 'OTP foi enviado',
      zh: 'OTP已发送',
      fr: 'L\'OTP a été envoyé'
    });

    this.addTranslation('invalid_otp', {
      en: 'Invalid OTP',
      es: 'OTP inválido',
      hi: 'अमान्य OTP',
      pt: 'OTP inválido',
      zh: '无效的OTP',
      fr: 'OTP invalide'
    });

    this.addTranslation('language_switched', {
      en: 'Language switched successfully',
      es: 'Idioma cambiado exitosamente',
      hi: 'भाषा सफलतापूर्वक बदल गई',
      pt: 'Idioma alterado com sucesso',
      zh: '语言切换成功',
      fr: 'Langue changée avec succès'
    });
  }

  /**
   * Add translation for a key across all languages
   */
  private addTranslation(key: string, translations: Record<SupportedLanguage, string>): void {
    const langMap = new Map<SupportedLanguage, string>();
    Object.entries(translations).forEach(([lang, text]) => {
      langMap.set(lang as SupportedLanguage, text);
    });
    this.translations.set(key, langMap);
  }

  /**
   * Translate entire page content
   */
  async translatePage(pageContent: PageContent, targetLanguage: SupportedLanguage): Promise<TranslatedContent> {
    const translatedStatic: Record<string, string> = {};
    const translatedDynamic: Record<string, string> = {};
    const fallbackKeys: string[] = [];

    // Translate static content
    for (const [key, value] of Object.entries(pageContent.staticContent)) {
      const translation = this.getTranslation(key, targetLanguage);
      if (translation === value) {
        fallbackKeys.push(key);
      }
      translatedStatic[key] = translation;
    }

    // Translate dynamic content
    for (const [key, value] of Object.entries(pageContent.dynamicContent)) {
      try {
        const translation = await this.translateText(value, targetLanguage);
        translatedDynamic[key] = translation;
      } catch (error) {
        translatedDynamic[key] = value;
        fallbackKeys.push(key);
      }
    }

    return {
      staticContent: translatedStatic,
      dynamicContent: translatedDynamic,
      fallbackKeys
    };
  }

  /**
   * Translate a single text string
   */
  async translateText(text: string, targetLanguage: SupportedLanguage): Promise<string> {
    // In a real implementation, this would call a translation API
    // For now, return the original text as fallback
    return text;
  }

  /**
   * Get translation for a specific key
   */
  getTranslation(key: string, targetLanguage: SupportedLanguage): string {
    const langMap = this.translations.get(key);
    if (!langMap) {
      return key; // Fallback to key if no translation exists
    }

    const translation = langMap.get(targetLanguage);
    return translation || key; // Fallback to key if language not found
  }

  /**
   * Check if translation exists for a key
   */
  hasTranslation(key: string, targetLanguage: SupportedLanguage): boolean {
    const langMap = this.translations.get(key);
    if (!langMap) {
      return false;
    }
    return langMap.has(targetLanguage);
  }

  /**
   * Register custom translation
   */
  registerTranslation(key: string, translations: Partial<Record<SupportedLanguage, string>>): void {
    const langMap = this.translations.get(key) || new Map<SupportedLanguage, string>();
    Object.entries(translations).forEach(([lang, text]) => {
      if (text) {
        langMap.set(lang as SupportedLanguage, text);
      }
    });
    this.translations.set(key, langMap);
  }
}
