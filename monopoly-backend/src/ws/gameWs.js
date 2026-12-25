import { getCurrentSession } from "../utils/security.js";
import Game from '../models/Game.js';
import { getLogger } from '../config/logger.js';

const logger = getLogger('ws.game');

const queryCurrentGame = async (req)=> {
    const session = await getCurrentSession(req)

    if(!session.gameId){
        throw new Error("还未选择游戏");
        //return res.status(400).json({ message:'未选择游戏.' });
    }

    const game = await Game.findById(session.gameId);
    if (!game) {
        throw new Error("cannot find the game.");
    }
    return game;
}

const createWsHandle = (wsHolder,name)=>{
    const wsName = name?name:'gameWebSocket';
    return  async (ws, req) => {

        logger.info(`${wsName} is connecting...`)

        const game = await queryCurrentGame(req);
        const gameId = game._id;

        if(wsHolder[gameId]){
            wsHolder[gameId].push(ws);
        }else{
            wsHolder[gameId]=[ws];
        }

        logger.info(`${wsName} 连接成功:`, gameId);
        ws.send(`${wsName} 连接成功:${gameId}`);


        ws.on('message', (msg) => {
            logger.debug('收到页面消息:', msg);
            try {
                const response = JSON.parse(msg);
                if(wsHolder[gameId]){
                    for(const toWs of wsHolder[gameId]){
                        if(toWs===ws){
                            //防止自己发给自己，引起死循环
                            logger.debug(`${wsName} 跳过自己发给自己。`)
                            continue;
                        }
                        toWs.send(msg);
                        logger.debug(`${wsName} 发送了消息`)
                    }
                }
                
            } catch (e) {
                logger.error(`${wsName}消息解析失败:`, msg, e);
            }

        });

        ws.on('close', () => {
            logger.info(`${wsName} 连接关闭 gameId:`, gameId);
            if (!wsHolder[gameId]){
                logger.error('该ws没有保存');
                return;
            }
            const index = wsHolder[gameId].indexOf(ws);
            if (index !== -1) {
                wsHolder[gameId].splice(index, 1);
            }else{
                logger.error('该ws没有保存');
                return;
            }
            if (wsHolder[gameId].length===0){
                delete wsHolder[gameId]
            }
            
        });
    }
}

const gameMainWs = {}

export const sendMainWsMsg = (gameId,msg) => {
    if (gameMainWs[gameId]) {
        for (const ws of gameMainWs[gameId]){
            ws.send(msg)
        }
    }
}

export const listenMainMsg = createWsHandle(gameMainWs,'mainWs')

const gameDiceWs = {};

export const sendDiceWsMsg = (gameId,msg) => {
    if(!gameDiceWs[gameId] ||gameDiceWs[gameId].length==0 ) {
        logger.debug("ws未保存");
    }
    if (gameDiceWs[gameId]) {
        for (const ws of gameDiceWs[gameId]){
            ws.send(msg)
        }
    }
}

export const listenDiceMsg = createWsHandle(gameDiceWs,'diceWs')

const gameCashBoxModalWs = {};

export const listenCashBoxModalMsg = createWsHandle(gameCashBoxModalWs,'cashBoxModalWs')

const gameCashBoxWs = {};

export const listenCashBoxMsg = createWsHandle(gameCashBoxWs,'cashBoxWs')

const gameSecurityCompanyWs = {};

export const listenSecurityCompanyMsg = createWsHandle(gameSecurityCompanyWs,'securityCompanyWs')

const gameCellSelectorWs = {};

export const listenCellSelectorMsg = createWsHandle(gameCellSelectorWs,'cellSelectorWs')

const gameChanceWs = {};

export const listenChanceMsg = createWsHandle(gameChanceWs,'chanceWs')

const acceptBankruptWs = {};

export const listenBankruptMsg = createWsHandle(acceptBankruptWs,'bankruptWs')

const successWs = {};

export const listenSuccessMsg = createWsHandle(successWs,'successWs')

const payRentWs = {};

export const listenPayRentMsg = createWsHandle(payRentWs,'payRentWs')

const payForPropertyWs = {};

export const listenPayForPropertyMsg = createWsHandle(payForPropertyWs,'payForPropertyWs')

const questionWs = {};

export const listenQuestionMsg = createWsHandle(questionWs,'questionWs')