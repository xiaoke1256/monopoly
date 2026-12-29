import { Router } from 'express';
import { register, login, logout } from '../controllers/userController.js';
import { asyncHandler } from '../utils/asyncHandler.js';

const userRouter = new Router();

userRouter.post('/register', asyncHandler(register));
userRouter.post('/login', asyncHandler(login));
// 登出需要鉴权：由全局 authMiddleware 校验 token 后删除当前 session
userRouter.post('/logout', asyncHandler(logout));

export default userRouter;
