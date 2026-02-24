import { AuthenticationStrategy, OTPRequestResult, VerificationResult } from '../types';

/**
 * Email-based OTP authentication for French language
 */
export interface EmailVerifier extends AuthenticationStrategy {
  /**
   * Validate email format
   */
  validateEmailFormat(email: string): boolean;

  /**
   * Send OTP to email address
   */
  sendOTPToEmail(email: string): Promise<OTPRequestResult>;

  /**
   * Verify OTP for email
   */
  verifyEmailOTP(email: string, otp: string): Promise<VerificationResult>;
}
