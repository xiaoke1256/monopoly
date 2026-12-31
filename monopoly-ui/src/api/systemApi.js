import axios from '@/axios';

export const uploadLog = async ({logContent, error, level='info'})=>{
    try {
        let msg = `${logContent?logContent:''}`;
        if(error && msg.length>0) {
            msg += ':\n';
        }
        if(error) {
            if(error instanceof Error) {
                msg += `${error.stack}`;
            } else if(typeof error === 'object') {
                msg += `${JSON.stringify(error)}`;
            } else {
                msg += `${error}`;
            }
        }
        // 日志上报本身是辅助性请求：上报失败不应打断用户、不应跳全局错误页
        // ignoreGlobalError 标志由 axios 响应拦截器识别（见 axios/index.js）
        return await axios.post('/system/log', { logContent:msg, level }, { ignoreGlobalError: true });
    } catch (error) {
        console.error('Error uploading log:', error);
    }
} 
