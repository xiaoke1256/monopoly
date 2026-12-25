import Game from '../models/Game.js';
import Question from '../models/Question.js';
import Chance from '../models/Chance.js';
import { getCurrentSession,getCurrentUser } from "../utils/security.js";
import { sleep } from "../utils/concurrency.js";
import { sendDiceWsMsg } from "../ws/gameWs.js";
import {SESSION_TTL_MS} from '../config/securityConfig.js';
import { success, fail } from '../utils/response.js';
import { getLogger } from '../config/logger.js';

const logger = getLogger('controller.game');

const getCurrentMap = async (req, res) => {
    try {
        const game = await queryCurrentGame(req);
        if (!game) {
            return fail(res, 'MAP_NOT_FOUND', 'Map not found, please initialize first', 404);
        }
        return success(res, { cells: game.cells });
    } catch (error) {
        logger.error('Error fetching current map:', error);
        return fail(res, 'INTERNAL_ERROR', error.message, 500);
    }
};

const movePlayer = async (req, res ) => {
    try{
        const userInfo = getCurrentUser(req);
        const userId = userInfo.id;
        req.params.playerIndex = parseInt(req.params.playerIndex);
        const {playerIndex} = req.params;
        if(playerIndex<0 || playerIndex>=4){
            throw new Error('Invalid player index');
        }
        logger.debug(`Moving player at index ${playerIndex}`);
        const game = await queryCurrentGame(req);
        const steps = game.currentDice;
        const player = game.players[playerIndex];
        if (!player) {
            throw new Error('Player not found');
        }  

        if (player.waitingRound > 0) {
            throw new Error(`Player at index ${playerIndex} is waiting for ${player.waitingRound} more rounds`);
        }

        logger.debug("game.playerStatus:",game.playerStatus,"player.userId:",player.userId,"userId:",userId);
        if('after-dice' === game.playerStatus && String(player.userId) === String(userId) ) {
            player.hasPassedGo = player.position + steps >= game.cells.length;
            player.position = (player.position + steps) % game.cells.length;
        
            await generateEvents(game);
            game.currentDice = 0;
            game.playerStatus = 'arrive-cell';
            await game.save();
        }else if ( 'after-dice' === game.playerStatus){
            //休眠一段时间，再获取 playerStatus
            let counter = 100
            while(counter>0){
                await sleep(100);
                const game = await queryCurrentGame(req);
                if (game.playerStatus === 'arrive-cell'){
                    const player = game.players[playerIndex];
                    return success(res, { newPosition: player.position });
                }
                counter--;
            }
            throw new Error("长时间没有收到move的反馈");
        }
        return success(res, { newPosition: player.position });
    } catch (error) {
        logger.error('Error moving player:', error);
        return fail(res, 'MOVE_ERROR', error.message, 500);
    }
}

const queryCurrentGame = async (req)=> {
    const session = await getCurrentSession(req)

    if(!session.gameId){
        throw new Error("还未选择游戏");
    }

    const game = await Game.findById(session.gameId);
    if (!game) {
        throw new Error("cannot find the game.");
    }
    //每次访问过期时间都更新一次。
    const expiresAt = new Date(new Date().getTime() + SESSION_TTL_MS);
    game.expiresAt = expiresAt;
    await game.save();
    return game;
}

const getCurrentGame = async (req, res) => {
    try {
        const game = await queryCurrentGame(req);
        return success(res, { game });
    } catch (error) {
        logger.error('Error fetching current game:', error);
        return fail(res, 'INTERNAL_ERROR', error.message, 500);
    }
};

const getCurrentRoomNo = async (req, res) => {
    try {
        const game = await queryCurrentGame(req);
        return success(res, { roomNo: game.roomNo });
    } catch (error) {
        logger.error('Error fetching current room number:', error);
        return fail(res, 'INTERNAL_ERROR', error.message, 500);
    }
};

/**
 * 当前用是否有当前角色的操作权限？
 */
const hasRoleOperPermission = async (req, res) => {
    const userInfo = getCurrentUser(req)
    const game = await queryCurrentGame(req);
    const currentPlayerIndex = game.currentPlayerIndex;
    const currentPlayer = game.players[currentPlayerIndex];
    const userId = userInfo.id;
    logger.debug("userId:",String(userId),"currentPlayer.userId:",String(currentPlayer.userId));
    return success(res, { hasPermission: (String(currentPlayer.userId) === String(userId)) });
}

const getPlayers = async (req, res) => {
    const game = await queryCurrentGame(req);
    return success(res, { players: game.players });
}

const getCurrentPlayerIndex = async (req, res) => {
    const game = await queryCurrentGame(req);
    const currentPlayerIndex = game.currentPlayerIndex;
    const currentPlayer = game.players[currentPlayerIndex];
    const currentPlayerUserId = currentPlayer.userId;
    return success(res, { currentPlayerIndex, currentPlayerUserId });
}

const getPlayerInfo = async (req, res) => {
    req.params.playerIndex = parseInt(req.params.playerIndex);
    const {playerIndex} = req.params;
    const game = await queryCurrentGame(req);
    const player = game.players[playerIndex];
    return success(res, { player });
}

const getCurrentDice = async(req, res)=> {
    const game = await queryCurrentGame(req);
    if(game){
        return success(res, { dice: game.currentDice });
    }
    return fail(res, 'NO_GAME', 'No current game found', 404);
}

const dice = async (req, res)=>{
    const session = await getCurrentSession(req)
    const sessionId = session.sessionId;
    const diceResult=Math.ceil(Math.random()*6);
    const game = await queryCurrentGame(req);
    if(game){
        //检查是否有权限
        if(game.playerStatus !== 'before-dice'){
            logger.error('GAME_STATE_ERROR', '游戏状态错误', 400)
            return fail(res, 'GAME_STATE_ERROR', '游戏状态错误', 400);
        }
        const currentPlayer = game.players[game.currentPlayerIndex];
        if(String(currentPlayer.userId) !== String(session.userId)){
            logger.error('PERMISSION_DENIED', '没有权限掷骰子', 400)
            return fail(res, 'PERMISSION_DENIED', '没有权限掷骰子', 400);
        }
        if (currentPlayer.waitingRound > 0) {
            logger.error('PLAYER_WAITING', `玩家需要等待 ${currentPlayer.waitingRound} 轮`, 400)
            return fail(res, 'PLAYER_WAITING', `玩家需要等待 ${currentPlayer.waitingRound} 轮`, 400);
        }
        game.currentDice = diceResult;
        game.playerStatus = 'after-dice';
        await game.save();
        //发送消息给其他玩家
        const msg = JSON.stringify({action:'diced',message:'掷骰子完成',sessionId});
        sendDiceWsMsg(game._id,msg)
    }
    return success(res, { dice: diceResult });
}

