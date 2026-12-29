import { Router } from 'express';
import { getAllMaps, getMapById, getDefaultMap } from '../controllers/mapController.js';
import { asyncHandler } from '../utils/asyncHandler.js';

const mapRouter = new Router();

mapRouter.get('/all', asyncHandler(getAllMaps));
mapRouter.get('/default', asyncHandler(getDefaultMap));
mapRouter.get('/:id', asyncHandler(getMapById));

export default mapRouter;