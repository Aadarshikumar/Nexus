import { logger } from '../utils/logger.js';

interface RateLimitEntry {
  userId: string;
  action: string;
  timestamps: number[];
}

export class RateLimitService {
  private limits = new Map<string, number[]>(); // key: "userId:action" -> timestamps

  /**
   * Check if user has exceeded rate limit
   */
  async checkRateLimit(userId: string, action: string, limit: number, windowSeconds: number): Promise<boolean> {
    logger.debug('Checking rate limit...', { userId, action, limit, windowSeconds });

    try {
      const key = `${userId}:${action}`;
      const now = Date.now();
      const windowMs = windowSeconds * 1000;

      // Get existing timestamps
      let timestamps = this.limits.get(key) || [];

      // Remove timestamps older than window
      timestamps = timestamps.filter((t) => now - t < windowMs);

      // Check if limit exceeded
      if (timestamps.length >= limit) {
        logger.warn('Rate limit exceeded', { userId, action, currentCount: timestamps.length });
        return false;
      }

      // Add current timestamp
      timestamps.push(now);
      this.limits.set(key, timestamps);

      logger.debug('Rate limit check passed', { userId, action, currentCount: timestamps.length });

      return true;
    } catch (error) {
      logger.error('Failed to check rate limit', error);
      // Default to allow on error (fail open)
      return true;
    }
  }

  /**
   * Rate limit for API messages (100 per minute)
   */
  async checkMessageLimit(userId: string): Promise<boolean> {
    return this.checkRateLimit(userId, 'message', 100, 60);
  }

  /**
   * Rate limit for AI API calls (60 per minute - Gemini free tier)
   */
  async checkAILimit(userId: string): Promise<boolean> {
    return this.checkRateLimit(userId, 'ai', 60, 60);
  }

  /**
   * Get remaining AI calls for user in current minute
   */
  getAILimitRemaining(userId: string): number {
    const key = `${userId}:ai`;
    const now = Date.now();
    const windowMs = 60 * 1000; // 1 minute

    const timestamps = (this.limits.get(key) || []).filter((t) => now - t < windowMs);

    return Math.max(0, 60 - timestamps.length);
  }

  /**
   * Get when limit resets for user
   */
  getAILimitResetAt(userId: string): Date | null {
    const key = `${userId}:ai`;
    const now = Date.now();
    const windowMs = 60 * 1000;

    const timestamps = this.limits.get(key) || [];

    if (timestamps.length === 0) {
      return null;
    }

    // Find oldest timestamp
    const oldestTimestamp = Math.min(...timestamps);
    const resetTime = new Date(oldestTimestamp + windowMs);

    return resetTime;
  }

  /**
   * Rate limit for search requests (30 per minute)
   */
  async checkSearchLimit(userId: string): Promise<boolean> {
    return this.checkRateLimit(userId, 'search', 30, 60);
  }

  /**
   * Clean up old entries (call periodically)
   */
  cleanup() {
    const now = Date.now();
    const oneHourMs = 60 * 60 * 1000;

    for (const [key, timestamps] of this.limits.entries()) {
      const validTimestamps = timestamps.filter((t) => now - t < oneHourMs);

      if (validTimestamps.length === 0) {
        this.limits.delete(key);
      } else {
        this.limits.set(key, validTimestamps);
      }
    }

    logger.debug('Rate limit cleanup completed', { entriesRemaining: this.limits.size });
  }
}

// Start cleanup timer (every 30 minutes)
const rateLimitService = new RateLimitService();
setInterval(() => {
  rateLimitService.cleanup();
}, 30 * 60 * 1000);

export { rateLimitService };
