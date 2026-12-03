// Small helper: throw httpError(404, 'Deck not found') and the error handler sends it.
module.exports = function httpError(status, message) {
  const err = new Error(message);
  err.status = status;
  return err;
};