/* 掷骰子以后的处理 */
const generateEvents = async (game)=>{
    const currentPlayerIndex = game.currentPlayerIndex;
    const currentPlayer = game.players[currentPlayerIndex];
    logger.debug("(currentPlayer.position) :",currentPlayer.position);
    const cell = game.cells[currentPlayer.position];
    logger.debug("cell:",cell);
    const saveEvent = async (game,event)=>{
        if(!game.events){
            game.events = [];
        }
        game.events.push(event);
        await game.save();
    }
    if (currentPlayer.hasPassedGo) {
        const event = {actionType:'showMessage',payAmount:-3000,messageType: 'passedGo', message: '路过柜坊，请领取3000文'};
        await saveEvent(game,event)
    }
    if (currentPlayer.waitingRound>0){
        // 暂停一轮，实际情况不肯能走到这步
        const event = {actionType: 'showMessage', messageType:'waiting', message: `暂停中。剩余${currentPlayer.waitingRound-1}轮`};
        await saveEvent(game,event)
    }
    if(cell.type === 'property' && cell.owner === null){
        //询问是否需要购买地产
        logger.debug(`Player at index ${currentPlayerIndex} arrived at an unowned property.`);
        const event = {actionType: 'buyProperty', cellPosition:cell.position,payAmount:cell.price};
        await saveEvent(game,event)
    }else if(cell.type === 'property' && cell.owner !== null && String(cell.owner) !== String(currentPlayer.id)){
        //支付租金
        const owner = game.players.map((p,index) =>  ({ ...(p.toObject({ getters: true })), index }) ).find(p => String(p.id) === String(cell.owner));
        const rentAmount = cell.rent * Math.pow(2,(cell.level-1));
        logger.debug('cell.owner:',cell.owner,' currentPlayer._id:',currentPlayer._id,' currentPlayer.id:',currentPlayer.id);
        logger.debug(`Player at index ${currentPlayerIndex} arrived at a property owned by another player.`);
        const event = {actionType: 'payRent', cellPosition:cell.position,payAmount:rentAmount};
        await saveEvent(game,event)
    }else if(cell.type === 'property' && String(cell.owner) === String(currentPlayer.id) && cell.level < 3 ){
        //询问是否需要升级地产
        logger.debug(`Player at index ${currentPlayerIndex} arrived at their own property.`);
        const event = {actionType: 'upgradeProperty', cellPosition:cell.position,payAmount:cell.upgradeCost};
        await saveEvent(game,event)
    }else if(cell.type === 'utility'){
        //支付费用
        logger.debug(`Player at index ${currentPlayerIndex} arrived at a utility.`);
        let event = {}; 
        if ( cell.name === '行祈福' ){
            event = {actionType: 'showMessage', messageType:'getUtility', message:`行祈福，获得500文奖励`,payAmount:-500 };
        } else {
            event = {actionType: 'showMessage', messageType:'getUtility', message:`${cell.name}，请支付门票500文`,payAmount:500 };
        }
        await saveEvent(game,event)
    }else if(cell.type === 'chance'){
        //抽取机会卡
        logger.debug(`Player at index ${currentPlayerIndex} arrived at a chance card.`);
        const event = await randomSelectChance(game);
        await saveEvent(game,event)
    }else if(cell.type === 'question'){
        //抽取问答卡
        logger.debug(`Player at index ${currentPlayerIndex} arrived at a question card.`);
        const questions = await Question.find({ mapId: game.mapId });
        const randomIndex = Math.random() * questions.length | 0; // Shuffle the questions
        const question = questions[randomIndex];
        const options = question.options.sort(() => Math.random() - 0.5).slice(0, 4); //打乱顺序取前4个
        options.includes(question.correctOption) || (options[Math.floor(Math.random() * 4)] = question.correctOption); //确保正确答案在选项中
        const event = {
            actionType: 'question', 
            payAmount: -question.reward,
            question: {
                stem: question.stem,
                options: options,
                correctOption: question.correctOption,
                reward: question.reward
            }
        };
        await saveEvent(game,event)
    }else if(cell.type === 'hospital'){
        //进入医馆
        logger.debug(`Player at index ${currentPlayerIndex} arrived at the hospital.`);
        const event = {actionType: 'showMessage', messageType:'getHospital', message:'进入医馆，请支付500文',payAmount:500 };
        await saveEvent(game,event)
    }else if(cell.type === 'jail'){
        //进入大理寺
        logger.debug(`Player at index ${currentPlayerIndex} arrived at the jail.`);
        //提示需要暂停一轮
        const event = {actionType: 'showMessage', messageType:'getJail',message:'来到大理寺，须暂停一轮' };
        await saveEvent(game,event)
    }else if(cell.type === 'security-company'){
        //进入镖局
        logger.debug(`Player at index ${currentPlayerIndex} arrived at the security company.`);
        const event = {actionType: 'getSecurityCompany', cellPosition:cell.position,message:'先支付500文，然后选择你要到达的地方',payAmount:500};
        await saveEvent(game,event)
    }
    
};

