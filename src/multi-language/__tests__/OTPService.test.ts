import { OTPServiceImpl } from '../services/OTPServiceImpl';
import { OTP_CONFIG } from '../constants';

describe('OTPService', () => {
  let otpService: OTPServiceImpl;

  beforeEach(() => {
    otpService = new OTPServiceImpl();
  });

  afterEach(() => {
    otpService.clearAll();
  });

  describe('generateOTP', () => {
    it('should generate a 6-digit OTP', () => {
      const otp = otpService.generateOTP();
      expect(otp).toHaveLength(OTP_CONFIG.LENGTH);
      expect(/^\d{6}$/.test(otp)).toBe(true);
    });

    it('should generate different OTPs on multiple calls', () => {
      const otps = new Set<string>();
      for (let i = 0; i < 100; i++) {
        otps.add(otpService.generateOTP());
      }
      // With 100 random 6-digit numbers, we should have high uniqueness
      expect(otps.size).toBeGreaterThan(90);
    });

    it('should pad OTPs with leading zeros', () => {
      // Generate many OTPs to increase chance of getting one with leading zeros
      const otps: string[] = [];
      for (let i = 0; i < 1000; i++) {
        otps.push(otpService.generateOTP());
      }
      
      // All should be exactly 6 digits
      otps.forEach(otp => {
        expect(otp).toHaveLength(6);
        expect(/^\d{6}$/.test(otp)).toBe(true);
      });
    });
  });

  describe('storeOTP', () => {
    it('should store an OTP with expiration', async () => {
      const identifier = 'test@example.com';
      const otp = '123456';
      const expiresAt = new Date(Date.now() + 10 * 60 * 1000);

      await otpService.storeOTP(identifier, otp, expiresAt);

      const validation = await otpService.validateOTP(identifier, otp);
      expect(validation.valid).toBe(true);
      expect(validation.expired).toBe(false);
      expect(validation.attemptsExceeded).toBe(false);
    });

    it('should overwrite existing OTP for same identifier', async () => {
      const identifier = 'test@example.com';
      const otp1 = '123456';
      const otp2 = '654321';
      const expiresAt = new Date(Date.now() + 10 * 60 * 1000);

      await otpService.storeOTP(identifier, otp1, expiresAt);
      await otpService.storeOTP(identifier, otp2, expiresAt);

      const validation1 = await otpService.validateOTP(identifier, otp1);
      expect(validation1.valid).toBe(false);

      const validation2 = await otpService.validateOTP(identifier, otp2);
      expect(validation2.valid).toBe(true);
    });
  });

  describe('validateOTP', () => {
    it('should validate correct OTP', async () => {
      const identifier = 'test@example.com';
      const otp = '123456';
      const expiresAt = new Date(Date.now() + 10 * 60 * 1000);

      await otpService.storeOTP(identifier, otp, expiresAt);

      const validation = await otpService.validateOTP(identifier, otp);
      expect(validation.valid).toBe(true);
      expect(validation.expired).toBe(false);
      expect(validation.attemptsExceeded).toBe(false);
    });

    it('should reject incorrect OTP', async () => {
      const identifier = 'test@example.com';
      const otp = '123456';
      const wrongOtp = '654321';
      const expiresAt = new Date(Date.now() + 10 * 60 * 1000);

      await otpService.storeOTP(identifier, otp, expiresAt);

      const validation = await otpService.validateOTP(identifier, wrongOtp);
      expect(validation.valid).toBe(false);
    });

    it('should detect expired OTP', async () => {
      const identifier = 'test@example.com';
      const otp = '123456';
      const expiresAt = new Date(Date.now() - 1000); // Already expired

      await otpService.storeOTP(identifier, otp, expiresAt);

      const validation = await otpService.validateOTP(identifier, otp);
      expect(validation.valid).toBe(false);
      expect(validation.expired).toBe(true);
    });

    it('should return false for non-existent identifier', async () => {
      const validation = await otpService.validateOTP('nonexistent@example.com', '123456');
      expect(validation.valid).toBe(false);
      expect(validation.expired).toBe(false);
      expect(validation.attemptsExceeded).toBe(false);
    });

    it('should detect invalidated OTP', async () => {
      const identifier = 'test@example.com';
      const otp = '123456';
      const expiresAt = new Date(Date.now() + 10 * 60 * 1000);

      await otpService.storeOTP(identifier, otp, expiresAt);
      await otpService.invalidateOTP(identifier);

      const validation = await otpService.validateOTP(identifier, otp);
      expect(validation.valid).toBe(false);
      expect(validation.attemptsExceeded).toBe(true);
    });

    it('should detect max failed attempts exceeded', async () => {
      const identifier = 'test@example.com';
      const otp = '123456';
      const expiresAt = new Date(Date.now() + 10 * 60 * 1000);

      await otpService.storeOTP(identifier, otp, expiresAt);

      // Exceed max attempts
      for (let i = 0; i < OTP_CONFIG.MAX_FAILED_ATTEMPTS; i++) {
        await otpService.incrementFailedAttempts(identifier);
      }

      const validation = await otpService.validateOTP(identifier, otp);
      expect(validation.valid).toBe(false);
      expect(validation.attemptsExceeded).toBe(true);
    });
  });

  describe('invalidateOTP', () => {
    it('should invalidate an OTP', async () => {
      const identifier = 'test@example.com';
      const otp = '123456';
      const expiresAt = new Date(Date.now() + 10 * 60 * 1000);

      await otpService.storeOTP(identifier, otp, expiresAt);
      await otpService.invalidateOTP(identifier);

      const validation = await otpService.validateOTP(identifier, otp);
      expect(validation.valid).toBe(false);
      expect(validation.attemptsExceeded).toBe(true);
    });

    it('should handle invalidating non-existent identifier gracefully', async () => {
      await expect(otpService.invalidateOTP('nonexistent@example.com')).resolves.not.toThrow();
    });
  });

  describe('incrementFailedAttempts', () => {
    it('should increment failed attempts counter', async () => {
      const identifier = 'test@example.com';
      const otp = '123456';
      const expiresAt = new Date(Date.now() + 10 * 60 * 1000);

      await otpService.storeOTP(identifier, otp, expiresAt);

      const count1 = await otpService.incrementFailedAttempts(identifier);
      expect(count1).toBe(1);

      const count2 = await otpService.incrementFailedAttempts(identifier);
      expect(count2).toBe(2);
    });

    it('should auto-invalidate after max failed attempts', async () => {
      const identifier = 'test@example.com';
      const otp = '123456';
      const expiresAt = new Date(Date.now() + 10 * 60 * 1000);

      await otpService.storeOTP(identifier, otp, expiresAt);

      for (let i = 0; i < OTP_CONFIG.MAX_FAILED_ATTEMPTS; i++) {
        await otpService.incrementFailedAttempts(identifier);
      }

      const validation = await otpService.validateOTP(identifier, otp);
      expect(validation.attemptsExceeded).toBe(true);
    });

    it('should return 0 for non-existent identifier', async () => {
      const count = await otpService.incrementFailedAttempts('nonexistent@example.com');
      expect(count).toBe(0);
    });
  });

  describe('checkRateLimit', () => {
    it('should allow requests within rate limit', async () => {
      const identifier = 'test@example.com';

      for (let i = 0; i < OTP_CONFIG.RATE_LIMIT_REQUESTS; i++) {
        const exceeded = await otpService.checkRateLimit(identifier);
        expect(exceeded).toBe(false);
      }
    });

    it('should block requests exceeding rate limit', async () => {
      const identifier = 'test@example.com';

      // Use up the rate limit
      for (let i = 0; i < OTP_CONFIG.RATE_LIMIT_REQUESTS; i++) {
        await otpService.checkRateLimit(identifier);
      }

      // Next request should be blocked
      const exceeded = await otpService.checkRateLimit(identifier);
      expect(exceeded).toBe(true);
    });

    it('should track rate limits per identifier independently', async () => {
      const identifier1 = 'test1@example.com';
      const identifier2 = 'test2@example.com';

      // Use up rate limit for identifier1
      for (let i = 0; i < OTP_CONFIG.RATE_LIMIT_REQUESTS; i++) {
        await otpService.checkRateLimit(identifier1);
      }

      // identifier2 should still be allowed
      const exceeded = await otpService.checkRateLimit(identifier2);
      expect(exceeded).toBe(false);
    });
  });

  describe('OTP hashing', () => {
    it('should not store OTP in plain text', async () => {
      const identifier = 'test@example.com';
      const otp = '123456';
      const expiresAt = new Date(Date.now() + 10 * 60 * 1000);

      await otpService.storeOTP(identifier, otp, expiresAt);

      // Access internal store to verify hashing (this is a white-box test)
      const record = (otpService as any).otpStore.get(identifier);
      expect(record.otp).not.toBe(otp);
      expect(record.otp).toHaveLength(64); // SHA-256 produces 64 hex characters
    });
  });
});
