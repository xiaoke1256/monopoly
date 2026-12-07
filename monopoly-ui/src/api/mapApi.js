import axios from '@/axios';

export const getMaps = async ()=>{
    try {
        const data = await axios.get(`/map/all`);
        return data.maps;
    } catch (error) {
        console.error('Error fetching map:', error);
        throw error;
    }
} 

export const getMapById = async (mapId)=>{
    try {
        const data = await axios.get(`/map/${mapId}`);
        return data.map;
    } catch (error) {
        console.error('Error fetching map:', error);
        throw error;
    }
} 
