import jwt from 'jsonwebtoken';
import { env } from '../config/env.js';
import { AppError } from './errorHandler.js';

function extractBearerToken(req) {
  const header = req.headers.authorization;
  if (header && header.startsWith('Bearer ')) {
    return header.slice(7).trim();
  }
  return null;
}

export function requireCustomerAuth(req, _res, next) {
  if (!env.jwtSecret) {
    return next(
      new AppError(503, 'AUTH_NOT_CONFIGURED', 'Customer authentication secret is not configured.')
    );
  }
  const token = extractBearerToken(req);
  if (!token) {
    return next(new AppError(401, 'UNAUTHORIZED', 'Authentication required.'));
  }
  try {
    const payload = jwt.verify(token, env.jwtSecret);
    if (payload.scope !== 'customer') {
      return next(new AppError(403, 'FORBIDDEN', 'Invalid token scope.'));
    }
    req.customer = payload;
    next();
  } catch {
    next(new AppError(401, 'INVALID_TOKEN', 'Session expired or invalid.'));
  }
}

export function requireAdminAuth(req, _res, next) {
  if (!env.adminJwtSecret) {
    return next(
      new AppError(503, 'ADMIN_AUTH_NOT_CONFIGURED', 'Admin authentication secret is not configured.')
    );
  }
  const token = extractBearerToken(req);
  if (!token) {
    return next(new AppError(401, 'ADMIN_UNAUTHORIZED', 'Admin authentication required.'));
  }
  try {
    const payload = jwt.verify(token, env.adminJwtSecret);
    if (payload.scope !== 'admin') {
      return next(new AppError(403, 'ADMIN_FORBIDDEN', 'Invalid admin token scope.'));
    }
    req.admin = payload;
    next();
  } catch {
    next(new AppError(401, 'ADMIN_INVALID_TOKEN', 'Admin session expired or invalid.'));
  }
}

export function requireRole(...allowedRoles) {
  return (req, _res, next) => {
    if (!req.admin) {
      return next(new AppError(401, 'ADMIN_UNAUTHORIZED', 'Admin authentication required.'));
    }
    if (!allowedRoles.includes(req.admin.role)) {
      return next(new AppError(403, 'INSUFFICIENT_PERMISSIONS', 'You do not have permission for this action.'));
    }
    next();
  };
}
