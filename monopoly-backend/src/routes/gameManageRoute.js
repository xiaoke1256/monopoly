import { Router } from 'express';
import { getValidGames,
    startExistGame,
    createGame,
    generateRoomNo,
    getGameInfoByTempRoomNo,
    postPayerToInviter } from '../controllers/gameManageController.js';
import { asyncHandler } from '../utils/asyncHandler.js';

const gameManageRouter = new Router();   

gameManageRouter.get('/validGames', asyncHandler(getValidGames));
gameManageRouter.post('/startExistGame',asyncHandler(startExistGame));
gameManageRouter.post('/createGame',asyncHandler(createGame));
gameManageRouter.post('/generateRoomNo',asyncHandler(generateRoomNo));
gameManageRouter.get('/gameInfoByTempRoomNo',asyncHandler(getGameInfoByTempRoomNo));
gameManageRouter.post('/invite/payer',asyncHandler(postPayerToInviter));


export default gameManageRouter;