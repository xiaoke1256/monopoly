<template>
    <div id="main" class="main">
        <Map ref="map" @game-loaded="onGameLoaded"/>
    </div>
    <Button v-if="!showDiceModal && isYourTurn" style="z-index:1000;position:absolute;bottom:0;right:0" type="primary" @click="showDiceModal=true" ghost size="large">Continue</Button>
    <Button style="z-index:1000;position:absolute;top:5px;right:10px; opacity: 0.5; width: 36px; height: 36px; padding: 0; display: flex; align-items: center; justify-content: center;" @click="showRoomNoModal=true" shape="circle" type="default">
        <img src="@/assets/icons/qr_code.svg" style="width: 20px; height: 20px; opacity: 0.5;margin-top: 6px;" />
    </Button>
    <GModal
        :show="showRoomNoModal"
        :maskClosable="true"
        @update:show="showRoomNoModal = $event"
        title="房间号">
        <RoomNo/>
    </GModal> 
    <GModal
        :show="showDiceModal"
        :closable="isYourTurn"
        :maskClosable="isYourTurn"
        :playerIndex="currentPlayerIndex"
        @update:show="showDiceModal = $event"
        title="掷骰子">
        <Dice v-if="showDiceModal" :playerIndex="currentPlayerIndex" @diceRolled="handleDiceRolled" />
    </GModal> 
    <GModal
        :show="showBuyPropertyModal"
        :playerIndex="currentPlayerIndex"
        title="购买店铺">
        <BuyProperty v-if="showBuyPropertyModal" :playerIndex="currentPlayerIndex" @confirm="afterPayForProperty" @cancel="afterCancelForProperty" />
    </GModal> 
    <GModal
        :show="showUpgradePropertyModal"
        :playerIndex="currentPlayerIndex"
        title="升级店铺">
        <BuyProperty v-if="showUpgradePropertyModal" :playerIndex="currentPlayerIndex" :forUpgrade="true" @confirm="afterPayForProperty" @cancel="afterCancelForProperty" />
    </GModal> 
    <GModal
        :show="showPayRentModal"
        :playerIndex="currentPlayerIndex"
        title="支付租金">
        <PayRent v-if="showPayRentModal" :playerIndex="currentPlayerIndex" @confirm="afterPayRent" @bankrupted="afterBankrupt" />
    </GModal> 
    <GModal
        :show="showMessageModal"
        :playerIndex="currentPlayerIndex"
        title="消息">
        <Message v-if="showMessageModal" :playerIndex="currentPlayerIndex" @confirm="closeMessageModal" @bankrupted="afterBankrupt" />
    </GModal> 
    <GModal
        :show="showSecurityCompanyModal"
        :playerIndex="currentPlayerIndex"
        title="镖局">
        <SecurityCompany v-if="showSecurityCompanyModal" :playerIndex="currentPlayerIndex" @confirm="afterSelectCell" @close="closeSecurityCompany" />
    </GModal> 
    <GModal
        :show="showQuestionModal"
        :playerIndex="currentPlayerIndex"
        title="问答卡">
        <Question v-if="showQuestionModal" :playerIndex="currentPlayerIndex" @close="closeQuestionModal" />
    </GModal> 
    <GModal
        :show="showChanceModal"
        :playerIndex="currentPlayerIndex"
        title="运气卡">
        <Chance v-if="showChanceModal" :playerIndex="currentPlayerIndex" @confirm="closeChanceModal" />
    </GModal>
    <GModal
        :show="showSuccessModal"
        :playerIndex="currentPlayerIndex"
        title="胜利！">
        <Sucess v-if="showSuccessModal" :playerIndex="currentPlayerIndex" />
    </GModal>
</template>
<script>
import Dice from './Dice.vue';
import Map from './Map.vue';
import BuyProperty from './BuyProperty.vue';
import PayRent from './PayRent.vue';
import SecurityCompany from './SecurityCompany.vue';
import Question from './Question.vue';
import { Button } from 'view-ui-plus';
import GModal from '@/components/Modal.vue';
import Message from './Message.vue';
import Chance from './Chance.vue';
import Sucess from './Sucess.vue';
import { getPlayerStatus,movePlayer,getDiceValue,onArrived,postEndTurn,isObserver } from '@/api/gameApi.js';
import { createWebSocket, closeWebSocket,send } from '../../util/socketUtils.js'
import RoomNo from './RoomNo.vue';
import { uploadLog } from '../../api/systemApi.js'

