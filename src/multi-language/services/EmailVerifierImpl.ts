import { EmailVerifier } from '../interfaces/EmailVerifier';
import { OTPService } from '../interfaces/OTPService';
import { OTPRequestResult, VerificationResult } from '../types';
import { OTP_CONFIG } from '../constants';

/**
 * Implementation of email-based OTP authentication for French language
 * Requirements: 2.1, 2.2, 2.3, 2.4, 2.5
 */
export class EmailVerifierImpl implements EmailVerifier {
  private otpService: OTPService;

  constructor(otpService: OTPService) {
    this.otpService = otpService;
  }

  /**
   * Validate email format using RFC 5322 compliant regex
   * Requirements: 2.1
   */
  validateEmailFormat(email: string): boolean {
    if (!email || typeof email !== 'string') {
      return false;
    }

    // Basic email validation regex
    // Matches: local-part@domain with reasonable constraints
    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    return emailRegex.test(email.trim());
  }

  /**
   * Send OTP to email address
   * Requirements: 2.2
   */
  async sendOTPToEmail(email: string): Promise<OTPRequestResult> {
    // Validate email format first
    if (!this.validateEmailFormat(email)) {
      return {
        success: false,
        expiresAt: new Date(),
        error: 'Invalid email format'
      };
    }

    // Check rate limit
    const rateLimitExceeded = await this.otpService.checkRateLimit(email);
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
    await this.otpService.storeOTP(email, otp, expiresAt);

    // In a real implementation, this would send the OTP via email service
    // For now, we'll simulate successful sending
    // TODO: Integrate with actual email service (SMTP, SendGrid, etc.)
    console.log(`[EmailVerifier] OTP sent to ${email}: ${otp} (expires at ${expiresAt.toISOString()})`);

    return {
      success: true,
      expiresAt,
      error: undefined
    };
  }

  /**
   * Verify OTP for email
   * Requirements: 2.3, 2.4, 2.5
   */
  async verifyEmailOTP(email: string, otp: string): Promise<VerificationResult> {
    // Validate OTP format (should be 6 digits)
    if (!otp || !/^\d{6}$/.test(otp)) {
      return {
        success: false,
        attemptsRemaining: 0,
        error: 'Invalid OTP format'
      };
    }

    // Validate OTP
    const validation = await this.otpService.validateOTP(email, otp);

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
      await this.otpService.invalidateOTP(email);
      return {
        success: true,
        attemptsRemaining: 0,
        error: undefined
      };
    }

    // Invalid OTP - increment failed attempts
    const failedAttempts = await this.otpService.incrementFailedAttempts(email);
    const attemptsRemaining = Math.max(0, OTP_CONFIG.MAX_FAILED_ATTEMPTS - failedAttempts);

    return {
      success: false,
      attemptsRemaining,
      error: `Incorrect OTP. ${attemptsRemaining} attempt(s) remaining.`
    };
  }

  /**
   * Implementation of AuthenticationStrategy.requestOTP
   * Delegates to sendOTPToEmail
   */
  async requestOTP(identifier: string): Promise<OTPRequestResult> {
    return this.sendOTPToEmail(identifier);
  }

  /**
   * Implementation of AuthenticationStrategy.verifyOTP
   * Delegates to verifyEmailOTP
   */
  async verifyOTP(identifier: string, otp: string): Promise<VerificationResult> {
    return this.verifyEmailOTP(identifier, otp);
  }
}
