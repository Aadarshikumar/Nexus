import axios from 'axios';
import { API_BASE_URL } from '../config.js';

const apiClient = axios.create({
  baseURL: API_BASE_URL,
  headers: {
    'Content-Type': 'application/json',
  },
  withCredentials: true,
});

function isTokenExpired(token: string): boolean {
  try {
    const payloadPart = token.split('.')[1];
    if (!payloadPart) {
      return true;
    }

    const normalized = payloadPart.replace(/-/g, '+').replace(/_/g, '/');
    const payload = JSON.parse(atob(normalized));
    return typeof payload.exp === 'number' && payload.exp * 1000 <= Date.now();
  } catch {
    return true;
  }
}

// Add JWT token to requests
apiClient.interceptors.request.use((config) => {
  const token = localStorage.getItem('authToken');
  if (token && isTokenExpired(token)) {
    localStorage.removeItem('authToken');
    localStorage.removeItem('user');

    if (typeof window !== 'undefined' && window.location.pathname !== '/login' && window.location.pathname !== '/register') {
      window.location.assign('/login?reason=session-expired');
    }
  }

  if (token && !isTokenExpired(token)) {
    config.headers.Authorization = `Bearer ${token}`;
  }

  if (config.url && config.url.startsWith('/') && !config.url.startsWith('/api/')) {
    config.url = `/api${config.url}`;
  }

  return config;
});

apiClient.interceptors.response.use(
  (response) => response,
  (error) => {
    if (error?.response?.status === 401) {
      const requestUrl = String(error?.config?.url || '');
      const isAuthRoute = requestUrl.includes('/api/auth/login') || requestUrl.includes('/api/auth/register') || requestUrl.includes('/api/auth/google') || requestUrl.includes('/api/auth/refresh');

      if (!isAuthRoute) {
        localStorage.removeItem('authToken');
        localStorage.removeItem('user');

        if (window.location.pathname !== '/login' && window.location.pathname !== '/register') {
          window.location.assign('/login?reason=session-expired');
        }
      }
    }

    return Promise.reject(error);
  }
);

/**
 * Auth API calls
 */
export const authAPI = {
  register: (username: string, email: string, password: string, confirmPassword: string) =>
    apiClient.post('/api/auth/register', { username, email, password, confirmPassword }),
  login: (email: string, password: string) =>
    apiClient.post('/api/auth/login', { email, password }),
  googleLogin: (email: string, name: string, googleId: string) =>
    apiClient.post('/api/auth/google', { email, name, googleId }),
  refreshToken: () => apiClient.post('/api/auth/refresh', {}),
};

/**
 * User API calls
 * To be implemented in Week 2-3
 */
export const usersAPI = {
  getProfile: (userId: string) => apiClient.get(`/api/users/${userId}`),
  updateProfile: (userId: string, data: any) => apiClient.patch(`/api/users/${userId}`, data),
  searchUsers: (query: string) => apiClient.get(`/api/users/search?q=${query}`),
  getStatus: (userId: string) => apiClient.get(`/api/users/${userId}/status`),
};

/**
 * Conversation API calls
 */
export const conversationsAPI = {
  list: () => apiClient.get('/api/conversations'),
  create: (type: string, participantId?: string, options?: any) =>
    apiClient.post('/api/conversations', { type, participantId, ...options }),
  getDetails: (conversationId: string) => apiClient.get(`/api/conversations/${conversationId}`),
  getMessages: (conversationId: string, page: number = 1, limit: number = 50) =>
    apiClient.get(`/api/conversations/${conversationId}/messages?page=${page}&limit=${limit}`),
};

/**
 * Message API calls
 * To be implemented in Week 3, 7
 */
export const messagesAPI = {
  send: (conversationId: string, content: string) =>
    apiClient.post('/api/messages', { conversationId, content }),
  edit: (messageId: string, content: string) =>
    apiClient.put(`/api/messages/${messageId}`, { content }),
  delete: (messageId: string) => apiClient.delete(`/api/messages/${messageId}`),
};

/**
 * Blocking API calls
 * To be implemented in Week 7
 */
export const blockingAPI = {
  block: (userId: string) => apiClient.post(`/api/block/${userId}`),
  unblock: (userId: string) => apiClient.delete(`/api/block/${userId}`),
};

/**
 * Push notification API calls
 * To be implemented in Week 8
 */
export const pushAPI = {
  subscribe: (subscription: any) => apiClient.post('/api/push/subscribe', subscription),
  unsubscribe: (subscriptionId: string) => apiClient.delete(`/api/push/subscribe/${subscriptionId}`),
};

export default apiClient;
