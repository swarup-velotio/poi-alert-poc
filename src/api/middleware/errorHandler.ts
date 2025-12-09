import { Request, Response, NextFunction } from 'express';
import { ZodError } from 'zod';
import { logger } from '../../utils/logger';

/**
 * Global error handler middleware
 */
export function errorHandler(
  error: Error,
  _req: Request,
  res: Response,
  _next: NextFunction
): void {
  logger.error('Request error', { error: error.message, stack: error.stack });

  if (error instanceof ZodError) {
    res.status(400).json({
      error: 'Validation error',
      details: error.errors
    });
    return;
  }

  if (error.message.includes('not found')) {
    res.status(404).json({
      error: error.message
    });
    return;
  }

  res.status(500).json({
    error: 'Internal server error',
    message: error.message
  });
}

