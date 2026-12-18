import { assertRoleAllowed } from '../policies/access.policy.js';

export function authorize(req, res, next) {
  assertRoleAllowed(req.tool, req.caller);
  next();
}
