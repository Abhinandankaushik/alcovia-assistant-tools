import { notFound as notFoundError, toErrorResponse } from '../utils/errors.js';

export function notFound(req, res) {
  res.status(404).json(toErrorResponse(notFoundError(`No route ${req.method} ${req.path}.`)));
}
