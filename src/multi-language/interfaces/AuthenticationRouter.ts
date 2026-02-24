import { SupportedLanguage, AuthenticationStrategy } from '../types';

/**
 * Routes authentication requests to appropriate strategy based on language
 */
export interface AuthenticationRouter {
  /**
   * Get the appropriate authentication strategy for a language
   */
  routeAuthentication(language: SupportedLanguage): AuthenticationStrategy;
}
