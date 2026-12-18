export class ToolError extends Error {
  constructor(code, message) {
    super(message);
    this.code = code;
  }
}

export const forbidden = (message) => new ToolError('forbidden', message);
export const notFound = (message) => new ToolError('not_found', message);
export const invalidRequest = (message) => new ToolError('invalid_request', message);
export const needsClarification = (message) => new ToolError('needs_clarification', message);

export function toErrorResponse(error) {
  return { ok: false, error: { code: error.code, message: error.message } };
}
