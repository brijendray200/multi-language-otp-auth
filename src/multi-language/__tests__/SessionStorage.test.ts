import { SessionStorageImpl } from '../services/SessionStorageImpl';
import { STORAGE_KEYS } from '../constants';

describe('SessionStorage', () => {
  let sessionStorage: SessionStorageImpl;
  let mockStorage: {
    getItem: jest.Mock;
    setItem: jest.Mock;
    removeItem: jest.Mock;
    clear: jest.Mock;
  };

  beforeEach(() => {
    // Create a mock storage object
    const store: Record<string, string> = {};
    mockStorage = {
      getItem: jest.fn((key: string) => store[key] || null),
      setItem: jest.fn((key: string, value: string) => {
        store[key] = value;
      }),
      removeItem: jest.fn((key: string) => {
        delete store[key];
      }),
      clear: jest.fn(() => {
        Object.keys(store).forEach(key => delete store[key]);
      })
    };

    sessionStorage = new SessionStorageImpl(mockStorage);
  });

  describe('set', () => {
    it('should store a value without expiration', () => {
      const key = 'test_key';
      const value = 'test_value';

      sessionStorage.set(key, value);

      expect(mockStorage.setItem).toHaveBeenCalledWith(
        key,
        expect.stringContaining(value)
      );
    });

    it('should store a value with expiration', () => {
      const key = 'test_key';
      const value = 'test_value';
      const expiresInDays = 30;

      sessionStorage.set(key, value, expiresInDays);

      expect(mockStorage.setItem).toHaveBeenCalled();
      const storedValue = (mockStorage.setItem as jest.Mock).mock.calls[0][1];
      const parsed = JSON.parse(storedValue);
      
      expect(parsed.value).toBe(value);
      expect(parsed.expiresAt).not.toBeNull();
      expect(typeof parsed.expiresAt).toBe('number');
    });

    it('should calculate correct expiration timestamp', () => {
      const key = 'test_key';
      const value = 'test_value';
      const expiresInDays = 30;
      const now = Date.now();

      sessionStorage.set(key, value, expiresInDays);

      const storedValue = (mockStorage.setItem as jest.Mock).mock.calls[0][1];
      const parsed = JSON.parse(storedValue);
      
      const expectedExpiry = now + expiresInDays * 24 * 60 * 60 * 1000;
      // Allow 1 second tolerance for test execution time
      expect(parsed.expiresAt).toBeGreaterThanOrEqual(expectedExpiry - 1000);
      expect(parsed.expiresAt).toBeLessThanOrEqual(expectedExpiry + 1000);
    });

    it('should throw error when storage quota is exceeded', () => {
      const key = 'test_key';
      const value = 'test_value';

      // Mock quota exceeded error
      (mockStorage.setItem as jest.Mock).mockImplementation(() => {
        throw new Error('QuotaExceededError');
      });

      expect(() => sessionStorage.set(key, value)).toThrow('Storage quota exceeded or storage unavailable');
    });

    it('should store language preference with default expiration', () => {
      const key = STORAGE_KEYS.LANGUAGE_PREFERENCE;
      const language = 'fr';

      sessionStorage.set(key, language, STORAGE_KEYS.GUEST_LANGUAGE_EXPIRY_DAYS);

      expect(mockStorage.setItem).toHaveBeenCalled();
      const storedValue = (mockStorage.setItem as jest.Mock).mock.calls[0][1];
      const parsed = JSON.parse(storedValue);
      
      expect(parsed.value).toBe(language);
      expect(parsed.expiresAt).not.toBeNull();
    });
  });

  describe('get', () => {
    it('should retrieve a stored value', () => {
      const key = 'test_key';
      const value = 'test_value';

      sessionStorage.set(key, value);
      const retrieved = sessionStorage.get(key);

      expect(retrieved).toBe(value);
    });

    it('should return null for non-existent key', () => {
      const retrieved = sessionStorage.get('nonexistent_key');
      expect(retrieved).toBeNull();
    });

    it('should return null for expired value', () => {
      const key = 'test_key';
      const value = 'test_value';
      
      // Manually store an expired item
      const expiredItem = {
        value,
        expiresAt: Date.now() - 1000 // Expired 1 second ago
      };
      mockStorage.setItem(key, JSON.stringify(expiredItem));

      const retrieved = sessionStorage.get(key);
      expect(retrieved).toBeNull();
    });

    it('should remove expired items when accessed', () => {
      const key = 'test_key';
      const value = 'test_value';
      
      // Manually store an expired item
      const expiredItem = {
        value,
        expiresAt: Date.now() - 1000
      };
      mockStorage.setItem(key, JSON.stringify(expiredItem));

      sessionStorage.get(key);

      expect(mockStorage.removeItem).toHaveBeenCalledWith(key);
    });

    it('should retrieve non-expired value', () => {
      const key = 'test_key';
      const value = 'test_value';
      
      // Store an item that expires in the future
      const futureItem = {
        value,
        expiresAt: Date.now() + 10000 // Expires in 10 seconds
      };
      mockStorage.setItem(key, JSON.stringify(futureItem));

      const retrieved = sessionStorage.get(key);
      expect(retrieved).toBe(value);
    });

    it('should handle corrupted JSON gracefully', () => {
      const key = 'test_key';
      
      // Store invalid JSON
      mockStorage.setItem(key, 'invalid json {');

      const retrieved = sessionStorage.get(key);
      expect(retrieved).toBeNull();
    });

    it('should retrieve value without expiration', () => {
      const key = 'test_key';
      const value = 'test_value';
      
      const item = {
        value,
        expiresAt: null
      };
      mockStorage.setItem(key, JSON.stringify(item));

      const retrieved = sessionStorage.get(key);
      expect(retrieved).toBe(value);
    });
  });

  describe('remove', () => {
    it('should remove a stored value', () => {
      const key = 'test_key';
      const value = 'test_value';

      sessionStorage.set(key, value);
      sessionStorage.remove(key);

      expect(mockStorage.removeItem).toHaveBeenCalledWith(key);
      expect(sessionStorage.get(key)).toBeNull();
    });

    it('should handle removing non-existent key gracefully', () => {
      expect(() => sessionStorage.remove('nonexistent_key')).not.toThrow();
    });

    it('should handle storage errors gracefully', () => {
      const key = 'test_key';
      
      // Mock storage error
      (mockStorage.removeItem as jest.Mock).mockImplementation(() => {
        throw new Error('Storage error');
      });

      expect(() => sessionStorage.remove(key)).not.toThrow();
    });
  });

  describe('clear', () => {
    it('should clear all stored values', () => {
      sessionStorage.set('key1', 'value1');
      sessionStorage.set('key2', 'value2');
      sessionStorage.set('key3', 'value3');

      sessionStorage.clear();

      expect(mockStorage.clear).toHaveBeenCalled();
    });

    it('should handle storage errors gracefully', () => {
      // Mock storage error
      (mockStorage.clear as jest.Mock).mockImplementation(() => {
        throw new Error('Storage error');
      });

      expect(() => sessionStorage.clear()).not.toThrow();
    });
  });

  describe('expiration edge cases', () => {
    it('should handle zero expiration days', () => {
      const key = 'test_key';
      const value = 'test_value';

      sessionStorage.set(key, value, 0);

      const storedValue = (mockStorage.setItem as jest.Mock).mock.calls[0][1];
      const parsed = JSON.parse(storedValue);
      
      // 0 days means expires immediately
      expect(parsed.expiresAt).toBeLessThanOrEqual(Date.now());
    });

    it('should handle very large expiration days', () => {
      const key = 'test_key';
      const value = 'test_value';
      const expiresInDays = 365 * 10; // 10 years

      sessionStorage.set(key, value, expiresInDays);

      const storedValue = (mockStorage.setItem as jest.Mock).mock.calls[0][1];
      const parsed = JSON.parse(storedValue);
      
      expect(parsed.expiresAt).toBeGreaterThan(Date.now());
    });

    it('should handle item expiring exactly now', () => {
      const key = 'test_key';
      const value = 'test_value';
      
      const item = {
        value,
        expiresAt: Date.now()
      };
      mockStorage.setItem(key, JSON.stringify(item));

      // Item expires exactly now, should be considered expired
      const retrieved = sessionStorage.get(key);
      expect(retrieved).toBeNull();
    });
  });

  describe('guest user language preference', () => {
    it('should store guest language preference with 30-day expiration', () => {
      const language = 'es';
      
      sessionStorage.set(
        STORAGE_KEYS.LANGUAGE_PREFERENCE,
        language,
        STORAGE_KEYS.GUEST_LANGUAGE_EXPIRY_DAYS
      );

      const retrieved = sessionStorage.get(STORAGE_KEYS.LANGUAGE_PREFERENCE);
      expect(retrieved).toBe(language);
    });

    it('should persist guest preference for 30 days', () => {
      const language = 'hi';
      const now = Date.now();
      
      sessionStorage.set(
        STORAGE_KEYS.LANGUAGE_PREFERENCE,
        language,
        STORAGE_KEYS.GUEST_LANGUAGE_EXPIRY_DAYS
      );

      const storedValue = (mockStorage.setItem as jest.Mock).mock.calls[0][1];
      const parsed = JSON.parse(storedValue);
      
      const expectedExpiry = now + 30 * 24 * 60 * 60 * 1000;
      expect(parsed.expiresAt).toBeGreaterThanOrEqual(expectedExpiry - 1000);
      expect(parsed.expiresAt).toBeLessThanOrEqual(expectedExpiry + 1000);
    });
  });
});