const randomSelectChance = async (game) => {
    const currentPlayerIndex = game.currentPlayerIndex;
    const chances = await Chance.find({ mapId: game.mapId });
    const randomIndex = Math.random() * chances.length | 0; // Shuffle the chances
    const chance = chances[randomIndex];

    const algoExpress = chance.payAmountAlgo;
    if(algoExpress){
        const match = algoExpress.match(/^(\-|\+)?(\w+)\((\d+)\,(\d+)\)$/);
        logger.debug("match:",match)
        if(match){
            const [express,sign,funcName,...params]= match;
            if(funcName==='random'){
                const minValue = parseInt(params[0]);
                const maxValue = parseInt(params[1]);
                if(!(maxValue>minValue)){
                    throw new Error('表达式定义有误.');
                }
                let payAmount = (Math.ceil(Math.random()*(maxValue-minValue))+minValue)
                payAmount = Math.round(payAmount/5)*5
                if(sign==='-'){
                    chance.payAmount = -payAmount;
                }else{
                    chance.payAmount = payAmount;
                }
            }
            if(chance.description.includes('${payAmount}')){
                chance.description = chance.description.replace('${payAmount}',Math.abs(chance.payAmount))
            }
        }
    }

    const payments = [];
    if (chance.payFromType === 'all') {
        game.players.forEach((player, index) => {
            if(player.isBankrupt){
                return;
            }
            payments.push({ playerIndex: index, payAmount: chance.payAmount });
        });
    }else if (chance.payFromType === 'you') {
        payments.push({ playerIndex: currentPlayerIndex, payAmount: chance.payAmount });
    }else if (chance.payFromType === 'min-cash') {
        const minCashPlayerIndex = game.players.reduce((minIndex, player, index) => {
            if(player.isBankrupt){
                return minIndex;
            }
            if (totalAmt(player.money) < totalAmt(game.players[minIndex].money)) {
                return index;
            }
            return minIndex;
        }, 0);
        payments.push({ playerIndex: minCashPlayerIndex, payAmount: chance.payAmount });
    }else if (chance.payFromType === 'max-cash') {
        const maxCashPlayerIndex = game.players.reduce((maxIndex, player, index) => {
            if(player.isBankrupt){
                return maxIndex;
            }
            if (totalAmt(player.money) > totalAmt(game.players[maxIndex].money)) {
                return index;
            }
            return maxIndex;
        }, 0);
        payments.push({ playerIndex: maxCashPlayerIndex, payAmount: chance.payAmount });
    }else if (chance.payFromType === 'min-property') {
        const minPropertyPlayerIndex = game.players.reduce((minIndex, player, index) => {
            if(player.isBankrupt){
                return minIndex;
            }
            const propertyCount = game.cells.filter(cell => cell.type === 'property' && String(cell.owner) === String(player.id)).length;
            const minPropertyCount = game.cells.filter(cell => cell.type === 'property' && String(cell.owner) === String(game.players[minIndex].id)).length;
            if (propertyCount < minPropertyCount) {
                return index;
            }
            return minIndex;
        }, 0);
        payments.push({ playerIndex: minPropertyPlayerIndex, payAmount: chance.payAmount });
    }else if (chance.payFromType === 'max-property') {
        const maxPropertyPlayerIndex = game.players.reduce((maxIndex, player, index) => {
            if(player.isBankrupt){
                return maxIndex;
            }
            const propertyCount = game.cells.filter(cell => cell.type === 'property' && String(cell.owner) === String(player.id)).length;
            const maxPropertyCount = game.cells.filter(cell => cell.type === 'property' && String(cell.owner) === String(game.players[maxIndex].id)).length;
            if (propertyCount > maxPropertyCount) {
                return index;
            }
            return maxIndex;
        }, 0);
        payments.push({ playerIndex: maxPropertyPlayerIndex, payAmount: chance.payAmount });
    }

    const event = {
        actionType: 'getChance',
        message: chance.description,
        payAmount: chance.payAmount,
        chance:{...chance.toObject({ getters: true }), payments}
    };
    return event;
}

const getMoney = async (req, res) => {
    req.params.playerIndex = parseInt(req.params.playerIndex);
    const {playerIndex} = req.params;
    try {
        const game = await queryCurrentGame(req);  
        const money = game.players[playerIndex].money || {};
        return success(res, { money });
    } catch (error) {
        logger.error('Error fetching player money:', error);
        return fail(res, 'INTERNAL_ERROR', error.message, 500);
    }
}

const onArrived = async (req, res) => {
    try {
        const game = await queryCurrentGame(req); 
        const currentPlayerIndex = game.currentPlayerIndex ;
        logger.debug(`Player at index ${currentPlayerIndex} `);  
        const currentPlayer = game.players[currentPlayerIndex];
        logger.debug("currentPlayer:",currentPlayer);
        
        if( game.events && game.events.length>0 ){
            const event = game.events[0];
            const cell = game.cells[event.cellPosition];
            logger.debug("event.actionType:",event.actionType);
            if( 'payRent' === event.actionType ){  
                const owner = game.players.map((p,index) =>  ({ ...(p.toObject({ getters: true })), index }) ).find(p => String(p.id) === String(cell.owner));
                return success(res, {...event.toObject({ getters: true }), cell, owner, rentAmount: event.payAmount});
            }
            return success(res, {...event.toObject({ getters: true }), cell});
        }else if(currentPlayer.waitingRound>0){//需要暂停一轮
            const event = {actionType: 'showMessage', messageType:'waiting', message: `暂停中。剩余${currentPlayer.waitingRound-1}轮`};
            game.events.push(event);
            await game.save();
            const cell = game.cells[event.cellPosition];
            return success(res, {...event, cell});
        } else if(game.playerStatus === 'arrive-cell'){
            game.playerStatus = 'completed';//其他情况就视为完成了业务
            await game.save();
            return success(res, { actionType: 'nothing', playerStatus: game.playerStatus });
        } else {
            if(game.playerStatus !== 'completed'){
                logger.warn('only arrive-cell & completed status can call this method.');
            }
            return success(res, { actionType: 'nothing', playerStatus: game.playerStatus });
        }

    } catch (error) {
        logger.error('Error occurred after player move:', error);
        return fail(res, 'INTERNAL_ERROR', error.message, 500);
    }  
};

const getCurrentQuestion = async (req, res) => {
    try {
        const game = await queryCurrentGame(req);
        if( game.events && game.events.length>0 ){
            const event = game.events[0];
            if(event.actionType !== 'question'){
                return fail(res, 'INVALID_ACTION', 'the actionType must be question!', 400);
            }
            return success(res, event.question.toObject({ getters: true }));
        }else{
            return fail(res, 'NO_QUESTION', 'No current question found', 404);
        }
    } catch (error) {
        logger.error('Error fetching current question:', error);
        return fail(res, 'INTERNAL_ERROR', error.message, 500);
    }
}

const canBankrupt = (game)=>{
    const event = game.events[0];
    if(!event){
        return [];
    }
    if(event.payAmount>0){
        const currentPlayerIndex = game.currentPlayerIndex ;
        logger.debug(`Player at index ${currentPlayerIndex} `);  
        const currentPlayer = game.players[currentPlayerIndex];
        logger.debug("totalAmt(currentPlayer.money):",totalAmt(currentPlayer.money),"event.payAmount:",event.payAmount)
        if(totalAmt(currentPlayer.money)<event.payAmount){
            return [{playerIndex:currentPlayerIndex,payAmount:event.payAmount,totalCash:totalAmt(currentPlayer.money)}];
        }
    }
    if (event?.chance?.payments) {
        const bankruptPlayers = [];
        for(const payment of event?.chance?.payments){
            const {playerIndex,payAmount,isPaid} = payment;
            if(isPaid){
                continue;
            }
            const player = game.players[playerIndex];
            if(totalAmt(player.money)<payAmount){
                bankruptPlayers.push({playerIndex,payAmount,totalCash:totalAmt(player.money)});
            }
        }
        return bankruptPlayers
    }
    return [];
}

