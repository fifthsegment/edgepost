import type { ErrorHandler } from 'hono';
import { HTTPException } from 'hono/http-exception';
import { ZodError } from 'zod';
import { ERROR_CODES, HTTP_STATUS } from '@edgepost/shared';

export const errorHandler: ErrorHandler = (err, c) => {
  console.error('Error:', err);

  if (err instanceof HTTPException) {
    return c.json({
      success: false,
      error: {
        code: ERROR_CODES.INTERNAL_ERROR,
        message: err.message,
      },
    }, err.status);
  }

  if (err instanceof ZodError) {
    const details: Record<string, string[]> = {};
    err.errors.forEach((e) => {
      const path = e.path.join('.');
      if (!details[path]) details[path] = [];
      details[path].push(e.message);
    });

    return c.json({
      success: false,
      error: {
        code: ERROR_CODES.VALIDATION_ERROR,
        message: 'Validation failed',
        details,
      },
    }, HTTP_STATUS.BAD_REQUEST);
  }

  return c.json({
    success: false,
    error: {
      code: ERROR_CODES.INTERNAL_ERROR,
      message: 'Internal server error',
    },
  }, HTTP_STATUS.INTERNAL_SERVER_ERROR);
};
