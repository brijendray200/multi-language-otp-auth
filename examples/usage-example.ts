/**
 * Complete usage example for multi-language support system
 * 
 * This example demonstrates:
 * 1. Language selection
 * 2. Authentication routing (email for French, mobile for others)
 * 3. OTP verification
 * 4. Content translation
 * 5. Language preference persistence
 */

import {
  SupportedLanguage,
  OTPServiceImpl,
  EmailVerifierImpl,
  MobileVerifierImpl,
  AuthenticationRouterImpl,
  TranslationEngineImpl,
  LanguagePersistenceImpl,
  SUPPORTED_LANGUAGES,
  LANGUAGE_DISPLAYS,
  LANGUAGE_AUTH_METHOD
} from '../src/multi-language';

/**
 * Main application class demonstrating multi-language support
 */
class MultiLanguageApp {
  private otpService: OTPServiceImpl;
  private authRouter: AuthenticationRouterImpl;
  private translationEngine: TranslationEngineImpl;
  private languagePersistence: LanguagePersistenceImpl;
  private currentLanguage: SupportedLanguage = 'en';
  private userId: string | null = null;

  constructor() {
    // Initialize services
    this.otpService = new OTPServiceImpl();
    const emailVerifier = new EmailVerifierImpl(this.otpService);
    const mobileVerifier = new MobileVerifierImpl(this.otpService);
    this.authRouter = new AuthenticationRouterImpl(emailVerifier, mobileVerifier);
    this.translationEngine = new TranslationEngineImpl();
    this.languagePersistence = new LanguagePersistenceImpl();
  }

  /**
   * Display available languages to user
   */
  displayLanguageOptions(): void {
    console.log('\n=== Available Languages ===');
    SUPPORTED_LANGUAGES.forEach(lang => {
      const display = LANGUAGE_DISPLAYS[lang];
      const authMethod = LANGUAGE_AUTH_METHOD[lang];
      console.log(`${display.nativeName} (${display.englishName}) - Auth: ${authMethod}`);
    });
  }

  /**
   * Handle language selection with authentication
   */
  async switchLanguage(targetLanguage: SupportedLanguage, identifier: string): Promise<boolean> {
    console.log(`\n=== Switching to ${LANGUAGE_DISPLAYS[targetLanguage].englishName} ===`);
    
    // Step 1: Get authentication strategy for target language
    const authMethod = LANGUAGE_AUTH_METHOD[targetLanguage];
    console.log(`Authentication method: ${authMethod}`);
    
    const strategy = this.authRouter.routeAuthentication(targetLanguage);

    // Step 2: Request OTP
    console.log(`Sending OTP to ${identifier}...`);
    const otpResult = await strategy.requestOTP(identifier);
    
    if (!otpResult.success) {
      console.error(`Failed to send OTP: ${otpResult.error}`);
      return false;
    }

    console.log(`OTP sent successfully. Expires at: ${otpResult.expiresAt}`);

    // Step 3: Simulate user entering OTP (in real app, this would be user input)
    // For demo purposes, we'll skip actual verification
    console.log('User would enter OTP here...');

    // Step 4: Switch language
    this.currentLanguage = targetLanguage;
    await this.languagePersistence.saveLanguagePreference(this.userId, targetLanguage);
    
    console.log(`✓ Language switched to ${LANGUAGE_DISPLAYS[targetLanguage].nativeName}`);
    return true;
  }

  /**
   * Translate page content
   */
  async translateCurrentPage(): Promise<void> {
    console.log(`\n=== Translating Page to ${LANGUAGE_DISPLAYS[this.currentLanguage].englishName} ===`);
    
    // Sample page content
    const pageContent = {
      staticContent: {
        'welcome': 'Welcome',
        'select_language': 'Select Language',
        'submit': 'Submit'
      },
      dynamicContent: {
        'user_message': 'Hello, how are you today?',
        'notification': 'You have 3 new messages'
      }
    };

    const translated = await this.translationEngine.translatePage(
      pageContent,
      this.currentLanguage
    );

    console.log('\nTranslated Static Content:');
    Object.entries(translated.staticContent).forEach(([key, value]) => {
      console.log(`  ${key}: ${value}`);
    });

    console.log('\nTranslated Dynamic Content:');
    Object.entries(translated.dynamicContent).forEach(([key, value]) => {
      console.log(`  ${key}: ${value}`);
    });

    if (translated.fallbackKeys.length > 0) {
      console.log(`\nFallback keys (no translation): ${translated.fallbackKeys.join(', ')}`);
    }
  }

  /**
   * Get UI text in current language
   */
  getText(key: string): string {
    return this.translationEngine.getTranslation(key, this.currentLanguage);
  }

  /**
   * Display current language info
   */
  displayCurrentLanguage(): void {
    const display = LANGUAGE_DISPLAYS[this.currentLanguage];
    console.log(`\nCurrent Language: ${display.nativeName} (${display.englishName})`);
  }
}

/**
 * Demo scenarios
 */
async function runDemo() {
  const app = new MultiLanguageApp();

  console.log('╔════════════════════════════════════════════════════════╗');
  console.log('║   Multi-Language Support System - Demo                ║');
  console.log('╚════════════════════════════════════════════════════════╝');

  // Scenario 1: Display available languages
  app.displayLanguageOptions();

  // Scenario 2: Switch to French (requires email verification)
  console.log('\n\n--- Scenario 1: Switch to French (Email Auth) ---');
  await app.switchLanguage('fr', 'user@example.com');
  app.displayCurrentLanguage();
  await app.translateCurrentPage();

  // Scenario 3: Switch to Spanish (requires mobile verification)
  console.log('\n\n--- Scenario 2: Switch to Spanish (Mobile Auth) ---');
  await app.switchLanguage('es', '+1234567890');
  app.displayCurrentLanguage();
  await app.translateCurrentPage();

  // Scenario 4: Switch to Hindi
  console.log('\n\n--- Scenario 3: Switch to Hindi (Mobile Auth) ---');
  await app.switchLanguage('hi', '+9876543210');
  app.displayCurrentLanguage();
  await app.translateCurrentPage();

  // Scenario 5: Display common UI elements in different languages
  console.log('\n\n--- Scenario 4: Common UI Elements ---');
  const languages: SupportedLanguage[] = ['en', 'es', 'hi', 'pt', 'zh', 'fr'];
  
  console.log('\n"Welcome" in all languages:');
  languages.forEach(lang => {
    const display = LANGUAGE_DISPLAYS[lang];
    const welcome = new TranslationEngineImpl().getTranslation('welcome', lang);
    console.log(`  ${display.englishName}: ${welcome}`);
  });

  console.log('\n"Submit" in all languages:');
  languages.forEach(lang => {
    const display = LANGUAGE_DISPLAYS[lang];
    const submit = new TranslationEngineImpl().getTranslation('submit', lang);
    console.log(`  ${display.englishName}: ${submit}`);
  });

  console.log('\n\n✓ Demo completed successfully!');
}

// Run the demo
if (require.main === module) {
  runDemo().catch(console.error);
}

export { MultiLanguageApp };
