import { http } from './http.js';
export const login = async (body) => (await http.post('/auth/login', body)).data.data;
export const register = async (body) => (await http.post('/auth/register', body)).data.data;
export const me = async () => (await http.get('/auth/me')).data.data.user;
