import { getCurrentUser } from "../utils/security.js";
import Log from '../models/Logs.js';
import { success, fail } from '../utils/response.js';
import { getLogger } from '../config/logger.js';

const logger = getLogger('controller.system');

export const saveLog = async (req, res)=>{
    try {
        const logTime = Date.now();
        const {sessionId, id:userId} = getUserInfo(req)||{};
        const {logContent,level='info'} = req.body;
        const log = await Log.create({sessionId,userId,logContent,level,logTime});
        return success(res, { logId: log._id });
    } catch (error) {
        logger.error('Error saving log:', error);
        return fail(res, 'INTERNAL_ERROR', error.message, 500);
    }
};

const getUserInfo = (req) => {
    try {
        const user = getCurrentUser(req);
        return user;
    } catch (error) {
        logger.error('Error getting user info:', error);
        return null;
    }
}
