import { resolveCaller } from '../policies/access.policy.js';
import { invalidRequest } from '../utils/errors.js';

export function authenticate(req, res, next) {
  const body = req.body;
  if (typeof body !== 'object' || body === null || Array.isArray(body)) {
    throw invalidRequest('Body must be a JSON object with caller_id, role and args.');
  }
  req.caller = resolveCaller(req.app.locals.store.data, body);
  next();
}
