import { Request, Response, NextFunction } from 'express';
import * as Sentry from '@sentry/node';
import { logger } from '../utils/logger.js';

/**
 * Global error handling middleware
 * To be implemented in Week 1
 */
export function errorHandler(err: Error, req: Request, res: Response, next: NextFunction) {
  logger.error('Error caught by error handler', err);

  // Capture error in Sentry
  Sentry.captureException(err);

  // Send error response
  res.status(500).json({
    error: 'Internal Server Error',
    message: process.env.NODE_ENV === 'development' ? err.message : undefined,
  });
}

/**
 * 404 handler for undefined routes
 */
export function notFoundHandler(req: Request, res: Response) {
  res.status(404).json({
    error: 'Not Found',
    message: `Route ${req.method} ${req.path} not found`,
  });
}