const getCurrentChance = async (req, res) => {
    try {
        const game = await queryCurrentGame(req);
        if( game.events && game.events.length>0 ){
            const event = game.events[0];
            if(event.actionType !== 'getChance'){
                return fail(res, 'INVALID_ACTION', 'the actionType must be chance!', 400);
            }
            // 检查是否会照成某玩家破产
            const bankruptPlayerIndexs = canBankrupt(game).map(p=>p.playerIndex);
            return success(res, {...event.chance.toObject({ getters: true }), bankruptPlayerIndexs});
        }else{
            return fail(res, 'NO_CHANCE', 'No current question found', 404);
        }
    } catch (error) {
        logger.error('Error fetching current question:', error);
        return fail(res, 'INTERNAL_ERROR', error.message, 500);
    }
}

const consumeChance = async (req, res) => {
    const game = await queryCurrentGame(req);  
    const {yourSelectedMoney,otherSelectedMoney,payerIndex} = req.body;
    const currentPlayer = game.players[game.currentPlayerIndex];
    
    if(game.events.length===0){
        return fail(res, 'NO_CHANCE', 'No chance to consume', 400);
    }

    const event = game.events[0];
    if(event.actionType !== 'getChance'){
        return fail(res, 'INVALID_ACTION', 'No chance to consume', 400);
    }

    const chance = event.chance;
    const ret = {message:'success!',hasNext:true};
    //TODO 先记录下来需要处理 payments 、 move 和其他操作
    if(chance.payments && chance.payments.length>0){
        const payment = chance.payments.filter((p)=>!p.isPaid&&p.playerIndex==payerIndex)[0];
        if(!payment){
            return fail(res, 'INVALID_PAYER', `payerIndex is invalid:${payerIndex}`, 400);
        }
        const {playerIndex,payAmount} = payment;
        const payer = game.players[playerIndex];
        pay(payer,null,yourSelectedMoney,otherSelectedMoney,payAmount);
        payment.isPaid=true;
        if(chance.payments.filter((p)=>!p.isPaid).length==0){
            game.events.shift();
            ret.hasNext = false;
        }
        await game.save();
    }

    return success(res, ret);

};

const answerQuestion = async (req, res) => {
    try {
        const game = await queryCurrentGame(req);
        //TODO 检查当前用户
        if( game.events && game.events.length>0 ){
            const event = game.events.shift();
            if(event.actionType !== 'question'){
                return fail(res, 'INVALID_ACTION', 'the actionType must be question!', 400);
            }
            const question = event.question;
            const {selectedOption,yourSelectedMoney,otherSelectedMoney} = req.body;
            if (selectedOption === question.correctOption) {
                // Correct answer
                pay(game.players[game.currentPlayerIndex], null, yourSelectedMoney, otherSelectedMoney, -question.reward);
                game.save();
                return success(res, { message: 'Correct answer! You have been rewarded.', reward: question.reward });
            }else{
                // Incorrect answer
                game.save();
                return success(res, { message: 'Incorrect answer!' });
            }
        }else{
            return fail(res, 'NO_QUESTION', 'No current question found', 404);
        }
    } catch (error) {
        logger.error('Error fetching current question:', error);
        return fail(res, 'INTERNAL_ERROR', error.message, 500);
    }
}

const nextPlayerIndex = (game)=>{
    let index = game.currentPlayerIndex;
    let player = {isBankrupt:true}
    let count = game.players.length;
    do{
        index = (index + 1) % game.players.length
        player = game.players[index];
        count--;
        if(count<0){
            throw new Error("all players are bankrupt!");
        }
    }while(player.isBankrupt)
    return index;
}

const endTurn = async (req, res) => {
    const game = await queryCurrentGame(req); 
    if ( game.playerStatus == 'after-dice' ) {
        return fail(res, 'GAME_STATE_ERROR', '状态错误，仅completed状态才可以调用endTurn.', 400);
    }
    //  'arrive-cell' 表示刚到达cell还没经行相关业务处理
    if (game.playerStatus == 'arrive-cell') {
        return fail(res, 'GAME_STATE_ERROR', '相关业务还没处理完', 400);
    }

    //如果 game.playerStatus 是 'before-dice'，则说明endTurn已经被调用过了
    if (game.playerStatus !== 'before-dice') { 
        game.currentPlayerIndex = nextPlayerIndex(game);
        game.playerStatus = 'before-dice';
        game.events = [];
        await game.save();
    }
    //检查切换后玩家是否处于暂停状态？
    const currentPlayer = game.players[game.currentPlayerIndex];
    const currentPlayerUserId = currentPlayer.userId;
    //是否结束游戏？
    const isGameOver = game.players.filter((player)=>!player.isBankrupt).length<=1
    if (currentPlayer.waitingRound>0){
        return success(res, { action: 'endTurn', message: 'Turn ended', isWaiting: true, isGameOver, currentPlayerIndex: game.currentPlayerIndex, currentPlayerUserId });
    }

    return success(res, { action: 'endTurn', message: 'Turn ended', isGameOver, currentPlayerIndex: game.currentPlayerIndex, currentPlayerUserId });
}

const getPayForPropertyEvent = async (req, res)=>{
    const game = await queryCurrentGame(req); 
    const currentPlayerIndex = game.currentPlayerIndex ;
    logger.debug(`Player at index ${currentPlayerIndex} paying rent`);  
    const currentPlayer = game.players[currentPlayerIndex];
    const event = game.events[0]
    if(!event || event.actionType !== 'buyProperty'){
        return fail(res, 'EVENT_NOT_FOUND', 'can not find buyProperty type event!', 404);
    }
    const cellPosition = event.cellPosition;
    const cell = game.cells[cellPosition];
    const payAmount = event.payAmount;
    return success(res, {...event.toObject({ getters: true }), cell, payAmount});
}

