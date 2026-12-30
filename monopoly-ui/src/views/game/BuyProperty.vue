<template>
    <div class="buy-property">
        <p class="question">您是否要{{ forUpgrade ? '升级' : '购买' }}这处店铺？</p>
        <div class="info-card">
            <div class="info-row">
                <span class="info-label">店铺名称</span>
                <span class="info-value name">{{ cell.name??'' }}</span>
            </div>
            <div class="info-row">
                <span class="info-label">购买价格</span>
                <span class="info-value price">{{ cell.price??'' }}文</span>
            </div>
            <div class="info-row" v-if="cell.upgradeCost">
                <span class="info-label">升级价格</span>
                <span class="info-value upgrade">{{ cell.upgradeCost??'' }}文</span>
            </div>
            <div class="info-row">
                <span class="info-label">店铺租金</span>
                <span class="info-value rent">{{ rent??'' }}文</span>
            </div>
        </div>
        <div class="action-buttons">
            <Button type="primary" :disabled="!hasPermission" size="large" @click="confirmPurchase">{{ forUpgrade ? '确认升级' : '确认购买' }}</Button>
            <Button size="large" :disabled="!hasPermission" @click="cancelPurchase">{{ forUpgrade ? '取消升级' : '取消购买' }}</Button>
        </div>
    </div>
    <CashBoxModal :otherPlayerIndex="-1" :yourPlayerIndex="playerIndex" :payAmount="forUpgrade ? cell.upgradeCost : cell.price" @confirmPay="pay" ref="cashBoxModal" />
</template>
<script>
import { Button } from 'view-ui-plus';
import CashBoxModal from './CashBoxModal.vue';
import { payForProperty , payForUpgradeProperty , cancelForProperty , cancelUpgradeProperty , hasRolePermission , getPayForPropertyEvent , getPayForUpgradePropertyEvent } from '../../api/gameApi.js'
import { createWebSocket, closeWebSocket,send } from '../../util/socketUtils.js'
import { uploadLog } from '../../api/systemApi.js'

export default {
    name: 'BuyPropertyComponent',
    emits: ['confirm', 'cancel'],
    components: {
        Button,CashBoxModal
    },
    props: {
        forUpgrade: {
            type: Boolean,
            default: false
        },
        playerIndex: {
            type: Number,
            default: -1
        },
    },
    data(){
        return {
            webSocket: undefined,
            hasPermission:false,
            cell:{},
        }
    },
    async mounted(){
        this.webSocket = createWebSocket('/ws/game/payForProperty',
            (data)=>{     
                uploadLog({logContent:`在 BuyProperty.vue - 收到 WebSocket 消息: ${JSON.stringify(data)}`});
                if (data.action==='showMsg' ){
                    const message = data.message || '支付成功';
                    const title = data.title || 'success';
                    this.$Modal.success({
                        title: title,
                        content: message,
                    });
                }else if(data.action==='closeMsg'){
                    this.$Modal.remove();
                    this.$emit('confirm',{forUpgrade:this.forUpgrade,...data});
                }
            }
        );
        this.hasPermission = await hasRolePermission();
        if (this.forUpgrade) {
            console.log("forUpgrade");
            this.cell = await getPayForUpgradePropertyEvent({playerIndex: this.playerIndex});
        } else {
            console.log("forBuy");
            this.cell = await getPayForPropertyEvent({playerIndex: this.playerIndex});
        }
        
    },
    unmounted() {
        closeWebSocket(this.webSocket);
    },
    methods: {
        confirmPurchase() {
            this.$refs.cashBoxModal.show();
        },
        async cancelPurchase() {
            try{
                const playerIndex = this.playerIndex;
                let result = {};
                if (this.forUpgrade){
                    result = await cancelUpgradeProperty({playerIndex});
                }else {
                    result = await cancelForProperty({playerIndex});
                }
                console.log('取消支付成功，准备回调父组件:', result);
                this.$emit('cancel',{...result});
            }catch(error){
                console.error('Error processing payment:', error);
            }
            
        },
        async pay({yourSelectedMoney,otherSelectedMoney,successCallback,failCallback}) {
            try{
                const playerIndex = this.playerIndex;
                const cellId = this.cell.id;
                let result = {};
                if (this.forUpgrade){
                    result = await payForUpgradeProperty({cellId,playerIndex,yourSelectedMoney,otherSelectedMoney});
                }else {
                    result = await payForProperty({cellId,playerIndex,yourSelectedMoney,otherSelectedMoney});
                }
                successCallback();
                console.log('支付租金成功，准备回调父组件:', { yourSelectedMoney, otherSelectedMoney });
                const title = `${this.forUpgrade?'升级':'购买'}成功`;
                const message = `您已成功${this.forUpgrade?'升级':'购买'}该地产！`;
                const sessionId = localStorage.getItem('sessionId');
                this.$Modal.success({
                    title: title,
                    content: message,
                    onOk: () => {
                        uploadLog({logContent:`BuyProperty.vue - 支付成功，点击确认后发送websocket消息: ${JSON.stringify(result)}`});
                        const tmpResult = {...result};
                        delete tmpResult.action;
                        send(this.webSocket,{
                            sessionId,
                            action:'closeMsg',
                            ...tmpResult
                        });
                        this.$emit('confirm',{...result,forUpgrade:this.forUpgrade});
                    }
                });
                send(this.webSocket,{
                    sessionId,
                    action:'showMsg',
                    title,
                    message
                });
            }catch(error){
                console.error('Error processing payment:', error);
                failCallback();
            }
        }
    },
    computed:{
        rent(){
            return this.cell.rent * Math.pow(2,(this.cell.level-1));
        }
    }
}
</script>
<style lang="scss" scoped>
@import "@/assets/styles/buy-property.scss";;
</style>
