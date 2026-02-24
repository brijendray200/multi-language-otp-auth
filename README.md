# Multi-Language Support System

A comprehensive multi-language support system with OTP-based authentication for secure language switching. Built with TypeScript and thoroughly tested with property-based testing.

## Features

✅ **6 Languages Supported**
- English (en) - Mobile OTP
- Spanish (es) - Mobile OTP  
- Hindi (hi) - Mobile OTP
- Portuguese (pt) - Mobile OTP
- Chinese (zh) - Mobile OTP
- French (fr) - Email OTP

✅ **Smart Authentication Routing**
- Automatic authentication method selection based on language
- Email verification for French
- Mobile verification for all other languages

✅ **Secure OTP System**
- 6-digit OTP generation
- 10-minute expiration
- Rate limiting (5 requests per hour)
- Failed attempt tracking (max 3 attempts)
- Account lockout protection

✅ **Translation Engine**
- Pre-configured translations for common UI elements
- Custom translation registration
- Fallback support for missing translations
- Page-level translation support

✅ **Language Persistence**
- Session storage for guest users
- Profile storage for authenticated users
- Automatic preference saving

## Quick Start

### Installation

```bash
npm install
```

### Basic Usage

```typescript
import {
  AuthenticationRouterImpl,
  OTPServiceImpl,
  EmailVerifierImpl,
  MobileVerifierImpl,
  TranslationEngineImpl,
  LANGUAGE_AUTH_METHOD
} from './src/multi-language';

// Initialize services
const otpService = new OTPServiceImpl();
const emailVerifier = new EmailVerifierImpl(otpService);
const mobileVerifier = new MobileVerifierImpl(otpService);
const authRouter = new AuthenticationRouterImpl(emailVerifier, mobileVerifier);
const translationEngine = new TranslationEngineImpl();

// Switch to French (requires email verification)
const strategy = authRouter.routeAuthentication('fr');
const result = await strategy.requestOTP('user@example.com');

// Get translated text
const welcome = translationEngine.getTranslation('welcome', 'fr'); // "Bienvenue"
```

## Project Structure

```
src/
├── multi-language/
│   ├── types.ts                    # Core TypeScript types
│   ├── constants.ts                # Configuration constants
│   ├── index.ts                    # Main exports
│   ├── interfaces/                 # Service interfaces
│   │   ├── OTPService.ts
│   │   ├── AuthenticationRouter.ts
│   │   ├── EmailVerifier.ts
│   │   ├── MobileVerifier.ts
│   │   ├── TranslationEngine.ts
│   │   └── LanguagePersistence.ts
│   ├── services/                   # Service implementations
│   │   ├── OTPServiceImpl.ts
│   │   ├── AuthenticationRouterImpl.ts
│   │   ├── EmailVerifierImpl.ts
│   │   ├── MobileVerifierImpl.ts
│   │   ├── TranslationEngineImpl.ts
│   │   ├── LanguagePersistenceImpl.ts
│   │   └── SessionStorageImpl.ts
│   ├── test-utils/                 # Testing utilities
│   │   ├── pbt-config.ts
│   │   └── arbitraries.ts
│   └── __tests__/                  # Test files
examples/
├── usage-example.ts                # Complete usage example
└── web-integration.html            # Web UI demo
docs/
└── API.md                          # Comprehensive API documentation
```

## Examples

### 1. Run the Demo

```bash
npm run build
node dist/examples/usage-example.js
```

### 2. Open Web Demo

Open `examples/web-integration.html` in your browser to see an interactive demo with:
- Language selector UI
- OTP verification flow
- Real-time translation updates
- Visual feedback for authentication

### 3. Language Switching Flow

```typescript
// Step 1: User selects a language
const targetLanguage = 'es'; // Spanish

// Step 2: Get authentication method
const authMethod = LANGUAGE_AUTH_METHOD[targetLanguage]; // 'mobile'

// Step 3: Get authentication strategy
const strategy = authRouter.routeAuthentication(targetLanguage);

// Step 4: Request OTP
const otpResult = await strategy.requestOTP('+1234567890');
console.log(`OTP sent, expires at: ${otpResult.expiresAt}`);

// Step 5: User enters OTP
const verification = await strategy.verifyOTP('+1234567890', '123456');

// Step 6: Update UI with translations
if (verification.success) {
  const welcomeText = translationEngine.getTranslation('welcome', 'es');
  console.log(welcomeText); // "Bienvenido"
}
```

## Testing

This project uses property-based testing with [fast-check](https://github.com/dubzzz/fast-check) for comprehensive test coverage.

```bash
# Run all tests
npm test

# Run tests in watch mode
npm run test:watch

# Run tests with coverage
npm run test:coverage
```

**Test Coverage:**
- ✅ 94 tests passing
- ✅ Property-based tests with 100+ iterations
- ✅ Edge case validation
- ✅ Security constraint verification

## API Documentation

See [docs/API.md](docs/API.md) for comprehensive API documentation including:
- Detailed method signatures
- Usage examples for all services
- Error handling patterns
- Integration guides for React, Vue, and other frameworks
- Security best practices

## Configuration

### OTP Settings

```typescript
import { OTP_CONFIG } from './src/multi-language';

OTP_CONFIG.LENGTH                    // 6 digits
OTP_CONFIG.EXPIRATION_MINUTES        // 10 minutes
OTP_CONFIG.MAX_FAILED_ATTEMPTS       // 3 attempts
OTP_CONFIG.RATE_LIMIT_REQUESTS       // 5 requests
OTP_CONFIG.RATE_LIMIT_WINDOW_HOURS   // 1 hour
OTP_CONFIG.LOCKOUT_DURATION_HOURS    // 1 hour
```

### Language Authentication Methods

```typescript
import { LANGUAGE_AUTH_METHOD } from './src/multi-language';

LANGUAGE_AUTH_METHOD.fr  // 'email'
LANGUAGE_AUTH_METHOD.es  // 'mobile'
LANGUAGE_AUTH_METHOD.hi  // 'mobile'
// ... etc
```

## Development

```bash
# Build the project
npm run build

# Lint the code
npm run lint

# Watch mode for development
npm run test:watch
```

## Architecture Highlights

- **Interface-based design** for easy mocking and testing
- **Strategy pattern** for authentication routing
- **Dependency injection** for flexible service composition
- **Property-based testing** for robust validation
- **Type-safe** with full TypeScript support
- **Extensible** translation system

## Security Features

1. **OTP Security**
   - Time-based expiration
   - Hashed storage (production-ready)
   - Single-use tokens

2. **Rate Limiting**
   - Request throttling
   - Account lockout protection
   - Window-based tracking

3. **Input Validation**
   - Email format validation
   - Mobile number format validation
   - OTP format validation

4. **Error Handling**
   - Graceful degradation
   - Detailed error messages
   - Attempt tracking

## Browser Support

The web integration example works in all modern browsers:
- Chrome/Edge 90+
- Firefox 88+
- Safari 14+

## Requirements

- Node.js 18+
- TypeScript 5+
- npm or yarn

## License

MIT

## Contributing

Contributions are welcome! Please ensure:
- All tests pass
- Code follows TypeScript best practices
- New features include tests
- Documentation is updated

## Support

For issues, questions, or contributions, please refer to the documentation in the `docs/` folder.
