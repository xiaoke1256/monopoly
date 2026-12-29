/**
 * async 路由包装器。
 * Express 4 不会自动捕获 async handler 里 throw / Promise.reject 的异常，
 * 这里统一把 reject 转成 next(err)，交由全局错误中间件处理。
 *
 * 用法：router.get('/x', asyncHandler(async (req, res) => { ... }))
 */
export const asyncHandler = (fn) => (req, res, next) => {
  return Promise.resolve(fn(req, res, next)).catch(next);
};
