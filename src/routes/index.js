import { Router } from 'express';
import { health, listTools, reset } from '../controllers/system.controller.js';
import { callTool } from '../controllers/tool.controller.js';
import { authenticate } from '../middleware/authenticate.js';
import { authorize } from '../middleware/authorize.js';
import { findTool } from '../middleware/findTool.js';
import { validateArgs } from '../middleware/validateArgs.js';

export const router = Router();

router.get('/', health);
router.get('/tools', listTools);
router.post('/tools/:name', findTool, authenticate, authorize, validateArgs, callTool);
router.post('/reset', reset);
