//services/auth.ts
//Author: William Fugate wfugate@bu.edu
//Description: Authentication services handling login, registration, and token storage
import AsyncStorage from '@react-native-async-storage/async-storage';
import api from './api';

const TOKEN_KEY = 'auth_token'; //storage keys for persistence
const USER_KEY = 'user_data';

export interface UserData { //interface for user response data
  user_id: number;
  username: string;
  token: string;
}

export const login = async (username: string, password: string): Promise<UserData> => {
  const response = await api.post('/auth/login/', { username, password }); //send credentials to backend
  const userData: UserData = response.data;

  await AsyncStorage.setItem(TOKEN_KEY, userData.token); //store the user information locally to maintain sessions closing and opening app
  await AsyncStorage.setItem(USER_KEY, JSON.stringify(userData));
  
  return userData;
};

export const register = async (username: string, password: string, email: string): Promise<UserData> => {
  const response = await api.post('/auth/register/', { username, password, email }); //create new user account
  const userData: UserData = response.data; 
  await AsyncStorage.setItem(TOKEN_KEY, userData.token); //store the user information locally to maintain sessions closing and opening app
  await AsyncStorage.setItem(USER_KEY, JSON.stringify(userData));
  
  return userData;
};

export const logout = async (): Promise<void> => { //clear local storage on logout
  await AsyncStorage.removeItem(TOKEN_KEY);
  await AsyncStorage.removeItem(USER_KEY);
};

export const getToken = async (): Promise<string | null> => { //retrieve auth token
  return await AsyncStorage.getItem(TOKEN_KEY);
};

export const getUserData = async (): Promise<UserData | null> => { //retrieve user details
  const data = await AsyncStorage.getItem(USER_KEY);
  return data ? JSON.parse(data) : null;
};

export const isLoggedIn = async (): Promise<boolean> => { //check if user session is active
  const token = await getToken();
  return !!token;
};