import { getCurrentUser } from "../utils/security.js";
import Game from '../models/Game.js';
import Session from '../models/Session.js';
import TempRoomNo from '../models/TempRoomNo.js';
import Map from '../models/Map.js';
import { sendToInviter,sendToInvitee } from "../ws/gameManageWs.js";
import {SESSION_TTL_MS} from '../config/securityConfig.js';
import { success, fail } from '../utils/response.js';
import { getLogger } from '../config/logger.js';

const logger = getLogger('controller.gameManage');

async function getGamesByUserId(userId) {
  const games = Game.find({$or:[{players:{$elemMatch:{userId}}},{observers:{$elemMatch:{$eq:userId}}}]},{ name: 1, _id: 1,roomNo:1,createdAt:1,updatedAt:1 }).sort({ updatedAt: -1 });
  return games;
}

export const getValidGames = async (req, res) => {
  
  try {
    // 校验 session 是否仍然有效
    const user = getCurrentUser(req)

    const { sessionId, id:userId} = user;
    //console.log("sessionId, userId:",sessionId, userId);
    const session = await Session.findOne({ sessionId, userId });
    if (!session) {
      return fail(res, 'SESSION_EXPIRED', '会话已失效，请重新登录', 401);
    }

    const games = await getGamesByUserId(userId);

    return success(res, { games });
  } catch (error) {
    logger.error('getValidGames error:', error);
    return fail(res, 'INTERNAL_ERROR', '服务器内部错误', 500);
  }
}

export const startExistGame = async (req, res) => {
    const user = getCurrentUser(req)

    const { sessionId, id:userId} = user;
    logger.debug("sessionId, userId:",sessionId, userId);
    const session = await Session.findOne({ sessionId, userId });
    if (!session) {
      return fail(res, 'SESSION_EXPIRED', '会话已失效，请重新登录', 401);
    }

    const { gameId } = req.body;

    session.gameId = gameId;
    await session.save();
    return success(res, { message: '保存成功' });
}

const randomRoomNo = ()=>{
  return Math.floor(Math.random()*Math.pow(16,4)).toString(16).toUpperCase().padStart(4,'0')
}

export const generateRoomNo = async (req, res)=>{
  const user = getCurrentUser(req);
  const { sessionId, id:userId} = user;
  const roomNo = randomRoomNo();
  const tempRoomNo = await TempRoomNo.create({roomNo,createByUserId:userId,createBySessionId:sessionId});
  logger.debug("tempRoomNo:",tempRoomNo);
  return success(res, { roomNo, message: '生成了新的房间号。' });
}

export const createGame = async (req, res) => {
  const user = getCurrentUser(req);
  const { sessionId, id:userId} = user;
  const session = await Session.findOne({ sessionId, userId });
  if (!session) {
    return fail(res, 'SESSION_EXPIRED', '会话已失效，请重新登录', 401);
  }

  //roomNo 是由页面传入的一个随机数
  const { name,
    mapId,
    roomNo:roomNoTemp,
    players:playersTemp,
    observeMode
  } = req.body;
  const map = (await Map.findById(mapId)).toJSON();

  if(!playersTemp||playersTemp.lenth==0){
    return fail(res, 'VALIDATION_ERROR', '一场游戏必须要有一个玩家', 400);
  }

  const roomNo = roomNoTemp?roomNoTemp:randomRoomNo()
  logger.debug("roomNo:",roomNo)

  for (const player of playersTemp){
    const {roleId,userId:playerUserId} = player;
    if (!playerUserId) {
      return fail(res, 'VALIDATION_ERROR', '必须为每个角色指定一个用户', 400);
    }
    const role = map.roles.filter((role)=>role.roleId===roleId)[0];
    if(!role){
      return fail(res, 'ROLE_NOT_FOUND', '所选角色不存在', 400);
    }
  }
  const players = playersTemp.map((player)=>{
    const {roleId,userId:playerUserId} = player;
    const role = map.roles.filter((role)=>role.roleId===roleId)[0];
    return {...role,userId:playerUserId,money:map.defaultMoney}
  });

  logger.debug(`players:${JSON.stringify(players)}`)

  const observers = observeMode?[userId]:undefined;

  const userIdsSet = new Set([...players.map((player)=>String(player.userId))]);

  logger.debug(`userIdsSet:${JSON.stringify([...userIdsSet])}`)

  if(userIdsSet.size!==players.length){
    return fail(res, 'USER_REPEATE', '一个用户不能使用两个角色', 400);
  }

  logger.debug(`observers:${observers}`)
  for(const userId of observers){
    if (userIdsSet.has(String(userId))){
      return fail(res, 'USER_REPEATE', '观战用户，不能与游戏用户重复', 400);
    }
  }

  //TODO 要检查userId不能相同。observers 中的userId也不能相同。

  const cells = map.cells.map(cell=>{return {...cell,level:1}});

  const expiresAt = new Date(new Date().getTime() + SESSION_TTL_MS);

  const game = await Game.create({...map,cells,name,mapId,roomNo,players,observers,expiresAt });
  
  session.gameId = game._id;
  await session.save();
  playersTemp.forEach(async (player) => {
    const {sessionId,userId:playerUserId} = player;
    if(playerUserId == userId){
      return;
    }
    logger.debug("playerUserId:",playerUserId,"sessionId:",sessionId);
    const session = await Session.findOne({ sessionId, userId:playerUserId });
    session.gameId = game._id;
    await session.save();
  });

  sendToInvitee(roomNo,JSON.stringify({
      action: 'save-game-success',
      success:true,
      sessionId: sessionId
    }),
    (response)=>{
      logger.info('游戏创建成功,data:',response.data);
    }
  );

  return success(res, { message: '游戏创建成功' });
}

export const getGameInfoByTempRoomNo = async (req, res) => {
  const user = getCurrentUser(req)
  const {roomNo} =  req.query;
  const sessionId = user.sessionId;
  logger.debug("roomNo:",roomNo,"sessionId:",sessionId);
  //检查该roomNo是否存在
  const tempRoomNo = await TempRoomNo.findOne({roomNo});
  if(!tempRoomNo){
    return fail(res, 'INVALID_INVITE_CODE', '无效邀请码', 400);
  }
  // 发送ws获取游戏信息
  return await new Promise((resolve, reject) => {
    sendToInviter(roomNo,sessionId,JSON.stringify({
        action: 'request-for-gameInfo',
        sessionId: sessionId
      }),
      (response)=>{
        resolve(success(res, { message: '获取成功', data: response.data }));
      }
    );
  });
}

export const postPayerToInviter = async (req, res) => {
  const user = getCurrentUser(req)
  const {roomNo,roleId,mapId} =  req.body;
  const sessionId = user.sessionId;
  const userId = user.id
  const nickname = user.nickname
  logger.debug("roomNo:",roomNo,"sessionId:",sessionId);
  //检查该roomNo是否存在
  const tempRoomNo = await TempRoomNo.findOne({roomNo});
  if(!tempRoomNo){
    return fail(res, 'INVALID_INVITE_CODE', '无效邀请码', 400);
  }

  //发送给邀请者的前端
  return await new Promise((resolve, reject) => {
    sendToInviter(roomNo,sessionId,JSON.stringify({
        action: 'add-player',
        sessionId: sessionId,
        roomNo,
        mapId,
        player: {roleId,userId,nickname}
      }),
      (response)=>{
        resolve(success(res, { message: '添加成功', data: response.data }));
      }
    );
  });

}
