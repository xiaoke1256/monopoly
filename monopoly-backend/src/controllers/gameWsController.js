import { sendMainWsMsg, sendDiceWsMsg } from "../ws/gameWs.js";
import { getCurrentSession } from "../utils/security.js";
import { success, fail } from '../utils/response.js';

export const sendMsgToMain = async (req, res)=>{
    try {
        const session = await getCurrentSession(req)
        const sessionId = session.sessionId;
        const msg = JSON.stringify({...req.body, sessionId});
        sendMainWsMsg(session.gameId, msg);
        return success(res, { message: 'message send success!' });
    } catch (error) {
        console.error('Error sending msg to main:', error);
        return fail(res, 'WS_SEND_ERROR', error.message, 500);
    }
}

export const sendStartDiceMsg = async (req, res)=>{
    try {
        const session = await getCurrentSession(req)
        const sessionId = session.sessionId;
        const msg = JSON.stringify({action:'startDice', message:'开始掷骰子', sessionId});
        console.log("准备发送消息：", msg);
        sendDiceWsMsg(session.gameId, msg);
        return success(res, { message: 'message send success!' });
    } catch (error) {
        console.error('Error sending start dice msg:', error);
        return fail(res, 'WS_SEND_ERROR', error.message, 500);
    }
}
