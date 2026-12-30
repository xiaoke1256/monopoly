<template>
    <div v-if="otherPlayerIndex>=0" @click="switchBank" style="height: 8%;aspect-ratio: 1 / 1;position: absolute;z-index: 10;">
        <Poptip trigger="hover" :content="exchangeing?'返回支付':'兑换现金'" placement="top" transfer>
            <PlayerAvatar width="100%" :playerIndex="exchangeing?otherPlayerIndex:-1"></PlayerAvatar>
        </Poptip>
    </div>
    <div class="cash-box-container">
        <div class="box-row">
            <div class="avatar-container">
                <PlayerAvatar width="100%" :show-name="true" :playerIndex="exchangeing?-1:otherPlayerIndex"></PlayerAvatar>
                <div style="text-align: center;">({{ otherAmount }}文)</div>
            </div>
            <div id="otherBox" ref="otherBox" class="cash-box" >
                <img class="coin" v-for="i in other.cash1-other.selected.cash1" @click="selectOtherBox(1,i)" :key="i" src="@/assets/cash/cash-1.svg" :style="otherCashPosition(1, i)" />
                <img class="selected coin" data-denomination="1" v-for="i in other.selected.cash1" @click="unSelectOtherBox(1,i)" :key="i" src="@/assets/cash/cash-1.svg" :style="otherCashPosition(1, i,true)" />
                
                <img class="banknote" v-for="i in other.cash20-other.selected.cash20" @click="selectOtherBox(20,i)" :key="i" src="@/assets/cash/cash-20.svg" :style="otherCashPosition(20, i)" />
                <img class="selected banknote" data-denomination="20" v-for="i in other.selected.cash20" @click="unSelectOtherBox(20,i)" :key="i" src="@/assets/cash/cash-20.svg" :style="otherCashPosition(20, i,true)" />

                <img class="banknote" v-for="i in other.cash100-other.selected.cash100" @click="selectOtherBox(100,i)" :key="i" src="@/assets/cash/cash-100.svg" :style="otherCashPosition(100, i)" />
                <img class="selected banknote" data-denomination="100" v-for="i in other.selected.cash100" @click="unSelectOtherBox(100,i)" :key="i" src="@/assets/cash/cash-100.svg" :style="otherCashPosition(100, i,true)" />

                <img class="banknote" v-for="i in other.cash200-other.selected.cash200" @click="selectOtherBox(200,i)" :key="i" src="@/assets/cash/cash-200.svg" :style="otherCashPosition(200, i)" />
                <img class="selected banknote" data-denomination="200" v-for="i in other.selected.cash200" @click="unSelectOtherBox(200,i)" :key="i" src="@/assets/cash/cash-200.svg" :style="otherCashPosition(200, i,true)" />

                <img class="banknote" v-for="i in other.cash500-other.selected.cash500" @click="selectOtherBox(500,i)" :key="i" src="@/assets/cash/cash-500.svg" :style="otherCashPosition(500, i)" />
                <img class="selected banknote" data-denomination="500" v-for="i in other.selected.cash500" @click="unSelectOtherBox(500,i)" :key="i" src="@/assets/cash/cash-500.svg" :style="otherCashPosition(500, i,true)" />

                <img class="banknote" v-for="i in other.cash1000-other.selected.cash1000" @click="selectOtherBox(1000,i)" :key="i" src="@/assets/cash/cash-1000.svg" :style="otherCashPosition(1000, i)" />
                <img class="selected banknote" data-denomination="1000" v-for="i in other.selected.cash1000" @click="unSelectOtherBox(1000,i)" :key="i" src="@/assets/cash/cash-1000.svg" :style="otherCashPosition(1000, i,true)" />

                <img class="silver1" v-for="i in other.cash2000-other.selected.cash2000" @click="selectOtherBox(2000,i)" :key="i" src="@/assets/cash/cash-2000.svg" :style="otherCashPosition(2000, i)" />
                <img class="selected silver1" data-denomination="2000" v-for="i in other.selected.cash2000" @click="unSelectOtherBox(2000,i)" :key="i" src="@/assets/cash/cash-2000.svg" :style="otherCashPosition(2000, i,true)" />

                <img class="silver2" v-for="i in other.cash5000-other.selected.cash5000" @click="selectOtherBox(5000,i)" :key="i" src="@/assets/cash/cash-5000.svg" :style="otherCashPosition(5000, i)" />
                <img class="selected silver2" data-denomination="5000" v-for="i in other.selected.cash5000" @click="unSelectOtherBox(5000,i)" :key="i" src="@/assets/cash/cash-5000.svg" :style="otherCashPosition(5000, i,true)" />
            </div>
        </div>
        <div class="box-space">
            <div>{{ paymentMsg }}</div>
        </div>
        <div class="box-row">
            <div class="avatar-container">
                <PlayerAvatar width="100%" :show-name="true" :playerIndex="yourPlayerIndex"></PlayerAvatar>
                <div style="text-align: center;">({{ yourAmount }}文)</div>
            </div>
            <div id="yourBox" ref="yourBox" class="cash-box" >
                <img class="coin" v-for="i in you.cash1-you.selected.cash1" @click="selectYourBox(1,i)" :key="i" src="@/assets/cash/cash-1.svg" :style="cashPosition(1, i)" />
                <img class="selected coin" data-denomination="1" v-for="i in you.selected.cash1" @click="unSelectYourBox(1,i)" :key="i" src="@/assets/cash/cash-1.svg" :style="cashPosition(1, i,true)" />

                <img class="banknote" v-for="i in you.cash20-you.selected.cash20" @click="selectYourBox(20,i)" :key="i" src="@/assets/cash/cash-20.svg" :style="cashPosition(20, i)" />
                <img class="selected banknote" data-denomination="20" v-for="i in you.selected.cash20" @click="unSelectYourBox(20,i)" :key="i" src="@/assets/cash/cash-20.svg" :style="cashPosition(20, i,true)" />
                
                <img class="banknote" v-for="i in you.cash100-you.selected.cash100" @click="selectYourBox(100,i)" :key="i" src="@/assets/cash/cash-100.svg" :style="cashPosition(100, i)" />
                <img class="selected banknote" data-denomination="100" v-for="i in you.selected.cash100" @click="unSelectYourBox(100,i)" :key="i" src="@/assets/cash/cash-100.svg" :style="cashPosition(100, i,true)" />
                
                <img class="banknote" v-for="i in you.cash200-you.selected.cash200" @click="selectYourBox(200,i)" :key="i" src="@/assets/cash/cash-200.svg" :style="cashPosition(200, i)" />
                <img class="selected banknote" data-denomination="200" v-for="i in you.selected.cash200" @click="unSelectYourBox(200,i)" :key="i" src="@/assets/cash/cash-200.svg" :style="cashPosition(200, i,true)" />

                <img class="banknote" v-for="i in you.cash500-you.selected.cash500" @click="selectYourBox(500,i)" :key="i" src="@/assets/cash/cash-500.svg" :style="cashPosition(500, i)" />
                <img class="selected banknote" data-denomination="500" v-for="i in you.selected.cash500" @click="unSelectYourBox(500,i)" :key="i" src="@/assets/cash/cash-500.svg" :style="cashPosition(500, i,true)" />
                
                <img class="banknote" v-for="i in you.cash1000-you.selected.cash1000" @click="selectYourBox(1000,i)"  :key="i" src="@/assets/cash/cash-1000.svg" :style="cashPosition(1000, i)" />
                <img class="selected banknote" data-denomination="1000" v-for="i in you.selected.cash1000" @click="unSelectYourBox(1000,i)" :key="i" src="@/assets/cash/cash-1000.svg" :style="cashPosition(1000, i,true)" />

                <img class="silver1" v-for="i in you.cash2000-you.selected.cash2000" @click="selectYourBox(2000,i)" :key="i" src="@/assets/cash/cash-2000.svg" :style="cashPosition(2000, i)" />
                <img class="selected silver1" data-denomination="2000" v-for="i in you.selected.cash2000" @click="unSelectYourBox(2000,i)" :key="i" src="@/assets/cash/cash-2000.svg" :style="cashPosition(2000, i,true)" />
                
                <img class="silver2" v-for="i in you.cash5000-you.selected.cash5000" @click="selectYourBox(5000,i)"  :key="i" src="@/assets/cash/cash-5000.svg" :style="cashPosition(5000, i)" />
                <img class="selected silver2" data-denomination="5000" v-for="i in you.selected.cash5000" @click="unSelectYourBox(5000,i)" :key="i" src="@/assets/cash/cash-5000.svg" :style="cashPosition(5000, i,true)" />
            </div>
        </div>
    </div>
