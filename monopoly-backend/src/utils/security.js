import jwt from 'jsonwebtoken';
import {JWT_SECRET,SESSION_TTL_MS} from '../config/securityConfig.js';
import Session from '../models/Session.js';
import { getLogger } from '../config/logger.js';

const logger = getLogger('utils.security');

export function getCurrentUser(req){
    //console.log("req.headers:",req.headers);
    let authHeader = req.headers.authorization;

    if (!authHeader && req.query?.token) {
      authHeader = `Bearer ${req.query.token}`;
    }

    if (!authHeader || !authHeader.startsWith('Bearer ')) {
      throw new Error("未提供有效的认证令牌");
    }

    const token = authHeader.split(' ')[1];
    let userInfo;
    try {
      logger.debug("token:",token,"JWT_SECRET:",JWT_SECRET)
      userInfo = jwt.verify(token, JWT_SECRET);
      return userInfo;
    } catch (err) {
      logger.error('JWT verify error:', err);
      throw new Error("令牌无效或已过期");
    }

    // userInfo 包含 { id, username, nickname, sessionId, iat, exp }
    // const { id: userId, username, nickname, sessionId } = userInfo;
}

export async function getCurrentSession(req){
  const user = getCurrentUser(req)
  const { sessionId, id:userId} = user;
  //console.log("sessionId, userId:",sessionId, userId);
  const session = await Session.findOne({ sessionId, userId });
  //TODO 每次访问一次就把过期时间延后一次
  const expiresAt = new Date(new Date().getTime() + SESSION_TTL_MS);
  session.expiresAt = expiresAt;
  await session.save()
  return session;
}