const payForPropertyAndEndTurn = async (req, res) => {
    const game = await queryCurrentGame(req); 
    const currentPlayerIndex = game.currentPlayerIndex ;
    logger.debug(`Player at index ${currentPlayerIndex} `);  
    const currentPlayer = game.players[currentPlayerIndex];
    const cell = game.cells[currentPlayer.position];
    logger.debug(`currentPlayer:`,currentPlayer);

    //检查events
    const event = game.events.shift()
    if(event.actionType !== 'buyProperty'){
        return fail(res, 'INVALID_ACTION', 'the actionType must be buyProperty!', 400);
    }

    // 从玩家账户中扣除费用
    try {
        pay(currentPlayer, null, req.body.yourSelectedMoney, req.body.otherSelectedMoney, cell.price);
    } catch (error) {
        logger.error('Error during property purchase payment:', error);
        return fail(res, 'PAYMENT_ERROR', error.message, 400);
    }

    // 将地产的所有者设置为当前玩家
    if (cell.owner){
        logger.debug(`Property is already owned by another player. Cannot purchase.`);
        return fail(res, 'PROPERTY_OWNED', 'Property is already owned by another player. Cannot purchase.', 400);
    }
    cell.owner = currentPlayer.id;

    // 结束当前玩家的回合
    game.currentPlayerIndex = nextPlayerIndex(game);
    game.playerStatus = 'before-dice';
    game.events = [];
    await game.save();
    //检查切换后玩家是否处于暂停状态？
    const newPlayer = game.players[game.currentPlayerIndex];
    const currentPlayerUserId = newPlayer.userId;
    if (newPlayer.waitingRound>0){
        return success(res, { action: 'endTurn', message: 'Turn ended', isWaiting: true, currentPlayerIndex: game.currentPlayerIndex, currentPlayerUserId });
    }
    return success(res, { action: 'endTurn', message: 'Turn ended', currentPlayerIndex: game.currentPlayerIndex, currentPlayerUserId });
}

const cancelBuyPropertyAndEndTurn = async (req, res) => {
    const game = await queryCurrentGame(req); 
    const currentPlayerIndex = game.currentPlayerIndex ;
    logger.debug(`Player at index ${currentPlayerIndex} `);  
    const currentPlayer = game.players[currentPlayerIndex];
    const cell = game.cells[currentPlayer.position];
    logger.debug(`currentPlayer:`,currentPlayer);

    //检查events
    const event = game.events.shift()
    if(event.actionType !== 'buyProperty'){
        return fail(res, 'INVALID_ACTION', 'the actionType must be buyProperty!', 400);
    }

    // 结束当前玩家的回合
    game.currentPlayerIndex = nextPlayerIndex(game);
    game.playerStatus = 'before-dice';
    game.events = [];
    await game.save();
    //检查切换后玩家是否处于暂停状态？
    const newPlayer = game.players[game.currentPlayerIndex];
    const currentPlayerUserId = newPlayer.userId;
    if (newPlayer.waitingRound>0){
        return success(res, { action: 'endTurn', message: 'Turn ended', isWaiting: true, currentPlayerIndex: game.currentPlayerIndex, forUpgrade: false, currentPlayerUserId });
    }
    return success(res, { action: 'endTurn', message: 'Turn ended', currentPlayerIndex: game.currentPlayerIndex, forUpgrade: false, currentPlayerUserId });
}

const cancelUpgradePropertyAndEndTurn = async (req, res) => {
    const game = await queryCurrentGame(req); 
    const currentPlayerIndex = game.currentPlayerIndex ;
    logger.debug(`Player at index ${currentPlayerIndex} `);  
    const currentPlayer = game.players[currentPlayerIndex];
    const cell = game.cells[currentPlayer.position];
    logger.debug(`currentPlayer:`,currentPlayer);

    //检查events
    const event = game.events.shift()
    if(event.actionType !== 'upgradeProperty'){
        return fail(res, 'INVALID_ACTION', 'the actionType must be upgradeProperty!', 400);
    }

    // 结束当前玩家的回合
    game.currentPlayerIndex = nextPlayerIndex(game)
    game.playerStatus = 'before-dice';
    game.events = [];
    await game.save();
    //检查切换后玩家是否处于暂停状态？
    const newPlayer = game.players[game.currentPlayerIndex];
    const currentPlayerUserId = newPlayer.userId;
    if (newPlayer.waitingRound>0){
        return success(res, { action: 'endTurn', message: 'Turn ended', isWaiting: true, currentPlayerIndex: game.currentPlayerIndex, forUpgrade: true, currentPlayerUserId });
    }
    return success(res, { action: 'endTurn', message: 'Turn ended', currentPlayerIndex: game.currentPlayerIndex, forUpgrade: true, currentPlayerUserId });
}

const getPayForUpgradePropertyEvent = async (req, res)=>{
    const game = await queryCurrentGame(req); 
    const currentPlayerIndex = game.currentPlayerIndex ;
    logger.debug(`Player at index ${currentPlayerIndex} paying rent`);  
    const currentPlayer = game.players[currentPlayerIndex];
    const event = game.events[0]
    if(!event || event.actionType !== 'upgradeProperty'){
        return fail(res, 'EVENT_NOT_FOUND', 'can not find upgradeProperty type event!', 404);
    }
    const cellPosition = event.cellPosition;
    const cell = game.cells[cellPosition];
    const payAmount = event.payAmount;
    return success(res, {...event.toObject({ getters: true }), cell, payAmount});
}

const payForUpgradePropertyAndEndTurn = async (req, res) => {
    const game = await queryCurrentGame(req); 
    const currentPlayerIndex = game.currentPlayerIndex ;
    logger.debug(`Player at index ${currentPlayerIndex} `);  
    const currentPlayer = game.players[currentPlayerIndex];
    const cell = game.cells[currentPlayer.position];
    logger.debug(`currentPlayer:`,currentPlayer);
    if( cell.level >= 3 ){
        logger.debug(`Property is already at max level. Cannot upgrade.`);
        return fail(res, 'PROPERTY_MAX_LEVEL', 'Property is already at max level. Cannot upgrade.', 400);
    }

    //检查events
    const event = game.events.shift()
    if(event.actionType !== 'upgradeProperty'){
        return fail(res, 'INVALID_ACTION', 'the actionType must be upgradeProperty!', 400);
    }
    
    // 支付费用
    const data = req.body;
    logger.debug('Received rent payment data:', data);
    const yourSelectedMoney = data.yourSelectedMoney;
    const ownerSelectedMoney = data.otherSelectedMoney;

    try {
        pay(currentPlayer, null, yourSelectedMoney, ownerSelectedMoney, cell.upgradeCost);
    } catch (error) {
        logger.error('Error during upgrade payment:', error);
        return fail(res, 'PAYMENT_ERROR', error.message, 400);
    }

    logger.debug("pay success!");

    // 将地产的所有者设置为当前玩家
    if (String(cell.owner) !== String(currentPlayer.id)){
        logger.debug(`Property is not owned by the current player. Cannot upgrade.`);
        return fail(res, 'PROPERTY_NOT_OWNED', 'Property is not owned by the current player. Cannot upgrade.', 400);
    }
    cell.level++;

    // 结束当前玩家的回合
    game.currentPlayerIndex = nextPlayerIndex(game)
    game.playerStatus = 'before-dice';
    game.events = [];
    await game.save();
    //检查切换后玩家是否处于暂停状态？
    const newPlayer = game.players[game.currentPlayerIndex];
    const currentPlayerUserId = newPlayer.userId;
    if (newPlayer.waitingRound>0){
        return success(res, { action: 'endTurn', message: 'Turn ended', isWaiting: true, currentPlayerIndex: game.currentPlayerIndex, currentPlayerUserId });
    }
    return success(res, { action: 'endTurn', message: 'Turn ended', currentPlayerIndex: game.currentPlayerIndex, currentPlayerUserId });
}

