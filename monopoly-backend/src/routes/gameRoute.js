import { Router } from 'express';
import { dice,
    getCurrentGame,
    getCurrentRoomNo,
    getCurrentDice,
    movePlayer,
    getPlayers,
    onArrived,
    endTurn,
    getPayForPropertyEvent,
    payForPropertyAndEndTurn,
    getPayForUpgradePropertyEvent,
    payForUpgradePropertyAndEndTurn,
    getPayRentEvent,
    payRentAndEndTurn,
    getCurrentMap,
    getPlayerStatus,
    getMoney,
    getCurrentMessage,
    getCurrentQuestion,
    getCurrentChance,
    payForMessage,
    consumeMessage,
    consumeChance,
    answerQuestion,
    payForSecurityCompany,
    cancelSecurityCompany,
    exchange,
    cancelBuyPropertyAndEndTurn,
    cancelUpgradePropertyAndEndTurn,
    getBankruptInfo,
    getBankruptInfos,
    bankrupt,
    getFinalPlayer,
    hasRoleOperPermission,
    getPlayerInfo,
    getCurrentPlayerIndex,
    isObserver
 } from '../controllers/gameController.js';

import { sendMsgToMain,
    sendStartDiceMsg
 } from '../controllers/gameWsController.js';
import { asyncHandler } from '../utils/asyncHandler.js';

const gameRouter = new Router();   

gameRouter.post('/dice', asyncHandler(dice));
gameRouter.get('/current', asyncHandler(getCurrentGame));
gameRouter.get('/current/room-no', asyncHandler(getCurrentRoomNo));
gameRouter.get('/player-status', asyncHandler(getPlayerStatus));
gameRouter.get('/dice-value', asyncHandler(getCurrentDice));
gameRouter.get('/hasRolePermission', asyncHandler(hasRoleOperPermission));

gameRouter.get('/players',asyncHandler(getPlayers));
gameRouter.get('/players/currentIndex',asyncHandler(getCurrentPlayerIndex));
gameRouter.post('/player/:playerIndex/move', asyncHandler(movePlayer));
gameRouter.get('/player/:playerIndex/arrived', asyncHandler(onArrived));
gameRouter.get('/player/:playerIndex/payForPropertyEvent', asyncHandler(getPayForPropertyEvent));
gameRouter.post('/player/:playerIndex/payForProperty', asyncHandler(payForPropertyAndEndTurn));
gameRouter.post('/player/:playerIndex/cancelForProperty', asyncHandler(cancelBuyPropertyAndEndTurn));
gameRouter.get('/player/:playerIndex/payForUpgradePropertyEvent', asyncHandler(getPayForUpgradePropertyEvent));
gameRouter.post('/player/:playerIndex/payForUpgradeProperty', asyncHandler(payForUpgradePropertyAndEndTurn));
gameRouter.post('/player/:playerIndex/cancelUpgradeProperty',asyncHandler(cancelUpgradePropertyAndEndTurn));
gameRouter.get('/player/:playerIndex/payRentEvent',asyncHandler(getPayRentEvent));
gameRouter.post('/player/:playerIndex/payRent', asyncHandler(payRentAndEndTurn));
gameRouter.post('/player/:playerIndex/endTurn', asyncHandler(endTurn));
gameRouter.post('/player/:playerIndex/payForSecurityCompany', asyncHandler(payForSecurityCompany));
gameRouter.post('/player/:playerIndex/cancelSecurityCompany',asyncHandler(cancelSecurityCompany));
gameRouter.get('/map', asyncHandler(getCurrentMap));
gameRouter.get('/player/:playerIndex/money', asyncHandler(getMoney));
gameRouter.get('/player/:playerIndex/message', asyncHandler(getCurrentMessage));
gameRouter.get('/player/:playerIndex/question', asyncHandler(getCurrentQuestion));
gameRouter.get('/player/:playerIndex/chance', asyncHandler(getCurrentChance));
gameRouter.post('/player/:playerIndex/payForMessage', asyncHandler(payForMessage));
gameRouter.post('/player/:playerIndex/consumeMessage', asyncHandler(consumeMessage));
gameRouter.post('/player/:playerIndex/consumeChance',asyncHandler(consumeChance));
gameRouter.post('/player/:playerIndex/answerQuestion', asyncHandler(answerQuestion));
gameRouter.post('/player/:playerIndex/exchange', asyncHandler(exchange));
gameRouter.get('/player/:playerIndex/bankrupt',asyncHandler(getBankruptInfo));
gameRouter.get('/bankrupt-infos',asyncHandler(getBankruptInfos));
gameRouter.post('/player/:playerIndex/bankrupt', asyncHandler(bankrupt));
gameRouter.get('/player/final', asyncHandler(getFinalPlayer));

gameRouter.get('/player/:playerIndex',asyncHandler(getPlayerInfo));

gameRouter.get('/isObserver',asyncHandler(isObserver));

//以下与 websocket有关
gameRouter.post('/ws/sendToMain', asyncHandler(sendMsgToMain));
gameRouter.post('/ws/sendStartDice', asyncHandler(sendStartDiceMsg));


export default gameRouter;
