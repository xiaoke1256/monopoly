import { getLogger } from '../config/logger.js';

const logger = getLogger('ws.gameManage');

export const acceptPlyerApplyWs = {};

const inviteWsCallBacks = {};

export function sendToInviter(roomNo,sessionId,msg,callBack){
    logger.debug("roomNo:",roomNo,"sessionId:",sessionId,"msg:",msg)
    const ws = acceptPlyerApplyWs[roomNo];
    //console.log("ws:",ws)
    inviteWsCallBacks[sessionId] = callBack;
    ws.send(msg)
}

/** 邀请者接受玩家申请 */
export const acceptPlyerApply = (ws, req) => {
    const { roomNo } = req.query;
    if (!roomNo) {
        logger.error('缺少必要参数: roomNo');
        ws.close(1008, '缺少必要参数');
        return;
    }
    logger.info('邀请者连接成功 roomNo:', roomNo);
    ws.send(`连接成功 roomNo:${roomNo}`);
    acceptPlyerApplyWs[roomNo] = ws;

    ws.on('message', (msg) => {
        logger.debug('收到邀请者消息:', msg);
        try {
            const response = JSON.parse(msg);
            const sessionId = response.sessionId;
            if (!inviteWsCallBacks[sessionId]){
                logger.error("no call back function :",sessionId);
                return;
            }
            const result = inviteWsCallBacks[sessionId](response)
            if ( result && result instanceof Promise ){
                result.then((data)=>{
                    logger.info("data:",data);
                    delete inviteWsCallBacks[sessionId]
                }).catch((error)=>{ 
                    logger.error(error);
                    delete inviteWsCallBacks[sessionId]
                });
            }else{
                delete inviteWsCallBacks[sessionId]
            }
        } catch (e) {
            logger.error('消息解析失败:', msg, e);
        }
    });

    ws.on('close', () => {
        logger.info('邀请者连接关闭 roomNo:', roomNo);
        delete acceptPlyerApplyWs[roomNo];
    });
}

const acceptInviterNoticeWs = {};

const inviterWsCallBacks = {};

export function sendToInvitee(roomNo,msg,callBack){
    logger.debug("in sendToInvitee, roomNo:",roomNo,"msg:",msg)
    inviterWsCallBacks[roomNo] = callBack;
    logger.debug("acceptInviterNoticeWs[roomNo]:",acceptInviterNoticeWs[roomNo]);
    if (acceptInviterNoticeWs[roomNo]) {
        for (const ws of acceptInviterNoticeWs[roomNo]){
            ws.send(msg)
        }
    }
}

/* 用于受邀者接收邀请人通知的ws */
export const acceptInviterNotice = (ws, req) => {
    const { roomNo,sessionId } = req.query;
    if (!roomNo || !sessionId ) {
        logger.error('缺少必要参数 roomNo:',roomNo,'sessionId:',sessionId);
        ws.close(1008, '缺少必要参数 roomNo,sessionId');
        return;
    }

    if(!acceptInviterNoticeWs[roomNo]){
        acceptInviterNoticeWs[roomNo] = [ws];
    }else{
        acceptInviterNoticeWs[roomNo].push(ws);
    }
    ws.send(`连接成功 roomNo:${roomNo},sessionId:${sessionId}`);

    ws.on('message', (msg) => {
        logger.debug('收到邀请者消息:', msg);
        try {
            const response = JSON.parse(msg);
            if(!inviterWsCallBacks[roomNo]){
                logger.error("no call back function :",roomNo);
                return;
            }
            const result = inviterWsCallBacks[roomNo](response)
            if ( result && result instanceof Promise ){
                result.then((data)=>{
                    logger.info("data:",data);
                    delete inviterWsCallBacks[roomNo]
                }).catch((error)=>{ 
                    logger.error(error);
                    delete inviterWsCallBacks[roomNo]
                });
            }else{
                delete inviterWsCallBacks[roomNo]
            }
        } catch (e) {
            logger.error('消息解析失败:', msg, e);
        }
    });

    ws.on('close', () => {
        logger.info('受邀者连接关闭 roomNo,sessionId:', roomNo,sessionId);
        if (!acceptInviterNoticeWs[roomNo]){
            logger.error('该ws没有保存');
            return;
        }
        let index = acceptInviterNoticeWs[roomNo].indexOf(ws);
        if (index !== -1) {
            acceptInviterNoticeWs[roomNo].splice(index, 1);
        }else{
            logger.error('该ws没有保存');
            return;
        }
        if (acceptInviterNoticeWs[roomNo].length===0){
            delete acceptInviterNoticeWs[roomNo]
        }
    });


}
