//app/services/api.ts
//Author: William Fugate wfugate@bu.edu
//Description: API service file for RunTracker app
import axios from 'axios';
import AsyncStorage from '@react-native-async-storage/async-storage';


const api = axios.create({ //set up back end url
  baseURL: 'https://cs-webapps.bu.edu/wfugate/runtracker',
  timeout: 10000,
  headers: {
    'Content-Type': 'application/json',
  }
});

api.interceptors.request.use(
  async (config) => {
    const token = await AsyncStorage.getItem('auth_token'); //get the auth token
    if (token) {
      config.headers['X-Auth-Token'] = token; //pass along custom auth token header rather than default
    }
    return config;
  },
  (error) => Promise.reject(error)
);

export const fetchRuns = async () => { //fetches runs for a specific user (uses authtoken so no specified user)
  try {
    const response = await api.get('/runs/');
    return response.data;
  } catch (error) {
    console.error('Error fetching runs:', error);
    if (axios.isAxiosError(error)) {
      console.error('Full error response:', JSON.stringify(error.response?.data));
    }
    throw error;
  }
};

export const fetchBadges = async () => { //fetches badges for a specific user (uses authtoken so no specified user)
  try {
    const response = await api.get('/badges/');
    return response.data;
  } catch (error) {
    console.error('Error fetching badges:', error);
    throw error;
  }
};

export const fetchGroups = async () => { //fetches the groups for a specific user (uses authtoken so no specified user)
  try {
    const response = await api.get('/groups/');
    return response.data;
  } catch (error) {
    console.error('Error fetching groups:', error);
    throw error;
  }
};

export const fetchUserProfile = async (userId: number) => { //fetches the user profile for a specific user
  try {
    const response = await api.get(`/profile/${userId}/`);
    return response.data;
  } catch (error) {
    console.error('Error fetching profile:', error);
    throw error;
  }
};

export const fetchUsers = async () => { //gets the users in the application
  try {
    const response = await api.get('/users/');
    return response.data;
  } catch (error) {
    console.error('Error fetching users:', error);
    throw error;
  }
};

export const addGroupMember = async (groupId: number, userId: number) => { //adds a group member using the backend api route
  try {
    const response = await api.post(`/groups/${groupId}/members/add/`, { user_id: userId });
    return response.data;
  } catch (error) {
    console.error('Error adding member:', error);
    throw error;
  }
};

export default api; //export for use in components