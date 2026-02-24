import { AuthenticationStrategy, OTPRequestResult, VerificationResult } from '../types';

/**
 * Mobile-based OTP authentication for non-French languages
 */
export interface MobileVerifier extends AuthenticationStrategy {
  /**
   * Validate mobile number format
   */
  validateMobileFormat(mobile: string): boolean;

  /**
   * Send OTP to mobile number
   */
  sendOTPToMobile(mobile: string): Promise<OTPRequestResult>;

  /**
   * Verify OTP for mobile number
   */
  verifyMobileOTP(mobile: string, otp: string): Promise<VerificationResult>;
}
