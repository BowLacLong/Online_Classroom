import axios from 'axios';

const API_BASE_URL = import.meta.env.VITE_API_URL || '/api';

const api = axios.create({
  baseURL: API_BASE_URL,
});

api.interceptors.request.use((config) => {
  const token = localStorage.getItem('token');
  if (token) {
    config.headers.Authorization = `Bearer ${token}`;
  }
  return config;
});

api.interceptors.response.use(
  (response) => response,
  (error) => {
    const message =
      error.response?.data?.message || 'Đã có lỗi kết nối đến máy chủ. Vui lòng thử lại.';
    return Promise.reject({
      ...error,
      message,
      status: error.response?.status,
    });
  }
);

export const getFileUrl = (url) => {
  if (!url) return '';
  if (url.startsWith('http://') || url.startsWith('https://')) return url;
  const serverOrigin = import.meta.env.VITE_SERVER_URL || '';
  return `${serverOrigin}${url}`;
};

export default api;
