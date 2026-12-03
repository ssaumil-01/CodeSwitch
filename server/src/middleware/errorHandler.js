// One place that turns any thrown error into a JSON response.
const { ZodError } = require('zod');

// eslint-disable-next-line no-unused-vars
module.exports = function errorHandler(err, req, res, next) {
  if (err instanceof ZodError) {
    return res.status(400).json({
      error: 'Validation failed',
      details: err.issues.map((i) => ({ field: i.path.join('.') || '(body)', message: i.message })),
    });
  }
  if (err.name === 'CastError') return res.status(404).json({ error: 'Not found' }); // malformed ObjectId
  if (err.type === 'entity.parse.failed') return res.status(400).json({ error: 'Invalid JSON body' });
  if (err.type === 'entity.too.large') return res.status(413).json({ error: 'Request body too large' });
  if (err.status) return res.status(err.status).json({ error: err.message });

  if (process.env.NODE_ENV !== 'test') console.error(err);
  res.status(500).json({ error: 'Something went wrong' });
};
