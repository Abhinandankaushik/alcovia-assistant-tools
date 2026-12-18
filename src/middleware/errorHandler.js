import { invalidRequest, toErrorResponse, ToolError } from '../utils/errors.js';

export function errorHandler(err, req, res, next) {
  if (err instanceof ToolError) return res.json(toErrorResponse(err));
  if (err.type === 'entity.parse.failed') {
    return res.status(400).json(toErrorResponse(invalidRequest('Body is not valid JSON.')));
  }
  console.error(err);
  res.status(500).json(toErrorResponse(invalidRequest('Unexpected server error. Do not retry the same call.')));
}
