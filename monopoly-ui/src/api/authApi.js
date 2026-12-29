import axios from '@/axios';

export const register = async ({ username, password, nickname }) => {
  try {
    return await axios.post('/user/register', {
      username,
      password,
      nickname,
    });
  } catch (error) {
    console.error('Error registering:', error);
    throw error;
  }
};

export const login = async ({ username, password, roomNo }) => {
  try {
    return await axios.post('/user/login', {
      username,
      password,
      roomNo,
    });
  } catch (error) {
    console.error('Error logging in:', error);
    throw error;
  }
};

export const logout = async () => {
  try {
    return await axios.post('/user/logout');
  } catch (error) {
    console.error('Error logging out:', error);
    throw error;
  }
};
