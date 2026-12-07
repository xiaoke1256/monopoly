import axios from '@/axios';

export const getValidGames = async ()=>{
    try {
        const data = await axios.get(`/gameManage/validGames`);
        return data.games;
    } catch (error) {
        console.error('Error fetching valid games:', error);
        throw error;
    }
}

export const startExistGame = async ({gameId})=>{
    try {
        return await axios.post(`/gameManage/startExistGame`,{ gameId });
    } catch (error) {
        console.error('Error starting game:', error);
        throw error;
    }
};

export const createGame = async (form)=>{
    try {
        return await axios.post(`/gameManage/createGame`, form);
    } catch (error) {
        console.error('Error creating game:', error);
        throw error;
    }
}

export const generateRoomNo = async ()=>{
    try {
        const data = await axios.post('/gameManage/generateRoomNo');
        return data.roomNo;
    } catch (error) {
        console.error('Error generating roomNo:', error);
        throw error;
    }
}

export const getGameInfoByTempRoomNo = async (roomNo)=>{
    try {
        return await axios.get(`/gameManage/gameInfoByTempRoomNo?roomNo=${roomNo}`);
    } catch (error) {
        console.error('Error getting game info:', error);
        throw error;
    }
}

export const postPayerToInviter = async ({roomNo,roleId,mapId})=>{
    try {
        return await axios.post(`/gameManage/invite/payer`,{ roomNo, roleId, mapId });
    } catch (error) {
        console.error('Error posting player:', error);
        throw error;
    }
}
