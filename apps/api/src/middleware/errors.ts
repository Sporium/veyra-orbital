import type { Context, ErrorHandler, NotFoundHandler } from 'hono';
import type { ContentfulStatusCode } from 'hono/utils/http-status';
import { ZodError } from 'zod';
import { ERROR_STATUS, type ErrorCode } from '@veyra/shared';
import { AppError } from '../lib/app-error';
import type { AppEnv } from '../types';

export function errorResponse(
  c: Context<AppEnv>,
  code: ErrorCode,
  message: string,
  extra: Record<string, unknown> = {},
  headers: Record<string, string> = {},
): Response {
  for (const [name, value] of Object.entries(headers)) c.header(name, value);
  return c.json(
    { error: { code, message, ...extra, requestId: c.get('requestId') } },
    ERROR_STATUS[code] as ContentfulStatusCode,
  );
}

export function zodDetails(error: ZodError): { path: string; message: string }[] {
  return error.issues.map((issue) => ({ path: issue.path.join('.'), message: issue.message }));
}

export const onError: ErrorHandler<AppEnv> = (err, c) => {
  if (err instanceof AppError) {
    return errorResponse(c, err.code, err.message, err.extra, err.headers);
  }
  if (err instanceof ZodError) {
    return errorResponse(c, 'VALIDATION_FAILED', 'Some fields need attention.', {
      details: zodDetails(err),
    });
  }
  c.get('logger').error('unhandled_error', {
    requestId: c.get('requestId'),
    name: err.name,
    message: err.message,
  });
  return errorResponse(c, 'INTERNAL', 'Something went wrong on our side.');
};

export const onNotFound: NotFoundHandler<AppEnv> = (c) =>
  errorResponse(c, 'NOT_FOUND', 'That endpoint does not exist.');
