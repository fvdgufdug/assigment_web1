export function errorHandler(err, req, res, next) {
  const requestId = req.requestId || 'unknown';

  if (err instanceof SyntaxError && err.status === 400 && 'body' in err) {
    return res.status(400).json({
      error: 'Bad Request',
      message: 'Request body must be valid JSON',
      requestId
    });
  }

  if (err.type === 'entity.too.large') {
    return res.status(413).json({
      error: 'Payload Too Large',
      message: 'Request body exceeds size limit',
      requestId
    });
  }

  if (err.status && err.status < 500) {
    if (err.allow) {
      res.set('Allow', err.allow.join(', '));
    }
    const payload = {
      error: err.title || 'Error',
      message: err.message,
      requestId
    };
    if (err.details) {
      payload.details = err.details;
    }
    return res.status(err.status).json(payload);
  }

  console.error(`[${requestId}]`, err);
  res.status(500).json({
    error: 'Internal Server Error',
    message: 'An unexpected error occurred',
    requestId
  });
}
