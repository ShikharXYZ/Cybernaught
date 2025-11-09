import axios from 'axios';
import { User, GraphData } from '../types';

const API_BASE_URL = '/api';

const api = axios.create({
  baseURL: API_BASE_URL,
  headers: {
    'Content-Type': 'application/json',
  },
});

export const userApi = {
  getAll: async (): Promise<User[]> => {
    const response = await api.get('/users');
    return response.data;
  },

  create: async (user: Omit<User, 'id' | 'createdAt' | 'popularityScore' | 'friends'>): Promise<User> => {
    const response = await api.post('/users', user);
    return response.data;
  },

  update: async (id: string, user: Partial<Omit<User, 'id' | 'createdAt' | 'popularityScore'>>): Promise<User> => {
    const response = await api.put(`/users/${id}`, user);
    return response.data;
  },

  delete: async (id: string): Promise<void> => {
    await api.delete(`/users/${id}`);
  },

  link: async (id: string, friendId: string): Promise<{ user: User; friend: User }> => {
    const response = await api.post(`/users/${id}/link`, { friendId });
    return response.data;
  },

  unlink: async (id: string, friendId: string): Promise<{ user: User; friend: User }> => {
    const response = await api.delete(`/users/${id}/unlink`, { data: { friendId } });
    return response.data;
  },
};

export const graphApi = {
  getGraph: async (): Promise<GraphData> => {
    const response = await api.get('/graph');
    return response.data;
  },
};

