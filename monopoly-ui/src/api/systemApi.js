import axios from '@/axios';

export const uploadLog = async ({logContent, error, level='info'})=>{
    try {
        let msg = `${logContent?logContent:''}`;
        if(error && msg.length>0) {
            msg += ':\n';
        }
        if(error) {
            msg += `${error instanceof Error ? error.stack : `${error}`}`;
        }
        return await axios.post('/system/log', { logContent:msg, level });
    } catch (error) {
        console.error('Error uploading log:', error);
        throw error;
    }
} 
