<template>
  <div class="message">
    <div class="message-icon">
      <span class="icon-text">?</span>
    </div>
    <div class="message-content">
      <p class="message-text">{{ content }}</p>
    </div>
  </div>
  <div class="action-buttons">
        <Button v-for="(option, index) in options" :key="index" size="large" :disabled="!hasPermission" :style="optionStyle(option)" @click="selectOption(option)">{{ option }}</Button>
  </div>
  <CashBoxModal :otherPlayerIndex="-1" :yourPlayerIndex="playerIndex" :payAmount="-reward" @confirmPay="pay" ref="cashBoxModal" />
</template>
<script>
import { Button } from 'view-ui-plus';
import CashBoxModal from './CashBoxModal.vue';
import { getPlayerQuestion,answerQuestion,hasRolePermission } from '@/api/gameApi.js';
import { createWebSocket, closeWebSocket,send } from '../../util/socketUtils.js'
import { uploadLog } from '../../api/systemApi.js'

export default {
  name: 'QuestionComponent',
  emits: ['close'],
  components: {
    Button,CashBoxModal
  },
  props: {
    playerIndex: {
      type: Number,
      default: -1
    }
  },
    data() {
        return {
            content: '',
            options: [],
            correctOption: null,
            selectedOption: null,
            reward: 0,
            hasPermission:false,
            webSocket: undefined,
        };
    },
    async mounted(){
        this.webSocket = createWebSocket('/ws/game/question',
            (data)=>{
                uploadLog({logContent:`Question.vue - 收到websocket消息: ${JSON.stringify(data)}`});
                const {message,level} = data;
                if (data.action==='showMsg' ){
                    if(level==='success'){
                        this.$Modal.success({
                            title: message,
                        });
                    }else if(level==='error'){
                        this.$Modal.error({
                            title: message,
                        });
                    }else{
                        this.$Modal.info({
                            title: message,
                        });
                    }
                }else if(data.action==='closeMsg'){
                    this.$Modal.remove();
                }else if(data.action==='closeMsgAndReturn'){
                    this.$Modal.remove();
                    this.$emit('close');
                }else if(data.action==='selected'){
                    this.selectedOption = data.selectedOption;
                }
            }
        );
        this.hasPermission = await hasRolePermission();
        getPlayerQuestion(this.playerIndex).then((question) => {
            this.content = question.stem;
            this.options = question.options;
            this.correctOption = question.correctOption;
            this.reward = question.reward;
        }).catch((error) => {
            console.error('Error fetching player question:', error);
        });
    },
    unmounted() {
        closeWebSocket(this.webSocket);
    },
    methods: {
        selectOption(option) {
            this.selectedOption = option;
            send(this.webSocket,{
                sessionId: localStorage.getItem('sessionId'),
                action:'selected',
                selectedOption:option
            });
            if (option === this.correctOption) {
                this.$Modal.success({
                    title: `恭喜你答对了！，请领取${this.reward}文奖励！`,
                    onOk: () => {
                        this.$refs.cashBoxModal.show();
                        send(this.webSocket,{
                            sessionId: localStorage.getItem('sessionId'),
                            action:'closeMsg'
                        });
                    }
                });
                send(this.webSocket,{
                    sessionId: localStorage.getItem('sessionId'),
                    action:'showMsg',
                    level:'success',
                    message:`恭喜你答对了！，请领取${this.reward}文奖励！`
                });
            } else {
                // Handle incorrect answer
                this.$Modal.error({
                    title: `很遗憾，答错了！正确答案是：“${this.correctOption}”`,
                    onOk: () => {
                        // 消费掉错误的消息
                        answerQuestion({
                            playerIndex:this.playerIndex,
                            yourSelectedMoney:{},
                            otherSelectedMoney:{},
                            selectedOption:this.selectedOption
                        }).then(() => {
                            send(this.webSocket,{
                                sessionId: localStorage.getItem('sessionId'),
                                action:'closeMsgAndReturn'
                            });
                            this.$emit('close');
                        }).catch((error) => {
                            uploadLog({logContent:'Error answering question',error,level:'error'})
                            send(this.webSocket,{
                                sessionId: localStorage.getItem('sessionId'),
                                action:'closeMsgAndReturn'
                            });
                            this.$emit('close');
                        });
                    }
                });
                send(this.webSocket,{
                    sessionId: localStorage.getItem('sessionId'),
                    action:'showMsg',
                    level:'error',
                    message:`很遗憾，答错了！正确答案是：“${this.correctOption}”`
                });
            }
        },
        pay({yourSelectedMoney,otherSelectedMoney,successCallback,failCallback}) {
            console.log("after pay ... ,",yourSelectedMoney,otherSelectedMoney);
            answerQuestion({
                playerIndex:this.playerIndex,
                yourSelectedMoney,
                otherSelectedMoney,
                selectedOption:this.selectedOption
            }).then(() => {
                successCallback();
                this.$Modal.success({
                    title: `领取成功！`,
                    onOk: () => {
                        send(this.webSocket,{
                            sessionId: localStorage.getItem('sessionId'),
                            action:'closeMsgAndReturn'
                        });
                        this.$emit('close');
                    }
                });
                send(this.webSocket,{
                    sessionId: localStorage.getItem('sessionId'),
                    action:'showMsg',
                    level:'success',
                    message:`领取成功！`
                });
            }).catch((error) => {
                console.error('Error answering question:', error);
                failCallback();
                //显示领取失败
                this.$Modal.error({
                    title: `领取失败！`,
                    onOk: () => {
                        send(this.webSocket,{
                            sessionId: localStorage.getItem('sessionId'),
                            action:'closeMsgAndReturn'
                        });
                    }
                });
                send(this.webSocket,{
                    sessionId: localStorage.getItem('sessionId'),
                    action:'showMsg',
                    level:'error',
                    message:`领取失败！`
                });
            });
        },
        optionStyle(option){
            if (this.selectedOption === option) {
                if (option === this.correctOption) {
                    return {
                        borderColor: '#67C23A',
                        fontWeight: 'bold'
                    };
                } else {
                    return {
                        borderColor: '#F56C6C',
                        fontWeight: 'bold'
                    };
                }
            } else {
                return {};
            }
        }
    }
};
</script>
<style lang="scss" scoped>
@import "@/assets/styles/message.scss";
.action-buttons {
    margin-top: 16px;
    display: flex;
    flex-wrap: wrap;
    gap: 16px;

    .ivu-btn {
        flex: 0 0 calc(50% - 8px);
        min-width: 0;
        font-size: 15px;
    }
}
</style>
