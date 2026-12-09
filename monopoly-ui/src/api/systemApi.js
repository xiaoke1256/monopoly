import axios from '@/axios';

export const uploadLog = async ({error,level})=>{
    try {
        const logContent = error instanceof Error ? error.stack : `${error}`;
        return await axios.post('/system/log', { logContent, level });
    } catch (error) {
        console.error('Error uploading log:', error);
        throw error;
    }
} 
