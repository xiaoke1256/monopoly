import { getCurrentSession } from '../utils/security.js';
import { getLogger } from '../config/logger.js';

const logger = getLogger('middleware.auth');

/**
 * 白名单：无需鉴权的接口。
 * 路径为相对于 /monopoly/api 的路径（去掉挂载前缀后的部分）。
 */
const WHITELIST = [
  { method: 'GET', path: '/' },            // 健康检查
  { method: 'POST', path: '/user/login' },  // 登录
  { method: 'POST', path: '/user/register' }, // 注册
  { method: 'POST', path: '/system/log' },
];

function isWhitelisted(req) {
  return WHITELIST.some((item) => {
    if (item.method !== req.method) return false;
    // req.path 已去掉 /monopoly/api 前缀，如 /user/login
    return item.path === req.path;
  });
}

/**
 * 全局鉴权中间件。
 * - 白名单接口直接放行（登录/注册/健康检查）。
 * - 其余接口强制校验 JWT + Session 有效性：
 *   * 校验通过 → next()
 *   * 校验失败（token 缺失/无效/过期/session 被踢）→ 抛 RequireLoginError，
 *     由全局 errorHandler 统一返回 401。
 *
 * 用法：app.use('/monopoly/api', authMiddleware, webRouter)
 */
export async function authMiddleware(req, res, next) {
  if (isWhitelisted(req)) {
    return next();
  }

  try {
    // 复用现有逻辑：校验 JWT 合法 + Session 存在（查不到=被踢）+ 滑动续期
    const session = await getCurrentSession(req);
    // 挂载到 req，供后续 controller 直接使用，避免重复查询
    req.session = session;
    return next();
  } catch (err) {
    // RequireLoginError → errorHandler 返回 401；其他异常 → 500
    logger.warn('Auth failed:', err.message);
    return next(err);
  }
}
