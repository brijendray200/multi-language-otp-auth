import { MobileVerifier } from '../interfaces/MobileVerifier';
import { OTPService } from '../interfaces/OTPService';
import { OTPRequestResult, VerificationResult } from '../types';
import { OTP_CONFIG } from '../constants';

/**
 * Implementation of mobile-based OTP authentication for non-French languages
 * Requirements: 3.1, 3.2, 3.3, 3.4, 3.5
 */
export class MobileVerifierImpl implements MobileVerifier {
  private otpService: OTPService;

  constructor(otpService: OTPService) {
    this.otpService = otpService;
  }

  /**
   * Validate mobile number format
   * Supports international format with optional country code
   * Requirements: 3.1
   */
  validateMobileFormat(mobile: string): boolean {
    if (!mobile || typeof mobile !== 'string') {
      return false;
    }

    // Remove whitespace and common separators
    const cleaned = mobile.trim().replace(/[\s\-\(\)\.]/g, '');

    // Basic mobile validation:
    // - Optional + prefix for international format
    // - 10-15 digits (covers most international formats)
    const mobileRegex = /^\+?\d{10,15}$/;
    return mobileRegex.test(cleaned);
  }

  /**
   * Send OTP to mobile number
   * Requirements: 3.2
   */
  async sendOTPToMobile(mobile: string): Promise<OTPRequestResult> {
    // Validate mobile format first
    if (!this.validateMobileFormat(mobile)) {
      return {
        success: false,
        expiresAt: new Date(),
        error: 'Invalid mobile number format'
      };
    }

    // Normalize mobile number (remove separators)
    const normalizedMobile = mobile.trim().replace(/[\s\-\(\)\.]/g, '');

    // Check rate limit
    const rateLimitExceeded = await this.otpService.checkRateLimit(normalizedMobile);
    if (rateLimitExceeded) {
      return {
        success: false,
        expiresAt: new Date(),
        error: 'Rate limit exceeded. Please try again later.'
      };
    }

    // Generate OTP
    const otp = this.otpService.generateOTP();

    // Calculate expiration time
    const expiresAt = new Date(Date.now() + OTP_CONFIG.EXPIRATION_MINUTES * 60 * 1000);

    // Store OTP
    await this.otpService.storeOTP(normalizedMobile, otp, expiresAt);

    // In a real implementation, this would send the OTP via SMS gateway
    // For now, we'll simulate successful sending
    // TODO: Integrate with actual SMS gateway (Twilio, AWS SNS, etc.)
    console.log(`[MobileVerifier] OTP sent to ${normalizedMobile}: ${otp} (expires at ${expiresAt.toISOString()})`);

    return {
      success: true,
      expiresAt,
      error: undefined
    };
  }

  /**
   * Verify OTP for mobile number
   * Requirements: 3.3, 3.4, 3.5
   */
  async verifyMobileOTP(mobile: string, otp: string): Promise<VerificationResult> {
    // Validate OTP format (should be 6 digits)
    if (!otp || !/^\d{6}$/.test(otp)) {
      return {
        success: false,
        attemptsRemaining: 0,
        error: 'Invalid OTP format'
      };
    }

    // Normalize mobile number
    const normalizedMobile = mobile.trim().replace(/[\s\-\(\)\.]/g, '');

    // Validate OTP
    const validation = await this.otpService.validateOTP(normalizedMobile, otp);

    // Check if expired
    if (validation.expired) {
      return {
        success: false,
        attemptsRemaining: 0,
        error: 'OTP has expired. Please request a new one.'
      };
    }

    // Check if attempts exceeded
    if (validation.attemptsExceeded) {
      return {
        success: false,
        attemptsRemaining: 0,
        error: 'Maximum verification attempts exceeded. Please request a new OTP.'
      };
    }

    // If valid, invalidate the OTP and return success
    if (validation.valid) {
      await this.otpService.invalidateOTP(normalizedMobile);
      return {
        success: true,
        attemptsRemaining: 0,
        error: undefined
      };
    }

    // Invalid OTP - increment failed attempts
    const failedAttempts = await this.otpService.incrementFailedAttempts(normalizedMobile);
    const attemptsRemaining = Math.max(0, OTP_CONFIG.MAX_FAILED_ATTEMPTS - failedAttempts);

    return {
      success: false,
      attemptsRemaining,
      error: `Incorrect OTP. ${attemptsRemaining} attempt(s) remaining.`
    };
  }

  /**
   * Implementation of AuthenticationStrategy.requestOTP
   * Delegates to sendOTPToMobile
   */
  async requestOTP(identifier: string): Promise<OTPRequestResult> {
    return this.sendOTPToMobile(identifier);
  }

  /**
   * Implementation of AuthenticationStrategy.verifyOTP
   * Delegates to verifyMobileOTP
   */
  async verifyOTP(identifier: string, otp: string): Promise<VerificationResult> {
    return this.verifyMobileOTP(identifier, otp);
  }
}
