/**
 * Setup verification test
 * 
 * This test verifies that the testing framework is properly configured
 * and that property-based testing with fast-check works correctly.
 */

import * as fc from 'fast-check';
import { PBT_CONFIG } from '../test-utils/pbt-config';
import { supportedLanguageArbitrary, emailArbitrary, otpArbitrary } from '../test-utils/arbitraries';
import { SupportedLanguage } from '../types';

describe('Testing Framework Setup', () => {
  describe('Unit Tests', () => {
    it('should run basic unit tests', () => {
      expect(true).toBe(true);
    });

    it('should import types correctly', () => {
      const language: SupportedLanguage = 'en';
      expect(language).toBe('en');
    });
  });

  describe('Property-Based Tests', () => {
    it('should run property tests with fast-check', () => {
      fc.assert(
        fc.property(fc.integer(), (n) => {
          return n + 0 === n;
        }),
        PBT_CONFIG
      );
    });

    it('should generate supported languages', () => {
      fc.assert(
        fc.property(supportedLanguageArbitrary(), (lang) => {
          const validLanguages: SupportedLanguage[] = ['es', 'hi', 'pt', 'zh', 'fr', 'en'];
          return validLanguages.includes(lang);
        }),
        PBT_CONFIG
      );
    });

    it('should generate valid email addresses', () => {
      fc.assert(
        fc.property(emailArbitrary(), (email) => {
          return email.includes('@') && email.length > 3;
        }),
        PBT_CONFIG
      );
    });

    it('should generate valid 6-digit OTPs', () => {
      fc.assert(
        fc.property(otpArbitrary(), (otp) => {
          return otp.length === 6 && /^\d{6}$/.test(otp);
        }),
        PBT_CONFIG
      );
    });
  });
});
