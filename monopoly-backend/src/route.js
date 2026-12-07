import { Router } from 'express';
import mapRouter from './routes/mapRoute.js';
import gameRouter from './routes/gameRoute.js';
import userRouter from './routes/userRoute.js';
import gameManageRouter from './routes/gameManageRoute.js';
import systemRouter from './routes/systemRoute.js';
import { success } from './utils/response.js';

const webRouter = new Router();

webRouter.get('/', (req, res) => {
  success(res, { message: 'Monopoly Server Running' });
});

webRouter.use('/map', mapRouter);
webRouter.use('/game', gameRouter);
webRouter.use('/user', userRouter);
webRouter.use('/gameManage', gameManageRouter);
webRouter.use('/system',systemRouter);

export default webRouter;