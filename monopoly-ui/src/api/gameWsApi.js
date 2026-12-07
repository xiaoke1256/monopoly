import axios from '@/axios';

export const sendStartDice = async () => {
    try {
        return await axios.post('/game/ws/sendStartDice');
    } catch (error) {
        console.error('Error send start dice msg:', error);
        throw error;
    }
}
