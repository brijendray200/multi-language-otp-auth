import { SessionStorage } from '../interfaces/LanguagePersistence';

/**
 * Minimal Storage interface for browser storage
 */
interface BrowserStorage {
  getItem(key: string): string | null;
  setItem(key: string, value: string): void;
  removeItem(key: string): void;
  clear(): void;
}

/**
 * Storage item with expiration metadata
 */
interface StorageItem {
  value: string;
  expiresAt: number | null; // Timestamp in milliseconds, null for no expiration
}

/**
 * Implementation of SessionStorage for browser session storage
 * Stores language preferences with optional expiration support
 */
export class SessionStorageImpl implements SessionStorage {
  private storage: BrowserStorage;

  /**
   * Create a new SessionStorage instance
   * @param storage - Browser storage object (localStorage or sessionStorage)
   */
  constructor(storage?: BrowserStorage) {
    // Use provided storage or default to localStorage if available
    if (storage) {
      this.storage = storage;
    } else if (typeof globalThis !== 'undefined' && (globalThis as any).window?.localStorage) {
      this.storage = (globalThis as any).window.localStorage;
    } else {
      // Fallback for non-browser environments (e.g., tests)
      this.storage = this.createInMemoryStorage();
    }
  }

  /**
   * Create an in-memory storage for non-browser environments
   */
  private createInMemoryStorage(): BrowserStorage {
    const store: Record<string, string> = {};
    return {
      getItem: (key: string) => store[key] || null,
      setItem: (key: string, value: string) => { store[key] = value; },
      removeItem: (key: string) => { delete store[key]; },
      clear: () => { Object.keys(store).forEach(k => delete store[k]); }
    };
  }

  /**
   * Set a value in session storage with optional expiration
   * @param key - Storage key
   * @param value - Value to store
   * @param expiresInDays - Optional expiration in days (default: 30 days for guest users)
   */
  set(key: string, value: string, expiresInDays?: number): void {
    const item: StorageItem = {
      value,
      expiresAt: expiresInDays 
        ? Date.now() + expiresInDays * 24 * 60 * 60 * 1000 
        : null
    };

    try {
      this.storage.setItem(key, JSON.stringify(item));
    } catch (error) {
      // Handle quota exceeded or other storage errors
      console.error('Failed to set item in storage:', error);
      throw new Error('Storage quota exceeded or storage unavailable');
    }
  }

  /**
   * Get a value from session storage
   * Returns null if key doesn't exist or value has expired
   * @param key - Storage key
   * @returns Stored value or null
   */
  get(key: string): string | null {
    try {
      const itemStr = this.storage.getItem(key);
      
      if (!itemStr) {
        return null;
      }

      const item: StorageItem = JSON.parse(itemStr);

      // Check if item has expired
      if (item.expiresAt !== null && Date.now() >= item.expiresAt) {
        // Remove expired item
        this.remove(key);
        return null;
      }

      return item.value;
    } catch (error) {
      // Handle JSON parse errors or storage access errors
      console.error('Failed to get item from storage:', error);
      return null;
    }
  }

  /**
   * Remove a value from session storage
   * @param key - Storage key
   */
  remove(key: string): void {
    try {
      this.storage.removeItem(key);
    } catch (error) {
      // Handle storage access errors
      console.error('Failed to remove item from storage:', error);
    }
  }

  /**
   * Clear all items from storage (useful for testing)
   */
  clear(): void {
    try {
      this.storage.clear();
    } catch (error) {
      console.error('Failed to clear storage:', error);
    }
  }
}
