<template>
    <Modal
        v-if="show"
        v-model="isVisible"
        footer-hide
        :closable="closable"
        :mask-closable="maskClosable"
        class-name="vertical-center-modal"
        width="520">
        <template #header>
            <div style="display:flex;align-items:center;gap:12px;">
                <PlayerAvatar v-if="isVisible" :playerIndex="playerIndex" />
                <span style="font-size:20px;font-weight:600;color:#2d8cf0;">{{ title }}</span>
                <div v-if="!closable && !maskClosable" style="flex:1;align-items: center; justify-content: end;display: flex;">
                    <Button style="z-index:1000;position:absolute; opacity: 0.5; width: 36px; height: 36px; padding: 0; display: flex; align-items: center; justify-content: center;" @click="showRoomNoModal" shape="circle" type="default">
                        <img src="@/assets/icons/qr_code.svg" style="width: 20px; height: 20px; opacity: 0.5;margin-top: 6px;" />
                    </Button>
                </div>
                <!-- <span>{{ closable }}-{{ maskClosable }}</span> -->
            </div>
        </template>
        <div style="padding:4px 0;">
            <slot></slot>
        </div>
    </Modal>
</template>
<script>
import { Modal } from 'view-ui-plus';
import PlayerAvatar from '@/components/PlayerAvatar.vue';
export default {
    name: 'ModalComponent',
    components: { Modal, PlayerAvatar },
    props: {
        show: {
            type: Boolean,
            required: true
        },
        playerIndex: {
            type: Number,
            required: true,
            default: -1
        },
        closable: {
            type: Boolean,
            default: false
        },
        maskClosable: {
            type: Boolean,
            default: false
        },
        title: {
            type: String,
            default: ''
        }
    },
    data() {
        return {
            isVisible: this.show,
            isClosing: false
        };
    },
    methods: {
        showRoomNoModal() {
            if(typeof this.$parent.showRoomNoModal !== 'undefined'){
                this.$parent.showRoomNoModal = true;
            }
        }
    },
    mounted() {
        this.isVisible = this.show;
        console.log('Modal mounted with show:', this.show);
    },
    watch: {
        show(newVal) {
            this.isVisible = newVal;
            console.log('Modal show prop changed to:', newVal);
            if(!newVal) {
                this.isClosing = true;
                const it = setTimeout(() => {
                    this.isClosing = false;
                    clearTimeout(it);
                }, 100); // Assuming the modal close animation duration is 300ms
            }
        },
        isVisible(newVal) {
            console.log('Modal isVisible changed to:', newVal);
            if (!newVal) {
                const it = setTimeout(() => {
                    this.$emit('update:show', false);
                    it && clearTimeout(it);
                    if(this.isClosing) {
                        this.$emit('onClose');
                        this.isClosing = false;
                    }
                }, 100); // Delay to allow modal close animation
            }
        }

    }
}
</script>