const getPayRentEvent = async (req, res)=>{
    const game = await queryCurrentGame(req); 
    const currentPlayerIndex = game.currentPlayerIndex ;
    logger.debug(`Player at index ${currentPlayerIndex} paying rent`);  
    const currentPlayer = game.players[currentPlayerIndex];
    const event = game.events[0]
    if(!event || event.actionType !== 'payRent'){
        return fail(res, 'EVENT_NOT_FOUND', 'can not find payRent type event!', 404);
    }
    const cellPosition = event.cellPosition;
    const cell = game.cells[cellPosition];
    const owner = game.players.map((p, i) => ({ name: p.name,id: p.id, index: i })).find(p => String(p.id) === String(cell.owner));
    const payAmount = event.payAmount;
    // 检查是否会造成玩家破产
    const bankruptPlayerIndexs = canBankrupt(game).map(p=>p.playerIndex);
    return success(res, {...event.toObject({ getters: true }), cell, owner, payAmount, bankruptPlayerIndexs});
}

const payRentAndEndTurn = async (req, res) => {
    const game = await queryCurrentGame(req); 
    const currentPlayerIndex = game.currentPlayerIndex ;
    logger.debug(`Player at index ${currentPlayerIndex} paying rent`);  
    const currentPlayer = game.players[currentPlayerIndex];
    const cell = game.cells[currentPlayer.position];

    
    //检查events
    const event = game.events.shift()
    if(event.actionType !== 'payRent'){
        return fail(res, 'INVALID_ACTION', 'the actionType must be payRent!', 400);
    }
    
    const owner = game.players.find(p => String(p.id) === String(cell.owner));
    if (!owner) {
        logger.debug(`Owner not found for property at position ${currentPlayer.position}`);
        return fail(res, 'OWNER_NOT_FOUND', 'Owner not found.', 400);
    }
    
    const rentAmount = cell.rent * Math.pow(2,(cell.level-1));
    
    const data = req.body;
    logger.debug('Received rent payment data:', data);
    const yourSelectedMoney = data.yourSelectedMoney;
    const ownerSelectedMoney = data.otherSelectedMoney;

    try {
        pay(currentPlayer, owner, yourSelectedMoney, ownerSelectedMoney, rentAmount);
    } catch (error) {
        logger.error('Error during rent payment:', error);
        return fail(res, 'PAYMENT_ERROR', error.message, 400);
    }

    game.currentPlayerIndex = nextPlayerIndex(game);
    game.playerStatus = 'before-dice';
    await game.save();
    //检查切换后玩家是否处于暂停状态？
    const newPlayer = game.players[game.currentPlayerIndex];
    const currentPlayerUserId = newPlayer.userId;
    if (newPlayer.waitingRound>0){
        return success(res, { action: 'endTurn', message: `您已成功支付租金 ${rentAmount} 文！`, isWaiting: true, currentPlayerIndex: game.currentPlayerIndex, currentPlayerUserId });
    }
    return success(res, { action: 'endTurn', message: `您已成功支付租金 ${rentAmount} 文！`, currentPlayerIndex: game.currentPlayerIndex, currentPlayerUserId });
}

const payForSecurityCompany = async (req, res) => {
    const game = await queryCurrentGame(req); 
    const currentPlayerIndex = game.currentPlayerIndex ;
    logger.debug(`Player at index ${currentPlayerIndex} pay for security company`);  
    const currentPlayer = game.players[currentPlayerIndex];
    const securityCompanyCell = game.cells[currentPlayer.position];

    if(securityCompanyCell.type != 'security-company'){
        return fail(res, 'INVALID_CELL', 'current cell must be security-company!', 400);
    }

    //检查events
    const event = game.events.shift()
    if(event.actionType !== 'getSecurityCompany'){
        return fail(res, 'INVALID_ACTION', 'the actionType must be getSecurityCompany!', 400);
    }

    const data = req.body;
    logger.debug('Payment data:', data);
    const yourSelectedMoney = data.yourSelectedMoney;
    const otherSelectedMoney = data.otherSelectedMoney;
    const forwardStep = data.forwardStep;

    try {
        pay(currentPlayer, null, yourSelectedMoney, otherSelectedMoney, 500);
    } catch (error) {
        logger.error('Error during payment:', error);
        return fail(res, 'PAYMENT_ERROR', error.message, 400);
    }

    game.currentDice = forwardStep;
    game.playerStatus = 'after-dice';
    await game.save();
    return success(res, { dice: forwardStep });
}

const cancelSecurityCompany = async (req, res) => {
    const game = await queryCurrentGame(req); 
    const currentPlayerIndex = game.currentPlayerIndex ;
    logger.debug(`Player at index ${currentPlayerIndex} pay for security company`);  
    const currentPlayer = game.players[currentPlayerIndex];
    const securityCompanyCell = game.cells[currentPlayer.position];

    if(securityCompanyCell.type != 'security-company'){
        return fail(res, 'INVALID_CELL', 'current cell must be security-company!', 400);
    }

    //检查events
    const event = game.events.shift()
    if(event.actionType !== 'getSecurityCompany'){
        return fail(res, 'INVALID_ACTION', 'the actionType must be getSecurityCompany!', 400);
    }

    if(game.events.length===0){
        game.playerStatus = 'completed';
    }

    await game.save();
    return success(res, { message: 'cancle success!' });
}

