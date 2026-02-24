import { MobileVerifierImpl } from '../services/MobileVerifierImpl';
import { OTPServiceImpl } from '../services/OTPServiceImpl';
import { OTP_CONFIG } from '../constants';

describe('MobileVerifier', () => {
  let mobileVerifier: MobileVerifierImpl;
  let otpService: OTPServiceImpl;

  beforeEach(() => {
    otpService = new OTPServiceImpl();
    mobileVerifier = new MobileVerifierImpl(otpService);
  });

  afterEach(() => {
    otpService.clearAll();
  });

  describe('validateMobileFormat', () => {
    it('should validate correct mobile formats', () => {
      const validMobiles = [
        '+1234567890',
        '1234567890',
        '+12345678901',
        '+123456789012345',
        '12345678901234',
        '+44 20 7946 0958',
        '(123) 456-7890',
        '123-456-7890',
        '123.456.7890'
      ];

      validMobiles.forEach(mobile => {
        expect(mobileVerifier.validateMobileFormat(mobile)).toBe(true);
      });
    });

    it('should reject invalid mobile formats', () => {
      const invalidMobiles = [
        '',
        '123',
        '12345',
        '123456789',
        '1234567890123456',
        'abcdefghij',
        '+abc1234567',
        null as any,
        undefined as any,
        123 as any
      ];

      invalidMobiles.forEach(mobile => {
        expect(mobileVerifier.validateMobileFormat(mobile)).toBe(false);
      });
    });

    it('should trim whitespace before validation', () => {
      expect(mobileVerifier.validateMobileFormat('  +1234567890  ')).toBe(true);
    });

    it('should handle various separator formats', () => {
      const formatsToTest = [
        '+1 234 567 8900',
        '+1-234-567-8900',
        '+1.234.567.8900',
        '+1(234)567-8900'
      ];

      formatsToTest.forEach(mobile => {
        expect(mobileVerifier.validateMobileFormat(mobile)).toBe(true);
      });
    });
  });

  describe('sendOTPToMobile', () => {
    it('should send OTP to valid mobile number', async () => {
      const mobile = '+1234567890';
      const result = await mobileVerifier.sendOTPToMobile(mobile);

      expect(result.success).toBe(true);
      expect(result.expiresAt).toBeInstanceOf(Date);
      expect(result.expiresAt.getTime()).toBeGreaterThan(Date.now());
      expect(result.error).toBeUndefined();
    });

    it('should reject invalid mobile format', async () => {
      const mobile = '123';
      const result = await mobileVerifier.sendOTPToMobile(mobile);

      expect(result.success).toBe(false);
      expect(result.error).toBe('Invalid mobile number format');
    });

    it('should set expiration time to 10 minutes', async () => {
      const mobile = '+1234567890';
      const beforeSend = Date.now();
      const result = await mobileVerifier.sendOTPToMobile(mobile);
      const afterSend = Date.now();

      const expectedExpiration = beforeSend + OTP_CONFIG.EXPIRATION_MINUTES * 60 * 1000;
      const expirationTime = result.expiresAt.getTime();

      // Allow small time difference due to execution time
      expect(expirationTime).toBeGreaterThanOrEqual(expectedExpiration - 100);
      expect(expirationTime).toBeLessThanOrEqual(afterSend + OTP_CONFIG.EXPIRATION_MINUTES * 60 * 1000 + 100);
    });

    it('should enforce rate limiting', async () => {
      const mobile = '+1234567890';

      // Send OTPs up to the rate limit
      for (let i = 0; i < OTP_CONFIG.RATE_LIMIT_REQUESTS; i++) {
        const result = await mobileVerifier.sendOTPToMobile(mobile);
        expect(result.success).toBe(true);
      }

      // Next request should be rate limited
      const result = await mobileVerifier.sendOTPToMobile(mobile);
      expect(result.success).toBe(false);
      expect(result.error).toContain('Rate limit exceeded');
    });

    it('should normalize mobile number before storing', async () => {
      const mobile = '+1 (234) 567-8900';
      await mobileVerifier.sendOTPToMobile(mobile);

      // Verify OTP was stored with normalized number
      const normalized = '+12345678900';
      const validation = await otpService.validateOTP(normalized, '000000');
      // Should return false for wrong OTP, but not because record doesn't exist
      expect(validation.valid).toBe(false);
      expect(validation.expired).toBe(false);
    });

    it('should store OTP in the service', async () => {
      const mobile = '+1234567890';
      await mobileVerifier.sendOTPToMobile(mobile);

      // Verify OTP was stored by checking validation works
      const validation = await otpService.validateOTP(mobile, '000000');
      // Should return false for wrong OTP, but not because record doesn't exist
      expect(validation.valid).toBe(false);
      expect(validation.expired).toBe(false);
    });
  });

  describe('verifyMobileOTP', () => {
    it('should verify correct OTP', async () => {
      const mobile = '+1234567890';
      const otp = otpService.generateOTP();
      const expiresAt = new Date(Date.now() + OTP_CONFIG.EXPIRATION_MINUTES * 60 * 1000);

      await otpService.storeOTP(mobile, otp, expiresAt);

      const result = await mobileVerifier.verifyMobileOTP(mobile, otp);
      expect(result.success).toBe(true);
      expect(result.error).toBeUndefined();
    });

    it('should reject incorrect OTP', async () => {
      const mobile = '+1234567890';
      const otp = '123456';
      const wrongOtp = '654321';
      const expiresAt = new Date(Date.now() + OTP_CONFIG.EXPIRATION_MINUTES * 60 * 1000);

      await otpService.storeOTP(mobile, otp, expiresAt);

      const result = await mobileVerifier.verifyMobileOTP(mobile, wrongOtp);
      expect(result.success).toBe(false);
      expect(result.attemptsRemaining).toBe(OTP_CONFIG.MAX_FAILED_ATTEMPTS - 1);
      expect(result.error).toContain('Incorrect OTP');
    });

    it('should reject invalid OTP format', async () => {
      const mobile = '+1234567890';
      const invalidOtps = ['12345', '1234567', 'abcdef', '', '12 34 56'];

      for (const invalidOtp of invalidOtps) {
        const result = await mobileVerifier.verifyMobileOTP(mobile, invalidOtp);
        expect(result.success).toBe(false);
        expect(result.error).toBe('Invalid OTP format');
      }
    });

    it('should reject expired OTP', async () => {
      const mobile = '+1234567890';
      const otp = '123456';
      const expiresAt = new Date(Date.now() - 1000); // Already expired

      await otpService.storeOTP(mobile, otp, expiresAt);

      const result = await mobileVerifier.verifyMobileOTP(mobile, otp);
      expect(result.success).toBe(false);
      expect(result.attemptsRemaining).toBe(0);
      expect(result.error).toContain('expired');
    });

    it('should track failed attempts', async () => {
      const mobile = '+1234567890';
      const otp = '123456';
      const wrongOtp = '654321';
      const expiresAt = new Date(Date.now() + OTP_CONFIG.EXPIRATION_MINUTES * 60 * 1000);

      await otpService.storeOTP(mobile, otp, expiresAt);

      // First failed attempt
      let result = await mobileVerifier.verifyMobileOTP(mobile, wrongOtp);
      expect(result.success).toBe(false);
      expect(result.attemptsRemaining).toBe(2);

      // Second failed attempt
      result = await mobileVerifier.verifyMobileOTP(mobile, wrongOtp);
      expect(result.success).toBe(false);
      expect(result.attemptsRemaining).toBe(1);

      // Third failed attempt
      result = await mobileVerifier.verifyMobileOTP(mobile, wrongOtp);
      expect(result.success).toBe(false);
      expect(result.attemptsRemaining).toBe(0);
    });

    it('should reject OTP after max failed attempts', async () => {
      const mobile = '+1234567890';
      const otp = '123456';
      const wrongOtp = '654321';
      const expiresAt = new Date(Date.now() + OTP_CONFIG.EXPIRATION_MINUTES * 60 * 1000);

      await otpService.storeOTP(mobile, otp, expiresAt);

      // Exhaust all attempts with wrong OTP
      for (let i = 0; i < OTP_CONFIG.MAX_FAILED_ATTEMPTS; i++) {
        await mobileVerifier.verifyMobileOTP(mobile, wrongOtp);
      }

      // Now try with correct OTP - should still fail
      const result = await mobileVerifier.verifyMobileOTP(mobile, otp);
      expect(result.success).toBe(false);
      expect(result.attemptsRemaining).toBe(0);
      expect(result.error).toContain('Maximum verification attempts exceeded');
    });

    it('should invalidate OTP after successful verification', async () => {
      const mobile = '+1234567890';
      const otp = '123456';
      const expiresAt = new Date(Date.now() + OTP_CONFIG.EXPIRATION_MINUTES * 60 * 1000);

      await otpService.storeOTP(mobile, otp, expiresAt);

      // First verification should succeed
      const result1 = await mobileVerifier.verifyMobileOTP(mobile, otp);
      expect(result1.success).toBe(true);

      // Second verification with same OTP should fail
      const result2 = await mobileVerifier.verifyMobileOTP(mobile, otp);
      expect(result2.success).toBe(false);
      expect(result2.error).toContain('Maximum verification attempts exceeded');
    });

    it('should normalize mobile number before verification', async () => {
      const mobile = '+1 (234) 567-8900';
      const normalized = '+12345678900';
      const otp = '123456';
      const expiresAt = new Date(Date.now() + OTP_CONFIG.EXPIRATION_MINUTES * 60 * 1000);

      // Store with normalized number
      await otpService.storeOTP(normalized, otp, expiresAt);

      // Verify with formatted number
      const result = await mobileVerifier.verifyMobileOTP(mobile, otp);
      expect(result.success).toBe(true);
    });
  });

  describe('AuthenticationStrategy interface', () => {
    it('should implement requestOTP', async () => {
      const mobile = '+1234567890';
      const result = await mobileVerifier.requestOTP(mobile);

      expect(result.success).toBe(true);
      expect(result.expiresAt).toBeInstanceOf(Date);
    });

    it('should implement verifyOTP', async () => {
      const mobile = '+1234567890';
      const otp = otpService.generateOTP();
      const expiresAt = new Date(Date.now() + OTP_CONFIG.EXPIRATION_MINUTES * 60 * 1000);

      await otpService.storeOTP(mobile, otp, expiresAt);

      const result = await mobileVerifier.verifyOTP(mobile, otp);
      expect(result.success).toBe(true);
    });
  });

  describe('Integration with OTPService', () => {
    it('should use OTPService for generation and validation', async () => {
      const mobile = '+1234567890';
      
      // Send OTP
      const sendResult = await mobileVerifier.sendOTPToMobile(mobile);
      expect(sendResult.success).toBe(true);

      // The OTP should be stored in the service
      const wrongOtp = '000000';
      const verifyResult = await mobileVerifier.verifyMobileOTP(mobile, wrongOtp);
      
      // Should fail with wrong OTP but show attempts remaining
      expect(verifyResult.success).toBe(false);
      expect(verifyResult.attemptsRemaining).toBe(OTP_CONFIG.MAX_FAILED_ATTEMPTS - 1);
    });

    it('should handle rate limiting across different mobile formats', async () => {
      const mobile1 = '+1234567890';
      const mobile2 = '+1 234 567 890';
      const mobile3 = '+1-234-567-890';

      // All these are the same normalized number
      // Send OTPs up to the rate limit
      for (let i = 0; i < OTP_CONFIG.RATE_LIMIT_REQUESTS; i++) {
        const result = await mobileVerifier.sendOTPToMobile(mobile1);
        expect(result.success).toBe(true);
      }

      // Next request with different format should still be rate limited
      const result = await mobileVerifier.sendOTPToMobile(mobile2);
      expect(result.success).toBe(false);
      expect(result.error).toContain('Rate limit exceeded');
    });
  });
});
