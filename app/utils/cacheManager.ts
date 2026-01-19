import logger from './logger';

// Default cache expiration is 5 minutes
const DEFAULT_CACHE_EXPIRATION = 5 * 60 * 1000;

// Cache entry type definition
interface CacheEntry<T> {
  data: T;
  timestamp: number;
}

/**
 * Generic cache manager for any data type
 * Simplifies caching and retrieval with expiration handling
 */
class CacheManager<T> {
  private cache: Map<string, CacheEntry<T>>;
  private expirationTime: number;
  private cacheName: string;

  /**
   * Creates a new cache manager
   * @param cacheName Name of this cache (for logging)
   * @param expirationTime Time in milliseconds before cache entries expire
   */
  constructor(cacheName: string, expirationTime: number = DEFAULT_CACHE_EXPIRATION) {
    this.cache = new Map<string, CacheEntry<T>>();
    this.expirationTime = expirationTime;
    this.cacheName = cacheName;
  }

  /**
   * Set data in the cache
   * @param key Cache key
   * @param data Data to store
   */
  set(key: string, data: T): void {
    logger.debug(`🔄 CACHE [${this.cacheName}]: Storing data for key "${key}"`);
    this.cache.set(key, {
      data,
      timestamp: Date.now()
    });
  }

  /**
   * Get data from the cache if it exists and hasn't expired
   * @param key Cache key
   * @returns The cached data or null if not found or expired
   */
  get(key: string): T | null {
    const entry = this.cache.get(key);
    const now = Date.now();

    if (!entry) {
      logger.debug(`🔄 CACHE [${this.cacheName}]: No data found for key "${key}"`);
      return null;
    }

    if (now - entry.timestamp > this.expirationTime) {
      logger.debug(`🔄 CACHE [${this.cacheName}]: Data expired for key "${key}"`);
      // Optionally remove the expired data
      this.cache.delete(key);
      return null;
    }

    logger.debug(`🔄 CACHE [${this.cacheName}]: Using cached data for key "${key}"`);
    return entry.data;
  }

  /**
   * Clear all cache entries or a specific entry
   * @param key Optional key to clear specific entry
   */
  clear(key?: string): void {
    if (key) {
      logger.debug(`🔄 CACHE [${this.cacheName}]: Clearing data for key "${key}"`);
      this.cache.delete(key);
    } else {
      logger.debug(`🔄 CACHE [${this.cacheName}]: Clearing entire cache`);
      this.cache.clear();
    }
  }

  /**
   * Get or set data with a retrieval function
   * @param key Cache key
   * @param fetchFn Function to call if data isn't in cache
   * @returns The cached or newly fetched data
   */
  async getOrSet(key: string, fetchFn: () => Promise<T>): Promise<T | null> {
    const cachedData = this.get(key);
    
    if (cachedData) {
      return cachedData;
    }
    
    logger.debug(`🔄 CACHE [${this.cacheName}]: Fetching fresh data for key "${key}"`);
    try {
      const freshData = await fetchFn();
      if (freshData) {
        this.set(key, freshData);
      }
      return freshData;
    } catch (error) {
      logger.error(`Error fetching data for ${this.cacheName}:`, error);
      return null;
    }
  }
}

// Create and export common cache instances
export const restaurantCache = new CacheManager<any>('Restaurants');
export const menuCache = new CacheManager<any>('Menus');
export const postsCache = new CacheManager<any>('Posts');

export default CacheManager; 