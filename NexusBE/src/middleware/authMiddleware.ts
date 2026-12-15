import { Request, Response, NextFunction } from 'express';
import { authService } from '../services/authService.js';
import { logger } from '../utils/logger.js';

declare global {
  namespace Express {
    interface Request {
      user?: {
        id: string;
        email: string;
      };
    }
  }
}

/**
 * Authenticate requests using JWT token
 */
export function authMiddleware(req: Request, res: Response, next: NextFunction) {
  try {
    const authHeader = req.headers.authorization;
    const cookieHeader = req.headers.cookie || '';
    const cookieToken = cookieHeader
      .split(';')
      .map((part) => part.trim())
      .find((part) => part.startsWith('authToken='))
      ?.split('=')[1];

    const bearerToken = authHeader && authHeader.startsWith('Bearer ')
      ? authHeader.substring(7)
      : null;

    const token = bearerToken || cookieToken;

    if (!token) {
      return res.status(401).json({ error: 'Missing or invalid authorization header' });
    }

    const payload = authService.verifyToken(token);

    req.user = {
      id: payload.sub,
      email: payload.email,
    };

    next();
  } catch (error) {
    logger.error('Authentication failed', error);
    res.status(401).json({ error: 'Unauthorized' });
  }
}

/**
 * Optional authentication - allows unauthenticated requests but validates token if present
 */
export function optionalAuthMiddleware(req: Request, res: Response, next: NextFunction) {
  try {
    const authHeader = req.headers.authorization;
    const cookieHeader = req.headers.cookie || '';
    const cookieToken = cookieHeader
      .split(';')
      .map((part) => part.trim())
      .find((part) => part.startsWith('authToken='))
      ?.split('=')[1];

    const token = authHeader && authHeader.startsWith('Bearer ')
      ? authHeader.substring(7)
      : cookieToken;

    if (token) {
      const payload = authService.verifyToken(token);
      req.user = {
        id: payload.sub,
        email: payload.email,
      };
    }

    next();
  } catch (error) {
    logger.debug('Optional auth failed, continuing without user', error);
    next();
  }
}
