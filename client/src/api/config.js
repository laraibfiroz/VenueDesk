import { http } from './http.js';
export const getConfig = async () => (await http.get('/config')).data.data;