export default {
  name: 'MainIndex',
  components: {
    RoomNo,
    Dice,
    Map,
    BuyProperty,
    PayRent,
    Button,
    Message,
    SecurityCompany,
    Question,
    Chance,
    GModal,
    Sucess
  },
  props: {
  },
  data() {
    return {
      changingShowModal:false,
      showRoomNoModal:false,
      showDiceModal:false,
      showBuyPropertyModal:false,
      showUpgradePropertyModal:false,
      showPayRentModal:false,
      showMessageModal:false,
      showSecurityCompanyModal:false,
      showQuestionModal:false,
      showChanceModal:false,
      showSuccessModal:false,
      currentPlayerUserId:'',
      currentPlayerIndex: 0,
      webSocket: undefined,
    };
  },
  mounted() {
    this.checkStatus();
    //初始化webSocket
    this.webSocket = createWebSocket('/ws/game/main', async (data)=>{
        if (data.action==='showModal' ){
            if(data.modal){
                uploadLog({logContent:`打开窗口前刷新一下PlayerIndex，打开弹窗:${data.modalName}`})
                //打开窗口之前要刷新一下 playerIndex。
                await this.$refs.map.refreshPlayerIndex();
                uploadLog({logContent:`刷新完毕，打开弹窗:${data.modalName}`})
            }

            if( data.modalName==='dice'){
                if(data.modal != this.showDiceModal){
                    this.changingShowModal = true;
                    this.showDiceModal = data.modal
                }
            }else if( data.modalName==='payRent'){
                if(data.modal != this.showPayRentModal){
                    this.changingShowModal = true;
                    this.showPayRentModal = data.modal
                }
            }else if(data.modalName==='buyProperty'){
                if(data.modal != this.showBuyPropertyModal){
                    this.changingShowModal = true;
                    this.showBuyPropertyModal = data.modal
                }
            }else if(data.modalName==='upgradeProperty'){
                if(data.modal != this.showUpgradePropertyModal){
                    this.changingShowModal = true;
                    this.showUpgradePropertyModal = data.modal
                }
            }else if(data.modalName==='message'){
                if(data.modal != this.showMessageModal){
                    this.changingShowModal = true;
                    this.showMessageModal = data.modal
                }
            }else if(data.modalName==='question'){
                if(data.modal != this.showQuestionModal){
                    this.changingShowModal = true;
                    this.showQuestionModal = data.modal
                }
            }else if(data.modalName==='chance'){
                if(data.modal != this.showChanceModal){
                    this.changingShowModal = true;
                    this.showChanceModal = data.modal
                }
            }else if(data.modalName==='securityCompany'){
                if(data.modal != this.showSecurityCompanyModal){
                    this.changingShowModal = true;
                    this.showSecurityCompanyModal = data.modal
                }
            }else if(data.modalName==='success'){
                if(data.modal != this.showSuccessModal){
                    this.changingShowModal = true;
                    this.showSuccessModal = data.modal
                }
            }else if(data.modalName==='roomNo'){
                if(data.modal){
                    if(!this.showRoomNoModal&&await isObserver()){
                        this.changingShowModal = true;
                        this.showRoomNoModal = data.modal
                    }
                }else{
                    this.showRoomNoModal = false
                }
            }
        }else if(data.action==='afterSecurityCompany'){
            this.handleDiceRolled();
        }
    });
  },
  unmounted(){
    closeWebSocket(this.webSocket);
    this.webSocket = undefined;
  },
  methods: {
    onGameLoaded({currentPlayerIndex, currentPlayerUserId}) {
        this.currentPlayerIndex = currentPlayerIndex;
        this.currentPlayerUserId = currentPlayerUserId;
        uploadLog({logContent:`索引已刷新，当前玩家索引:${currentPlayerIndex}, 当前玩家ID:${currentPlayerUserId}`});
    },
    checkStatus(){
        getPlayerStatus().then((data) => {
            console.log("data:",data)
            const playerStatus = data.playerStatus;
            const currentPlayerPosition = data.currentPlayerPosition;
            const currentPlayerIndex = data.currentPlayerIndex;
            const currentPlayerUserId = data.currentPlayerUserId;
            if(playerStatus==='before-dice') {
                const isGameOver = data.isGameOver
                if(isGameOver){
                    this.showSuccessModal = true;
                    return;
                }
                const isWaiting = data.isWaiting;
                if(isWaiting){
                    uploadLog({logContent:`在 checkStatus() 中调用 onPlayerMoveComplete`});
                    this.onPlayerMoveComplete();
                    return
                }
                console.log('before-dice,变更当前玩家',currentPlayerUserId);
                this.currentPlayerUserId = currentPlayerUserId;
                this.currentPlayerIndex = currentPlayerIndex;
                console.log('当前玩家变更后',this.currentPlayerUserId);
                this.showDiceModal=true;
                console.log('玩家需要掷骰子',this.showDiceModal);
            } else if (playerStatus==='after-dice'){
                this.handleDiceRolled()
            } else if (playerStatus==='completed'){
                this.closeAllModal();
                this.endTurn();
            } else {
                //先确保所有弹窗都关闭，
                this.closeAllModal();
                uploadLog({logContent:`在 checkStatus() 中调用 onPlayerMoveComplete`});
                this.onPlayerMoveComplete(currentPlayerPosition);
            }
        });
    },
    async handleDiceRolled({dice}={}) {
        uploadLog({logContent:`handleDiceRolled dice:${dice}`});
        const diceValue = dice?dice:(await getDiceValue())?.dice;
        uploadLog({logContent:`骰子点数:${diceValue}`});
        movePlayer({playerIndex:this.currentPlayerIndex,steps:diceValue})
        .then(data => {
            this.closeAllModal();
            const newPosition = data.newPosition;
            this.$refs.map.movePlayerToBlock(newPosition, () => {
                console.log('玩家移动完成，新位置:', newPosition);
                uploadLog({logContent:`玩家移动完成，新位置:${newPosition}`});
                uploadLog({logContent:`在 handleDiceRolled() 中调用 onPlayerMoveComplete`});
                this.onPlayerMoveComplete(newPosition);
            });
        }).catch(error => {
            console.error('移动玩家失败:', error);
        });
        if (this.isYourTurn){//否则就依靠ws消息触发关闭modal
            this.changingShowModal = true;
            this.showDiceModal = false;
        }
    },
    async onPlayerMoveComplete() {
        // 查询后台，以确认后续操作。
        const data = await onArrived(this.currentPlayerIndex)
        console.log('下一回合:',data);
        const action = data.actionType; // 可能的值: 'buyProperty', 'payRent', 'upgradeProperty', 'drawCard', 'other'
        if('buyProperty'===action){
            // 处理购买地产逻辑
            console.log('玩家可以购买地产');
            //TODO 打开窗口之前检查一下 isYourTurn
            uploadLog({logContent:`打开购买地产弹窗`});
            this.showBuyPropertyModal = true;
        }else if ('upgradeProperty'===action) {
            // 处理升级地产逻辑
            console.log('玩家可以升级地产');   
            //TODO 打开窗口之前检查一下 isYourTurn
            uploadLog({logContent:`打开升级地产弹窗`});
            this.showUpgradePropertyModal = true;

        }else if('payRent'===action){
            console.log('玩家需要支付租金');
            //TODO 打开窗口之前检查一下 isYourTurn
            uploadLog({logContent:`打开支付租金弹窗`});
            this.showPayRentModal = true;
        }else if('passGo'===action){
            console.log('玩家经过起点，获得奖励:', data.reward);
            //TODO 打开窗口之前检查一下 isYourTurn
            uploadLog({logContent:`打开经过起点弹窗`});
            this.showMessageModal = true;
        }else if('getSecurityCompany'===action){
            console.log('进入镖局:', data);
            //TODO 打开窗口之前检查一下 isYourTurn
            uploadLog({logContent:`打开镖局弹窗`});
            this.showSecurityCompanyModal = true;
        }else if('showMessage'===action){
            console.log('显示消息:', data);
            //TODO 打开窗口之前检查一下 isYourTurn
            uploadLog({logContent:`打开消息弹窗`});
            this.showMessageModal = true;
        }else if('question'===action){
            console.log('玩家抽取问答卡:', data);
            //TODO 打开窗口之前检查一下 isYourTurn
            uploadLog({logContent:`打开问答卡弹窗`});
            this.showQuestionModal = true;
        }else if('getChance'===action){
            console.log('玩家抽取机会卡:', data);
            //TODO 打开窗口之前检查一下 isYourTurn
            uploadLog({logContent:`打开机会卡弹窗`});
            this.showChanceModal = true;
        }else if('nothing'===action){
            console.log('玩家无需操作，直接结束回合');
            this.endTurn();
        }

    },
    closeAllModal(){
        uploadLog({logContent:`关闭所有弹窗`});
        this.showDiceModal = false;
        this.showBuyPropertyModal = false;
        this.showUpgradePropertyModal = false;
        this.showMessageModal = false;
        this.showPayRentModal = false;
        this.showSecurityCompanyModal = false;
        this.showQuestionModal = false;
        this.showChanceModal = false;
        this.showRoomNoModal = false;
    },
    afterPayForProperty({currentPlayerIndex,currentPlayerUserId,forUpgrade,isWaiting}){
        uploadLog({logContent:`购买地产或升级地产成功,forUpgrade:${forUpgrade},isWaiting:${isWaiting}`})
        this.$refs.map.fetchMapData();
        this.currentPlayerIndex = currentPlayerIndex; // 更新当前玩家索引
        this.currentPlayerUserId = currentPlayerUserId; // 更新当前玩家的用户ID
        this.$refs.map.cameraTo(this.currentPlayerIndex);
        this.changingShowModal = true;
        if(forUpgrade){
            this.showUpgradePropertyModal = false;
        }else{
            this.showBuyPropertyModal = false;
        }
        //TODO 先休眠一下，再显示要切换玩家了。
        if(isWaiting){
            uploadLog({logContent:`在 afterPayForProperty() 中调用 onPlayerMoveComplete`});
            this.onPlayerMoveComplete();
            return;
        }
        this.showDiceModal = true; // 显示掷骰子弹窗，开始下一回合
    },
    afterCancelForProperty({action, message, currentPlayerIndex,forUpgrade,isWaiting,currentPlayerUserId}) {
        uploadLog({logContent:`取消购买地产,action:${action},message:${message},currentPlayerIndex:${currentPlayerIndex},forUpgrade:${forUpgrade},isWaiting:${isWaiting},currentPlayerUserId:${currentPlayerUserId}`});
        this.$refs.map.fetchMapData();
        if(action==='endTurn'){
            console.log('已取消购买地产 - endTurn:', {action, message, currentPlayerIndex});
            this.currentPlayerIndex = currentPlayerIndex;
            this.currentPlayerUserId = currentPlayerUserId;
            this.$refs.map.cameraTo(this.currentPlayerIndex);
            
            if(forUpgrade){
                uploadLog({logContent:`在 afterCancelForProperty() 函数中，关闭升级地产弹窗`});
                this.showUpgradePropertyModal = false;
            }else{
                uploadLog({logContent:`在 afterCancelForProperty() 函数中，关闭购买地产弹窗`});
                this.showBuyPropertyModal = false;
            }
        }
        if(isWaiting){
            uploadLog({logContent:`在 afterCancelForProperty() 中调用 onPlayerMoveComplete`});
            this.onPlayerMoveComplete();
            return;
        }
        this.showDiceModal = true;
    },
    afterPayRent({action, currentPlayerIndex,currentPlayerUserId, isWaiting}) {
        console.log('支付租金成功:', {action, currentPlayerIndex,currentPlayerUserId, isWaiting});
        this.$refs.map.fetchMapData();
        if(action==='endTurn'){
            this.currentPlayerIndex = currentPlayerIndex;
            this.currentPlayerUserId = currentPlayerUserId;
            this.$refs.map.cameraTo(this.currentPlayerIndex);
        }
        this.showPayRentModal = false;
        if(isWaiting){
            uploadLog({logContent:`在 afterPayRent() 中调用 onPlayerMoveComplete`});
            this.onPlayerMoveComplete();
            return;
        }
        this.showDiceModal = true;
    },
    afterBankrupt(){
        this.showPayRentModal = false;
        this.showMessageModal = false;
        this.endTurn();
    },
    closeMessageModal({action, currentPlayerIndex,currentPlayerUserId,isWaiting}) {
        if(action==='endTurn' && currentPlayerIndex!=undefined){
            //需要切换玩家
            console.log("here .....")
            this.$refs.map.fetchMapData();
            this.currentPlayerIndex = currentPlayerIndex;
            this.currentPlayerUserId = currentPlayerUserId;
            this.$refs.map.cameraTo(this.currentPlayerIndex);
            if(isWaiting){
                uploadLog({logContent:`在 closeMessageModal() 中调用 onPlayerMoveComplete`});
                this.showMessageModal = false;
                this.onPlayerMoveComplete();
                return;
            }
            this.showMessageModal = false;
            //this.showDiceModal = true;
            this.checkStatus();
            return;
        }
        //检查当前的状态
        this.checkStatus();
    },
    closeQuestionModal(){
        if(this.showQuestionModal){
            this.changingShowModal = true;
        }
        this.showQuestionModal = false;
        this.checkStatus();
    },
    closeChanceModal(){
        this.showChanceModal = false;
        this.checkStatus();
    },
    afterSelectCell(){
        this.showSecurityCompanyModal = false;
        //发送webSocket消息，要处理后续事务
        send(this.webSocket,{action:'afterSecurityCompany',message:'镖局选择完毕',sessionId:localStorage.getItem('sessionId')})
        this.handleDiceRolled();
    },
    closeSecurityCompany(){
        this.showSecurityCompanyModal = false;
        this.checkStatus();
    },
    endTurn(){
        this.closeAllModal();
        postEndTurn(this.currentPlayerIndex)
        .then(data => {
            console.log('回合结束:', data);
            // 处理回合结束后的逻辑，例如切换到下一个玩家
            this.currentPlayerIndex = data.currentPlayerIndex; // 更新当前玩家索引
            this.currentPlayerUserId = data.currentPlayerUserId; // 更新当前玩家的用户ID
            this.$refs.map.currentPlayerIndex = this.currentPlayerIndex;
            this.$refs.map.cameraTo(this.currentPlayerIndex);
            if(data.isGameOver){
                this.showSuccessModal = true;
                return;
            }
            if(data.isWaiting){
                uploadLog({logContent:`在 endTurn() 中调用 onPlayerMoveComplete`});
                this.onPlayerMoveComplete();
                return;
            }
            this.showDiceModal = true; // 显示掷骰子弹窗，开始下一回合
        })
        .catch(error => {
            console.error('结束回合失败:', error);
        });
    },
    sendWsOnModalChange(modalName,newModal){
        try{
            const sessionId = localStorage.getItem('sessionId');
            if (!this.webSocket || this.webSocket.readyState === WebSocket.CLOSED  || this.webSocket.readyState === WebSocket.CLOSING) {
                //先打日志，以后想办法实现重连机制
                console.warn(`WebSocket is ${this.webSocket?.readyState}.`);
                uploadLog({logContent:`WebSocket is ${this.webSocket?.readyState}.`,level:'warn'});
            }
            send(this.webSocket,{
                sessionId,
                action:'showModal',
                modalName,
                modal:newModal
            });
        }catch(e){
            console.error(e);
        }
    }
  },
  computed: {
    isYourTurn(){
        console.log("in isYourTurn computed property");
        const userInfo = JSON.parse(localStorage.getItem('userInfo'));
        console.log("currentPlayerUserId:",this.currentPlayerUserId,"userInfo.id:",userInfo.id)
        return this.currentPlayerUserId=== userInfo.id;
    }
  },
  watch: {
    showDiceModal(newValue){
        if(this.changingShowModal){
            this.changingShowModal = false;
            return;
        }
        uploadLog({logContent:`打开或关闭掷骰子弹窗:${newValue}`})
        console.log("打开或关闭掷骰子弹窗:",newValue)
        //发送websocket给其他玩家。
        this.sendWsOnModalChange('dice',newValue)
    },
    showPayRentModal(newValue){
        if(this.changingShowModal){
            this.changingShowModal = false;
            return;
        }
        console.log("newValue:",newValue)
        //发送websocket给其他玩家。
        this.sendWsOnModalChange('payRent',newValue)
        if(!newValue){
            //关闭窗口往往意味着playerIndex改变了所以要刷新地图数据
            this.$refs.map.refreshPlayerIndex();
        }
    },
    showBuyPropertyModal(newValue){
        uploadLog({logContent:`打开或关闭购买地产弹窗:${newValue},，changingShowModal:${this.changingShowModal}`})
        if(this.changingShowModal){
            this.changingShowModal = false;
            return;
        }
        uploadLog({logContent:`打开或关闭购买地产弹窗:${newValue}`})
        console.log("newValue:",newValue)
        //发送websocket给其他玩家。
        this.sendWsOnModalChange('buyProperty',newValue)
        if(!newValue){
            //关闭窗口往往意味着playerIndex改变了所以要刷新地图数据
            this.$refs.map.fetchMapData();
        }
    },
    showUpgradePropertyModal(newValue){
        uploadLog({logContent:`打开或关闭升级地产弹窗:${newValue}，changingShowModal:${this.changingShowModal}`})
        if(this.changingShowModal){
            this.changingShowModal = false;
            return;
        }
        uploadLog({logContent:`打开或关闭升级地产弹窗:${newValue}`})
        console.log("newValue:",newValue)
        //发送websocket给其他玩家。
        this.sendWsOnModalChange('upgradeProperty',newValue)
        if(!newValue){
            //关闭窗口往往意味着playerIndex改变了所以要刷新地图数据
            this.$refs.map.fetchMapData();
        }
    },
    showMessageModal(newValue){
        if(this.changingShowModal){
            this.changingShowModal = false;
            return;
        }
        console.log("newValue:",newValue)
        //发送websocket给其他玩家。
        this.sendWsOnModalChange('message',newValue)
        if(!newValue){
            //关闭窗口往往意味着playerIndex改变了所以要刷新地图数据
            this.$refs.map.refreshPlayerIndex();
        }
    },
    showSecurityCompanyModal(newValue){
        if(this.changingShowModal){
            this.changingShowModal = false;
            return;
        }
        console.log("newValue:",newValue)
        //发送websocket给其他玩家。
        this.sendWsOnModalChange('securityCompany',newValue)
        if(!newValue){
            //关闭窗口往往意味着playerIndex改变了所以要刷新地图数据
            this.$refs.map.refreshPlayerIndex();
        }
    },
    showQuestionModal(newValue){
        if(this.changingShowModal){
            this.changingShowModal = false;
            return;
        }
        console.log("newValue:",newValue)
        //发送websocket给其他玩家。
        this.sendWsOnModalChange('question',newValue)
        if(!newValue){
            //关闭窗口往往意味着playerIndex改变了所以要刷新地图数据
            this.$refs.map.refreshPlayerIndex();
        }
    },
    showChanceModal(newValue){
        if(this.changingShowModal){
            this.changingShowModal = false;
            return;
        }
        console.log("newValue:",newValue)
        //发送websocket给其他玩家。
        this.sendWsOnModalChange('chance',newValue)
        if(!newValue){
            //关闭窗口往往意味着playerIndex改变了所以要刷新地图数据
            this.$refs.map.refreshPlayerIndex();
        }
    },
    showSuccessModal(newValue){
        if(this.changingShowModal){
            this.changingShowModal = false;
            return;
        }
        console.log("newValue:",newValue)
        //发送websocket给其他玩家。
        this.sendWsOnModalChange('success',newValue)
        if(!newValue){
            //关闭窗口往往意味着playerIndex改变了所以要刷新地图数据
            this.$refs.map.refreshPlayerIndex();
        }
    },
    showRoomNoModal(newValue){
        if(this.changingShowModal){
            this.changingShowModal = false;
            return;
        }
        console.log("newValue:",newValue)
        //发送websocket给其他玩家。
        this.sendWsOnModalChange('roomNo',newValue)
    }
  }
}
</script>
<style lang="scss" scoped>
.main{
    height: 100%;
    overflow-y: auto;
}
</style>
