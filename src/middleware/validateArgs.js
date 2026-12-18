import Ajv from 'ajv';
import { tools } from '../tools/index.js';
import { invalidRequest } from '../utils/errors.js';
import { normalizeId } from '../utils/text.js';

const ajv = new Ajv({ allErrors: false, strict: true });
const validators = new Map(tools.map((tool) => [tool.name, ajv.compile(tool.inputSchema)]));
const ID_ARGS = ['student_id', 'session_id'];

function isPlainObject(value) {
  return typeof value === 'object' && value !== null && !Array.isArray(value);
}

function describeSchemaError(error) {
  const field = error.instancePath.replace(/^\//, '');
  switch (error.keyword) {
    case 'additionalProperties':
      return `Unknown argument "${error.params.additionalProperty}".`;
    case 'required':
      return `Missing required argument "${error.params.missingProperty}".`;
    case 'enum':
      return `"${field}" must be one of: ${error.params.allowedValues.join(', ')}.`;
    case 'pattern':
      return `"${field}" is not in the expected format.`;
    default:
      return `"${field}" ${error.message}.`;
  }
}

export function validateArgs(req, res, next) {
  const rawArgs = req.body.args ?? {};
  if (!isPlainObject(rawArgs)) throw invalidRequest('args must be a JSON object.');

  const args = {};
  for (const [key, value] of Object.entries(rawArgs)) {
    if (value === null) continue;
    args[key] = ID_ARGS.includes(key) ? normalizeId(value) : value;
  }
  const validate = validators.get(req.tool.name);
  if (!validate(args)) {
    const detail = describeSchemaError(validate.errors[0]);
    throw invalidRequest(`${detail} See GET /tools for the arguments ${req.tool.name} accepts.`);
  }
  req.args = args;
  next();
}
