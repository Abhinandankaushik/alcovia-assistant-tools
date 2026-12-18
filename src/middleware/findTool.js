import { findTool as lookupTool } from '../tools/index.js';
import { notFound } from '../utils/errors.js';

export function findTool(req, res, next) {
  const tool = lookupTool(req.params.name);
  if (!tool) throw notFound(`Unknown tool "${req.params.name}". Call GET /tools for the list.`);
  req.tool = tool;
  next();
}
