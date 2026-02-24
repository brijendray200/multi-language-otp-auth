/**
 * Custom arbitraries for property-based testing
 * 
 * This file contains fast-check arbitraries for generating test data
 * specific to the multi-language support feature.
 */

import * as fc from 'fast-check';
import { SupportedLanguage } from '../types';

/**
 * Arbitrary for generating supported language codes
 */
export const supportedLanguageArbitrary = (): fc.Arbitrary<SupportedLanguage> => {
  return fc.constantFrom<SupportedLanguage>('es', 'hi', 'pt', 'zh', 'fr', 'en');
};

/**
 * Arbitrary for generating valid email addresses
 */
export const emailArbitrary = (): fc.Arbitrary<string> => {
  return fc.emailAddress();
};

/**
 * Arbitrary for generating valid mobile numbers (international format)
 */
export const mobileNumberArbitrary = (): fc.Arbitrary<string> => {
  return fc.tuple(
    fc.constantFrom('+1', '+44', '+91', '+86', '+33', '+34'),
    fc.integer({ min: 1000000000, max: 9999999999 })
  ).map(([countryCode, number]) => `${countryCode}${number}`);
};

/**
 * Arbitrary for generating 6-digit OTP codes
 */
export const otpArbitrary = (): fc.Arbitrary<string> => {
  return fc.integer({ min: 100000, max: 999999 }).map(String);
};

/**
 * Arbitrary for generating invalid OTP codes (not 6 digits)
 */
export const invalidOtpArbitrary = (): fc.Arbitrary<string> => {
  return fc.oneof(
    fc.integer({ min: 0, max: 99999 }).map(String), // Too short
    fc.integer({ min: 1000000, max: 9999999 }).map(String), // Too long
    fc.string({ minLength: 6, maxLength: 6 }).filter(s => !/^\d{6}$/.test(s)) // Non-numeric
  );
};

/**
 * Arbitrary for generating page content
 */
export const pageContentArbitrary = (): fc.Arbitrary<{ staticContent: Record<string, string>; dynamicContent: Record<string, string> }> => {
  return fc.record({
    staticContent: fc.dictionary(
      fc.string({ minLength: 1, maxLength: 20 }),
      fc.string({ minLength: 1, maxLength: 100 })
    ),
    dynamicContent: fc.dictionary(
      fc.string({ minLength: 1, maxLength: 20 }),
      fc.string({ minLength: 1, maxLength: 100 })
    )
  });
};

/**
 * Arbitrary for generating user IDs (or null for guest users)
 */
export const userIdArbitrary = (): fc.Arbitrary<string | null> => {
  return fc.option(fc.uuid(), { nil: null });
};

/**
 * Arbitrary for generating timestamps
 */
export const timestampArbitrary = (): fc.Arbitrary<Date> => {
  return fc.date({ min: new Date('2020-01-01'), max: new Date('2030-12-31') });
};

/**
 * Arbitrary for generating expired timestamps (in the past)
 */
export const expiredTimestampArbitrary = (): fc.Arbitrary<Date> => {
  return fc.date({ 
    min: new Date('2020-01-01'), 
    max: new Date(Date.now() - 1000) // At least 1 second in the past
  });
};

/**
 * Arbitrary for generating future timestamps
 */
export const futureTimestampArbitrary = (): fc.Arbitrary<Date> => {
  return fc.date({ 
    min: new Date(Date.now() + 1000), // At least 1 second in the future
    max: new Date('2030-12-31') 
  });
};
