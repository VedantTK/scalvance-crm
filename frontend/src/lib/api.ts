import axios, { InternalAxiosRequestConfig, AxiosResponse, AxiosError } from 'axios';
import Cookies from 'js-cookie';

const API_URL = process.env.NEXT_PUBLIC_API_URL || 'http://localhost:8000';

const api = axios.create({
  baseURL: API_URL,
  headers: { 'Content-Type': 'application/json' },
});

// Request interceptor — attach JWT
api.interceptors.request.use((config: InternalAxiosRequestConfig) => {
  const token = Cookies.get('access_token');
  if (token) {
    config.headers.Authorization = `Bearer ${token}`;
  }
  return config;
});

// Response interceptor — handle 401
api.interceptors.response.use(
  (res: AxiosResponse) => res,
  async (error: AxiosError) => {
    if (error.response?.status === 401) {
      const refreshToken = Cookies.get('refresh_token');
      if (refreshToken) {
        try {
          const res = await axios.post(`${API_URL}/api/auth/refresh`, { refresh_token: refreshToken });
          const { access_token, refresh_token } = res.data;
          Cookies.set('access_token', access_token, { expires: 1 });
          Cookies.set('refresh_token', refresh_token, { expires: 7 });
          
          if (error.config) {
            error.config.headers.Authorization = `Bearer ${access_token}`;
            return api.request(error.config);
          }
        } catch {
          Cookies.remove('access_token');
          Cookies.remove('refresh_token');
          window.location.href = '/login';
        }
      } else {
        window.location.href = '/login';
      }
    }
    return Promise.reject(error);
  }
);

// Auth
export const authApi = {
  login: (email: string, password: string) =>
    api.post('/api/auth/login', { email, password }),
  register: (data: any) =>
    api.post('/api/auth/register', data),
  me: () =>
    api.get('/api/auth/me'),
};

// Clients
export const clientsApi = {
  list: (params?: any) => api.get('/api/clients', { params }),
  create: (data: any) => api.post('/api/clients', data),
  get: (id: string) => api.get(`/api/clients/${id}`),
  update: (id: string, data: any) => api.put(`/api/clients/${id}`, data),
  delete: (id: string) => api.delete(`/api/clients/${id}`),
};

// Payments
export const paymentsApi = {
  list: (params?: any) => api.get('/api/payments', { params }),
  summary: () => api.get('/api/payments/summary'),
  create: (data: any) => api.post('/api/payments', data),
  get: (id: string) => api.get(`/api/payments/${id}`),
  update: (id: string, data: any) => api.put(`/api/payments/${id}`, data),
  delete: (id: string) => api.delete(`/api/payments/${id}`),
};

// Tasks
export const tasksApi = {
  list: (params?: any) => api.get('/api/tasks', { params }),
  create: (data: any) => api.post('/api/tasks', data),
  get: (id: string) => api.get(`/api/tasks/${id}`),
  update: (id: string, data: any) => api.put(`/api/tasks/${id}`, data),
  delete: (id: string) => api.delete(`/api/tasks/${id}`),
};

// Schedules
export const schedulesApi = {
  list: (params?: any) => api.get('/api/schedules', { params }),
  create: (data: any) => api.post('/api/schedules', data),
  update: (id: string, data: any) => api.put(`/api/schedules/${id}`, data),
  delete: (id: string) => api.delete(`/api/schedules/${id}`),
};

// Users
export const usersApi = {
  list: (params?: any) => api.get('/api/users', { params }),
  create: (data: any) => api.post('/api/users', data),
  update: (id: string, data: any) => api.put(`/api/users/${id}`, data),
  delete: (id: string) => api.delete(`/api/users/${id}`),
};

// Groups
export const groupsApi = {
  list: () => api.get('/api/groups'),
  create: (data: any) => api.post('/api/groups', data),
  get: (id: string) => api.get(`/api/groups/${id}`),
  update: (id: string, data: any) => api.put(`/api/groups/${id}`, data),
  delete: (id: string) => api.delete(`/api/groups/${id}`),
};

// Admin
export const adminApi = {
  tenants: () => api.get('/api/admin/tenants'),
  updateTenant: (id: string, data: any) => api.put(`/api/admin/tenants/${id}`, data),
  logs: (params?: any) => api.get('/api/admin/logs', { params }),
  stats: () => api.get('/api/admin/stats'),
};

// Backup
export const backupApi = {
  create: () => api.post('/api/backup/create'),
  list: () => api.get('/api/backup/list'),
  restore: (filename: string) => api.post(`/api/backup/restore/${filename}`),
};

export default api;