const pay = (currentPlayer, otherPlayer, yourSelectedMoney, otherSelectedMoney, payAmount) => {
    //检查两者之差是否是rentAmount?
    let yourTotal = 0;
    let otherTotal = 0;
    for (const [denomination, amount] of Object.entries(yourSelectedMoney)) {
        yourTotal += denomination.replace('cash', '') * amount;
    }
    for (const [denomination, amount] of Object.entries(otherSelectedMoney)) {
        otherTotal += denomination.replace('cash', '') * amount;
    }
    if (yourTotal - otherTotal !== payAmount) {
        logger.debug(`Selected money does not match pay amount. Your total: ${yourTotal}, Other total: ${otherTotal}, Pay amount: ${payAmount}`);
        throw new Error('Selected money does not match pay amount.');
    }

    //具体支付
    for (const [denomination, amount] of Object.entries(yourSelectedMoney)) {
        if(currentPlayer.money[denomination] < amount) {
            logger.debug(`Player does not have enough ${denomination}.`);
            throw new Error(`Player does not have enough ${denomination}.`);
        }
        currentPlayer.money[denomination] -= amount;
        if(otherPlayer){/* 为空表示对方是柜坊 */
            otherPlayer.money[denomination] += amount;
        }
    }
    for (const [denomination, amount] of Object.entries(otherSelectedMoney)) {
        if(otherPlayer) {/* 为空表示对方是柜坊 */
            if(otherPlayer.money[denomination] < amount) {
                logger.debug(`Player does not have enough ${denomination}.`);
                throw new Error(`Player does not have enough ${denomination}.`);
            }
            otherPlayer.money[denomination] -= amount;
        }
        currentPlayer.money[denomination] += amount;
    }
}

const totalAmt = (money) => {
    const moneyJson = money.toObject?money.toObject({ getters: true }):money
    let total = 0;
    for (const [denomination, amount] of Object.entries(moneyJson)) {
        logger.debug("denomination:",denomination)
        if(!denomination.startsWith('cash')){
            continue;
        }
        total += denomination.replace('cash', '') * amount;
    }
    return total;
};

/**
 * 兑换
 */
const exchange = async (req, res)=>{
    const game = await queryCurrentGame(req); 
    const currentPlayerIndex = game.currentPlayerIndex ;
    logger.debug(`Player at index ${currentPlayerIndex} paying rent`);  
    const currentPlayer = game.players[currentPlayerIndex];

    const data = req.body;
    const yourSelectedMoney = data.yourSelectedMoney;
    const otherSelectedMoney = data.otherSelectedMoney;

    pay(currentPlayer,null,yourSelectedMoney,otherSelectedMoney,0);
    await game.save();

    return success(res, {});

}

const getPlayerStatus = async (req, res) => {
    const game = await queryCurrentGame(req);
    const currentPlayerIndex = game.currentPlayerIndex ;
    const currentPlayer = game.players[currentPlayerIndex];
    const currentPlayerUserId = currentPlayer.userId;
    const isWaiting = currentPlayer.waitingRound>0;
    const isGameOver = game.players.filter((player)=>!player.isBankrupt).length<=1;
    return success(res, { playerStatus: game.playerStatus, currentPlayerPosition: currentPlayer.position, currentPlayerIndex, currentPlayerUserId, isWaiting, isGameOver });
};

const getCurrentMessage = async (req, res) => {
    req.params.playerIndex = parseInt(req.params.playerIndex);
    const {playerIndex} = req.params;
    try {
        const game = await queryCurrentGame(req);  
        const currentPlayer = game.players[playerIndex];
        if(!currentPlayer){
            return fail(res, 'PLAYER_NOT_FOUND', 'Player not found', 404);
        }
        if(game.events.length===0){
            return success(res, { exists: false, messageType: 'noMessage' });
        }
        const event = game.events[0];
        
        if(event.actionType !== 'showMessage'){
            return success(res, { exists: false, messageType: 'noMessage' });
        }
        //TODO 检查是否会造成玩家破产
        const bankruptPlayerIndexs = canBankrupt(game).map(p=>p.playerIndex);
        return success(res, { exists: true, ...event.toJSON(), bankruptPlayerIndexs })
    } catch (error) {
        logger.error('Error occurred while fetching current message:', error);
        return fail(res, 'INTERNAL_ERROR', 'Internal server error', 500);
    }
};

const payForMessage = async (req, res) => {
    req.params.playerIndex = parseInt(req.params.playerIndex);
    const {playerIndex} = req.params;
    try {
        const game = await queryCurrentGame(req);  
        const currentPlayer = game.players[playerIndex];
        if(!currentPlayer){
            return fail(res, 'PLAYER_NOT_FOUND', 'Player not found', 404);
        }

        if(game.events.length===0){
            return fail(res, 'NO_MESSAGE', 'No message to pay for', 400);
        }
        const event = game.events.shift();
        if(event.actionType !== 'showMessage'){
            return fail(res, 'INVALID_ACTION', 'No message to pay for', 400);
        }

        const data = req.body;
        logger.debug('Received rent payment data:', data);
        const messageType = event.messageType;

        const ret = {};
        if(messageType==='passedGo'){
            if (!currentPlayer.hasPassedGo){
                return fail(res, 'INVALID_OPERATION', 'can not consume message by type "passedGo". hasPassedGo is false!', 400);
            }

            const yourSelectedMoney = data.yourSelectedMoney;
            const otherSelectedMoney = data.otherSelectedMoney;

            currentPlayer.hasPassedGo = false;
            pay(currentPlayer, null, yourSelectedMoney, otherSelectedMoney, -3000); // 领取3000文
            ret.message = '领取成功';
            ret.payAmount = -3000;
        } else if (messageType==='getHospital') {
            const yourSelectedMoney = data.yourSelectedMoney;
            const otherSelectedMoney = data.otherSelectedMoney;

            pay(currentPlayer, null, yourSelectedMoney, otherSelectedMoney, 500); // 支付500文
            ret.message = '支付成功';
            ret.payAmount = 500;
        } else if (messageType==='getUtility') {
            const yourSelectedMoney = data.yourSelectedMoney;
            const otherSelectedMoney = data.otherSelectedMoney;

            pay(currentPlayer, null, yourSelectedMoney, otherSelectedMoney, event.payAmount); 
            if(event.payAmount<0){
                ret.message = '领取成功';
            }else{
                ret.message = '支付成功';
            }
            ret.payAmount = event.payAmount;
        } else{
            return fail(res, 'INVALID_ACTION', 'No message to pay for', 400);
        }

        if(game.events.length===0){
            game.playerStatus = 'completed';
        }
        await game.save();
        return success(res, ret);        
        
    } catch (error) {
        logger.error('Error occurred while processing message payment:', error);
        return fail(res, 'INTERNAL_ERROR', 'Internal server error', 500);
    }
};

