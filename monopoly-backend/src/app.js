import webRouter from './route.js';
import express from 'express';
import expressWs from 'express-ws';
import cors from 'cors';
import connectDB from './config/db.js';
import { initWebSocket } from './socket.js';
import logger, { getLogger } from './config/logger.js';
import { errorHandler } from './middleware/errorHandler.js';
import { authMiddleware } from './middleware/authMiddleware.js';

// 防止 WebSocket 解析异常导致进程崩溃
process.on('uncaughtException', (err) => {
  logger.error('Uncaught Exception:', err);
});
process.on('unhandledRejection', (reason) => {
  logger.error('Unhandled Rejection:', reason);
});

connectDB();

const app = express();
const appLogger = getLogger('http');

// 反向代理（如 Nginx）部署时，req.ip 才能取到真实客户端 IP 而非代理 IP
app.set('trust proxy', true);
app.use(cors());
app.use(express.json());

// 禁用 ETag，防止 Express 自动做 304 协商
app.set('etag', false);

// 全局禁用 REST API 缓存，所有接口响应强制不缓存
app.use((req, res, next) => {
  res.setHeader('Cache-Control', 'no-store, no-cache, must-revalidate, proxy-revalidate');
  res.setHeader('Pragma', 'no-cache');
  res.setHeader('Expires', '0');
  next();
});

// HTTP 请求访问日志
app.use((req, res, next) => {
  const start = Date.now();
  res.on('finish', () => {
    appLogger.info(`${req.ip} ${req.method} ${req.originalUrl} ${res.statusCode} ${Date.now() - start}ms`);
  });
  next();
});

// 全局鉴权：白名单接口放行，其余强制校验 JWT + Session（被踢/过期 → 401）
app.use('/monopoly/api', authMiddleware, webRouter);

// 全局统一错误处理：RequireLoginError → 401，其他 → 500
// 注意：必须放在所有路由之后、ws 注册之前
app.use(errorHandler);

//websocket — 必须在 app.listen() 之前注册
expressWs(app);
initWebSocket(app);

const PORT = process.env.PORT || 3000;
app.listen(PORT, () => {
  logger.info(`Server running on port ${PORT}`);
});

export default app;
