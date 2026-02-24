import { OTPValidation } from '../types';

/**
 * Core service for OTP generation, storage, and validation
 */
export interface OTPService {
  /**
   * Generate a cryptographically secure 6-digit OTP
   */
  generateOTP(): string;

  /**
   * Store an OTP with expiration time
   */
  storeOTP(identifier: string, otp: string, expiresAt: Date): Promise<void>;

  /**
   * Validate an OTP against stored value
   */
  validateOTP(identifier: string, otp: string): Promise<OTPValidation>;

  /**
   * Invalidate an OTP (after successful use or max attempts)
   */
  invalidateOTP(identifier: string): Promise<void>;

  /**
   * Increment failed attempts counter
   */
  incrementFailedAttempts(identifier: string): Promise<number>;

  /**
   * Check if identifier has exceeded rate limit
   */
  checkRateLimit(identifier: string): Promise<boolean>;
}
