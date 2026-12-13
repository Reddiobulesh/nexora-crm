import axios from 'axios';
import { clearStoredSession, getStoredItem } from '../utils/authStorage';

const customerApi = axios.create({
  baseURL: import.meta.env.VITE_API_URL || '/api',
  headers: {
    'Content-Type': 'application/json',
  },
  timeout: 30000,
});

customerApi.interceptors.request.use(
  (config) => {
    const token = getStoredItem('nexora_customer_token');
    if (token) {
      config.headers.Authorization = `Bearer ${token}`;
    }
    return config;
  },
  (error) => Promise.reject(error)
);

customerApi.interceptors.response.use(
  (response) => response,
  (error) => {
    if (error.response?.status === 401) {
      clearStoredSession('nexora_customer_token', 'nexora_customer_user');
    }
    return Promise.reject(error);
  }
);

export default customerApi;