</template>
<script>
import { animate } from 'animejs';
import PlayerAvatar from '@/components/PlayerAvatar.vue';
import { getPlayerMoney,getPlayer } from '../../api/gameApi.js';
import { createWebSocket, closeWebSocket,send } from '../../util/socketUtils.js'

export default {
    name: 'CashBoxComponent',
    emits: ['exchangeChange'],
    components: {PlayerAvatar},
    props: {
        /*支付金额，正数表示你想别人支付的金额，负数表示你想从别人那里收取的金额*/
        payAmount: {
            type: Number,
            default: 0
        },
        otherPlayerIndex:{
            type: Number,
            default: -1
        },
        yourPlayerIndex:{
            type: Number,
            default: -1
        }
    },
    data(){
        return {
            other:{
                cash1: 80,
                cash20:20,
                cash100:20,
                cash200:20,
                cash500:20,
                cash1000:20,
                cash2000:12,
                cash5000:12,
                selected:{
                    cash1: 0,
                    cash20:0,
                    cash100:0,
                    cash200:0,
                    cash500:0,
                    cash1000:0,
                    cash2000:0,
                    cash5000:0,
                }
            },
            you:{
                cash1: 0,
                cash20:0,
                cash100:0,
                cash200:0,
                cash500:0,
                cash1000:0,
                cash2000:0,
                cash5000:0,
                selected:{
                    cash1: 0,
                    cash20:0,
                    cash100:0,
                    cash200:0,
                    cash500:0,
                    cash1000:0,
                    cash2000:0,
                    cash5000:0,
                }
            },
            exchangeing:false,
            yourPlayer: undefined,
            otherPlayer: undefined,
            webSocket: undefined,
        }
    },
    async mounted(){
        console.log("mounted.....");
        this.yourPlayer = await getPlayer(this.yourPlayerIndex);
        this.otherPlayer = await getPlayer(this.otherPlayerIndex);
        this.webSocket = createWebSocket('/ws/game/cashBox',
            (data)=>{
                if (data.action==='selectMoney' ){
                    const {denomination,boxName,isUnSelect} = data;
                    let box = this.other;
                    if(boxName==='you'){
                        box = this.you;
                    }
                    const boxSelect = box.selected;
                    if(!isUnSelect){
                        boxSelect[`cash${denomination}`] ++;
                    }else{
                        boxSelect[`cash${denomination}`] --;
                    }
                }else if (data.action==='playAnimation') {
                    const {type} = data;
                    if (type === 'pay'){
                        this.pay(()=>{console.log('pay 动画播放完成')},true);
                    } else if(type === 'exchange'){
                        this.exchange(()=>{console.log('exchange 动画播放完成')},true);
                    }

                }else if (data.action==='changeExchangeing'){
                    const {exchangeing} = data;
                    this.exchangeing = exchangeing;
                    if (this.exchangeing) {
                        this.enterBank();
                    }else{
                        this.exitBank();
                    }
                }
            }
        );
        this.loadMoney();
    },
    unmounted(){
        closeWebSocket(this.webSocket);
    },
    methods:{
        loadMoney(){
            if(this.otherPlayerIndex>=0){
                getPlayerMoney(this.otherPlayerIndex).then((money)=>{
                    console.log("other player money:",money);
                    this.other.cash1 = money.cash1;
                    this.other.cash20 = money.cash20;
                    this.other.cash100 = money.cash100;
                    this.other.cash200 = money.cash200;
                    this.other.cash500 = money.cash500;
                    this.other.cash1000 = money.cash1000;
                    this.other.cash2000 = money.cash2000;
                    this.other.cash5000 = money.cash5000;
                    this.other.selected = {
                        cash1: 0,
                        cash20:0,
                        cash100:0,
                        cash200:0,
                        cash500:0,
                        cash1000:0,
                        cash2000:0,
                        cash5000:0,
                    }
                });
            }
            if(this.yourPlayerIndex>=0){
                getPlayerMoney(this.yourPlayerIndex).then((money)=>{
                    console.log("your player money:",money);
                    this.you.cash1 = money.cash1;
                    this.you.cash20 = money.cash20;
                    this.you.cash100 = money.cash100;
                    this.you.cash200 = money.cash200;
                    this.you.cash500 = money.cash500;
                    this.you.cash1000 = money.cash1000;
                    this.you.cash2000 = money.cash2000;
                    this.you.cash5000 = money.cash5000;
                    this.you.selected = {
                        cash1: 0,
                        cash20:0,
                        cash100:0,
                        cash200:0,
                        cash500:0,
                        cash1000:0,
                        cash2000:0,
                        cash5000:0,
                    }
                });
            }
        },
        cashPosition(denomination,index,isSelected=false ){
            let baseOffset = 0;
            if(isSelected){
                baseOffset = this.you[`cash${denomination}`]-this.you.selected[`cash${denomination}`]
            }
            let pos = 0;
            switch(denomination){
                case 1:
                    pos = 0;
                    break;
                case 20:
                    pos = 1;
                    break;
                case 100:
                    pos = 2;
                    break;
                case 200:
                    pos = 3;
                    break;
                case 500:
                    pos = 4;
                    break;
                case 1000:
                    pos = 5;
                    break;
                case 2000:
                    pos = 6;
                    break;
                case 5000:
                    pos = 7;
                    break;
            }
            if (denomination===1){
                if(isSelected){
                    return {
                        left: (2+pos*(10+2.30)+((index-1)%7)*1.5)+'%',
                        bottom: (100+Math.floor((index-1)/7)*7.5)+'%',
                        xTop: (100-5+Math.floor((index-1)/7)*7.5)+'%'
                    }
                }else{
                    return {
                        left: (2+pos*(10+2.30)+5*Math.floor((index-1)/50))+'%',
                        bottom: (((index-1)%50)*1.5)+'%',
                        xTop: 6+(((100-index)%50)*1.5)+'%',
                    };
                }
                
            }else if (denomination===2000){
                if(isSelected){
                    return {
                        left: (2+pos*(10+2.30)+((index-1)%3)*3.5)+'%',
                        bottom: (100+Math.floor((index-1)/3)*7.5)+'%',
                        xTop: (100-5+Math.floor((index-1)/3)*7.5)+'%'
                    }
                }else{
                    return {
                        left: (1.5+pos*(10+2.30)+3.33*((index-1)%3))+'%',
                        bottom: (4+Math.floor((index-1)/3)*18.5)+'%',
                        xTop: (100-23+Math.floor((1-index)/3)*18.5)+'%'
                    };
                }
                
            }else if (denomination===5000){
                if(isSelected){
                    return {
                        left: (2+pos*(10+2.30)+((index-1)%2)*4.5)+'%',
                        bottom: (100+Math.floor((index-1)/2)*7.5)+'%',
                        xTop: (100-5+Math.floor((index-1)/2)*7.5)+'%'
                    }
                }else{
                    return {
                        left: (1.5+pos*(10+2.30)+5.4*Math.floor((index-1)%2))+'%',
                        bottom: (6+Math.floor((index-1)/2)*13.5)+'%',
                        xTop: (100-22+Math.floor((1-index)/2)*13.5)+'%'
                    };
                }
                
            }
            return {
                left: (2+pos*(10+2.30))+'%',
                bottom: (7+baseOffset*0.5+index*(isSelected?1.5:0.5)+(isSelected?15:0))+'%',
                xTop: (14-baseOffset*0.5-index*(isSelected?1.5:0.5)-(isSelected?15:0))+'%'
            }
        },
        otherCashPosition(denomination,index,isSelected=false ){
            let baseOffset = 0;
            if(isSelected){
                baseOffset = this.other[`cash${denomination}`]-this.other.selected[`cash${denomination}`]
            }
            let pos = 0;
            switch(denomination){
                case 1:
                    pos = 7;
                    break;
                case 20:
                    pos = 6;
                    break;
                case 100:
                    pos = 5;
                    break;
                case 200:
                    pos = 4;
                    break;
                case 500:
                    pos = 3;
                    break;
                case 1000:
                    pos = 2;
                    break;
                case 2000:
                    pos = 1;
                    break;
                case 5000:
                    pos = 0;
                    break;
            }
            if (denomination===1){
                if(isSelected){
                    return {
                        left: (2+pos*(10+2.30)+((index-1)%7)*1.5)+'%',
                        top: (100+Math.floor((index-1)/7)*7.5)+'%',
                        xTop: (100+Math.floor((index-1)/7)*7.5)+'%'
                    }
                }else{
                    return {
                        left: (2+pos*(10+2.30)+5*Math.floor((index-1)/50))+'%',
                        top: (baseOffset*0.5+((index-1)%50)*1.5)+'%',
                        xTop: (baseOffset*0.5+((index-1)%50)*1.5)+'%'
                    };
                }
                
            }else if (denomination===2000){
                if(isSelected){
                    return {
                        left: (2+pos*(10+2.30)+((index-1)%3)*3.5)+'%',
                        top: (100+Math.floor((index-1)/3)*7.5)+'%',
                        xTop: (100+Math.floor((index-1)/3)*7.5)+'%'
                    }
                }else{
                    return {
                        left: (1.5+pos*(10+2.30)+3.33*((index-1)%3))+'%',
                        top: (4+baseOffset*0.5+Math.floor((index-1)/3)*18.5)+'%',
                        xTop: (4+baseOffset*0.5+Math.floor((index-1)/3)*18.5)+'%'
                    };
                }
                
            }else if (denomination===5000){
                if(isSelected){
                    return {
                        left: (2+pos*(10+2.30)+((index-1)%2)*4.5)+'%',
                        top: (100+Math.floor((index-1)/2)*7.5)+'%',
                        xTop: (100+Math.floor((index-1)/2)*7.5)+'%'
                    }
                }else{
                    return {
                        left: (1.5+pos*(10+2.30)+5.4*((index-1)%2))+'%',
                        top: (6+baseOffset*0.5+Math.floor((index-1)/2)*13.5)+'%',
                        xTop: (6+baseOffset*0.5+Math.floor((index-1)/2)*13.5)+'%'
                    };
                }
                
            }
            return {
                left: (2+pos*(10+2.30))+'%',
                top: (7+baseOffset*0.5+index*(isSelected?1.5:0.5)+(isSelected?15:0))+'%',
                xTop: (7+baseOffset*0.5+index*(isSelected?1.5:0.5)+(isSelected?15:0))+'%'
            }
        },
        selectYourBox(denomination,currentIndex,maxIndex,isUnSelect=false){
            this.selectBox(denomination,currentIndex,isUnSelect,maxIndex,'you')
        },
        unSelectYourBox(denomination,currentIndex,maxIndex){
            this.selectYourBox(denomination,currentIndex,maxIndex,true);
        },
        selectBox(denomination,currentIndex,isUnSelect=false,maxIndex,boxName){
            console.log(`selectBox: denomination=${denomination}, currentIndex=${currentIndex}, isUnSelect=${isUnSelect}, maxIndex=${maxIndex}, boxName=${boxName}`);
            if(!this.isYourTurn){
                this.$Message.error(`没轮到你，现在请${this.yourName}操作。`);
                return;
            }
            if(!["other","you"].includes(boxName)){
                throw new Error("boxName 的取值范围只能是：'other','you'");
            }
            let box = this.other;
            if(boxName==='you'){
                box = this.you;
            }
            if(!maxIndex){
                if(!isUnSelect){
                    maxIndex = box[`cash${denomination}`]-box.selected[`cash${denomination}`]
                }else{
                    maxIndex = box.selected[`cash${denomination}`]
                }
            }
            if(denomination===2000 || denomination===5000){
                // 暂时不做判断
            }else if(currentIndex!=maxIndex){
                console.log(`selectBox 被拦截: denomination=${denomination}, currentIndex=${currentIndex}, maxIndex=${maxIndex}`);
                return;
            }
            const boxSelect = box.selected;
            if(!isUnSelect){
                boxSelect[`cash${denomination}`] ++;
            }else{
                boxSelect[`cash${denomination}`] --;
            }
            //发送ws消息
            const sessionId = localStorage.getItem('sessionId');
            send(this.webSocket,{
                sessionId,
                action:'selectMoney',
                denomination,
                boxName,
                isUnSelect
            });
        },
        selectOtherBox(denomination,currentIndex,isUnSelect=false,maxIndex){
            this.selectBox(denomination,currentIndex,isUnSelect,maxIndex,'other')
        },
        unSelectOtherBox(denomination,currentIndex,maxIndex){
            this.selectOtherBox(denomination,currentIndex,true,maxIndex);
        },
        exchange(callback,callBySocket=false){
            console.log("callback.....");
            //交易之前先抵消同面值货币
            for(let denomination of [1,20,100,200,500,1000,2000,5000]){
                const otherSelected = this.other.selected[`cash${denomination}`];
                const yourSelected = this.you.selected[`cash${denomination}`];
                if(otherSelected>0 && yourSelected>0){
                    const minSelected = Math.min(otherSelected,yourSelected);
                    this.other.selected[`cash${denomination}`] -= minSelected;
                    this.you.selected[`cash${denomination}`] -= minSelected;
                }
            }
            //检查交易金额是否正确
            let otherSelectedAmount = 0;
            let yourSelectedAmount = 0;
            for(let denomination of [1,20,100,200,500,1000,2000,5000]){
                otherSelectedAmount += this.other.selected[`cash${denomination}`]*denomination;
                yourSelectedAmount += this.you.selected[`cash${denomination}`]*denomination;
            }
            if(yourSelectedAmount!=otherSelectedAmount){
                console.log(`兑换金额不正确: otherSelectedAmount=${otherSelectedAmount}, yourSelectedAmount=${yourSelectedAmount}, payAmount=${this.payAmount}`);
                let msg = '兑换金额不正确';
                this.$Message['error']({
                    background: true,
                    content: msg
                });
                callback({ isSuccess: false });
                return;
            }

            this.$nextTick(()=>{
                                //发送消息
                if(!callBySocket){
                    send(this.webSocket,{
                        action:'playAnimation',
                        type:'exchange'
                    });
                }
                //把selected的货币记录下来，后面将作为callback的参数传递给父组件
                const yourSelectedMoney = {...this.you.selected};
                const otherSelectedMoney = {...this.other.selected};
                this.payFrom(undefined,({...params})=>callback({...params,yourSelectedMoney,otherSelectedMoney}));
            });
        },
        pay(callback,callBySocket=false){
            console.log("pay.....");
            //交易之前先抵消同面值货币
            for(let denomination of [1,20,100,200,500,1000,2000,5000]){
                const otherSelected = this.other.selected[`cash${denomination}`];
                const yourSelected = this.you.selected[`cash${denomination}`];
                if(otherSelected>0 && yourSelected>0){
                    const minSelected = Math.min(otherSelected,yourSelected);
                    this.other.selected[`cash${denomination}`] -= minSelected;
                    this.you.selected[`cash${denomination}`] -= minSelected;
                }
            }
            //检查交易金额是否正确
            let otherSelectedAmount = 0;
            let yourSelectedAmount = 0;
            for(let denomination of [1,20,100,200,500,1000,2000,5000]){
                otherSelectedAmount += this.other.selected[`cash${denomination}`]*denomination;
                yourSelectedAmount += this.you.selected[`cash${denomination}`]*denomination;
            }
            if(yourSelectedAmount-otherSelectedAmount!==this.payAmount){
                console.log(`交易金额不正确: otherSelectedAmount=${otherSelectedAmount}, yourSelectedAmount=${yourSelectedAmount}, payAmount=${this.payAmount}`);
                let msg = this.payAmount>0?`交易金额不正确,请支付 ${this.payAmount}文`:'交易金额不正确,请收取 '+(-this.payAmount)+'文';
                this.$Message['error']({
                    background: true,
                    content: msg
                });
                callback({ isSuccess: false });
                return;
            }
            
            this.$nextTick(()=>{
                //发送消息
                if(!callBySocket){
                    send(this.webSocket,{
                        action:'playAnimation',
                        type:'pay'
                    });
                }
                //把selected的货币记录下来，后面将作为callback的参数传递给父组件
                const yourSelectedMoney = {...this.you.selected};
                const otherSelectedMoney = {...this.other.selected};
                this.payFrom(undefined,({...params})=>callback({...params,yourSelectedMoney,otherSelectedMoney}));
            });
        },
        payFrom(from,callback){
            if(!from){
                from = "other"
            }
            console.log("from:",from)
            if(!["other","you"].includes(from)){
                throw new Error("from 的取值范围只能是：'other','you'");
            }
            let fromBox = '';
            let toBox = '';
            if("other"===from){
                fromBox = 'otherBox';
                toBox = 'yourBox';
            }else if("you"===from){
                fromBox = 'yourBox';
                toBox = 'otherBox';
            }
            console.log("fromBox:",fromBox,"this.$refs[fromBox]:",this.$refs[fromBox])
            if(!this.$refs[fromBox] || !this.$refs[toBox] ){
                console.error(`${fromBox}已经不存在了。`);
                return;
            }
            const cashes = this.$refs[fromBox].getElementsByClassName('selected');
            console.log("cashes:",cashes)
            if(cashes && cashes.length>0){
                const  hasNext = cashes.length>1;
                var cashesArray = Array.from(cashes);
                const cash = cashesArray.pop();
                const denomination = parseInt(cash.dataset.denomination);
                console.log("denomination:",denomination);

                const pos = getRelativePosition(cash,this.$refs[toBox])
                console.log("pos:",pos);
                //把cash 从fromBox中摘除，移到toBox中去
                cash.style.top=pos.top;
                cash.style.left=pos.left;
                cash.style.zIndex=99;
                cash.parentNode.removeChild(cash);
                this.$refs[toBox].appendChild(cash);
                this.$nextTick(()=>{
                    //算出新的位置
                    let newPos = {};
                    if("other"===from){
                        newPos = this.cashPosition(denomination,this.you[`cash${denomination}`]+1)
                    }else if('you'===from){
                        newPos = this.otherCashPosition(denomination,this.other[`cash${denomination}`]+1)
                    } 
                    console.log("newPos:",newPos);
                    animate(cash,{
                        top: newPos.xTop,
                        left: newPos.left,
                        duration: 200,
                        easing: 'easeInOutQuad',
                        onBegin: (/*animation*/) => {
                            console.log('动画开始');
                        },
                        onUpdate: (/*animation*/) => {
                            // 动画每一帧执行
                        },
                        onComplete: (/*animation*/) => {
                            console.log('动画结束');
                            //cash.classList.remove("selected");
                            if("other"===from){
                                this.other.selected[`cash${denomination}`] --;
                                this.other[`cash${denomination}`] --;
                                this.you[`cash${denomination}`] ++;
                            }else if('you'===from){
                                this.you.selected[`cash${denomination}`] --;
                                this.you[`cash${denomination}`] --;
                                this.other[`cash${denomination}`] ++;
                            }
                            //移动下一枚钱币
                            if(hasNext){
                                this.$nextTick(()=>{
                                    this.payFrom(from,callback);
                                });
                            }else if("other"===from){
                                this.$nextTick(()=>{
                                    this.payFrom('you',callback);
                                });
                            }else if(this.isYourTurn && callback){
                                this.$nextTick(()=>{
                                    callback({ isSuccess: true });
                                });
                            }
                        }
                    })
                });  
            }else if("other"===from){
                this.$nextTick(()=>{
                    this.payFrom('you',callback);
                });
            }else if(callback){
                this.$nextTick(()=>{
                    console.log("exchange finished, callback(true)");
                    callback({ isSuccess: true });
                });
            }
        },
        switchBank(){
            if(!this.exchangeing){
                this.enterBank();
            }else{
                this.exitBank();
            }
            send(this.webSocket,{
                sessionId:localStorage.getItem('sessionId'),
                action:'changeExchangeing',
                exchangeing:this.exchangeing
            });
        },
        enterBank(){
            console.log("switchToBank clicked");
            this.exchangeing = true;
            this.other.cash1 = 80;
            this.other.cash20 = 20;
            this.other.cash100 = 20;
            this.other.cash200 = 20;
            this.other.cash500 = 20;
            this.other.cash1000 = 20;
            this.other.cash2000 = 12;
            this.other.cash5000 = 12;
            this.other.selected = {
                cash1: 0,
                cash20:0,
                cash100:0,
                cash200:0,
                cash500:0,
                cash1000:0,
                cash2000:0,
                cash5000:0,
            }
        },
        exitBank(){
            this.exchangeing = false;
            //重新加载玩家的现金数据
            this.loadMoney();
        }
    },
    computed:{
        yourName(){
            return this.yourPlayer?.name?this.yourPlayer.name:'';
        },
        otherAmount(){
            let amount = 0;
            for(let denomination of [1,20,100,200,500,1000,2000,5000]){
                amount += this.other[`cash${denomination}`]*denomination;
            }
            return amount;
        },
        yourAmount(){
            let amount = 0;
            for(let denomination of [1,20,100,200,500,1000,2000,5000]){
                amount += this.you[`cash${denomination}`]*denomination;
            }
            return amount;
        },
        isYourTurn(){
            const userInfo = JSON.parse(localStorage.getItem('userInfo'));
            return this.yourPlayer?.userId === userInfo.id;
        },
        paymentMsg(){
            if(this.payAmount===0){
                return '';
            }
            const otherName = this.otherPlayerIndex < 0 ? '柜坊': this.otherPlayer?.name || '';
            if(this.payAmount>0){
                return `请向${otherName}支付 ${this.payAmount}文`;
            }else if(this.payAmount<0){
                return `请从${otherName}收取 ${-this.payAmount}文`;
            }else{
                return '';
            }
        }
    },
    watch:{
        exchangeing(newVal, oldVal){
            console.log(`exchangeChange changed from ${oldVal} to ${newVal}`);
            this.$emit('exchangeChange',newVal);
        }
    }
}

function getRelativePosition(element, relativeToElement) {
    const rect = element.getBoundingClientRect();
    const top = rect.top + window.scrollY; 
    const left = rect.left + window.scrollX;

    const toRect = relativeToElement.getBoundingClientRect();
    const width = toRect.width;
    const height = toRect.height;
    const toTop = toRect.top + window.scrollY;
    const toLeft = toRect.left + window.scrollX;

    return { left:((left-toLeft)/width*100)+'%', top:((top-toTop)/height*100)+'%' };
}
</script>
<style lang="scss" scoped>
@import "@/assets/styles/cash-box.scss";
</style>