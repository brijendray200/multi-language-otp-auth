import { AuthenticationRouter } from '../interfaces/AuthenticationRouter';
import { AuthenticationStrategy, SupportedLanguage } from '../types';
import { EmailVerifier } from '../interfaces/EmailVerifier';
import { MobileVerifier } from '../interfaces/MobileVerifier';

/**
 * Routes authentication requests to appropriate strategy based on language
 * Requirements: 2.1, 3.1
 */
export class AuthenticationRouterImpl implements AuthenticationRouter {
  private emailVerifier: EmailVerifier;
  private mobileVerifier: MobileVerifier;

  constructor(emailVerifier: EmailVerifier, mobileVerifier: MobileVerifier) {
    this.emailVerifier = emailVerifier;
    this.mobileVerifier = mobileVerifier;
  }

  /**
   * Route to appropriate authentication strategy based on language
   * - French (fr) uses email verification
   * - All other languages use mobile verification
   * Requirements: 2.1, 3.1
   */
  routeAuthentication(language: SupportedLanguage): AuthenticationStrategy {
    if (language === 'fr') {
      return this.emailVerifier;
    }
    return this.mobileVerifier;
  }
}
