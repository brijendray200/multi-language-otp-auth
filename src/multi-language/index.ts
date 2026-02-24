/**
 * Multi-language support feature
 * 
 * This module provides multi-language support with OTP-based authentication
 * for language switching.
 */

// Export core types
export * from './types';

// Export constants
export * from './constants';

// Export service interfaces
export { OTPService } from './interfaces/OTPService';
export { AuthenticationRouter } from './interfaces/AuthenticationRouter';
export { EmailVerifier } from './interfaces/EmailVerifier';
export { MobileVerifier } from './interfaces/MobileVerifier';
export { TranslationEngine } from './interfaces/TranslationEngine';
export { 
  LanguagePersistence, 
  SessionStorage, 
  UserProfileStorage 
} from './interfaces/LanguagePersistence';

// Export service implementations
export { OTPServiceImpl } from './services/OTPServiceImpl';
export { SessionStorageImpl } from './services/SessionStorageImpl';
export { AuthenticationRouterImpl } from './services/AuthenticationRouterImpl';
export { EmailVerifierImpl } from './services/EmailVerifierImpl';
export { MobileVerifierImpl } from './services/MobileVerifierImpl';
export { TranslationEngineImpl } from './services/TranslationEngineImpl';
export { LanguagePersistenceImpl } from './services/LanguagePersistenceImpl';