const consumeMessage = async (req, res) => {
    req.params.playerIndex = parseInt(req.params.playerIndex);
    const {playerIndex} = req.params;
    const {messageType} = req.body;
    try {
        const game = await queryCurrentGame(req);  
        const currentPlayer = game.players[playerIndex];
        const ret = {};
        if(!currentPlayer){
            return fail(res, 'PLAYER_NOT_FOUND', 'Player not found', 404);
        }

        if(game.events.length===0){
            return fail(res, 'NO_MESSAGE', 'No message to pay for', 400);
        }
        const event = game.events.shift();
        if(event.actionType !== 'showMessage'){
            return fail(res, 'INVALID_ACTION', 'No message to pay for', 400);
        }

        if (messageType != event.messageType) {
            logger.debug(`messageType not match! expected: ${event.messageType}, received: ${messageType}`);
            return fail(res, 'MESSAGE_TYPE_MISMATCH', 'messageType not match!', 400);
        }

        if(messageType==='getJail'){
            //TODO 检查当前位置是否是"大理寺"
            logger.debug(' before, currentPlayer.waitingRound:',currentPlayer.waitingRound);
            currentPlayer.waitingRound = (currentPlayer.waitingRound===undefined?1:(currentPlayer.waitingRound+1));
            logger.debug(' after, currentPlayer.waitingRound:',currentPlayer.waitingRound);
            ret.payAmount = 0;
        }else if(messageType==='waiting'){
            if(currentPlayer.waitingRound<=0){
                logger.debug("currentPlayer.waitingRound:",currentPlayer.waitingRound);
                return fail(res, 'CONSUME_FAIL', 'Consume message fail.', 400);
            }
            currentPlayer.waitingRound--;
        }else{
            return fail(res, 'INVALID_MESSAGE_TYPE', 'messageType is not valid', 400);
        }

        if(game.events.length===0){
            ret.action = 'endTurn';
            //处理完立即endTurn
            logger.debug("before game.currentPlayerIndex:",game.currentPlayerIndex);
            game.currentPlayerIndex = nextPlayerIndex(game);
            game.playerStatus = 'before-dice';
            ret.currentPlayerIndex=game.currentPlayerIndex;
            logger.debug("after game.currentPlayerIndex:",game.currentPlayerIndex);
            await game.save();
            //检查切换后玩家是否处于暂停状态？
            const newPlayer = game.players[game.currentPlayerIndex];
            logger.debug("newPlayer.waitingRound:",newPlayer.waitingRound);
            if (newPlayer.waitingRound>0){
                ret.isWaiting=true;
            }
            const newPlayerUserId = newPlayer.userId;
            ret.currentPlayerUserId = newPlayerUserId;
            return success(res, ret); 
        }else{
            //game.playerStatus = 'completed';
            await game.save();
            return success(res, ret); 
        }
    } catch (error) {
        logger.error('Error occurred while consuming message:', error);
        return fail(res, 'INTERNAL_ERROR', 'Internal server error', 500);
    }
};

const getBankruptInfos = async (req, res)=>{
    const game = await queryCurrentGame(req); 
    const bankruptInfos = canBankrupt(game)
    logger.debug("bankruptInfos:",bankruptInfos);
    return success(res, { bankruptInfos });
}

const getBankruptInfo = async (req, res)=>{
    req.params.playerIndex = parseInt(req.params.playerIndex);
    const {playerIndex} = req.params;
    const game = await queryCurrentGame(req);  
    const currentPlayer = game.players[playerIndex];
    const bankruptInfo = canBankrupt(game).filter((b)=>b.playerIndex===playerIndex)[0];
    if(bankruptInfo){
        return success(res, {...bankruptInfo, message: `${currentPlayer.name}需要支付${bankruptInfo.payAmount}文，目前仅有${bankruptInfo.totalCash}文现金。`});
    }else{
        return success(res, { playerIndex, message: '该玩家没有破产' });
    }
        
}

/** 宣布破产 */
const bankrupt = async (req, res)=>{
    const {playerIndex:bankruptPlayerIndex} = req.body;
    const game = await queryCurrentGame(req);  
    const bankruptPlayerIndexs = canBankrupt(game).map(p=>p.playerIndex);
    if(!bankruptPlayerIndexs.includes(bankruptPlayerIndex)){
        return fail(res, 'CANNOT_BANKRUPT', '该玩家目前不能破产', 400);
    }
    const player = game.players[bankruptPlayerIndex];
    //退还所有地产
    for(const cell of game.cells){
        if(String(player.id) === String(cell.owner)){
            cell.owner = null;
            cell.level = 1;
        }
    }
    player.isBankrupt = true;
    const events = game.events.filter((event)=>{
        if(event.actionType!='getChance'){
            return false;
        }
        const chance = event.chance;
        for(const payment of chance.payments){
            const playerIndex = payment.playerIndex
            if(playerIndex==bankruptPlayerIndex){
                payment.isPaid = true;
            }
        }
        if(chance.payments.filter((payment)=>!payment.isPaid).length>0){
            return true;
        }else{
            return false;
        }
    });
    logger.debug("new events:",events);
    game.events = events;
    if(game.events.length===0){
        game.playerStatus = 'completed';
    }
    await game.save();
    //检查一下是否只剩一个玩家？
    const isGameOver = game.players.filter((player)=>!player.isBankrupt).length<=1
    return success(res, {message:`${player.name}已宣布破产！`, endTurn: game.events.length==0, isGameOver}); 
}

const getFinalPlayer = async (req, res)=>{
    const game = await queryCurrentGame(req);  
    const players = game.players.filter((player)=>!player.isBankrupt)
    if(players.length!=1){
        return fail(res, 'NO_FINAL_PLAYER', '目前不止一个玩家', 400);
    }
    return success(res, players[0].toObject({getters: true })); 
}

const isObserver = async (req, res) => {
    const user = getCurrentUser(req);
    const game = await queryCurrentGame(req);  
    const observers = game.observers || [];
    logger.debug("observers:", observers.map((o)=>String(o)));
    logger.debug("current user id:", String(user.id));
    const isObserver = observers.map((o)=>String(o)).includes(String(user.id));
    return success(res, { isObserver });
}
        

export {
    dice,
    getCurrentGame,
    getCurrentRoomNo,
    hasRoleOperPermission,
    getPlayerInfo,
    getCurrentPlayerIndex,
    getCurrentDice,
    movePlayer,
    getPlayers,
    getPlayerStatus,
    onArrived,
    endTurn,
    getPayForPropertyEvent,
    payForPropertyAndEndTurn,
    cancelBuyPropertyAndEndTurn,
    getPayForUpgradePropertyEvent,
    payForUpgradePropertyAndEndTurn,
    cancelUpgradePropertyAndEndTurn,
    payRentAndEndTurn,
    getCurrentMap,
    getMoney,
    getCurrentMessage,
    getCurrentQuestion,
    getCurrentChance,
    getPayRentEvent,
    payForMessage,
    payForSecurityCompany,
    cancelSecurityCompany,
    consumeMessage,
    consumeChance,
    answerQuestion,
    exchange,
    getBankruptInfo,
    getBankruptInfos,
    bankrupt,
    getFinalPlayer,
    isObserver
};
