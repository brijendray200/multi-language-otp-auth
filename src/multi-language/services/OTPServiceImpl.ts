import { OTPService } from '../interfaces/OTPService';
import { OTPValidation, OTPRecord, RateLimitRecord } from '../types';
import { OTP_CONFIG } from '../constants';
import * as crypto from 'crypto';

/**
 * Implementation of OTP service for generation, storage, and validation
 */
export class OTPServiceImpl implements OTPService {
  private otpStore: Map<string, OTPRecord>;
  private rateLimitStore: Map<string, RateLimitRecord>;

  constructor() {
    this.otpStore = new Map();
    this.rateLimitStore = new Map();
  }

  /**
   * Generate a cryptographically secure 6-digit OTP
   * Uses crypto.randomInt for cryptographic randomness
   */
  generateOTP(): string {
    // Generate a random number between 0 and 999999
    const otp = crypto.randomInt(0, 1000000);
    // Pad with leading zeros to ensure 6 digits
    return otp.toString().padStart(OTP_CONFIG.LENGTH, '0');
  }

  /**
   * Store an OTP with expiration time
   * Hashes the OTP before storage for security
   */
  async storeOTP(identifier: string, otp: string, expiresAt: Date): Promise<void> {
    const hashedOTP = this.hashOTP(otp);
    
    const record: OTPRecord = {
      identifier,
      otp: hashedOTP,
      createdAt: new Date(),
      expiresAt,
      failedAttempts: 0,
      isInvalidated: false
    };

    this.otpStore.set(identifier, record);
  }

  /**
   * Validate an OTP against stored value
   * Checks expiration, invalidation status, and failed attempts
   */
  async validateOTP(identifier: string, otp: string): Promise<OTPValidation> {
    const record = this.otpStore.get(identifier);

    // No record found
    if (!record) {
      return {
        valid: false,
        expired: false,
        attemptsExceeded: false
      };
    }

    // Check if OTP is invalidated
    if (record.isInvalidated) {
      return {
        valid: false,
        expired: false,
        attemptsExceeded: true
      };
    }

    // Check if OTP has expired
    const now = new Date();
    if (now > record.expiresAt) {
      return {
        valid: false,
        expired: true,
        attemptsExceeded: false
      };
    }

    // Check if max failed attempts exceeded
    if (record.failedAttempts >= OTP_CONFIG.MAX_FAILED_ATTEMPTS) {
      return {
        valid: false,
        expired: false,
        attemptsExceeded: true
      };
    }

    // Validate OTP
    const hashedOTP = this.hashOTP(otp);
    const isValid = hashedOTP === record.otp;

    return {
      valid: isValid,
      expired: false,
      attemptsExceeded: false
    };
  }

  /**
   * Invalidate an OTP (after successful use or max attempts)
   */
  async invalidateOTP(identifier: string): Promise<void> {
    const record = this.otpStore.get(identifier);
    if (record) {
      record.isInvalidated = true;
      this.otpStore.set(identifier, record);
    }
  }

  /**
   * Increment failed attempts counter
   * Returns the new count of failed attempts
   */
  async incrementFailedAttempts(identifier: string): Promise<number> {
    const record = this.otpStore.get(identifier);
    if (record) {
      record.failedAttempts++;
      this.otpStore.set(identifier, record);
      
      // Auto-invalidate if max attempts reached
      if (record.failedAttempts >= OTP_CONFIG.MAX_FAILED_ATTEMPTS) {
        await this.invalidateOTP(identifier);
      }
      
      return record.failedAttempts;
    }
    return 0;
  }

  /**
   * Check if identifier has exceeded rate limit
   * Returns true if rate limit exceeded, false otherwise
   */
  async checkRateLimit(identifier: string): Promise<boolean> {
    const now = new Date();
    const record = this.rateLimitStore.get(identifier);

    // No existing record, create new one
    if (!record) {
      const windowEnd = new Date(now.getTime() + OTP_CONFIG.RATE_LIMIT_WINDOW_HOURS * 60 * 60 * 1000);
      this.rateLimitStore.set(identifier, {
        identifier,
        requestCount: 1,
        windowStart: now,
        windowEnd
      });
      return false;
    }

    // Check if window has expired
    if (now > record.windowEnd) {
      // Reset window
      const windowEnd = new Date(now.getTime() + OTP_CONFIG.RATE_LIMIT_WINDOW_HOURS * 60 * 60 * 1000);
      this.rateLimitStore.set(identifier, {
        identifier,
        requestCount: 1,
        windowStart: now,
        windowEnd
      });
      return false;
    }

    // Within window, check count
    if (record.requestCount >= OTP_CONFIG.RATE_LIMIT_REQUESTS) {
      return true; // Rate limit exceeded
    }

    // Increment count
    record.requestCount++;
    this.rateLimitStore.set(identifier, record);
    return false;
  }

  /**
   * Hash OTP using SHA-256 for secure storage
   */
  private hashOTP(otp: string): string {
    return crypto.createHash('sha256').update(otp).digest('hex');
  }

  /**
   * Clear all stored OTPs (useful for testing)
   */
  clearAll(): void {
    this.otpStore.clear();
    this.rateLimitStore.clear();
  }
}
