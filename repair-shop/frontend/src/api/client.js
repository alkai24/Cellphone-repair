import axios from 'axios';

const apiClient = axios.create({
  baseURL: 'http://localhost:8000/backend/api',
  withCredentials: true, 
});

export default apiClient;