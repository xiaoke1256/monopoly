import bcrypt from 'bcryptjs';
import jwt from 'jsonwebtoken';
import { randomUUID } from 'crypto';
import User from '../models/User.js';
import Game from '../models/Game.js';
import Session from '../models/Session.js';
import {JWT_SECRET,SESSION_TTL_MS} from '../config/securityConfig.js';
import { success, fail } from '../utils/response.js';
import { getLogger } from '../config/logger.js';

const logger = getLogger('controller.user');

// 创建会话的工具函数
async function createSession(userId,gameId) {
  const sessionId = randomUUID();
  const now = new Date();
  const expiresAt = new Date(now.getTime() + SESSION_TTL_MS);
  await Session.create({ sessionId, userId, createdAt: now, gameId , expiresAt });
  return sessionId;
}

// 注册
export const register = async (req, res) => {
    const { username, password, nickname } = req.body;

    // 校验必填
    if (!username || !password || !nickname) {
      return fail(res, 'VALIDATION_ERROR', '用户名、密码、昵称均为必填项', 400);
    }

    // 检查用户是否存在
    const existingUser = await User.findOne({ username });
    if (existingUser) {
      return fail(res, 'USER_EXISTS', '该用户名已被注册', 400);
    }

    // 加密密码
    const hashedPassword = await bcrypt.hash(password, 10);

    // 创建用户
    const user = await User.create({
      username,
      password: hashedPassword,
      nickname,
    });

    // 生成 sessionId 并存库
    const sessionId = await createSession(user._id);

    // 生成 token
    const token = jwt.sign(
      { id: user._id, username: user.username, nickname: user.nickname, sessionId },
      JWT_SECRET,
      { expiresIn: '7d' }
    );

    return success(res, {
      token,
      sessionId,
      user: { id: user._id, username: user.username, nickname: user.nickname },
    }, 201);
};

// 登录
export const login = async (req, res) => {
    const { username, password, roomNo } = req.body;

    if (!username || !password) {
      return fail(res, 'VALIDATION_ERROR', '用户名和密码均为必填项', 400);
    }

    // 查找用户
    const user = await User.findOne({ username });
    if (!user) {
      return fail(res, 'CREDENTIALS_ERROR', '用户名或密码错误', 400);
    }

    // 校验密码
    const isMatch = await bcrypt.compare(password, user.password);
    if (!isMatch) {
      return fail(res, 'CREDENTIALS_ERROR', '用户名或密码错误', 400);
    }

    let gameId = null;
    if (roomNo) {
      // 检查房间号是否存在
      const game = await Game.findOne({ roomNo });
      if (!game) {
        return fail(res, 'INVALID_ROOM_NO', '无效的房间号', 400);
      }
      gameId = game._id;
    }

    // 互踢：同用户名在新设备登录时，作废该用户名下所有旧 session，
    // 旧 JWT 因 sessionId 在 Session 表查不到而失效，实现踢下线
    await Session.deleteMany({ userId: user._id });

    // 生成 sessionId 并存库
    const sessionId = await createSession(user._id, gameId);

    // 生成 token
    const token = jwt.sign(
      { id: user._id, username: user.username, nickname: user.nickname,sessionId },
      JWT_SECRET,
      { expiresIn: '7d' }
    );

    return success(res, {
      token,
      sessionId,
      gameId,
      user: { id: user._id, username: user.username, nickname: user.nickname },
    });
};

// 登出
// 由全局 authMiddleware 校验 token 并把当前 session 挂到 req.session；
// 这里直接删除该 session，使该 token 立即失效。
export const logout = async (req, res) => {
  const session = req.session;
  if (session && session.sessionId) {
    await Session.deleteOne({ sessionId: session.sessionId });
  }
  return success(res, { message: '已退出登录' });
};
