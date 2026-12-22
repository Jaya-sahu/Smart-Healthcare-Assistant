import jwt from 'jsonwebtoken';

/**
 * Authentication Middleware
 * Validates the JWT Bearer token from the Authorization header.
 * Attaches authenticated user's ID to req.user.
 */
export const requireAuth = (req, res, next) => {
  const authHeader = req.headers.authorization;

  if (!authHeader || !authHeader.startsWith('Bearer ')) {
    return res.status(401).json({
      error: 'Unauthorized',
      message: 'Access denied. No Bearer token provided in Authorization header.'
    });
  }

  const token = authHeader.slice(7).trim();
  if (!token) {
    return res.status(401).json({
      error: 'Unauthorized',
      message: 'Access denied. No Bearer token provided in Authorization header.'
    });
  }

  const secret = process.env.JWT_SECRET;
  if (!secret || !secret.trim()) {
    console.error('[Auth Error] JWT_SECRET is not defined in server environment variables.');
    return res.status(500).json({
      error: 'Internal Server Error',
      message: 'Authentication service configuration error.'
    });
  }

  try {
    const decoded = jwt.verify(token, secret);
    req.user = { id: decoded.id, _id: decoded.id };
    next();
  } catch (error) {
    if (error.name === 'TokenExpiredError') {
      return res.status(401).json({
        error: 'Unauthorized',
        message: 'Authentication token has expired. Please log in again.'
      });
    }

    return res.status(401).json({
      error: 'Unauthorized',
      message: 'Invalid authentication token.'
    });
  }
};
