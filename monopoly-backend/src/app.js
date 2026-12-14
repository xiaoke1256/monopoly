import webRouter from './route.js';
import express from 'express';
import expressWs from 'express-ws';
import cors from 'cors';
import connectDB from './config/db.js';
import { initWebSocket } from "./socket.js";

// 防止 WebSocket 解析异常导致进程崩溃
process.on('uncaughtException', (err) => {
  console.error('Uncaught Exception:', err.message);
});
process.on('unhandledRejection', (reason) => {
  console.error('Unhandled Rejection:', reason);
});

connectDB();

const app = express();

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

app.use('/monopoly/api', webRouter);

//websocket — 必须在 app.listen() 之前注册
expressWs(app);
initWebSocket(app);

const PORT = process.env.PORT || 3000;
app.listen(PORT, () => {
  console.log(`Server running on port ${PORT}`);
});

export default app;
