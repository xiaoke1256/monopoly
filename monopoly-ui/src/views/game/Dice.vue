<template>
    <div class="diceContainner">
        <div id="diceDiv" ref="diceDiv" class="dice" disabled="true" @click="doDice" >
          <img v-if="dice===1" style="width:100%;height: 100%;" src="@/assets/dice/one.svg"/>
          <img v-if="dice===2" style="width:100%;height: 100%;" src="@/assets/dice/two.svg"/>
          <img v-if="dice===3" style="width:100%;height: 100%;" src="@/assets/dice/three.svg"/>
          <img v-if="dice===4" style="width:100%;height: 100%;" src="@/assets/dice/four.svg"/>
          <img v-if="dice===5" style="width:100%;height: 100%;" src="@/assets/dice/five.svg"/>
          <img v-if="dice===6" style="width:100%;height: 100%;" src="@/assets/dice/six.svg"/>
        </div>

    </div>
</template>
<script>
import { animate } from 'animejs';
import { dice,hasRolePermission,getPlayer,getDiceValue } from '@/api/gameApi.js';
import { createWebSocket, closeWebSocket,send } from '../../util/socketUtils.js'
import { uploadLog } from '../../api/systemApi.js'

export default {
  name: 'DiceComponent ',
  emits: ['diceRolled'],
  props: {
    playerIndex:{
      type: Number,
      default: -1
    }
  },
  data(){
    return {
      dice:6,
      isRolling:false,
      sessionId:'',
      webSocket: undefined,
      modalIsShowing: false,
      hasPermission:false,
      player:{
        name:''
      }
    }
  },
  methods:{
    async doDice({limit=undefined,ignorePermission=false}={limit:undefined,ignorePermission:false}){
      //检查当前玩家是否权限操作
      if(!ignorePermission && !this.hasPermission){
        this.$Modal.error(
          {
            title: '没轮到你！',
            content: `现在请${this.playerName}掷骰子。`,
            onOk: ()=>{this.modalIsShowing=false;}
          }
        );
        this.modalIsShowing = true;
        return;
      }
      console.log("doDice limit:",limit);
      if(!limit && limit!==0){
        console.log("this.isRolling:",this.isRolling);
        if(this.isRolling){
          return;
        }
        this.isRolling = true;
        limit=7;
        //向后台发送开始掷骰子的消息
        if(this.hasPermission){
          console.log("向后台发送开始掷骰子的消息。。。。");
          uploadLog({logContent:`向后台发送开始掷骰子的消息`});
          send(this.webSocket,{action:'startDice',message:'开始掷骰子',sessionId:this.sessionId})
        }
      }
      console.log("limit:",limit);
      if(limit===0){
        //如果无权限操作则等待 WebSocket触发。
        uploadLog({logContent:`this.hasPermission:${this.hasPermission},ignorePermission:${ignorePermission},playerIndex:${this.playerIndex}`});
        if(!this.hasPermission){
          return;
        }
        uploadLog({logContent:`触发后台掷骰子事件`});
        try {
          this.dice = (await dice());
        } catch (error) {
          console.error("掷骰子失败：",error);
          uploadLog({logContent:`掷骰子失败`,error,level:'error'});
          return;//可能是因为状态问题引起，所以可忽略
        }
        send(this.webSocket,{action:'onCloseModal',message:'即将关闭窗口',sessionId:this.sessionId})
        animate(this.$refs.diceDiv, {
          scale: [1, 1.5, 1],
          duration: 1000,
          ease: 'inOutQuad',
          onBegin: (/*animation*/) => {
            console.log('动画开始');
          },
          onUpdate: (/*animation*/) => {
            // 动画每一帧执行
          },
          onComplete: (/*animation*/) => {
            console.log('动画结束');
            uploadLog({logContent:`播放动画1000毫秒后，触发diceRolled事件`});
            this.isRolling = false;
            //关掉窗口，触发下一步事件
            this.$emit('diceRolled',{dice: this.dice});
          }
        });
        return;
      }
      this.$nextTick(()=>{
        this.dice=Math.ceil(Math.random()*6);
        console.log("(9-limit)*100:",((9-limit)*100));
        const setTimeoutId = setTimeout(
          ()=>{
            this.doDice({limit:limit-1,ignorePermission})
            clearTimeout(setTimeoutId);
          }
          ,
          (8-limit)*100
        );
      });
    }
  },
  async mounted() {
    uploadLog({logContent:`DiceComponent mounted,playerIndex:${this.playerIndex}`});
    this.dice=Math.ceil(Math.random()*6);
    this.hasPermission = await hasRolePermission();
    this.player = await getPlayer(this.playerIndex);
    this.sessionId = localStorage.getItem('sessionId');
    uploadLog({logContent:`DiceComponent mounted:hasPermission:${this.hasPermission},playerName:${this.player?.name}`});

    //开启socket
    this.webSocket = createWebSocket('/ws/game/dice',
        async (data)=>{
          uploadLog({logContent:`从 “/ws/game/dice” 收到WebSocket消息:${JSON.stringify(data)}`})
          if (data.action==='startDice' ){
            if(this.isRolling){
              uploadLog({logContent:`收到后台开始掷骰子消息，但是this.isRolling为true，忽略该消息`});
              return;
            }
            this.doDice({ignorePermission:true});
          } else if( data.action==='diced' ){
            //掷骰子完成，从后台获取 diceValue 触发下一步事件
            const data = await getDiceValue()
            this.dice = data.dice;
            //播放骰子停止的动画
            this.isRolling = false;
          } else if( data.action==='onCloseModal' ){
            if (this.hasPermission){
              uploadLog({logContent:'有掷骰子权限，忽略websocket消息'});
              return;
            }
            uploadLog({logContent:`收到后台关闭窗口消息，（触发diceRolled事件），isRolling：${this.isRolling}`});
            this.isRolling = false;
            animate(this.$refs.diceDiv, {
              scale: [1, 1.5, 1],
              duration: 1000,
              ease: 'inOutQuad',
              onBegin: (/*animation*/) => {
                console.log('动画开始');
              },
              onUpdate: (/*animation*/) => {
                // 动画每一帧执行
              },
              onComplete: (/*animation*/) => {
                console.log('动画结束');
                uploadLog({logContent:`播放动画1000毫秒后，触发diceRolled事件`});
                this.$emit('diceRolled',{dice: this.dice});
              }
            });
          }
        });
  },
  unmounted(){
    closeWebSocket(this.webSocket);
    if(this.modalIsShowing){
      this.$Modal.remove()
      this.modalIsShowing = false;
    }
  },
  computed:{
    playerName(){
      return this.player?.name
    }
  },
  watch:{
    playerIndex(newVal,oldVal){
      //本控件有可能没有经历过卸载再重载的过程，而是直接修改了 playerIndex。
      uploadLog({logContent:`playerIndex changed:${newVal},${oldVal}`})
      console.log("playerIndex changed:",newVal,oldVal);
      getPlayer(newVal).then((player)=>{
        this.player = player;
      }).catch((error)=>{
        console.error("获取玩家信息失败：",error);
        uploadLog({logContent:`获取玩家信息失败`,error,level:'error'});
      });
      hasRolePermission().then((hasPermission)=>{
        this.hasPermission = hasPermission;
      }).catch((error)=>{
        console.error("获取权限信息失败：",error);
        uploadLog({logContent:`获取权限信息失败`,error,level:'error'});
      });
      this.isRolling = false;
      if(this.modalIsShowing){
        this.$Modal.remove()
        this.modalIsShowing = false;
      }
    }
  }
}
</script>
<style lang="scss" scoped>
.diceContainner{
  text-align: center;
}
.dice{
  margin: auto;
  border: solid 1px #999;
  border-radius: 5px;
  width: 40px;
  height: 40px;
}
</style>