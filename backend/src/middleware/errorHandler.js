export class AppError extends Error {
  constructor(statusCode, code, message, details = null) {
    super(message);
    this.statusCode = statusCode;
    this.code = code;
    this.details = details;
  }
}

export function notFoundHandler(req, res) {
  res.status(404).json({
    success: false,
    error: {
      code: 'NOT_FOUND',
      message: `Route not found: ${req.method} ${req.originalUrl}`,
    },
  });
}

export function errorHandler(err, req, res, _next) {
  if (err && err.type === 'entity.too.large') {
    return res.status(413).json({
      success: false,
      error: {
        code: 'PAYLOAD_TOO_LARGE',
        message: 'Uploaded file is too large. Images max 10 MB, Videos max 50 MB.',
      },
    });
  }
  const statusCode = err instanceof AppError ? err.statusCode : 500;
  const code = err instanceof AppError ? err.code : 'INTERNAL_SERVER_ERROR';
  const message =
    statusCode >= 500 && process.env.NODE_ENV === 'production'
      ? 'An unexpected error occurred.'
      : err.message || 'An unexpected error occurred.';

  if (statusCode >= 500) {
    console.error('[API ERROR]', { method: req.method, path: req.originalUrl, err: err.message });
  }

  const payload = {
    success: false,
    error: { code, message },
  };

  if (err instanceof AppError && err.details) {
    payload.error.details = err.details;
  }

  res.status(statusCode).json(payload);
}

export function sendSuccess(res, data, meta = undefined, statusCode = 200) {
  const body = { success: true, data };
  if (meta !== undefined) {
    body.meta = meta;
  }
  return res.status(statusCode).json(body);
}
