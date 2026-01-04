/**
 * Rate Limiter - Ensures sustained rates for trading (60/s) and general data (15/s)
 * Avoids Cloudflare throttling and IP bans
 */
export class RateLimiter {
  private sustainedRate: number;
  private interval: number;
  private tokens: number;
  private lastSync: number;

  constructor(sustainedRate: number, interval: number = 1.0) {
    this.sustainedRate = sustainedRate;
    this.interval = interval;
    this.tokens = sustainedRate;
    this.lastSync = Date.now();
  }

  async wait(): Promise<void> {
    while (true) {
      const now = Date.now();
      const elapsed = (now - this.lastSync) / 1000; // Convert to seconds
      this.tokens = Math.min(
        this.sustainedRate,
        this.tokens + elapsed * (this.sustainedRate / this.interval)
      );
      this.lastSync = now;
      if (this.tokens >= 1) {
        this.tokens -= 1;
        return;
      }
      await new Promise((resolve) => setTimeout(resolve, 10));
    }
  }
}

// Initialize Limiters
export const tradeLimiter = new RateLimiter(60, 1.0); // Sustained order limit
export const generalLimiter = new RateLimiter(15, 1.0); // General API limit

