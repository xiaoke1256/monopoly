import axios from '@/axios';

export const getCurrentMap = async ()=>{
    try {
        const data = await axios.get(`/game/map`);
        return data.cells;
    } catch (error) {
        console.error('Error fetching map:', error);
        throw error;
    }
} 

export const getCurrentGame = async ()=>{
    try {
        return await axios.get(`/game/current`);
    } catch (error) {
        console.error('Error fetching game:', error);
        throw error;
    }
} 

export const getCurrentRoomNo = async ()=>{
    try {
        const data = await axios.get(`/game/current/room-no`);
        return data.roomNo;
    } catch (error) {
        console.error('Error fetching current room number:', error);
        throw error;
    }
}

export const dice = async ()=>{
    try {
        const data = await axios.post(`/game/dice`);
        return data?.dice;
    } catch (error) {
        console.error('Error rolling dice:', error);
        throw error;
    }
} 

export const getDiceValue = async ()=>{
    try {
        return await axios.get(`/game/dice-value`);
    } catch (error) {
        console.error('Error fetching dice-value:', error);
        throw error;
    }
}

export const getPlayerStatus = async ()=>{
    try {
        return await axios.get('/game/player-status');
    } catch (error) {
        console.error('Error fetching player status:', error);
        throw error;
    }
} 

export const movePlayer = async ({playerIndex,steps})=>{
    try {
        return await axios.post(`/game/player/${playerIndex}/move`,{ steps });
    } catch (error) {
        console.error('Error moving player:', error);
        throw error;
    }
}

export const onArrived = async (playerIndex)=>{
    try {
        return await axios.get(`/game/player/${playerIndex}/arrived`);
    } catch (error) {
        console.error('Error fetching arrived:', error);
        throw error;
    }
}

export const postEndTurn = async (playerIndex)=>{
    try {
        return await axios.post(`/game/player/${playerIndex}/endTurn`);
    } catch (error) {
        console.error('Error ending turn:', error);
        throw error;
    }
}

export const getPlayerMoney = async (playerIndex) => {
    try {
        const data = await axios.get(`/game/player/${playerIndex}/money`);
        return data.money;
    } catch (error) {
        console.error('Error fetching player money:', error);
        throw error;
    }
};

export const getPlayers = async () => {
    try {
        const data = await axios.get(`/game/players`);
        return data.players;
    } catch (error) {
        console.error('Error fetching players:', error);
        throw error;
    }
}

export const getCurrentPlayerIndex = async () => {
    try {
        const data = await axios.get(`/game/players/currentIndex`);
        return data;
    } catch (error) {
        console.error('Error fetching current player index:', error);
        throw error;
    }
};

export const getPlayerMessage = async (playerIndex) => {
    try {
        return await axios.get(`/game/player/${playerIndex}/message`);
    } catch (error) {
        console.error('Error fetching player message:', error);
        throw error;
    }
};

export const getPlayerQuestion = async (playerIndex) => {
    try {
        return await axios.get(`/game/player/${playerIndex}/question`);
    } catch (error) {
        console.error('Error fetching player question:', error);
        throw error;
    }
};

export const getPlayerChance = async (playerIndex) => {
    try {
        return await axios.get(`/game/player/${playerIndex}/chance`);
    } catch (error) {
        console.error('Error fetching player chance:', error);
        throw error;
    }
}

export const answerQuestion = async ({playerIndex,selectedOption,yourSelectedMoney,otherSelectedMoney}) => {
    try {
        return await axios.post(`/game/player/${playerIndex}/answerQuestion`, {
            selectedOption,
            yourSelectedMoney,
            otherSelectedMoney
        });
    } catch (error) {
        console.error('Error answering question:', error);
        throw error;
    }
};

    
export const consumeChance = async ({playerIndex,yourSelectedMoney,otherSelectedMoney}) => {
    try {
        return await axios.post(`/game/player/${playerIndex}/consumeChance`, {
            yourSelectedMoney,
            otherSelectedMoney,
            payerIndex: playerIndex
        });
    } catch (error) {
        console.error('Error consume chance:', error);
        throw error;
    }
};

export const getPayForPropertyEvent = async ({playerIndex}) => {
    try {
        const data = await axios.get(`/game/player/${playerIndex}/payForPropertyEvent`);
        return data?.cell;
    } catch (error) {
        console.error('Error fetching pay for property event:', error);
        throw error;
    }
}

export const getPayForUpgradePropertyEvent = async ({playerIndex}) => {
    try {
        const data = await axios.get(`/game/player/${playerIndex}/payForUpgradePropertyEvent`);
        return data?.cell;
    } catch (error) {
        console.error('Error fetching pay for upgrade property event:', error);
        throw error;
    }
}

export const payRent = async ({playerIndex, rentAmount,yourSelectedMoney, otherSelectedMoney}) => {
    try {
        return await axios.post(`/game/player/${playerIndex}/payRent`, {
            rentAmount,
            yourSelectedMoney, 
            otherSelectedMoney
        });
    } catch (error) {
        console.error('Error paying rent:', error);
        throw error;
    }
};

