// eslint-disable-next-line no-unused-vars -- Express needs the 4-arg signature to treat this as an error handler
const errorHandler = (err, req, res, next) => {
  let error = { ...err };
  error.message = err.message;

  // CORS error
  if (err.message === 'Not allowed by CORS') {
    return res.status(403).json({
      success: false,
      message: 'Not allowed by CORS'
    });
  }

  // Malformed JSON or oversized payload
  if (err.type === 'entity.parse.failed') {
    error = { message: 'Invalid JSON request body', statusCode: 400 };
  }

  if (err.type === 'entity.too.large') {
    error = { message: 'Request payload is too large', statusCode: 413 };
  }

  // Mongoose bad ObjectId
  if (err.name === 'CastError') {
    const message = 'Invalid resource identifier';
    error = { message, statusCode: 400 };
  }

  // Mongoose duplicate key
  if (err.code === 11000) {
    const message = 'Duplicate field value entered';
    error = { message, statusCode: 400 };
  }

  // Mongoose validation error
  if (err.name === 'ValidationError') {
    const message = Object.values(err.errors).map(val => val.message).join(', ');
    error = { message, statusCode: 400 };
  }

  // JWT errors
  if (err.name === 'JsonWebTokenError') {
    const message = 'Invalid token';
    error = { message, statusCode: 401 };
  }

  if (err.name === 'TokenExpiredError') {
    const message = 'Token expired';
    error = { message, statusCode: 401 };
  }

  const statusCode = err.status || err.statusCode || error.statusCode || 500;

  // Never leak internal error text (DB/driver/library messages) to clients in production.
  const isProd = process.env.NODE_ENV === 'production';
  if (statusCode >= 500 && process.env.NODE_ENV !== 'test') {
    console.error('Unhandled server error:', err?.message || err);
  }
  const message = isProd && statusCode >= 500 ? 'Server Error' : (error.message || 'Server Error');

  res.status(statusCode).json({
    success: false,
    ...(typeof err.code === 'string' && { code: err.code }),
    message,
    ...(process.env.NODE_ENV === 'development' && { stack: err.stack })
  });
};

module.exports = errorHandler;
