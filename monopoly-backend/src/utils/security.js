import jwt from 'jsonwebtoken';
import {JWT_SECRET,SESSION_TTL_MS} from '../config/securityConfig.js';
import Session from '../models/Session.js';
import { getLogger } from '../config/logger.js';

const logger = getLogger('utils.security');

/**
 * 需要重新登录的异常。
 * 用于 token 缺失 / 无效 / 过期 / session 被踢下线等场景，
 * 上游可通过 instanceof RequireLoginError 识别并统一返回 401 给前端。
 */
export class RequireLoginError extends Error {
  constructor(message = "登录已失效，请重新登录") {
    super(message);
    this.name = 'RequireLoginError';
    // 确保 instanceof 在 ES Module 转译后仍可靠
    Object.setPrototypeOf(this, RequireLoginError.prototype);
  }
}

export function getCurrentUser(req){
    //console.log("req.headers:",req.headers);
    let authHeader = req.headers.authorization;

    if (!authHeader && req.query?.token) {
      authHeader = `Bearer ${req.query.token}`;
    }

    if (!authHeader || !authHeader.startsWith('Bearer ')) {
      throw new RequireLoginError("未提供有效的认证令牌");
    }

    const token = authHeader.split(' ')[1];
    let userInfo;
    try {
      logger.debug("token:",token,"JWT_SECRET:",JWT_SECRET)
      userInfo = jwt.verify(token, JWT_SECRET);
      return userInfo;
    } catch (err) {
      logger.error('JWT verify error:', err);
      throw new RequireLoginError("令牌无效或已过期");
    }

    // userInfo 包含 { id, username, nickname, sessionId, iat, exp }
    // const { id: userId, username, nickname, sessionId } = userInfo;
}

export async function getCurrentSession(req){
  const user = getCurrentUser(req)
  const { sessionId, id:userId} = user;
  //console.log("sessionId, userId:",sessionId, userId);
  const session = await Session.findOne({ sessionId, userId });
  // 被踢下线 / 已过期的旧 session 在库中查不到，返回明确错误而非 500
  if (!session) {
    throw new RequireLoginError("登录已失效，请重新登录");
  }
  //TODO 每次访问一次就把过期时间延后一次
  const expiresAt = new Date(new Date().getTime() + SESSION_TTL_MS);
  session.expiresAt = expiresAt;
  await session.save()
  return session;
}