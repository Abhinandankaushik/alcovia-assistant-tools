import Ajv from 'ajv';
import { assertRoleAllowed, resolveCaller } from './policies/access.policy.js';
import { invalidRequest, notFound, toErrorResponse, ToolError } from './utils/errors.js';
import { normalizeId } from './utils/text.js';
import { tools } from './tools/index.js';

const ajv = new Ajv({ allErrors: false, strict: true });
const ID_ARGS = ['student_id', 'session_id'];

const registry = new Map(
  tools.map((tool) => [tool.name, { ...tool, validate: ajv.compile(tool.inputSchema) }]),
);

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

function prepareArgs(tool, rawArgs) {
  if (rawArgs === undefined || rawArgs === null) rawArgs = {};
  if (!isPlainObject(rawArgs)) throw invalidRequest('args must be a JSON object.');

  const args = {};
  for (const [key, value] of Object.entries(rawArgs)) {
    if (value === null) continue;
    args[key] = ID_ARGS.includes(key) ? normalizeId(value) : value;
  }
  if (!tool.validate(args)) {
    const detail = describeSchemaError(tool.validate.errors[0]);
    throw invalidRequest(`${detail} See GET /tools for the arguments ${tool.name} accepts.`);
  }
  return args;
}

export function listTools() {
  return tools.map(({ name, description, inputSchema }) => ({
    name,
    description,
    input_schema: inputSchema,
  }));
}

export function runTool(store, name, body) {
  try {
    const tool = registry.get(name);
    if (!tool) throw notFound(`Unknown tool "${name}". Call GET /tools for the list.`);
    if (!isPlainObject(body)) throw invalidRequest('Body must be a JSON object with caller_id, role and args.');

    const caller = resolveCaller(store.data, body);
    assertRoleAllowed(tool, caller);
    const args = prepareArgs(tool, body.args);
    return { ok: true, data: tool.handler({ store, data: store.data, caller }, args) };
  } catch (error) {
    if (error instanceof ToolError) return toErrorResponse(error);
    throw error;
  }
}
