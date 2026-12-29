import { Router } from 'express';
import { register, login } from '../controllers/userController.js';
import { asyncHandler } from '../utils/asyncHandler.js';

const userRouter = new Router();

userRouter.post('/register', asyncHandler(register));
userRouter.post('/login', asyncHandler(login));

export default userRouter;
