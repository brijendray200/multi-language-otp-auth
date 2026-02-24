import { EmailVerifierImpl } from '../services/EmailVerifierImpl';
import { OTPServiceImpl } from '../services/OTPServiceImpl';
import { OTP_CONFIG } from '../constants';

describe('EmailVerifier', () => {
  let emailVerifier: EmailVerifierImpl;
  let otpService: OTPServiceImpl;

  beforeEach(() => {
    otpService = new OTPServiceImpl();
    emailVerifier = new EmailVerifierImpl(otpService);
  });

  afterEach(() => {
    otpService.clearAll();
  });

  describe('validateEmailFormat', () => {
    it('should validate correct email formats', () => {
      const validEmails = [
        'test@example.com',
        'user.name@example.com',
        'user+tag@example.co.uk',
        'user_name@example-domain.com',
        'a@b.c'
      ];

      validEmails.forEach(email => {
        expect(emailVerifier.validateEmailFormat(email)).toBe(true);
      });
    });

    it('should reject invalid email formats', () => {
      const invalidEmails = [
        '',
        'notanemail',
        '@example.com',
        'user@',
        'user @example.com',
        null as any,
        undefined as any,
        123 as any
      ];

      invalidEmails.forEach(email => {
        expect(emailVerifier.validateEmailFormat(email)).toBe(false);
      });
    });

    it('should trim whitespace before validation', () => {
      expect(emailVerifier.validateEmailFormat('  test@example.com  ')).toBe(true);
    });
  });

  describe('sendOTPToEmail', () => {
    it('should send OTP to valid email', async () => {
      const email = 'test@example.com';
      const result = await emailVerifier.sendOTPToEmail(email);

      expect(result.success).toBe(true);
      expect(result.expiresAt).toBeInstanceOf(Date);
      expect(result.expiresAt.getTime()).toBeGreaterThan(Date.now());
      expect(result.error).toBeUndefined();
    });

    it('should reject invalid email format', async () => {
      const email = 'invalid-email';
      const result = await emailVerifier.sendOTPToEmail(email);

      expect(result.success).toBe(false);
      expect(result.error).toBe('Invalid email format');
    });

    it('should set expiration time to 10 minutes', async () => {
      const email = 'test@example.com';
      const beforeSend = Date.now();
      const result = await emailVerifier.sendOTPToEmail(email);
      const afterSend = Date.now();

      const expectedExpiration = beforeSend + OTP_CONFIG.EXPIRATION_MINUTES * 60 * 1000;
      const expirationTime = result.expiresAt.getTime();

      // Allow small time difference due to execution time
      expect(expirationTime).toBeGreaterThanOrEqual(expectedExpiration - 100);
      expect(expirationTime).toBeLessThanOrEqual(afterSend + OTP_CONFIG.EXPIRATION_MINUTES * 60 * 1000 + 100);
    });

    it('should enforce rate limiting', async () => {
      const email = 'test@example.com';

      // Send OTPs up to the rate limit
      for (let i = 0; i < OTP_CONFIG.RATE_LIMIT_REQUESTS; i++) {
        const result = await emailVerifier.sendOTPToEmail(email);
        expect(result.success).toBe(true);
      }

      // Next request should be rate limited
      const result = await emailVerifier.sendOTPToEmail(email);
      expect(result.success).toBe(false);
      expect(result.error).toContain('Rate limit exceeded');
    });

    it('should store OTP in the service', async () => {
      const email = 'test@example.com';
      await emailVerifier.sendOTPToEmail(email);

      // Verify OTP was stored by checking validation works
      // We can't know the exact OTP, but we can verify the record exists
      const validation = await otpService.validateOTP(email, '000000');
      // Should return false for wrong OTP, but not because record doesn't exist
      expect(validation.valid).toBe(false);
      expect(validation.expired).toBe(false);
    });
  });

  describe('verifyEmailOTP', () => {
    it('should verify correct OTP', async () => {
      const email = 'test@example.com';
      const otp = otpService.generateOTP();
      const expiresAt = new Date(Date.now() + OTP_CONFIG.EXPIRATION_MINUTES * 60 * 1000);

      await otpService.storeOTP(email, otp, expiresAt);

      const result = await emailVerifier.verifyEmailOTP(email, otp);
      expect(result.success).toBe(true);
      expect(result.error).toBeUndefined();
    });

    it('should reject incorrect OTP', async () => {
      const email = 'test@example.com';
      const otp = '123456';
      const wrongOtp = '654321';
      const expiresAt = new Date(Date.now() + OTP_CONFIG.EXPIRATION_MINUTES * 60 * 1000);

      await otpService.storeOTP(email, otp, expiresAt);

      const result = await emailVerifier.verifyEmailOTP(email, wrongOtp);
      expect(result.success).toBe(false);
      expect(result.attemptsRemaining).toBe(OTP_CONFIG.MAX_FAILED_ATTEMPTS - 1);
      expect(result.error).toContain('Incorrect OTP');
    });

    it('should reject invalid OTP format', async () => {
      const email = 'test@example.com';
      const invalidOtps = ['12345', '1234567', 'abcdef', '', '12 34 56'];

      for (const invalidOtp of invalidOtps) {
        const result = await emailVerifier.verifyEmailOTP(email, invalidOtp);
        expect(result.success).toBe(false);
        expect(result.error).toBe('Invalid OTP format');
      }
    });

    it('should reject expired OTP', async () => {
      const email = 'test@example.com';
      const otp = '123456';
      const expiresAt = new Date(Date.now() - 1000); // Already expired

      await otpService.storeOTP(email, otp, expiresAt);

      const result = await emailVerifier.verifyEmailOTP(email, otp);
      expect(result.success).toBe(false);
      expect(result.attemptsRemaining).toBe(0);
      expect(result.error).toContain('expired');
    });

    it('should track failed attempts', async () => {
      const email = 'test@example.com';
      const otp = '123456';
      const wrongOtp = '654321';
      const expiresAt = new Date(Date.now() + OTP_CONFIG.EXPIRATION_MINUTES * 60 * 1000);

      await otpService.storeOTP(email, otp, expiresAt);

      // First failed attempt
      let result = await emailVerifier.verifyEmailOTP(email, wrongOtp);
      expect(result.success).toBe(false);
      expect(result.attemptsRemaining).toBe(2);

      // Second failed attempt
      result = await emailVerifier.verifyEmailOTP(email, wrongOtp);
      expect(result.success).toBe(false);
      expect(result.attemptsRemaining).toBe(1);

      // Third failed attempt
      result = await emailVerifier.verifyEmailOTP(email, wrongOtp);
      expect(result.success).toBe(false);
      expect(result.attemptsRemaining).toBe(0);
    });

    it('should reject OTP after max failed attempts', async () => {
      const email = 'test@example.com';
      const otp = '123456';
      const wrongOtp = '654321';
      const expiresAt = new Date(Date.now() + OTP_CONFIG.EXPIRATION_MINUTES * 60 * 1000);

      await otpService.storeOTP(email, otp, expiresAt);

      // Exhaust all attempts with wrong OTP
      for (let i = 0; i < OTP_CONFIG.MAX_FAILED_ATTEMPTS; i++) {
        await emailVerifier.verifyEmailOTP(email, wrongOtp);
      }

      // Now try with correct OTP - should still fail
      const result = await emailVerifier.verifyEmailOTP(email, otp);
      expect(result.success).toBe(false);
      expect(result.attemptsRemaining).toBe(0);
      expect(result.error).toContain('Maximum verification attempts exceeded');
    });

    it('should invalidate OTP after successful verification', async () => {
      const email = 'test@example.com';
      const otp = '123456';
      const expiresAt = new Date(Date.now() + OTP_CONFIG.EXPIRATION_MINUTES * 60 * 1000);

      await otpService.storeOTP(email, otp, expiresAt);

      // First verification should succeed
      const result1 = await emailVerifier.verifyEmailOTP(email, otp);
      expect(result1.success).toBe(true);

      // Second verification with same OTP should fail
      const result2 = await emailVerifier.verifyEmailOTP(email, otp);
      expect(result2.success).toBe(false);
      expect(result2.error).toContain('Maximum verification attempts exceeded');
    });
  });

  describe('AuthenticationStrategy interface', () => {
    it('should implement requestOTP', async () => {
      const email = 'test@example.com';
      const result = await emailVerifier.requestOTP(email);

      expect(result.success).toBe(true);
      expect(result.expiresAt).toBeInstanceOf(Date);
    });

    it('should implement verifyOTP', async () => {
      const email = 'test@example.com';
      const otp = otpService.generateOTP();
      const expiresAt = new Date(Date.now() + OTP_CONFIG.EXPIRATION_MINUTES * 60 * 1000);

      await otpService.storeOTP(email, otp, expiresAt);

      const result = await emailVerifier.verifyOTP(email, otp);
      expect(result.success).toBe(true);
    });
  });

  describe('Integration with OTPService', () => {
    it('should use OTPService for generation and validation', async () => {
      const email = 'test@example.com';
      
      // Send OTP
      const sendResult = await emailVerifier.sendOTPToEmail(email);
      expect(sendResult.success).toBe(true);

      // The OTP should be stored in the service
      // We can't know the exact OTP, but we can verify behavior
      const wrongOtp = '000000';
      const verifyResult = await emailVerifier.verifyEmailOTP(email, wrongOtp);
      
      // Should fail with wrong OTP but show attempts remaining
      expect(verifyResult.success).toBe(false);
      expect(verifyResult.attemptsRemaining).toBe(OTP_CONFIG.MAX_FAILED_ATTEMPTS - 1);
    });
  });
});
