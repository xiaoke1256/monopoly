
import {
    acceptPlyerApply,
    acceptInviterNotice
} from './ws/gameManageWs.js'
import { 
    listenMainMsg,
    listenDiceMsg,
    listenCashBoxModalMsg,
    listenCashBoxMsg,
    listenSecurityCompanyMsg,
    listenCellSelectorMsg,
    listenChanceMsg,
    listenBankruptMsg,
    listenSuccessMsg,
    listenPayRentMsg,
    listenPayForPropertyMsg,
    listenQuestionMsg
} from "./ws/gameWs.js";
import { getLogger } from './config/logger.js';

const logger = getLogger('ws.socket');

export function initWebSocket(app){
    app.ws('/ws',(ws, req)=>{
        logger.info('Websocket has Connected!');
    });
    app.ws('/ws/gm/invite',acceptPlyerApply);
    app.ws('/ws/gm/invitee',acceptInviterNotice);
    
    app.ws('/ws/game/main',listenMainMsg);
    app.ws('/ws/game/dice',listenDiceMsg);
    app.ws('/ws/game/cashBoxModal',listenCashBoxModalMsg);
    app.ws('/ws/game/cashBox',listenCashBoxMsg);
    app.ws('/ws/game/securityCompany',listenSecurityCompanyMsg);
    app.ws('/ws/game/cellSelector',listenCellSelectorMsg);
    app.ws('/ws/game/chance',listenChanceMsg);
    app.ws('/ws/game/bankrupt',listenBankruptMsg);
    app.ws('/ws/game/success',listenSuccessMsg);
    app.ws('/ws/game/payRent',listenPayRentMsg);
    app.ws('/ws/game/payForProperty',listenPayForPropertyMsg);
    app.ws('/ws/game/question',listenQuestionMsg);
}