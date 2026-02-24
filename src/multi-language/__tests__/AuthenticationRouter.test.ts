import { AuthenticationRouterImpl } from '../services/AuthenticationRouterImpl';
import { EmailVerifierImpl } from '../services/EmailVerifierImpl';
import { MobileVerifierImpl } from '../services/MobileVerifierImpl';
import { OTPServiceImpl } from '../services/OTPServiceImpl';
import { SupportedLanguage } from '../types';

describe('AuthenticationRouter', () => {
  let router: AuthenticationRouterImpl;
  let emailVerifier: EmailVerifierImpl;
  let mobileVerifier: MobileVerifierImpl;

  beforeEach(() => {
    const otpService = new OTPServiceImpl();
    emailVerifier = new EmailVerifierImpl(otpService);
    mobileVerifier = new MobileVerifierImpl(otpService);
    router = new AuthenticationRouterImpl(emailVerifier, mobileVerifier);
  });

  describe('routeAuthentication', () => {
    it('should route French to EmailVerifier', () => {
      const strategy = router.routeAuthentication('fr');
      expect(strategy).toBe(emailVerifier);
    });

    it('should route Spanish to MobileVerifier', () => {
      const strategy = router.routeAuthentication('es');
      expect(strategy).toBe(mobileVerifier);
    });

    it('should route Hindi to MobileVerifier', () => {
      const strategy = router.routeAuthentication('hi');
      expect(strategy).toBe(mobileVerifier);
    });

    it('should route Portuguese to MobileVerifier', () => {
      const strategy = router.routeAuthentication('pt');
      expect(strategy).toBe(mobileVerifier);
    });

    it('should route Chinese to MobileVerifier', () => {
      const strategy = router.routeAuthentication('zh');
      expect(strategy).toBe(mobileVerifier);
    });

    it('should route English to MobileVerifier', () => {
      const strategy = router.routeAuthentication('en');
      expect(strategy).toBe(mobileVerifier);
    });

    it('should return AuthenticationStrategy interface for all languages', () => {
      const languages: SupportedLanguage[] = ['es', 'hi', 'pt', 'zh', 'fr', 'en'];
      
      languages.forEach(lang => {
        const strategy = router.routeAuthentication(lang);
        expect(strategy).toBeDefined();
        expect(typeof strategy.requestOTP).toBe('function');
        expect(typeof strategy.verifyOTP).toBe('function');
      });
    });
  });
});
