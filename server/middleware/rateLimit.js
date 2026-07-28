/**
 * Simple in-memory rate limiter for public endpoints.
 * Limits requests per IP address within a time window.
 */

const ipRequests = new Map();

// Clean up old entries every 5 minutes
setInterval(() => {
  const now = Date.now();
  for (const [ip, data] of ipRequests.entries()) {
    if (now - data.windowStart > 120000) {
      ipRequests.delete(ip);
    }
  }
}, 300000);

/**
 * Creates a rate limiting middleware.
 * @param {number} maxRequests - Maximum requests allowed in the window
 * @param {number} windowMs - Time window in milliseconds
 */
export function rateLimit(maxRequests = 5, windowMs = 60000) {
  return (req, res, next) => {
    const ip = req.ip || req.connection.remoteAddress || 'unknown';
    const now = Date.now();

    if (!ipRequests.has(ip)) {
      ipRequests.set(ip, { count: 1, windowStart: now });
      return next();
    }

    const data = ipRequests.get(ip);

    // Reset window if expired
    if (now - data.windowStart > windowMs) {
      data.count = 1;
      data.windowStart = now;
      return next();
    }

    // Check limit
    if (data.count >= maxRequests) {
      const retryAfter = Math.ceil((data.windowStart + windowMs - now) / 1000);
      return res.status(429).json({
        error: 'Too many submissions. Please try again later.',
        retryAfter,
      });
    }

    data.count++;
    next();
  };
}
