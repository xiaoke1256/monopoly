import axios from '@/axios';

export const uploadLog = async ({logContent,level})=>{
    try {
        return await axios.post('/system/log', { logContent, level });
    } catch (error) {
        console.error('Error uploading log:', error);
        throw error;
    }
} 