export const payForMessage = async ({playerIndex,yourSelectedMoney,otherSelectedMoney,messageType}) => {
    try {
        return await axios.post(`/game/player/${playerIndex}/payForMessage`, {
            yourSelectedMoney,
            otherSelectedMoney,
            messageType
        });
    } catch (error) {
        console.error('Error paying for message:', error);
        throw error;
    }
};

export const consumeMessage = async ({playerIndex,messageType}) => {
    try {
        return await axios.post(`/game/player/${playerIndex}/consumeMessage`, {
            messageType
        });
    } catch (error) {
        console.error('Error consuming message:', error);
        throw error;
    }
}

export const exchange = async ({playerIndex,yourSelectedMoney,otherSelectedMoney}) => {
    try {
        return await axios.post(`/game/player/${playerIndex}/exchange`, {
            yourSelectedMoney,
            otherSelectedMoney
        });
    } catch (error) {
        console.error('Error exchanging:', error);
        throw error;
    }
};

export const cancelForProperty = async ({playerIndex}) => {
    try {
        return await axios.post(`/game/player/${playerIndex}/cancelForProperty`);
    } catch (error) {
        console.error('Error canceling property purchase:', error);
        throw error;
    }
}

export const payForProperty = async ({playerIndex,cellId,yourSelectedMoney,otherSelectedMoney}) => {
    try {
        return await axios.post(`/game/player/${playerIndex}/payForProperty`, {
            cellId,
            yourSelectedMoney,
            otherSelectedMoney
        });
    } catch (error) {
        console.error('Error paying for property:', error);
        throw error;
    }
};

export const cancelUpgradeProperty = async ({playerIndex}) => {
    try {
        return await axios.post(`/game/player/${playerIndex}/cancelUpgradeProperty`);
    } catch (error) {
        console.error('Error canceling upgrade:', error);
        throw error;
    }
}

export const payForUpgradeProperty = async ({playerIndex,cellId,yourSelectedMoney,otherSelectedMoney}) => {
    try {
        return await axios.post(`/game/player/${playerIndex}/payForUpgradeProperty`, {
            cellId,
            yourSelectedMoney,
            otherSelectedMoney
        });
    } catch (error) {
        console.error('Error paying for upgrade:', error);
        throw error;
    }
};

export const payForSecurityCompany = async({playerIndex,yourSelectedMoney,otherSelectedMoney,forwardStep})=>{
    try {
        return await axios.post(`/game/player/${playerIndex}/payForSecurityCompany`, {
            yourSelectedMoney,
            otherSelectedMoney,
            forwardStep
        });
    } catch (error) {
        console.error('Error paying for security company:', error);
        throw error;
    }
}

export const cancelSecurityCompany = async ({playerIndex}) => {
    try {
        return await axios.post(`/game/player/${playerIndex}/cancelSecurityCompany`);
    } catch (error) {
        console.error('Error canceling security company:', error);
        throw error;
    }
}

export const getPayRentEvent = async ({playerIndex}) => {
    try {
        return await axios.get(`/game/player/${playerIndex}/payRentEvent`);
    } catch (error) {
        console.error('Error getting pay rent event:', error);
        throw error;
    }
}

export const getBankruptInfos = async () => {
    try {
        return await axios.get(`/game/bankrupt-infos`);
    } catch (error) {
        console.error('Error getting bankrupt infos:', error);
        throw error;
    }
}

export const getBankruptInfo = async ({playerIndex}) => {
    try {
        return await axios.get(`/game/player/${playerIndex}/bankrupt`);
    } catch (error) {
        console.error('Error getting bankrupt info:', error);
        throw error;
    }
}

export const bankrupt = async ({playerIndex}) => {
    try {
        return await axios.post(`/game/player/${playerIndex}/bankrupt`, {
            playerIndex
        });
    } catch (error) {
        console.error('Error declaring bankrupt:', error);
        throw error;
    }
}

export const getFinalPlayer = async ()=>{
    try {
        return await axios.get('/game/player/final');
    } catch (error) {
        console.error('Error getting final player:', error);
        throw error;
    }
}

export const hasRolePermission = async ()=>{
    try {
        const data = await axios.get(`/game/hasRolePermission`);
        return data.hasPermission;
    } catch (error) {
        console.error('Error getting role permission:', error);
        throw error;
    }
}     

export const getPlayer = async (playerIndex)=>{
    try {
        const data = await axios.get(`/game/player/${playerIndex}`);
        return data?.player;
    } catch (error) {
        console.error('Error getting player info:', error);
        throw error;
    }
}

export const isObserver = async ()=>{
    try {
        const data = await axios.get(`/game/isObserver`);
        return data?.isObserver;
    } catch (error) {
        console.error('Error checking if observer:', error);
        throw error;
    }
}  
