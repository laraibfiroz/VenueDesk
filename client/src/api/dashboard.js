import { http } from './http.js';
export const getDashboard = async () => (await http.get('/dashboard/summary')).data.data;
