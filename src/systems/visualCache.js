/* ═══════════════════════════════════════════════════════════ */
/* VISUAL CACHE — Persist & retrieve generated visuals       */
/* ═══════════════════════════════════════════════════════════ */

const CACHE_PREFIX = 'sr_visual_';
const MAX_CACHE_ENTRIES = 100;

/**
 * In-memory LRU cache backed by sessionStorage
 */
class VisualCache {
  constructor() {
    this.memCache = new Map();
    this.accessOrder = [];
  }

  /**
   * Generate a deterministic cache key
   */
  _key(type, id) {
    return `${CACHE_PREFIX}${type}_${id}`;
  }

  /**
   * Store a visual (base64 image data or gradient CSS)
   */
  set(type, id, data) {
    const key = this._key(type, id);

    // Evict oldest if at capacity
    if (this.memCache.size >= MAX_CACHE_ENTRIES) {
      const oldest = this.accessOrder.shift();
      if (oldest) {
        this.memCache.delete(oldest);
        try { sessionStorage.removeItem(oldest); } catch {}
      }
    }

    this.memCache.set(key, data);
    this.accessOrder = this.accessOrder.filter(k => k !== key);
    this.accessOrder.push(key);

    // Persist to sessionStorage (base64 images can be large, so catch quota errors)
    try {
      sessionStorage.setItem(key, typeof data === 'string' ? data : JSON.stringify(data));
    } catch (e) {
      // QuotaExceededError — evict half the cache and retry
      if (e.name === 'QuotaExceededError') {
        this._evictHalf();
        try { sessionStorage.setItem(key, typeof data === 'string' ? data : JSON.stringify(data)); } catch {}
      }
    }
  }

  /**
   * Retrieve a cached visual
   */
  get(type, id) {
    const key = this._key(type, id);

    // Check memory first
    if (this.memCache.has(key)) {
      this.accessOrder = this.accessOrder.filter(k => k !== key);
      this.accessOrder.push(key);
      return this.memCache.get(key);
    }

    // Check sessionStorage
    try {
      const stored = sessionStorage.getItem(key);
      if (stored) {
        this.memCache.set(key, stored);
        this.accessOrder.push(key);
        return stored;
      }
    } catch {}

    return null;
  }

  /**
   * Check if a visual is cached
   */
  has(type, id) {
    const key = this._key(type, id);
    if (this.memCache.has(key)) return true;
    try { return sessionStorage.getItem(key) !== null; } catch { return false; }
  }

  /**
   * Remove a specific cached visual
   */
  remove(type, id) {
    const key = this._key(type, id);
    this.memCache.delete(key);
    this.accessOrder = this.accessOrder.filter(k => k !== key);
    try { sessionStorage.removeItem(key); } catch {}
  }

  /**
   * Clear all cached visuals
   */
  clear() {
    this.memCache.clear();
    this.accessOrder = [];
    try {
      Object.keys(sessionStorage).forEach(key => {
        if (key.startsWith(CACHE_PREFIX)) sessionStorage.removeItem(key);
      });
    } catch {}
  }

  /**
   * Get cache statistics
   */
  stats() {
    return {
      memoryEntries: this.memCache.size,
      maxEntries: MAX_CACHE_ENTRIES,
      types: [...new Set(this.accessOrder.map(k => k.replace(CACHE_PREFIX, '').split('_')[0]))],
    };
  }

  _evictHalf() {
    const half = Math.floor(this.accessOrder.length / 2);
    const toEvict = this.accessOrder.splice(0, half);
    toEvict.forEach(key => {
      this.memCache.delete(key);
      try { sessionStorage.removeItem(key); } catch {}
    });
  }
}

// Global singleton
export const visualCache = new VisualCache();

/**
 * Helper: get or generate a visual with caching
 */
export async function getCachedVisual(type, id, generateFn) {
  const cached = visualCache.get(type, id);
  if (cached) return { data: cached, fromCache: true };

  const data = await generateFn();
  if (data) visualCache.set(type, id, data);
  return { data, fromCache: false };
}

export default visualCache;
