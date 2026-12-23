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
        return await axios.post('/system/log', { logContent:msg, level });
    } catch (error) {
        console.error('Error uploading log:', error);
    }
} 
