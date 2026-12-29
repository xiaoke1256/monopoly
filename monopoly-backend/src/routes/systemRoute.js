import { Router } from 'express';
import { saveLog } from '../controllers/systemController.js';
import { asyncHandler } from '../utils/asyncHandler.js';

const logsRouter = new Router();   

logsRouter.post('/log', asyncHandler(saveLog));

export default logsRouter;
