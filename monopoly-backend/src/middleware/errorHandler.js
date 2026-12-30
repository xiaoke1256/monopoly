import { RequireLoginError } from '../utils/security.js';
import { getLogger } from '../config/logger.js';

const logger = getLogger('middleware.error');

/**
 * 全局统一错误处理中间件。
 * - RequireLoginError：需要重新登录 → 401（前端 axios 拦截器会清 token 跳登录）
 * - 其他异常 → 500
 *
 * 用法：app.use(errorHandler)，必须注册在所有路由之后。
 * 前提：async 路由需经 asyncHandler 包装，使 reject 能进入 next(err)。
 */
export function errorHandler(err, req, res, next) {
  // 未处理的异常
  if (res.headersSent) {
    return next(err);
  }

  if (err instanceof RequireLoginError) {
    logger.warn('RequireLoginError:', err.message);
    return res.status(401).json({
      isSuccess: false,
      code: 'UNAUTHORIZED',
      message: err.message || '登录已失效，请重新登录',
    });
  }

  // 其他异常统一 500
  logger.error('Unhandled error:', err);
  return res.status(500).json({
    isSuccess: false,
    code: 'INTERNAL_ERROR',
    message: err?.message || '服务器内部错误',
  });
}
